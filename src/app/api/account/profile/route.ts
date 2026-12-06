import { NextResponse } from 'next/server';
import { requireAuthenticatedRole, logAuditEvent } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  employerProfileUpdateSchema,
  workerProfileUpdateSchema,
} from '@/lib/security/validation';
import {
  maskUpiId,
  normalizeIndianMobile,
  sanitizeText,
} from '@/lib/utils/sanitize';
import { computeWorkerCompletionPercentage } from '@/lib/utils/completion';
import { getClientIdentifier } from '@/lib/utils/rate-limit';

export async function GET() {
  try {
    const auth = await requireAuthenticatedRole(['worker', 'employer', 'admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    let workerSkills: Array<{ skill_id: string }> = [];
    let privateDetails: Record<string, unknown> | null = null;

    if (session.workerProfile) {
      const [{ data: skillsData }, { data: priv }] = await Promise.all([
        supabase
          .from('worker_skills')
          .select('skill_id, skills(id, slug, name_en, name_kn, name_hi)')
          .eq('worker_id', session.workerProfile.id),
        supabase
          .from('worker_private_details')
          .select('payment_method, upi_id_masked, bank_account_last4, ifsc_code')
          .eq('worker_id', session.workerProfile.id)
          .maybeSingle(),
      ]);
      workerSkills = (skillsData as Array<{ skill_id: string }>) ?? [];
      privateDetails = priv ?? null;
    }

    return NextResponse.json({
      profile: session.profile,
      workerProfile: session.workerProfile,
      employerProfile: session.employerProfile,
      workerSkills,
      privateDetails,
      isAdmin: session.isAdmin,
    });
  } catch (err) {
    console.error('Get profile error:', err);
    return NextResponse.json({ error: 'Failed to load profile.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAuthenticatedRole(['worker', 'employer', 'admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    const body = await request.json();

    if (session.profile?.role === 'worker' && session.workerProfile) {
      const parsed = workerProfileUpdateSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: 'Invalid worker profile data.', details: parsed.error.flatten() },
          { status: 400 }
        );
      }

      const d = parsed.data;
      const phone = d.mobileNumber ? normalizeIndianMobile(d.mobileNumber) : undefined;
      if (d.mobileNumber && !phone) {
        return NextResponse.json({ error: 'Invalid mobile number format.' }, { status: 400 });
      }

      const profileUpdates: Record<string, unknown> = {};
      if (d.fullName) profileUpdates.full_name = sanitizeText(d.fullName, 120);
      if (phone) profileUpdates.mobile_number = phone;
      if (d.preferredLanguage) profileUpdates.preferred_language = d.preferredLanguage;

      if (Object.keys(profileUpdates).length > 0) {
        await supabase.from('profiles').update(profileUpdates).eq('id', session.userId!);
      }

      if (d.skillIds) {
        await supabase
          .from('worker_skills')
          .delete()
          .eq('worker_id', session.workerProfile.id);
        if (d.skillIds.length > 0) {
          await supabase.from('worker_skills').insert(
            d.skillIds.map((skillId) => ({
              worker_id: session.workerProfile!.id,
              skill_id: skillId,
              proficiency_level: 'intermediate',
            }))
          );
        }
      }

      const { count: skillCount } = await supabase
        .from('worker_skills')
        .select('*', { count: 'exact', head: true })
        .eq('worker_id', session.workerProfile.id);

      const mergedWorker = {
        ...session.workerProfile,
        age: d.age !== undefined ? d.age : session.workerProfile.age,
        gender: d.gender !== undefined ? d.gender : session.workerProfile.gender,
        state: d.state !== undefined ? sanitizeText(d.state, 80) : session.workerProfile.state,
        district:
          d.district !== undefined ? sanitizeText(d.district, 80) : session.workerProfile.district,
        city_or_village:
          d.cityOrVillage !== undefined
            ? sanitizeText(d.cityOrVillage, 100)
            : session.workerProfile.city_or_village,
        current_location_approx:
          d.currentLocationApprox !== undefined
            ? sanitizeText(d.currentLocationApprox, 160)
            : session.workerProfile.current_location_approx,
        preferred_work_location:
          d.preferredWorkLocation !== undefined
            ? sanitizeText(d.preferredWorkLocation, 160)
            : session.workerProfile.preferred_work_location,
        latitude: d.latitude !== undefined ? d.latitude : session.workerProfile.latitude,
        longitude: d.longitude !== undefined ? d.longitude : session.workerProfile.longitude,
        preferred_radius_km: d.preferredRadiusKm ?? session.workerProfile.preferred_radius_km,
        experience_years: d.experienceYears ?? session.workerProfile.experience_years,
        previous_experience:
          d.previousExperience !== undefined
            ? sanitizeText(d.previousExperience, 1500)
            : session.workerProfile.previous_experience,
        expected_daily_wage:
          d.expectedDailyWage !== undefined
            ? d.expectedDailyWage
            : session.workerProfile.expected_daily_wage,
        preferred_job_category_id:
          d.preferredJobCategoryId !== undefined
            ? d.preferredJobCategoryId
            : session.workerProfile.preferred_job_category_id,
        available_days: d.availableDays ?? session.workerProfile.available_days,
        is_available: d.isAvailable ?? session.workerProfile.is_available,
        languages_known: d.languagesKnown ?? session.workerProfile.languages_known,
        bio_ai_enhanced:
          d.bioAiEnhanced !== undefined
            ? d.bioAiEnhanced
              ? sanitizeText(d.bioAiEnhanced, 1500)
              : null
            : session.workerProfile.bio_ai_enhanced,
      };

      const completionPct = computeWorkerCompletionPercentage({
        profile: { ...session.profile, ...profileUpdates },
        worker: mergedWorker,
        skillsCount: skillCount ?? 0,
      });

      const { error: updateErr } = await supabase
        .from('worker_profiles')
        .update({
          age: mergedWorker.age,
          gender: mergedWorker.gender,
          state: mergedWorker.state,
          district: mergedWorker.district,
          city_or_village: mergedWorker.city_or_village,
          current_location_approx: mergedWorker.current_location_approx,
          preferred_work_location: mergedWorker.preferred_work_location,
          latitude: mergedWorker.latitude,
          longitude: mergedWorker.longitude,
          preferred_radius_km: mergedWorker.preferred_radius_km,
          experience_years: mergedWorker.experience_years,
          previous_experience: mergedWorker.previous_experience,
          expected_daily_wage: mergedWorker.expected_daily_wage,
          preferred_job_category_id: mergedWorker.preferred_job_category_id,
          available_days: mergedWorker.available_days,
          is_available: mergedWorker.is_available,
          languages_known: mergedWorker.languages_known,
          bio_ai_enhanced: mergedWorker.bio_ai_enhanced,
          profile_completion_pct: completionPct,
        })
        .eq('id', session.workerProfile.id);

      if (updateErr) {
        return NextResponse.json({ error: updateErr.message }, { status: 400 });
      }

      if (d.paymentMethod || d.upiId || d.bankAccountLast4 || d.ifscCode) {
        await supabase.from('worker_private_details').upsert({
          worker_id: session.workerProfile.id,
          payment_method: d.paymentMethod ?? 'cash',
          upi_id_masked: d.upiId ? maskUpiId(d.upiId) : null,
          bank_account_last4: d.bankAccountLast4 || null,
          ifsc_code: d.ifscCode ? sanitizeText(d.ifscCode.toUpperCase(), 15) : null,
        });
      }

      return NextResponse.json({ ok: true, profileCompletionPct: completionPct });
    }

    if (session.profile?.role === 'employer' && session.employerProfile) {
      const parsed = employerProfileUpdateSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: 'Invalid employer profile data.', details: parsed.error.flatten() },
          { status: 400 }
        );
      }

      const d = parsed.data;
      const phone = normalizeIndianMobile(d.mobileNumber);
      if (!phone) {
        return NextResponse.json({ error: 'Invalid mobile number format.' }, { status: 400 });
      }

      if (d.fullName || d.preferredLanguage) {
        await supabase
          .from('profiles')
          .update({
            ...(d.fullName ? { full_name: sanitizeText(d.fullName, 120) } : {}),
            ...(d.preferredLanguage ? { preferred_language: d.preferredLanguage } : {}),
          })
          .eq('id', session.userId!);
      }

      const { error: empErr } = await supabase
        .from('employer_profiles')
        .update({
          business_name: sanitizeText(d.businessName, 160),
          owner_name: sanitizeText(d.ownerName, 120),
          mobile_number: phone,
          email: d.email || null,
          business_category: sanitizeText(d.businessCategory, 80),
          business_location: sanitizeText(d.businessLocation, 180),
          business_address: sanitizeText(d.businessAddress, 300),
          state: sanitizeText(d.state ?? '', 80),
          district: sanitizeText(d.district ?? '', 80),
          latitude: d.latitude ?? null,
          longitude: d.longitude ?? null,
        })
        .eq('id', session.employerProfile.id);

      if (empErr) {
        return NextResponse.json({ error: empErr.message }, { status: 400 });
      }

      await logAuditEvent({
        actorId: session.userId,
        actorRole: session.profile.role,
        action: 'employer_profile_updated',
        entityType: 'employer_profiles',
        entityId: session.employerProfile.id,
        ipAddress: getClientIdentifier(request),
      });

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'No editable profile found.' }, { status: 400 });
  } catch (err) {
    console.error('Update profile error:', err);
    return NextResponse.json({ error: 'Failed to update profile.' }, { status: 500 });
  }
}
