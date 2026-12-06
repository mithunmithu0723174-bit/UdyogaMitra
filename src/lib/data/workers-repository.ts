import 'server-only';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { SAMPLE_PREVIEW_WORKERS } from '@/lib/data/seed-taxonomy';
import { isSupabaseConfigured } from '@/lib/env';
import type { WorkerPublicSummary } from '@/types/domain';

export interface PublicWorkerCardItem extends WorkerPublicSummary {
  isDemo?: boolean;
}

export async function listPublicWorkers(
  canViewLiveWorkers: boolean,
  limit = 60
): Promise<{
  workers: PublicWorkerCardItem[];
  source: 'supabase' | 'sample_preview';
}> {
  if (!isSupabaseConfigured() || !canViewLiveWorkers) {
    return {
      workers: SAMPLE_PREVIEW_WORKERS,
      source: 'sample_preview',
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      workers: SAMPLE_PREVIEW_WORKERS,
      source: 'sample_preview',
    };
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
    .limit(limit);

  if (error || !data || data.length === 0) {
    return {
      workers: SAMPLE_PREVIEW_WORKERS,
      source: 'sample_preview',
    };
  }

  const workers: PublicWorkerCardItem[] = data.map((w) => {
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
  });

  return {
    workers,
    source: 'supabase',
  };
}
