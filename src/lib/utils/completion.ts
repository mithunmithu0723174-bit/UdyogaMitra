import type { Profile, WorkerProfile } from '@/types/domain';

export function computeWorkerCompletionPercentage(params: {
  profile: Partial<Profile>;
  worker: Partial<WorkerProfile>;
  skillsCount: number;
}): number {
  const { profile, worker, skillsCount } = params;
  const checks: Array<{ ok: boolean; weight: number }> = [
    { ok: Boolean(profile.full_name && profile.full_name.trim().length >= 2), weight: 10 },
    { ok: Boolean(profile.mobile_number && profile.mobile_number.trim().length >= 10), weight: 10 },
    { ok: Boolean(profile.avatar_url), weight: 8 },
    { ok: Boolean(worker.age && worker.age >= 18), weight: 6 },
    { ok: Boolean(worker.state && worker.district && worker.city_or_village), weight: 14 },
    { ok: Boolean(worker.current_location_approx && worker.preferred_work_location), weight: 10 },
    { ok: skillsCount > 0, weight: 14 },
    { ok: Boolean(worker.previous_experience && worker.previous_experience.trim().length >= 5), weight: 8 },
    { ok: Boolean(worker.expected_daily_wage && worker.expected_daily_wage > 0), weight: 8 },
    { ok: Boolean(worker.preferred_job_category_id), weight: 6 },
    { ok: Boolean(worker.available_days && worker.available_days.length > 0), weight: 3 },
    { ok: Boolean(worker.languages_known && worker.languages_known.length > 0), weight: 3 },
  ];

  const total = checks.reduce((acc, c) => acc + (c.ok ? c.weight : 0), 0);
  return Math.min(100, Math.max(0, total));
}

export const REGIONAL_WAGE_BENCHMARKS: Record<string, number> = {
  construction: 700,
  masonry: 950,
  painting: 850,
  plumbing: 900,
  'electrical-work': 950,
  agriculture: 550,
  cleaning: 550,
  driving: 850,
  delivery: 700,
  security: 650,
  housekeeping: 550,
  gardening: 600,
  'factory-work': 650,
  'restaurant-work': 600,
  'loading-unloading': 750,
  carpenter: 950,
  welding: 950,
  mechanic: 850,
  'general-labour': 600,
  'other-skilled-unskilled': 650,
};

export function compareWageWithMarket(
  wageMin: number,
  wageMax: number,
  categorySlug?: string
): {
  status: 'above_market' | 'fair' | 'below_market';
  benchmark: number;
  midpoint: number;
} {
  const benchmark = REGIONAL_WAGE_BENCHMARKS[categorySlug ?? 'general-labour'] ?? 650;
  const midpoint = Math.round((wageMin + wageMax) / 2);
  if (midpoint >= benchmark * 1.12) {
    return { status: 'above_market', benchmark, midpoint };
  }
  if (midpoint >= benchmark * 0.88) {
    return { status: 'fair', benchmark, midpoint };
  }
  return { status: 'below_market', benchmark, midpoint };
}
