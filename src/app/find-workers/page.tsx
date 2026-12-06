import React, { Suspense } from 'react';
import { getServerSessionContext } from '@/lib/auth/session';
import { isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  FindWorkersClient,
  type PublicWorkerCardItem,
} from '@/components/workers/FindWorkersClient';
import { JobCardSkeleton } from '@/components/ui/Skeletons';

export const dynamic = 'force-dynamic';

const SAMPLE_PREVIEW_WORKERS: PublicWorkerCardItem[] = [
  {
    id: 'sample-worker-1',
    user_id: 'sample-user-1',
    full_name: 'Raghavendra M. (Sample Preview)',
    avatar_url: null,
    district: 'Bengaluru Urban',
    state: 'Karnataka',
    city_or_village: 'Yelahanka',
    current_location_approx: 'Yelahanka New Town area',
    preferred_work_location: 'North Bengaluru',
    experience_years: 6,
    previous_experience: 'Residential masonry, plastering, and concrete curing.',
    expected_daily_wage: 900,
    available_days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
    is_available: true,
    languages_known: ['kn', 'en'],
    bio_ai_enhanced: 'Sample profile: Experienced mason available for daily civil and renovation work.',
    profile_completion_pct: 95,
    reliability_score: 96,
    verified_completions_count: 14,
    share_token: 'sample-token-1',
    skills: ['Brick Masonry', 'Plastering', 'Concrete Mixing'],
    isDemo: true,
  },
  {
    id: 'sample-worker-2',
    user_id: 'sample-user-2',
    full_name: 'Prakash Nair (Sample Preview)',
    avatar_url: null,
    district: 'Mysuru',
    state: 'Karnataka',
    city_or_village: 'Vijayanagar',
    current_location_approx: 'Vijayanagar 2nd Stage area',
    preferred_work_location: 'Mysuru City',
    experience_years: 4,
    previous_experience: 'House wiring, inverter connection, and fan/motor servicing.',
    expected_daily_wage: 950,
    available_days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
    is_available: true,
    languages_known: ['kn', 'hi', 'en'],
    bio_ai_enhanced: 'Sample profile: Certified residential electrician comfortable with wiring and switchboards.',
    profile_completion_pct: 90,
    reliability_score: 94,
    verified_completions_count: 9,
    share_token: 'sample-token-2',
    skills: ['House Wiring', 'Pipe Fitting'],
    isDemo: true,
  },
  {
    id: 'sample-worker-3',
    user_id: 'sample-user-3',
    full_name: 'Shanthi Kumari (Sample Preview)',
    avatar_url: null,
    district: 'Bengaluru Urban',
    state: 'Karnataka',
    city_or_village: 'Peenya',
    current_location_approx: 'Peenya Industrial Estate area',
    preferred_work_location: 'Peenya / Yeshwanthpur',
    experience_years: 3,
    previous_experience: 'Warehouse carton packing, sorting, and commercial deep cleaning.',
    expected_daily_wage: 700,
    available_days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
    is_available: true,
    languages_known: ['kn', 'hi'],
    bio_ai_enhanced: 'Sample profile: Punctual packing and facility cleaning specialist for factory and store teams.',
    profile_completion_pct: 88,
    reliability_score: 92,
    verified_completions_count: 11,
    share_token: 'sample-token-3',
    skills: ['Warehouse Packing', 'Deep Cleaning'],
    isDemo: true,
  },
];

async function FindWorkersContent() {
  const session = await getServerSessionContext();
  const canViewLiveWorkers =
    Boolean(isSupabaseConfigured()) &&
    session.authenticated &&
    (session.profile?.role === 'employer' || session.profile?.role === 'admin');

  if (!canViewLiveWorkers) {
    return (
      <FindWorkersClient
        workers={SAMPLE_PREVIEW_WORKERS}
        dataSource="sample_preview"
        canViewLiveWorkers={false}
      />
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return (
      <FindWorkersClient
        workers={SAMPLE_PREVIEW_WORKERS}
        dataSource="sample_preview"
        canViewLiveWorkers={false}
      />
    );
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
    .limit(60);

  if (error || !data || data.length === 0) {
    return (
      <FindWorkersClient
        workers={SAMPLE_PREVIEW_WORKERS}
        dataSource="sample_preview"
        canViewLiveWorkers={true}
      />
    );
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

  return (
    <FindWorkersClient
      workers={workers}
      dataSource="supabase"
      canViewLiveWorkers={true}
    />
  );
}

export default function FindWorkersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <JobCardSkeleton key={i} />
            ))}
          </div>
        </div>
      }
    >
      <FindWorkersContent />
    </Suspense>
  );
}
