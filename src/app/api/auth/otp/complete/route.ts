import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { logAuditEvent } from '@/lib/auth/session';
import { otpCompleteSchema } from '@/lib/security/validation';
import { checkRateLimit, getClientIdentifier } from '@/lib/utils/rate-limit';
import { normalizeStrictIndianMobile, sanitizeText } from '@/lib/utils/sanitize';
import { computeWorkerCompletionPercentage } from '@/lib/utils/completion';
import type { Profile, UserRole } from '@/types/domain';

export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: 'Supabase authentication is not configured yet.' },
        { status: 503 }
      );
    }

    const clientIp = getClientIdentifier(request);
    const rl = await checkRateLimit({
      key: `otp-complete:${clientIp}`,
      limit: 20,
      windowSeconds: 300,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many authentication completion requests. Please wait a moment.' },
        { status: 429 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Authentication service unavailable.' }, { status: 503 });
    }

    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser();

    if (userErr || !user) {
      return NextResponse.json(
        { error: 'Verified Supabase session is required to complete mobile sign-in.' },
        { status: 401 }
      );
    }

    const rawBody = await request.json().catch(() => ({}));
    const parsed = otpCompleteSchema.safeParse(rawBody);
    const body = parsed.success ? parsed.data : { intent: 'login' as const };

    const admin = getSupabaseAdminClient();
    const db = admin ?? supabase;

    const normalizedUserPhone = user.phone
      ? normalizeStrictIndianMobile(user.phone) ??
        (user.phone.startsWith('+') ? user.phone : `+${user.phone}`)
      : null;

    let { data: profile } = await db
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle<Profile>();

    let createdFreshProfile = false;

    if (!profile) {
      // Fallback creation strictly bounded to 'worker' or 'employer' under authenticated user ID
      const safeRole: UserRole = body.role === 'employer' ? 'employer' : 'worker';

      const { data: cfgRow } = await db
        .from('platform_settings')
        .select('value')
        .eq('key', 'platform_config')
        .maybeSingle();
      const cfg = (cfgRow?.value ?? {}) as {
        allowWorkerRegistration?: boolean;
        allowEmployerRegistration?: boolean;
      };
      if (safeRole === 'worker' && cfg.allowWorkerRegistration === false) {
        await supabase.auth.signOut();
        return NextResponse.json(
          { error: 'New worker registrations are temporarily paused by platform administrators.' },
          { status: 403 }
        );
      }
      if (safeRole === 'employer' && cfg.allowEmployerRegistration === false) {
        await supabase.auth.signOut();
        return NextResponse.json(
          { error: 'New employer registrations are temporarily paused by platform administrators.' },
          { status: 403 }
        );
      }
      const resolvedName = sanitizeText(
        body.fullName ||
          (typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : '') ||
          (safeRole === 'employer' ? body.ownerName || 'Employer Account' : 'UdyogaMitra User'),
        120
      );
      const preferredLanguage =
        body.preferredLanguage ??
        (user.user_metadata?.preferred_language === 'kn' ||
        user.user_metadata?.preferred_language === 'hi'
          ? user.user_metadata.preferred_language
          : 'en');

      const { data: insertedProfile, error: insErr } = await db
        .from('profiles')
        .insert({
          id: user.id,
          role: safeRole,
          full_name: resolvedName,
          mobile_number: normalizedUserPhone,
          email: user.email ?? null,
          preferred_language: preferredLanguage,
          is_active: true,
          is_suspended: false,
        })
        .select('*')
        .single<Profile>();

      if (insErr || !insertedProfile) {
        return NextResponse.json(
          { error: insErr?.message || 'Unable to initialize user profile.' },
          { status: 500 }
        );
      }

      profile = insertedProfile;
      createdFreshProfile = true;
    } else {
      if (profile.is_suspended || !profile.is_active) {
        await supabase.auth.signOut();
        return NextResponse.json(
          { error: 'This account is currently suspended or inactive. Contact support.' },
          { status: 403 }
        );
      }

      // Preserve existing role and profile data; only backfill empty mobile_number or freshly triggered placeholder
      const profilePatches: Record<string, unknown> = {};
      if (!profile.mobile_number && normalizedUserPhone) {
        profilePatches.mobile_number = normalizedUserPhone;
      }

      const isFreshTriggerPlaceholder =
        profile.full_name === 'UdyogaMitra User' && body.intent === 'register' && body.fullName;

      if (isFreshTriggerPlaceholder && body.fullName) {
        profilePatches.full_name = sanitizeText(body.fullName, 120);
        if (body.preferredLanguage) {
          profilePatches.preferred_language = body.preferredLanguage;
        }
      }

      if (Object.keys(profilePatches).length > 0) {
        const { data: updatedProfile } = await db
          .from('profiles')
          .update(profilePatches)
          .eq('id', user.id)
          .select('*')
          .maybeSingle<Profile>();
        if (updatedProfile) profile = updatedProfile;
      }
    }

    // Ensure sub-profile exists for worker or employer without touching existing entries/jobs/applications
    if (profile.role === 'worker') {
      const { data: existingWorker } = await db
        .from('worker_profiles')
        .select('id, district, city_or_village, expected_daily_wage')
        .eq('user_id', user.id)
        .maybeSingle();

      const workerPayload = {
        state: sanitizeText(body.state ?? 'Karnataka', 80),
        district: sanitizeText(body.district ?? '', 80),
        city_or_village: sanitizeText(body.cityOrVillage ?? '', 100),
        current_location_approx: sanitizeText(
          [body.cityOrVillage, body.district].filter(Boolean).join(', '),
          160
        ),
        expected_daily_wage: body.expectedDailyWage ?? null,
      };

      if (!existingWorker) {
        await db.from('worker_profiles').insert({
          user_id: user.id,
          ...workerPayload,
          profile_completion_pct: computeWorkerCompletionPercentage({
            profile: {
              full_name: profile.full_name,
              mobile_number: profile.mobile_number ?? normalizedUserPhone,
              avatar_url: profile.avatar_url,
            },
            worker: {
              state: workerPayload.state,
              district: workerPayload.district,
              city_or_village: workerPayload.city_or_village,
              current_location_approx: workerPayload.current_location_approx,
              expected_daily_wage: workerPayload.expected_daily_wage,
            },
            skillsCount: 0,
          }),
        });
      } else if (
        body.intent === 'register' &&
        !existingWorker.district &&
        !existingWorker.city_or_village &&
        (workerPayload.district || workerPayload.city_or_village || workerPayload.expected_daily_wage)
      ) {
        await db
          .from('worker_profiles')
          .update({
            ...workerPayload,
            profile_completion_pct: computeWorkerCompletionPercentage({
              profile: {
                full_name: profile.full_name,
                mobile_number: profile.mobile_number ?? normalizedUserPhone,
                avatar_url: profile.avatar_url,
              },
              worker: {
                state: workerPayload.state,
                district: workerPayload.district,
                city_or_village: workerPayload.city_or_village,
                current_location_approx: workerPayload.current_location_approx,
                expected_daily_wage: workerPayload.expected_daily_wage,
              },
              skillsCount: 0,
            }),
          })
          .eq('id', existingWorker.id);
      }
    } else if (profile.role === 'employer') {
      const { data: existingEmployer } = await db
        .from('employer_profiles')
        .select('id, business_address, district')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!existingEmployer) {
        await db.from('employer_profiles').insert({
          user_id: user.id,
          business_name: sanitizeText(
            body.businessName || `${profile.full_name} Enterprise`,
            160
          ),
          owner_name: sanitizeText(body.ownerName || profile.full_name, 120),
          mobile_number: profile.mobile_number ?? normalizedUserPhone ?? '',
          email: profile.email ?? user.email ?? null,
          business_category: sanitizeText(body.businessCategory || 'Construction', 80),
          business_location: sanitizeText(
            body.businessLocation || 'Bengaluru, Karnataka',
            180
          ),
          business_address: sanitizeText(
            body.businessAddress || 'Pending address update',
            300
          ),
          state: sanitizeText(body.state ?? 'Karnataka', 80),
          district: sanitizeText(body.district ?? '', 80),
        });
      } else if (
        body.intent === 'register' &&
        existingEmployer.business_address === 'Pending address update' &&
        body.businessAddress
      ) {
        await db
          .from('employer_profiles')
          .update({
            business_name: sanitizeText(body.businessName || `${profile.full_name} Enterprise`, 160),
            owner_name: sanitizeText(body.ownerName || profile.full_name, 120),
            business_category: sanitizeText(body.businessCategory || 'Construction', 80),
            business_location: sanitizeText(body.businessLocation || 'Bengaluru, Karnataka', 180),
            business_address: sanitizeText(body.businessAddress, 300),
            state: sanitizeText(body.state ?? 'Karnataka', 80),
            district: sanitizeText(body.district ?? '', 80),
          })
          .eq('id', existingEmployer.id);
      }
    }

    const redirectTo =
      profile.role === 'admin'
        ? '/admin'
        : profile.role === 'employer'
        ? '/employer'
        : '/worker';

    await logAuditEvent({
      actorId: user.id,
      actorRole: profile.role,
      action:
        createdFreshProfile || body.intent === 'register'
          ? 'otp_registration_succeeded'
          : 'otp_login_succeeded',
      entityType: 'auth',
      entityId: user.id,
      details: {
        role: profile.role,
        phoneSuffix: normalizedUserPhone ? normalizedUserPhone.slice(-4) : null,
      },
      ipAddress: clientIp,
    });

    return NextResponse.json({
      ok: true,
      role: profile.role,
      fullName: profile.full_name,
      mobileNumber: profile.mobile_number ?? normalizedUserPhone,
      redirectTo,
      isNewProfile: createdFreshProfile,
    });
  } catch (err) {
    console.error('POST /api/auth/otp/complete error:', err);
    return NextResponse.json(
      { error: 'Could not complete mobile verification. Please try again.' },
      { status: 500 }
    );
  }
}
