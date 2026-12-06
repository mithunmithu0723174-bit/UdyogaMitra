export type UserRole = 'worker' | 'employer' | 'admin';

export type SupportedLanguage = 'en' | 'kn' | 'hi';

export type ApplicationStatus =
  | 'applied'
  | 'viewed'
  | 'shortlisted'
  | 'accepted'
  | 'rejected'
  | 'withdrawn'
  | 'completed';

export type JobType =
  | 'daily_wage'
  | 'short_term'
  | 'contract'
  | 'seasonal'
  | 'full_time_local';

export type ExperienceRequirement =
  | 'none'
  | '1_plus_years'
  | '3_plus_years'
  | '5_plus_years';

export type JobStatus =
  | 'open'
  | 'pending_review'
  | 'rejected'
  | 'filled'
  | 'paused'
  | 'closed'
  | 'removed';

export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  mobile_number: string | null;
  email: string | null;
  avatar_url: string | null;
  preferred_language: SupportedLanguage;
  is_active: boolean;
  is_suspended: boolean;
  suspension_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobCategory {
  id: string;
  slug: string;
  name_en: string;
  name_kn: string;
  name_hi: string;
  icon_name: string;
  description: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface Skill {
  id: string;
  slug: string;
  name_en: string;
  name_kn: string;
  name_hi: string;
  category_id: string | null;
}

export interface WorkerProfile {
  id: string;
  user_id: string;
  age: number | null;
  gender: 'male' | 'female' | 'other' | 'prefer_not_to_say' | null;
  state: string;
  district: string;
  city_or_village: string;
  current_location_approx: string;
  preferred_work_location: string;
  latitude: number | null;
  longitude: number | null;
  preferred_radius_km: number;
  experience_years: number;
  previous_experience: string;
  expected_daily_wage: number | null;
  preferred_job_category_id: string | null;
  available_days: string[];
  is_available: boolean;
  languages_known: string[];
  bio_ai_enhanced: string | null;
  profile_completion_pct: number;
  reliability_score: number;
  verified_completions_count: number;
  is_verified?: boolean;
  verification_notes?: string | null;
  verified_at?: string | null;
  share_token: string;
  created_at: string;
  updated_at: string;
}

export interface WorkerPrivateDetails {
  worker_id: string;
  payment_method: 'cash' | 'upi' | 'bank_transfer';
  upi_id_masked: string | null;
  bank_account_last4: string | null;
  ifsc_code: string | null;
}

export interface EmployerProfile {
  id: string;
  user_id: string;
  business_name: string;
  owner_name: string;
  mobile_number: string;
  email: string | null;
  business_category: string;
  business_location: string;
  business_address: string;
  state: string;
  district: string;
  latitude: number | null;
  longitude: number | null;
  verification_status: VerificationStatus;
  verification_badge: boolean;
  total_hires: number;
  created_at: string;
  updated_at: string;
}

export interface Job {
  id: string;
  employer_id: string;
  category_id: string | null;
  category_slug?: string;
  category_name?: string;
  title: string;
  description: string;
  required_skills: string[];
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
  job_type: JobType;
  working_hours: string;
  start_date: string | null;
  duration_text: string;
  food_provided: boolean;
  accommodation_provided: boolean;
  experience_required: ExperienceRequirement;
  contact_phone_masked?: string | null;
  contact_phone?: string | null;
  is_emergency: boolean;
  status: JobStatus;
  moderation_notes?: string | null;
  moderated_at?: string | null;
  is_demo: boolean;
  views_count: number;
  created_at: string;
  employer?: {
    id: string;
    business_name: string;
    owner_name: string;
    business_category: string;
    business_location: string;
    verification_status: VerificationStatus;
    verification_badge: boolean;
    total_hires: number;
  };
  distance_km?: number | null;
  match?: MatchEvaluation | null;
}

export interface MatchBreakdown {
  skillsScore: number;
  locationScore: number;
  wageScore: number;
  availabilityScore: number;
}

export interface MatchEvaluation {
  compatibilityScore: number;
  breakdown: MatchBreakdown;
  matchedSkills: string[];
  missingSkills: string[];
  explanation: string;
  engineSource: 'hybrid_ai' | 'rule_based';
  wageComparison: 'above_market' | 'fair' | 'below_market';
}

export interface JobApplication {
  id: string;
  job_id: string;
  worker_id: string;
  status: ApplicationStatus;
  cover_note: string | null;
  proposed_daily_wage: number | null;
  compatibility_score: number | null;
  employer_notes: string | null;
  applied_at: string;
  updated_at: string;
  job?: Job;
  worker?: WorkerPublicSummary;
}

export interface WorkerPublicSummary {
  id: string;
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  district: string;
  state: string;
  city_or_village: string;
  current_location_approx: string;
  preferred_work_location: string;
  experience_years: number;
  previous_experience: string;
  expected_daily_wage: number | null;
  available_days: string[];
  is_available: boolean;
  languages_known: string[];
  bio_ai_enhanced: string | null;
  profile_completion_pct: number;
  reliability_score: number;
  verified_completions_count: number;
  is_verified?: boolean;
  verification_notes?: string | null;
  verified_at?: string | null;
  share_token: string;
  skills: string[];
  contact_phone_if_consented?: string | null;
}

export interface WorkHistoryItem {
  id: string;
  job_id: string | null;
  application_id: string | null;
  worker_id: string;
  employer_id: string;
  job_title: string;
  start_date: string;
  end_date: string | null;
  agreed_daily_wage: number;
  days_worked: number;
  total_earned: number;
  worker_confirmed: boolean;
  employer_confirmed: boolean;
  status: 'in_progress' | 'pending_confirmation' | 'completed' | 'disputed';
  completed_at: string | null;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  link_url: string | null;
  metadata: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}

export interface PlatformStats {
  total_workers: number;
  total_employers: number;
  active_jobs: number;
  demo_jobs: number;
  total_applications: number;
  successful_matches: number;
  isLiveDatabase: boolean;
}
