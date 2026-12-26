import { NextResponse } from 'next/server';
import {
  createSupabaseServerClient,
  createSupabaseTokenClient,
} from '@/lib/supabase/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/env';
import { logAuditEvent } from '@/lib/auth/session';
import { loginSchema } from '@/lib/security/validation';
import {
  checkRateLimit,
  clearRateLimit,
  getClientIdentifier,
  peekRateLimit,
} from '@/lib/utils/rate-limit';
import { normalizeIndianMobile } from '@/lib/utils/sanitize';

export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: 'Supabase is not configured yet.' },
        { status: 503 }
      );
    }

    const clientIp = getClientIdentifier(request);
    const maxAttempts = Math.max(3, Number(process.env.LOGIN_MAX_ATTEMPTS || 5));
    const lockoutMinutes = Math.max(5, Number(process.env.LOGIN_LOCKOUT_MINUTES || 15));

    const ipRate = await checkRateLimit({
      key: `login-ip:${clientIp}`,
      limit: maxAttempts * 4,
      windowSeconds: 300,
    });
    if (!ipRate.allowed) {
      return NextResponse.json(
        { error: 'Too many sign-in attempts from this network. Please wait before trying again.' },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please provide a valid mobile number or email and password.' },
        { status: 400 }
      );
    }

    const admin = getSupabaseAdminClient();
    const rawIdentifier = parsed.data.identifier.trim();
    const isPhoneIdentifier = !rawIdentifier.includes('@');
    let loginEmail = rawIdentifier.toLowerCase();
    let normalizedPhone: string | null = null;
    if (isPhoneIdentifier) {
      normalizedPhone = normalizeIndianMobile(rawIdentifier);
      if (!normalizedPhone) {
        return NextResponse.json(
          { error: 'Enter a valid email address or 10-digit Indian mobile number.' },
          { status: 400 }
        );
      }
      if (admin) {
        const { data: matchedProfile } = await admin
          .from('profiles')
          .select('email')
          .eq('mobile_number', normalizedPhone)
          .not('email', 'is', null)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle<{ email: string | null }>();
        loginEmail = matchedProfile?.email
          ? matchedProfile.email.toLowerCase()
          : `${normalizedPhone.replace('+', '')}@mobile.udyogamitra.in`;
      } else {
        loginEmail = `${normalizedPhone.replace('+', '')}@mobile.udyogamitra.in`;
      }
    }

    const accountLockKey = `login-acct:${loginEmail}`;
    const accountLock = await peekRateLimit({
      key: accountLockKey,
      limit: maxAttempts,
      windowSeconds: lockoutMinutes * 60,
    });
    if (!accountLock.allowed) {
      await logAuditEvent({
        actorId: null,
        actorRole: 'visitor',
        action: 'login_lockout_triggered',
        entityType: 'auth',
        details: { identifierSuffix: loginEmail.slice(-12) },
        ipAddress: clientIp,
      });
      return NextResponse.json(
        {
          error: `Account temporarily locked after repeated failed attempts. Try again in ${lockoutMinutes} minutes or reset your password.`,
        },
        { status: 429 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Authentication service unavailable.' }, { status: 503 });
    }

    let { data, error: signInErr } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password: parsed.data.password,
    });

    // Users created via Phone OTP who later set a password authenticate via { phone, password }
    if (
      (signInErr || !data.user) &&
      isPhoneIdentifier &&
      normalizedPhone &&
      !signInErr?.message.toLowerCase().includes('email not confirmed')
    ) {
      const phoneAttempt = await supabase.auth.signInWithPassword({
        phone: normalizedPhone,
        password: parsed.data.password,
      });
      if (phoneAttempt.data.user && !phoneAttempt.error) {
        data = phoneAttempt.data;
        signInErr = null;
      }
    }

    if (signInErr || !data.user) {
      await checkRateLimit({
        key: accountLockKey,
        limit: maxAttempts,
        windowSeconds: lockoutMinutes * 60,
      });
      await logAuditEvent({
        actorId: null,
        actorRole: 'visitor',
        action: 'login_failed',
        entityType: 'auth',
        details: { identifierSuffix: loginEmail.slice(-12) },
        ipAddress: clientIp,
      });
      if (signInErr?.message.toLowerCase().includes('email not confirmed')) {
        return NextResponse.json(
          {
            error:
              'Please confirm your email address using the verification link sent to your inbox before signing in.',
          },
          { status: 403 }
        );
      }

      if (isPhoneIdentifier && !admin) {
        return NextResponse.json(
          {
            error:
              'Could not match that mobile number & password. If you signed up with an Email address (including Employers), enter your Email address above instead — or sign in using the Mobile OTP tab.',
          },
          { status: 401 }
        );
      }

      return NextResponse.json(
        { error: 'Invalid credentials. Please check your registered email/mobile and password.' },
        { status: 401 }
      );
    }

    const profileReader =
      admin ??
      (data.session?.access_token
        ? createSupabaseTokenClient(data.session.access_token)
        : null) ??
      supabase;
    let { data: profile } = await profileReader
      .from('profiles')
      .select('role, is_active, is_suspended')
      .eq('id', data.user.id)
      .maybeSingle<{ role: string; is_active: boolean; is_suspended: boolean }>();

    // Ensure profile & role sub-profile exist cleanly for newly email-confirmed users
    if (!profile) {
      const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
      const fallbackRole = meta.role === 'employer' ? 'employer' : 'worker';
      await profileReader.from('profiles').upsert(
        {
          id: data.user.id,
          role: fallbackRole,
          full_name:
            typeof meta.full_name === 'string' && meta.full_name.trim()
              ? meta.full_name.trim().slice(0, 120)
              : 'UdyogaMitra User',
          email: data.user.email ?? loginEmail,
          mobile_number: typeof meta.mobile_number === 'string' ? meta.mobile_number : normalizedPhone,
          preferred_language:
            meta.preferred_language === 'kn' || meta.preferred_language === 'hi'
              ? meta.preferred_language
              : 'en',
        },
        { onConflict: 'id' }
      );
      profile = { role: fallbackRole, is_active: true, is_suspended: false };
    }

    if (profile.role === 'employer') {
      const { data: existingEmp } = await profileReader
        .from('employer_profiles')
        .select('id')
        .eq('user_id', data.user.id)
        .maybeSingle();
      if (!existingEmp) {
        const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
        await profileReader.from('employer_profiles').insert({
          user_id: data.user.id,
          business_name:
            typeof meta.business_name === 'string' && meta.business_name.trim()
              ? meta.business_name.trim().slice(0, 160)
              : 'My Enterprise',
          owner_name:
            typeof meta.owner_name === 'string' && meta.owner_name.trim()
              ? meta.owner_name.trim().slice(0, 120)
              : typeof meta.full_name === 'string' && meta.full_name.trim()
              ? meta.full_name.trim().slice(0, 120)
              : 'Employer',
          mobile_number: typeof meta.mobile_number === 'string' ? meta.mobile_number : normalizedPhone ?? '',
          email: data.user.email ?? loginEmail,
          business_category:
            typeof meta.business_category === 'string' && meta.business_category.trim()
              ? meta.business_category.trim()
              : 'Construction',
          business_location:
            typeof meta.business_location === 'string' && meta.business_location.trim()
              ? meta.business_location.trim()
              : 'Bengaluru, Karnataka',
          business_address:
            typeof meta.business_address === 'string' && meta.business_address.trim()
              ? meta.business_address.trim()
              : 'Address pending update',
          state: typeof meta.state === 'string' && meta.state.trim() ? meta.state.trim() : 'Karnataka',
          district: typeof meta.district === 'string' ? meta.district.trim() : '',
        });
      }
    }

    if (profile && (profile.is_suspended || !profile.is_active)) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: 'This account is currently suspended or inactive. Contact support.' },
        { status: 403 }
      );
    }

    await clearRateLimit(accountLockKey);

    const role = profile?.role ?? 'worker';
    const redirectTo =
      role === 'admin' ? '/admin' : role === 'employer' ? '/employer' : '/worker';

    await logAuditEvent({
      actorId: data.user.id,
      actorRole: role,
      action: 'login_succeeded',
      entityType: 'auth',
      entityId: data.user.id,
      ipAddress: clientIp,
      accessToken: data.session?.access_token,
    });

    return NextResponse.json({
      ok: true,
      role,
      redirectTo,
    });
  } catch (err) {
    console.error('POST /api/auth/login error:', err);
    return NextResponse.json({ error: 'Sign-in failed. Please try again.' }, { status: 500 });
  }
}
