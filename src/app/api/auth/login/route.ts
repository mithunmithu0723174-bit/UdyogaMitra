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

    const rawIdentifier = parsed.data.identifier.trim();
    let loginEmail = rawIdentifier.toLowerCase();
    if (!rawIdentifier.includes('@')) {
      const normalized = normalizeIndianMobile(rawIdentifier);
      if (!normalized) {
        return NextResponse.json(
          { error: 'Enter a valid email address or 10-digit Indian mobile number.' },
          { status: 400 }
        );
      }
      loginEmail = `${normalized.replace('+', '')}@mobile.udyogamitra.in`;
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

    const { data, error: signInErr } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password: parsed.data.password,
    });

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

      return NextResponse.json(
        { error: 'Invalid credentials. Please check your mobile number/email and password.' },
        { status: 401 }
      );
    }

    const admin = getSupabaseAdminClient();
    const profileReader =
      admin ??
      (data.session?.access_token
        ? createSupabaseTokenClient(data.session.access_token)
        : null) ??
      supabase;
    const { data: profile } = await profileReader
      .from('profiles')
      .select('role, is_active, is_suspended')
      .eq('id', data.user.id)
      .maybeSingle<{ role: string; is_active: boolean; is_suspended: boolean }>();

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
