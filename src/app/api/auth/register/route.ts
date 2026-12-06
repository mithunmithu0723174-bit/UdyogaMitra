import { NextResponse } from 'next/server';
import { registerSchema } from '@/lib/security/validation';
import { checkRateLimit, getClientIdentifier } from '@/lib/utils/rate-limit';
import { normalizeIndianMobile, sanitizeText } from '@/lib/utils/sanitize';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/env';
import { logAuditEvent } from '@/lib/auth/session';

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

    // If user didn't supply an email, synthesize a deterministic mobile login alias
    // so mobile-only daily-wage workers can register & sign in reliably even before SMS OTP is connected.
    const cleanEmail =
      data.email && data.email.trim().length > 0
        ? data.email.trim().toLowerCase()
        : `${normalizedPhone.replace('+', '')}@mobile.udyogamitra.in`;

    const admin = getSupabaseAdminClient();
    if (!admin) {
      return NextResponse.json(
        {
          error:
            'SUPABASE_SERVICE_ROLE_KEY is required on the server to complete registration.',
        },
        { status: 503 }
      );
    }

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email: cleanEmail,
      password: data.password,
      email_confirm: !data.email,
      user_metadata: {
        role: data.role,
        full_name: sanitizeText(data.fullName, 120),
        mobile_number: normalizedPhone,
        preferred_language: data.preferredLanguage,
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
      },
    });

    if (createError || !created.user) {
      return NextResponse.json(
        { error: createError?.message ?? 'Unable to create account.' },
        { status: 400 }
      );
    }

    const userId = created.user.id;

    // Enrich worker or employer specific initial details
    if (data.role === 'worker') {
      await admin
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
      await admin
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
        requiresEmailConfirmation: Boolean(data.email),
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
