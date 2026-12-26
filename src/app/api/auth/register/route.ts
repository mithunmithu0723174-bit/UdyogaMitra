import { NextResponse } from 'next/server';
import { registerSchema } from '@/lib/security/validation';
import { checkRateLimit, getClientIdentifier } from '@/lib/utils/rate-limit';
import { normalizeIndianMobile, sanitizeText } from '@/lib/utils/sanitize';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/env';
import { logAuditEvent } from '@/lib/auth/session';
import { isAllowedOrigin, isNativeCapacitorOrigin } from '@/proxy';

export async function POST(request: Request) {
  try {
    const clientIp = getClientIdentifier(request);
    const authLimit = Math.max(5, Number(process.env.AUTH_RATE_LIMIT_PER_MIN || 12));
    const rl = await checkRateLimit({
      key: `register:${clientIp}`,
      limit: authLimit,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many registration attempts. Please try again shortly.' },
        { status: 429 }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          error:
            'Supabase is not configured yet. Configure environment variables on the Setup page first.',
        },
        { status: 503 }
      );
    }

    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid registration details.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const normalizedPhone = normalizeIndianMobile(data.mobileNumber);
    if (!normalizedPhone) {
      return NextResponse.json(
        { error: 'Please enter a valid 10-digit Indian mobile number.' },
        { status: 400 }
      );
    }

    const cleanEmail =
      data.email && data.email.trim().length > 0
        ? data.email.trim().toLowerCase()
        : `${normalizedPhone.replace('+', '')}@mobile.udyogamitra.in`;

    const metadata = {
      role: data.role,
      full_name: sanitizeText(data.fullName, 120),
      owner_name: data.ownerName ? sanitizeText(data.ownerName, 120) : undefined,
      mobile_number: normalizedPhone,
      preferred_language: data.preferredLanguage,
      state: data.state ? sanitizeText(data.state, 80) : 'Karnataka',
      district: data.district ? sanitizeText(data.district, 80) : '',
      city_or_village: data.cityOrVillage ? sanitizeText(data.cityOrVillage, 100) : '',
      business_name: data.businessName ? sanitizeText(data.businessName, 160) : undefined,
      business_category: data.businessCategory
        ? sanitizeText(data.businessCategory, 80)
        : undefined,
      business_location: data.businessLocation
        ? sanitizeText(data.businessLocation, 180)
        : undefined,
      business_address: data.businessAddress
        ? sanitizeText(data.businessAddress, 300)
        : undefined,
    };

    const admin = getSupabaseAdminClient();
    const supabase = await createSupabaseServerClient();

    const policyReader = admin ?? supabase;
    if (policyReader) {
      const { data: cfgRow } = await policyReader
        .from('platform_settings')
        .select('value')
        .eq('key', 'platform_config')
        .maybeSingle();
      const cfg = (cfgRow?.value ?? {}) as {
        allowWorkerRegistration?: boolean;
        allowEmployerRegistration?: boolean;
      };
      if (data.role === 'worker' && cfg.allowWorkerRegistration === false) {
        return NextResponse.json(
          { error: 'New worker registrations are temporarily paused by platform administrators.' },
          { status: 403 }
        );
      }
      if (data.role === 'employer' && cfg.allowEmployerRegistration === false) {
        return NextResponse.json(
          { error: 'New employer registrations are temporarily paused by platform administrators.' },
          { status: 403 }
        );
      }
    }

    let userId: string | null = null;
    let requiresEmailConfirmation = Boolean(data.email);
    let profileWriter = admin;

    if (admin) {
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email: cleanEmail,
        password: data.password,
        email_confirm: !data.email,
        user_metadata: metadata,
      });

      if (createError || !created.user) {
        return NextResponse.json(
          { error: createError?.message ?? 'Unable to create account.' },
          { status: 400 }
        );
      }
      userId = created.user.id;
    } else if (supabase) {
      if (!data.email || !data.email.trim()) {
        return NextResponse.json(
          {
            error:
              'Please enter your email address to verify signup (mobile-only instant signup activates once SUPABASE_SERVICE_ROLE_KEY is added).',
          },
          { status: 400 }
        );
      }

      const requestOrigin = new URL(request.url).origin;
      const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
      const headerOrigin = request.headers.get('origin');
      const preferredOrigin =
        headerOrigin && isAllowedOrigin(headerOrigin, requestOrigin, configuredAppUrl)
          ? headerOrigin
          : requestOrigin;

      let appUrl = configuredAppUrl?.replace(/\/$/, '') || 'http://localhost:3000';
      if (preferredOrigin.startsWith('http://localhost')) {
        appUrl = preferredOrigin;
      } else if (preferredOrigin.startsWith('https://') && !isNativeCapacitorOrigin(preferredOrigin)) {
        // Avoid Vercel Preview SSO gates or native https://localhost links in emailed confirmation URLs
        if (configuredAppUrl && preferredOrigin.endsWith('.vercel.app')) {
          try {
            appUrl = new URL(configuredAppUrl).origin;
          } catch {
            appUrl = preferredOrigin;
          }
        } else {
          appUrl = preferredOrigin;
        }
      }
      const targetDashboard = data.role === 'employer' ? '/employer' : '/worker';

      const { data: signedUp, error: signUpErr } = await supabase.auth.signUp({
        email: cleanEmail,
        password: data.password,
        options: {
          data: metadata,
          emailRedirectTo: `${appUrl.replace(/\/$/, '')}/auth/callback?next=${encodeURIComponent(targetDashboard)}`,
        },
      });

      if (signUpErr || !signedUp.user) {
        const msg = signUpErr?.message?.toLowerCase() ?? '';
        if (msg.includes('rate limit') || msg.includes('429')) {
          return NextResponse.json(
            {
              error:
                'Supabase confirmation email limit reached (default free SMTP allows 2 emails/hour). Wait briefly or configure Custom SMTP in Supabase Dashboard, or use an already-confirmed email.',
            },
            { status: 429 }
          );
        }
        return NextResponse.json(
          { error: signUpErr?.message ?? 'Unable to create account.' },
          { status: 400 }
        );
      }

      // Supabase returns HTTP 200 with empty identities array for existing emails (user_repeated_signup)
      if (Array.isArray(signedUp.user.identities) && signedUp.user.identities.length === 0) {
        return NextResponse.json(
          {
            error:
              'An account with this email is already registered. Please sign in with your password, or click Forgot Password to reset it.',
          },
          { status: 409 }
        );
      }

      userId = signedUp.user.id;
      requiresEmailConfirmation = !signedUp.session;
      profileWriter = signedUp.session ? supabase : null;
    } else {
      return NextResponse.json(
        { error: 'Supabase client is unavailable.' },
        { status: 503 }
      );
    }

    // Enrich worker or employer specific initial details when write session is available
    if (profileWriter && userId) {
      if (data.role === 'worker') {
        await profileWriter
          .from('worker_profiles')
          .update({
            state: sanitizeText(data.state ?? 'Karnataka', 80),
            district: sanitizeText(data.district ?? '', 80),
            city_or_village: sanitizeText(data.cityOrVillage ?? '', 100),
            current_location_approx: sanitizeText(
              [data.cityOrVillage, data.district].filter(Boolean).join(', '),
              160
            ),
            expected_daily_wage: data.expectedDailyWage ?? null,
          })
          .eq('user_id', userId);
      } else if (data.role === 'employer') {
        await profileWriter
          .from('employer_profiles')
          .update({
            business_name: sanitizeText(data.businessName || `${data.fullName} Enterprise`, 160),
            owner_name: sanitizeText(data.ownerName || data.fullName, 120),
            mobile_number: normalizedPhone,
            email: data.email || null,
            business_category: sanitizeText(data.businessCategory || 'Construction', 80),
            business_location: sanitizeText(data.businessLocation || 'Bengaluru, Karnataka', 180),
            business_address: sanitizeText(data.businessAddress || 'Address pending update', 300),
            state: sanitizeText(data.state ?? 'Karnataka', 80),
            district: sanitizeText(data.district ?? '', 80),
          })
          .eq('user_id', userId);
      }
    }

    await logAuditEvent({
      actorId: userId,
      actorRole: data.role,
      action: 'user_registered',
      entityType: 'profiles',
      entityId: userId,
      details: { role: data.role, mobile: normalizedPhone },
      ipAddress: clientIp,
    });

    return NextResponse.json(
      {
        ok: true,
        userId,
        loginEmail: cleanEmail,
        requiresEmailConfirmation,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Registration error:', err);
    return NextResponse.json(
      { error: 'Unexpected registration error.' },
      { status: 500 }
    );
  }
}
