import { NextResponse } from 'next/server';
import { requireAuthenticatedRole, logAuditEvent } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { applicationCreateSchema } from '@/lib/security/validation';
import { evaluateWorkerJobMatch } from '@/lib/ai/matching';
import { createNotification } from '@/lib/notifications/dispatch';
import { sanitizeText } from '@/lib/utils/sanitize';
import { checkRateLimit, getClientIdentifier } from '@/lib/utils/rate-limit';
import type { Job } from '@/types/domain';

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

    if (session.profile?.role === 'worker' && session.workerProfile) {
      const { data, error } = await supabase
        .from('job_applications')
        .select(
          `*,
           jobs(id, title, work_location, district, daily_wage_min, daily_wage_max, status, job_type, duration_text, employer_profiles(id, business_name, verification_badge))`
        )
        .eq('worker_id', session.workerProfile.id)
        .order('applied_at', { ascending: false });

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ applications: data ?? [] });
    }

    if (session.profile?.role === 'employer' && session.employerProfile) {
      const { data: myJobs } = await supabase
        .from('jobs')
        .select('id')
        .eq('employer_id', session.employerProfile.id);

      const jobIds = (myJobs ?? []).map((j) => j.id);
      if (jobIds.length === 0) {
        return NextResponse.json({ applications: [] });
      }

      const { data, error } = await supabase
        .from('job_applications')
        .select(
          `*,
           jobs(id, title, daily_wage_min, daily_wage_max, work_location),
           worker_profiles(id, user_id, district, city_or_village, current_location_approx, experience_years, expected_daily_wage, reliability_score, verified_completions_count, share_token, profiles(full_name, avatar_url))`
        )
        .in('job_id', jobIds)
        .order('applied_at', { ascending: false });

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ applications: data ?? [] });
    }

    const { data, error } = await supabase
      .from('job_applications')
      .select('*, jobs(id, title), worker_profiles(id, district)')
      .order('applied_at', { ascending: false })
      .limit(100);

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ applications: data ?? [] });
  } catch (err) {
    console.error('GET /api/applications error:', err);
    return NextResponse.json({ error: 'Failed to load applications.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuthenticatedRole(['worker']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    if (!session.workerProfile) {
      return NextResponse.json({ error: 'Worker profile missing.' }, { status: 400 });
    }

    const rl = await checkRateLimit({
      key: `apply:${session.userId}`,
      limit: 30,
      windowSeconds: 3600,
    });
    if (!rl.allowed) {
      return NextResponse.json({ error: 'Application limit exceeded. Please wait.' }, { status: 429 });
    }

    const body = await request.json();
    const parsed = applicationCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid application payload.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    // Prevent duplicate applications
    const { data: duplicate } = await supabase
      .from('job_applications')
      .select('id, status')
      .eq('job_id', parsed.data.jobId)
      .eq('worker_id', session.workerProfile.id)
      .maybeSingle();

    if (duplicate) {
      return NextResponse.json(
        { error: `You have already applied to this job (status: ${duplicate.status}).` },
        { status: 409 }
      );
    }

    const { data: jobRow } = await supabase
      .from('jobs')
      .select('*, employer_profiles(user_id, business_name, mobile_number)')
      .eq('id', parsed.data.jobId)
      .eq('status', 'open')
      .maybeSingle();

    if (!jobRow) {
      return NextResponse.json({ error: 'Job is no longer open.' }, { status: 404 });
    }

    const { data: skillRows } = await supabase
      .from('worker_skills')
      .select('skills(name_en)')
      .eq('worker_id', session.workerProfile.id);

    const workerSkills = (skillRows ?? [])
      .map((r: { skills?: { name_en?: string } | Array<{ name_en?: string }> | null }) =>
        Array.isArray(r.skills) ? r.skills[0]?.name_en : r.skills?.name_en
      )
      .filter((s): s is string => Boolean(s));

    const evaluation = evaluateWorkerJobMatch(
      {
        skills: workerSkills,
        district: session.workerProfile.district,
        cityOrVillage: session.workerProfile.city_or_village,
        state: session.workerProfile.state,
        latitude: session.workerProfile.latitude,
        longitude: session.workerProfile.longitude,
        preferredRadiusKm: session.workerProfile.preferred_radius_km,
        expectedDailyWage: session.workerProfile.expected_daily_wage,
        experienceYears: Number(session.workerProfile.experience_years ?? 0),
        isAvailable: session.workerProfile.is_available,
        previousExperience: session.workerProfile.previous_experience,
      },
      jobRow as unknown as Job,
      session.profile?.preferred_language ?? 'en'
    );

    const { data: created, error } = await supabase
      .from('job_applications')
      .insert({
        job_id: parsed.data.jobId,
        worker_id: session.workerProfile.id,
        status: 'applied',
        cover_note: parsed.data.coverNote ? sanitizeText(parsed.data.coverNote, 800) : null,
        proposed_daily_wage: parsed.data.proposedDailyWage ?? null,
        compatibility_score: evaluation.compatibilityScore,
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const empProfile = Array.isArray(jobRow.employer_profiles)
      ? jobRow.employer_profiles[0]
      : jobRow.employer_profiles;

    if (empProfile?.user_id) {
      await createNotification({
        userId: empProfile.user_id,
        type: 'new_application',
        title: `New Application: ${jobRow.title}`,
        message: `${session.profile?.full_name ?? 'A worker'} applied (${evaluation.compatibilityScore}% match).`,
        linkUrl: '/employer',
        metadata: { applicationId: created.id, jobId: jobRow.id },
      });
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: 'worker',
      action: 'application_submitted',
      entityType: 'job_applications',
      entityId: created.id,
      details: { jobId: jobRow.id, compatibilityScore: evaluation.compatibilityScore },
      ipAddress: getClientIdentifier(request),
    });

    return NextResponse.json({ application: created, evaluation }, { status: 201 });
  } catch (err) {
    console.error('POST /api/applications error:', err);
    return NextResponse.json({ error: 'Failed to submit application.' }, { status: 500 });
  }
}
