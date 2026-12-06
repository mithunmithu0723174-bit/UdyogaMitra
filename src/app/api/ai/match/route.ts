import { NextResponse } from 'next/server';
import { getServerSessionContext } from '@/lib/auth/session';
import { searchJobs } from '@/lib/data/jobs-repository';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import {
  enhanceTopMatchesWithAI,
  evaluateWorkerJobMatch,
  type WorkerMatchInput,
} from '@/lib/ai/matching';
import { resolveLanguageModel } from '@/lib/ai/provider';
import { checkRateLimit, getClientIdentifier } from '@/lib/utils/rate-limit';
import type { SupportedLanguage } from '@/types/domain';

export async function POST(request: Request) {
  try {
    const clientIp = getClientIdentifier(request);
    const rl = await checkRateLimit({ key: `ai-match:${clientIp}`, limit: 40, windowSeconds: 300 });
    if (!rl.allowed) {
      return NextResponse.json({ error: 'Too many matching requests.' }, { status: 429 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      skills?: string[];
      district?: string;
      cityOrVillage?: string;
      state?: string;
      expectedDailyWage?: number;
      experienceYears?: number;
      preferredRadiusKm?: number;
      latitude?: number;
      longitude?: number;
      language?: SupportedLanguage;
    };

    const session = await getServerSessionContext();
    const language: SupportedLanguage =
      body.language ?? session.profile?.preferred_language ?? 'en';

    let workerInput: WorkerMatchInput = {
      skills: body.skills ?? [],
      district: body.district ?? null,
      cityOrVillage: body.cityOrVillage ?? null,
      state: body.state ?? null,
      expectedDailyWage: body.expectedDailyWage ?? null,
      experienceYears: body.experienceYears ?? 0,
      preferredRadiusKm: body.preferredRadiusKm ?? 20,
      latitude: body.latitude ?? null,
      longitude: body.longitude ?? null,
      isAvailable: true,
    };

    if (session.workerProfile) {
      const supabase = await createSupabaseServerClient();
      let dbSkills: string[] = [];
      if (supabase) {
        const { data: skillRows } = await supabase
          .from('worker_skills')
          .select('skills(name_en)')
          .eq('worker_id', session.workerProfile.id);
        dbSkills = (skillRows ?? [])
          .map((r: { skills?: { name_en?: string } | Array<{ name_en?: string }> | null }) =>
            Array.isArray(r.skills) ? r.skills[0]?.name_en : r.skills?.name_en
          )
          .filter((s): s is string => Boolean(s));
      }

      workerInput = {
        skills: body.skills && body.skills.length > 0 ? body.skills : dbSkills,
        district: body.district ?? session.workerProfile.district,
        cityOrVillage: body.cityOrVillage ?? session.workerProfile.city_or_village,
        state: body.state ?? session.workerProfile.state,
        latitude: body.latitude ?? session.workerProfile.latitude,
        longitude: body.longitude ?? session.workerProfile.longitude,
        preferredRadiusKm: body.preferredRadiusKm ?? session.workerProfile.preferred_radius_km,
        expectedDailyWage: body.expectedDailyWage ?? session.workerProfile.expected_daily_wage,
        experienceYears:
          body.experienceYears ?? Number(session.workerProfile.experience_years ?? 0),
        isAvailable: session.workerProfile.is_available,
        availableDays: session.workerProfile.available_days,
        previousExperience: session.workerProfile.previous_experience,
      };
    }

    const { jobs, source } = await searchJobs(
      { includeDemo: true },
      { exposeContact: session.authenticated }
    );

    const scored = jobs
      .map((job) => ({
        job,
        match: evaluateWorkerJobMatch(workerInput, job, language),
      }))
      .sort((a, b) => b.match.compatibilityScore - a.match.compatibilityScore)
      .slice(0, 12);

    const { model } = resolveLanguageModel();
    const enhanced = await enhanceTopMatchesWithAI({
      worker: workerInput,
      evaluations: scored,
      language,
      model,
    });

    // Persist computed matches for logged-in workers on live non-demo jobs
    if (session.workerProfile) {
      const admin = getSupabaseAdminClient();
      if (admin) {
        const rowsToSave = enhanced
          .filter(({ job }) => !job.is_demo)
          .slice(0, 6)
          .map(({ job, match }) => ({
            job_id: job.id,
            worker_id: session.workerProfile!.id,
            compatibility_score: match.compatibilityScore,
            score_breakdown: match.breakdown,
            explanation: match.explanation,
            missing_skills: match.missingSkills,
            engine_source: match.engineSource,
          }));
        if (rowsToSave.length > 0) {
          void admin.from('job_matches').upsert(rowsToSave, {
            onConflict: 'job_id,worker_id',
          });
        }
      }
    }

    return NextResponse.json({
      recommendations: enhanced,
      dataSource: source,
    });
  } catch (err) {
    console.error('POST /api/ai/match error:', err);
    return NextResponse.json({ error: 'Matching service error.' }, { status: 500 });
  }
}
