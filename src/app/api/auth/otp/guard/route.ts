import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/env';
import { logAuditEvent } from '@/lib/auth/session';
import { otpGuardSchema } from '@/lib/security/validation';
import {
  issueSignedCaptchaChallenge,
  verifyCaptchaSubmission,
} from '@/lib/security/captcha';
import { checkRateLimit, getClientIdentifier } from '@/lib/utils/rate-limit';
import { normalizePhoneForCountry } from '@/lib/utils/sanitize';
import { probeSupabasePhoneAuth } from '@/lib/auth/phone-provider-status';

export async function GET() {
  const challenge = issueSignedCaptchaChallenge();
  return NextResponse.json(challenge, {
    headers: { 'Cache-Control': 'no-store' },
  });
}

export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: 'Supabase authentication is not configured yet.' },
        { status: 503 }
      );
    }

    const clientIp = getClientIdentifier(request);
    const ipGuard = await checkRateLimit({
      key: `otp-guard-ip:${clientIp}`,
      limit: 15,
      windowSeconds: 600,
    });
    if (!ipGuard.allowed) {
      const retryAfterSeconds = Math.max(1, Math.ceil((ipGuard.resetAtMs - Date.now()) / 1000));
      return NextResponse.json(
        {
          error: `Too many OTP verification attempts from this network. Please wait ${retryAfterSeconds}s.`,
          retryAfterSeconds,
        },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = otpGuardSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Enter a valid 10-digit Indian mobile number (+91).' },
        { status: 400 }
      );
    }

    const phoneResult = normalizePhoneForCountry(parsed.data.phone, parsed.data.countryCode);
    const normalizedPhone = phoneResult.e164;
    if (!normalizedPhone) {
      return NextResponse.json(
        {
          error:
            phoneResult.error ??
            'Enter a valid mobile number for the selected country code.',
        },
        { status: 400 }
      );
    }

    const requestHost = request.headers.get('host') ?? undefined;
    const captchaResult = await verifyCaptchaSubmission({
      captchaToken: parsed.data.captchaToken,
      challengeToken: parsed.data.challengeToken,
      challengeAnswer: parsed.data.challengeAnswer,
      expectedAction: parsed.data.action,
      clientIp,
      requestHost,
    });

    if (!captchaResult.ok) {
      await logAuditEvent({
        actorId: null,
        actorRole: 'visitor',
        action: 'otp_captcha_failed',
        entityType: 'auth',
        details: { phoneSuffix: normalizedPhone.slice(-4), intent: parsed.data.intent },
        ipAddress: clientIp,
      });

      const nextChallenge = issueSignedCaptchaChallenge();
      return NextResponse.json(
        {
          error: captchaResult.error ?? 'CAPTCHA verification failed.',
          nextChallenge,
        },
        { status: 403 }
      );
    }

    // Verify Supabase Phone Auth is actually enabled before reserving OTP cooldown/window
    const phoneStatus = await probeSupabasePhoneAuth();
    if (phoneStatus.supabaseConfigured && !phoneStatus.phoneProviderEnabled) {
      await logAuditEvent({
        actorId: null,
        actorRole: 'visitor',
        action: 'otp_provider_disabled',
        entityType: 'auth',
        details: {
          countryCode: parsed.data.countryCode,
          smsProvider: phoneStatus.smsProvider,
        },
        ipAddress: clientIp,
      });

      return NextResponse.json(
        {
          error:
            'Phone SMS authentication is not enabled yet in the connected Supabase project Dashboard (Authentication → Providers → Phone).',
          code: 'PHONE_PROVIDER_DISABLED',
          phoneAuthStatus: phoneStatus,
        },
        { status: 503 }
      );
    }

    // Cooldown prevents rapid repeated SMS triggers per phone number
    const cooldownGuard = await checkRateLimit({
      key: `otp-cooldown:${normalizedPhone}`,
      limit: 1,
      windowSeconds: 55,
    });
    if (!cooldownGuard.allowed) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((cooldownGuard.resetAtMs - Date.now()) / 1000)
      );
      return NextResponse.json(
        {
          error: `Please wait ${retryAfterSeconds} seconds before requesting another OTP.`,
          retryAfterSeconds,
        },
        { status: 429 }
      );
    }

    const phoneWindow = await checkRateLimit({
      key: `otp-phone-window:${normalizedPhone}`,
      limit: 5,
      windowSeconds: 900,
    });
    if (!phoneWindow.allowed) {
      const retryAfterSeconds = Math.max(
        60,
        Math.ceil((phoneWindow.resetAtMs - Date.now()) / 1000)
      );
      return NextResponse.json(
        {
          error:
            'Daily/hourly OTP send limit reached for this mobile number. Please wait 15 minutes or sign in using Email & Password.',
          retryAfterSeconds,
        },
        { status: 429 }
      );
    }

    await logAuditEvent({
      actorId: null,
      actorRole: 'visitor',
      action: 'otp_send_authorized',
      entityType: 'auth',
      details: { phoneSuffix: normalizedPhone.slice(-4), intent: parsed.data.intent },
      ipAddress: clientIp,
    });

    return NextResponse.json({
      ok: true,
      normalizedPhone,
      cooldownSeconds: 60,
      smsProvider: phoneStatus.smsProvider,
    });
  } catch (err) {
    console.error('POST /api/auth/otp/guard error:', err);
    return NextResponse.json(
      { error: 'Unable to authorize OTP request right now.' },
      { status: 500 }
    );
  }
}
