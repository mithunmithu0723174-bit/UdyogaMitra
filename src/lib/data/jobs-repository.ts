import 'server-only';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/env';
import { SAMPLE_PREVIEW_JOBS, SEED_CATEGORIES, SEED_SKILLS } from '@/lib/data/seed-taxonomy';
import { calculateDistanceKm, maskPhoneNumber } from '@/lib/utils/sanitize';
import type { Job, JobCategory, PlatformStats, Skill } from '@/types/domain';

export interface JobSearchFilters {
  q?: string;
  category?: string;
  location?: string;
  district?: string;
  pinCode?: string;
  minWage?: number;
  maxWage?: number;
  experience?: string;
  jobType?: string;
  emergencyOnly?: boolean;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  includeDemo?: boolean;
}

interface RawJobRow {
  id: string;
  employer_id: string;
  category_id: string | null;
  title: string;
  description: string;
  required_skills: string[] | null;
  workers_needed: number;
  workers_filled: number;
  daily_wage_min: number;
  daily_wage_max: number;
  work_location: string;
  state: string;
  district: string;
  city_or_village: string;
  pin_code: string | null;
  latitude: number | null;
  longitude: number | null;
  job_type: Job['job_type'];
  working_hours: string;
  start_date: string | null;
  duration_text: string;
  food_provided: boolean;
  accommodation_provided: boolean;
  experience_required: Job['experience_required'];
  contact_phone: string | null;
  is_emergency: boolean;
  status: Job['status'];
  is_demo: boolean;
  views_count: number;
  created_at: string;
  job_categories?: { slug: string; name_en: string } | null;
  employer_profiles?: {
    id: string;
    business_name: string;
    owner_name: string;
    business_category: string;
    business_location: string;
    verification_status: Job['employer'] extends infer E ? (E extends { verification_status: infer V } ? V : never) : never;
    verification_badge: boolean;
    total_hires: number;
  } | null;
}

function mapRawJob(row: RawJobRow, exposeContact: boolean): Job {
  return {
    id: row.id,
    employer_id: row.employer_id,
    category_id: row.category_id,
    category_slug: row.job_categories?.slug,
    category_name: row.job_categories?.name_en,
    title: row.title,
    description: row.description,
    required_skills: row.required_skills ?? [],
    workers_needed: row.workers_needed,
    workers_filled: row.workers_filled,
    daily_wage_min: row.daily_wage_min,
    daily_wage_max: row.daily_wage_max,
    work_location: row.work_location,
    state: row.state,
    district: row.district,
    city_or_village: row.city_or_village,
    pin_code: row.pin_code,
    latitude: row.latitude,
    longitude: row.longitude,
    job_type: row.job_type,
    working_hours: row.working_hours,
    start_date: row.start_date,
    duration_text: row.duration_text,
    food_provided: row.food_provided,
    accommodation_provided: row.accommodation_provided,
    experience_required: row.experience_required,
    contact_phone_masked: maskPhoneNumber(row.contact_phone),
    contact_phone: exposeContact ? row.contact_phone : null,
    is_emergency: row.is_emergency,
    status: row.status,
    is_demo: row.is_demo,
    views_count: row.views_count,
    created_at: row.created_at,
    employer: row.employer_profiles
      ? {
          id: row.employer_profiles.id,
          business_name: row.employer_profiles.business_name,
          owner_name: row.employer_profiles.owner_name,
          business_category: row.employer_profiles.business_category,
          business_location: row.employer_profiles.business_location,
          verification_status: row.employer_profiles.verification_status,
          verification_badge: row.employer_profiles.verification_badge,
          total_hires: row.employer_profiles.total_hires,
        }
      : undefined,
  };
}

