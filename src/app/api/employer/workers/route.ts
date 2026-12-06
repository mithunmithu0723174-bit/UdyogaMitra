import { NextResponse } from 'next/server';
import { requireAuthenticatedRole } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { WorkerPublicSummary } from '@/types/domain';

export async function GET(request: Request) {
  try {
    const auth = await requireAuthenticatedRole(['employer', 'admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { searchParams } = new URL(request.url);
    const skillFilter = searchParams.get('skill')?.toLowerCase().trim() ?? '';
    const locationFilter = searchParams.get('location')?.toLowerCase().trim() ?? '';
    const maxWageParam = searchParams.get('maxWage');
    const maxWage = maxWageParam ? Number(maxWageParam) : null;

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ workers: [] });
    }

    const { data, error } = await supabase
      .from('worker_profiles')
      .select(
        `id, user_id, district, state, city_or_village, current_location_approx,
         preferred_work_location, experience_years, previous_experience,
         expected_daily_wage, available_days, is_available, languages_known,
         bio_ai_enhanced, profile_completion_pct, reliability_score,
         verified_completions_count, share_token,
         worker_skills(skills(name_en)),
         profiles(full_name, avatar_url)`
      )
      .order('verified_completions_count', { ascending: false })
      .limit(80);

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    const workers: WorkerPublicSummary[] = (data ?? [])
      .map((w) => {
        const prof = Array.isArray(w.profiles) ? w.profiles[0] : w.profiles;
        const skillNames = ((w.worker_skills as unknown[]) ?? [])
          .map((ws) => {
            const item = ws as { skills?: { name_en?: string } | Array<{ name_en?: string }> | null };
            return Array.isArray(item.skills) ? item.skills[0]?.name_en : item.skills?.name_en;
          })
          .filter((s): s is string => Boolean(s));

        return {
          id: w.id,
          user_id: w.user_id,
          full_name: prof?.full_name ?? 'Registered Worker',
          avatar_url: prof?.avatar_url ?? null,
          district: w.district,
          state: w.state,
          city_or_village: w.city_or_village,
          current_location_approx: w.current_location_approx,
          preferred_work_location: w.preferred_work_location,
          experience_years: Number(w.experience_years ?? 0),
          previous_experience: w.previous_experience ?? '',
          expected_daily_wage: w.expected_daily_wage,
          available_days: w.available_days ?? [],
          is_available: w.is_available,
          languages_known: w.languages_known ?? [],
          bio_ai_enhanced: w.bio_ai_enhanced,
          profile_completion_pct: w.profile_completion_pct,
          reliability_score: Number(w.reliability_score ?? 0),
          verified_completions_count: w.verified_completions_count ?? 0,
          share_token: w.share_token,
          skills: skillNames,
        };
      })
      .filter((worker) => {
        if (skillFilter) {
          const hay = `${worker.skills.join(' ')} ${worker.previous_experience}`.toLowerCase();
          if (!hay.includes(skillFilter)) return false;
        }
        if (locationFilter) {
          const locHay =
            `${worker.district} ${worker.city_or_village} ${worker.state} ${worker.current_location_approx} ${worker.preferred_work_location}`.toLowerCase();
          if (!locHay.includes(locationFilter)) return false;
        }
        if (
          maxWage != null &&
          !Number.isNaN(maxWage) &&
          worker.expected_daily_wage != null &&
          worker.expected_daily_wage > maxWage
        ) {
          return false;
        }
        return true;
      });

    return NextResponse.json({ workers });
  } catch (err) {
    console.error('GET /api/employer/workers error:', err);
    return NextResponse.json({ error: 'Failed to search workers.' }, { status: 500 });
  }
}