export async function listCategories(): Promise<JobCategory[]> {
  if (!isSupabaseConfigured()) return SEED_CATEGORIES;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return SEED_CATEGORIES;
  const { data, error } = await supabase
    .from('job_categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  if (error || !data || data.length === 0) return SEED_CATEGORIES;
  return data as JobCategory[];
}

export async function listSkills(): Promise<Skill[]> {
  if (!isSupabaseConfigured()) return SEED_SKILLS;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return SEED_SKILLS;
  const { data, error } = await supabase
    .from('skills')
    .select('*')
    .eq('is_active', true)
    .order('name_en', { ascending: true });
  if (error || !data || data.length === 0) return SEED_SKILLS;
  return data as Skill[];
}

export async function getPublicStats(): Promise<PlatformStats> {
  if (!isSupabaseConfigured()) {
    return {
      total_workers: 0,
      total_employers: 0,
      active_jobs: 0,
      demo_jobs: SAMPLE_PREVIEW_JOBS.length,
      total_applications: 0,
      successful_matches: 0,
      isLiveDatabase: false,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      total_workers: 0,
      total_employers: 0,
      active_jobs: 0,
      demo_jobs: SAMPLE_PREVIEW_JOBS.length,
      total_applications: 0,
      successful_matches: 0,
      isLiveDatabase: false,
    };
  }

  const { data, error } = await supabase.rpc('get_public_platform_stats');
  if (error || !data) {
    return {
      total_workers: 0,
      total_employers: 0,
      active_jobs: 0,
      demo_jobs: 0,
      total_applications: 0,
      successful_matches: 0,
      isLiveDatabase: true,
    };
  }

  return {
    total_workers: Number(data.total_workers ?? 0),
    total_employers: Number(data.total_employers ?? 0),
    active_jobs: Number(data.active_jobs ?? 0),
    demo_jobs: Number(data.demo_jobs ?? 0),
    total_applications: Number(data.total_applications ?? 0),
    successful_matches: Number(data.successful_matches ?? 0),
    isLiveDatabase: true,
  };
}

function filterInMemoryJobs(jobs: Job[], filters: JobSearchFilters): Job[] {
  return jobs
    .map((job) => {
      const dist =
        filters.lat != null && filters.lng != null
          ? calculateDistanceKm(filters.lat, filters.lng, job.latitude, job.longitude)
          : null;
      return { ...job, distance_km: dist };
    })
    .filter((job) => {
      if (filters.q) {
        const q = filters.q.toLowerCase();
        const hay = `${job.title} ${job.description} ${job.required_skills.join(' ')} ${
          job.category_name ?? ''
        } ${job.work_location} ${job.district} ${job.city_or_village} ${
          job.pin_code ?? ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.category && job.category_slug !== filters.category && job.category_id !== filters.category) {
        return false;
      }
      if (filters.location) {
        const loc = filters.location.toLowerCase();
        const hay = `${job.work_location} ${job.district} ${job.city_or_village} ${job.state} ${
          job.pin_code ?? ''
        }`.toLowerCase();
        if (!hay.includes(loc)) return false;
      }
      if (filters.district && job.district.toLowerCase() !== filters.district.toLowerCase()) {
        return false;
      }
      if (filters.pinCode && job.pin_code !== filters.pinCode) {
        return false;
      }
      if (filters.minWage && job.daily_wage_max < filters.minWage) {
        return false;
      }
      if (filters.maxWage && job.daily_wage_min > filters.maxWage) {
        return false;
      }
      if (filters.experience && filters.experience !== 'any' && job.experience_required !== filters.experience) {
        return false;
      }
      if (filters.jobType && filters.jobType !== 'any' && job.job_type !== filters.jobType) {
        return false;
      }
      if (filters.emergencyOnly && !job.is_emergency) {
        return false;
      }
      if (filters.radiusKm && job.distance_km != null && job.distance_km > filters.radiusKm) {
        return false;
      }
      return true;
    });
}

function buildJobSelectFields(includeContactPhone: boolean): string {
  const baseFields = [
    'id',
    'employer_id',
    'category_id',
    'title',
    'description',
    'required_skills',
    'workers_needed',
    'workers_filled',
    'daily_wage_min',
    'daily_wage_max',
    'work_location',
    'state',
    'district',
    'city_or_village',
    'pin_code',
    'latitude',
    'longitude',
    'job_type',
    'working_hours',
    'start_date',
    'duration_text',
    'food_provided',
    'accommodation_provided',
    'experience_required',
    'is_emergency',
    'status',
    'is_demo',
    'views_count',
    'created_at',
  ];
  if (includeContactPhone) {
    baseFields.push('contact_phone');
  }
  return `${baseFields.join(', ')},
       job_categories(slug, name_en),
       employer_profiles(id, business_name, owner_name, business_category, business_location, verification_status, verification_badge, total_hires)`;
}

export async function searchJobs(
  filters: JobSearchFilters = {},
  options: { exposeContact?: boolean } = {}
): Promise<{ jobs: Job[]; source: 'supabase' | 'sample_preview' }> {
  if (!isSupabaseConfigured()) {
    return {
      jobs: filterInMemoryJobs(SAMPLE_PREVIEW_JOBS, filters),
      source: 'sample_preview',
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      jobs: filterInMemoryJobs(SAMPLE_PREVIEW_JOBS, filters),
      source: 'sample_preview',
    };
  }

  const includePhone = Boolean(options.exposeContact);
  let query = supabase
    .from('jobs')
    .select(buildJobSelectFields(includePhone))
    .eq('status', 'open')
    .order('is_emergency', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(100);

  if (filters.minWage) {
    query = query.gte('daily_wage_max', filters.minWage);
  }
  if (filters.maxWage) {
    query = query.lte('daily_wage_min', filters.maxWage);
  }
  if (filters.emergencyOnly) {
    query = query.eq('is_emergency', true);
  }
  if (filters.pinCode) {
    query = query.eq('pin_code', filters.pinCode);
  }

  const { data, error } = await query;
  if (error || !data) {
    return {
      jobs: filterInMemoryJobs(SAMPLE_PREVIEW_JOBS, filters),
      source: 'sample_preview',
    };
  }

  const rows = (data as unknown as RawJobRow[]).map((r) =>
    mapRawJob(r, Boolean(options.exposeContact))
  );

  if (rows.length === 0 && filters.includeDemo !== false) {
    return {
      jobs: filterInMemoryJobs(SAMPLE_PREVIEW_JOBS, filters),
      source: 'sample_preview',
    };
  }

  return {
    jobs: filterInMemoryJobs(rows, filters),
    source: 'supabase',
  };
}

export async function getJobById(
  id: string,
  options: { exposeContact?: boolean } = {}
): Promise<Job | null> {
  if (id.startsWith('demo-job-')) {
    return SAMPLE_PREVIEW_JOBS.find((j) => j.id === id) ?? null;
  }

  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const includePhone = Boolean(options.exposeContact);
  const { data, error } = await supabase
    .from('jobs')
    .select(buildJobSelectFields(includePhone))
    .eq('id', id)
    .maybeSingle<RawJobRow>();

  if (error || !data) return null;

  // Increment view count best-effort via admin client
  const admin = getSupabaseAdminClient();
  if (admin) {
    void admin
      .from('jobs')
      .update({ views_count: (data.views_count ?? 0) + 1 })
      .eq('id', id);
  }

  return mapRawJob(data as unknown as RawJobRow, Boolean(options.exposeContact));
}

export interface HomepageReviewItem {
  id: string;
  rating: number;
  comment: string;
  created_at: string;
}

export async function listHomepageReviews(): Promise<{
  reviews: HomepageReviewItem[];
  source: 'supabase' | 'sample_preview';
}> {
  if (!isSupabaseConfigured()) {
    return { reviews: [], source: 'sample_preview' };
  }
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return { reviews: [], source: 'sample_preview' };
    const { data, error } = await supabase
      .from('reviews')
      .select('id, rating, comment, created_at')
      .eq('is_verified_completion', true)
      .not('comment', 'is', null)
      .order('created_at', { ascending: false })
      .limit(3);

    if (error || !data || data.length === 0) {
      return { reviews: [], source: 'sample_preview' };
    }
    return {
      reviews: data.filter((r): r is HomepageReviewItem => Boolean(r.comment?.trim())),
      source: 'supabase',
    };
  } catch {
    return { reviews: [], source: 'sample_preview' };
  }
}
