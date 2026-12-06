-- =============================================================================
-- UdyogaMitra - Initial PostgreSQL Schema Migration (001_initial_schema.sql)
-- Tagline: "Connecting Skills. Creating Opportunities."
-- Compatible with Supabase PostgreSQL 15+
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- -----------------------------------------------------------------------------
-- 1. Helper Trigger Function for updated_at
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 2. profiles (extends auth.users)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'worker' CHECK (role IN ('worker', 'employer', 'admin')),
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  mobile_number text,
  email text,
  avatar_url text,
  preferred_language text NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'kn', 'hi')),
  is_active boolean NOT NULL DEFAULT true,
  is_suspended boolean NOT NULL DEFAULT false,
  suspension_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_mobile ON public.profiles(mobile_number) WHERE mobile_number IS NOT NULL;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. admin_roles
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_level text NOT NULL DEFAULT 'admin' CHECK (role_level IN ('moderator', 'admin', 'super_admin')),
  permissions text[] NOT NULL DEFAULT ARRAY['manage_users', 'verify_employers', 'moderate_jobs', 'view_audit_logs', 'manage_taxonomy'],
  granted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 4. job_categories (All 20 required categories + admin extensible)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.job_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name_en text NOT NULL,
  name_kn text NOT NULL,
  name_hi text NOT NULL,
  icon_name text NOT NULL DEFAULT 'Briefcase',
  description text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 100,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 5. skills
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name_en text NOT NULL,
  name_kn text NOT NULL,
  name_hi text NOT NULL,
  category_id uuid REFERENCES public.job_categories(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_skills_category ON public.skills(category_id);

-- -----------------------------------------------------------------------------
-- 6. worker_profiles & worker_private_details
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.worker_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  age integer CHECK (age IS NULL OR (age >= 18 AND age <= 85)),
  gender text CHECK (gender IS NULL OR gender IN ('male', 'female', 'other', 'prefer_not_to_say')),
  state text NOT NULL DEFAULT '',
  district text NOT NULL DEFAULT '',
  city_or_village text NOT NULL DEFAULT '',
  current_location_approx text NOT NULL DEFAULT '',
  preferred_work_location text NOT NULL DEFAULT '',
  latitude double precision,
  longitude double precision,
  preferred_radius_km integer NOT NULL DEFAULT 15 CHECK (preferred_radius_km BETWEEN 1 AND 150),
  experience_years numeric(4,1) NOT NULL DEFAULT 0 CHECK (experience_years >= 0 AND experience_years <= 65),
  previous_experience text NOT NULL DEFAULT '',
  expected_daily_wage integer CHECK (expected_daily_wage IS NULL OR expected_daily_wage >= 0),
  preferred_job_category_id uuid REFERENCES public.job_categories(id) ON DELETE SET NULL,
  available_days text[] NOT NULL DEFAULT ARRAY['mon','tue','wed','thu','fri','sat'],
  is_available boolean NOT NULL DEFAULT true,
  languages_known text[] NOT NULL DEFAULT ARRAY['kn','en'],
  bio_ai_enhanced text,
  profile_completion_pct integer NOT NULL DEFAULT 0 CHECK (profile_completion_pct BETWEEN 0 AND 100),
  reliability_score numeric(3,2) NOT NULL DEFAULT 0 CHECK (reliability_score >= 0 AND reliability_score <= 5),
  verified_completions_count integer NOT NULL DEFAULT 0 CHECK (verified_completions_count >= 0),
  share_token text UNIQUE DEFAULT encode(gen_random_bytes(10), 'hex'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_worker_profiles_district ON public.worker_profiles(district);
CREATE INDEX IF NOT EXISTS idx_worker_profiles_available ON public.worker_profiles(is_available);
CREATE INDEX IF NOT EXISTS idx_worker_profiles_category ON public.worker_profiles(preferred_job_category_id);
CREATE INDEX IF NOT EXISTS idx_worker_profiles_wage ON public.worker_profiles(expected_daily_wage);

DROP TRIGGER IF EXISTS trg_worker_profiles_updated_at ON public.worker_profiles;
CREATE TRIGGER trg_worker_profiles_updated_at
  BEFORE UPDATE ON public.worker_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Private payment/bank preferences isolated from public/employer views
CREATE TABLE IF NOT EXISTS public.worker_private_details (
  worker_id uuid PRIMARY KEY REFERENCES public.worker_profiles(id) ON DELETE CASCADE,
  payment_method text NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'upi', 'bank_transfer')),
  upi_id_masked text,
  bank_account_last4 text CHECK (bank_account_last4 IS NULL OR bank_account_last4 ~ '^[0-9]{4}$'),
  ifsc_code text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_worker_private_updated_at ON public.worker_private_details;
CREATE TRIGGER trg_worker_private_updated_at
  BEFORE UPDATE ON public.worker_private_details
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 7. worker_skills
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.worker_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id uuid NOT NULL REFERENCES public.worker_profiles(id) ON DELETE CASCADE,
  skill_id uuid NOT NULL REFERENCES public.skills(id) ON DELETE CASCADE,
  proficiency_level text NOT NULL DEFAULT 'intermediate' CHECK (proficiency_level IN ('beginner', 'intermediate', 'experienced')),
  years_experience numeric(4,1) NOT NULL DEFAULT 0 CHECK (years_experience >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (worker_id, skill_id)
);

CREATE INDEX IF NOT EXISTS idx_worker_skills_worker ON public.worker_skills(worker_id);
CREATE INDEX IF NOT EXISTS idx_worker_skills_skill ON public.worker_skills(skill_id);

-- -----------------------------------------------------------------------------
-- 8. employer_profiles
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.employer_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  business_name text NOT NULL CHECK (char_length(trim(business_name)) >= 2),
  owner_name text NOT NULL CHECK (char_length(trim(owner_name)) >= 2),
  mobile_number text NOT NULL,
  email text,
  business_category text NOT NULL,
  business_location text NOT NULL,
  business_address text NOT NULL,
  state text NOT NULL DEFAULT '',
  district text NOT NULL DEFAULT '',
  latitude double precision,
  longitude double precision,
  verification_status text NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending', 'verified', 'rejected')),
  verification_badge boolean NOT NULL DEFAULT false,
  total_hires integer NOT NULL DEFAULT 0 CHECK (total_hires >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_employer_profiles_district ON public.employer_profiles(district);
CREATE INDEX IF NOT EXISTS idx_employer_profiles_verification ON public.employer_profiles(verification_status);

DROP TRIGGER IF EXISTS trg_employer_profiles_updated_at ON public.employer_profiles;
CREATE TRIGGER trg_employer_profiles_updated_at
  BEFORE UPDATE ON public.employer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 9. employer_verifications
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.employer_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id uuid NOT NULL REFERENCES public.employer_profiles(id) ON DELETE CASCADE,
  document_type text NOT NULL CHECK (document_type IN ('gst_certificate', 'udyam_msme', 'shop_establishment', 'trade_license', 'contractor_license', 'pan_business')),
  document_number_masked text NOT NULL,
  document_storage_path text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewer_notes text,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_employer_verifications_status ON public.employer_verifications(status);

-- -----------------------------------------------------------------------------
-- 10. jobs
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id uuid NOT NULL REFERENCES public.employer_profiles(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.job_categories(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(trim(title)) >= 3),
  description text NOT NULL CHECK (char_length(trim(description)) >= 10),
  required_skills text[] NOT NULL DEFAULT '{}',
  workers_needed integer NOT NULL DEFAULT 1 CHECK (workers_needed BETWEEN 1 AND 500),
  workers_filled integer NOT NULL DEFAULT 0 CHECK (workers_filled >= 0),
  daily_wage_min integer NOT NULL CHECK (daily_wage_min >= 0),
  daily_wage_max integer NOT NULL CHECK (daily_wage_max >= daily_wage_min),
  work_location text NOT NULL,
  state text NOT NULL DEFAULT '',
  district text NOT NULL DEFAULT '',
  city_or_village text NOT NULL DEFAULT '',
  pin_code text,
  latitude double precision,
  longitude double precision,
  job_type text NOT NULL DEFAULT 'daily_wage' CHECK (job_type IN ('daily_wage', 'short_term', 'contract', 'seasonal', 'full_time_local')),
  working_hours text NOT NULL DEFAULT '9:00 AM - 6:00 PM',
  start_date date,
  duration_text text NOT NULL DEFAULT '1 day',
  food_provided boolean NOT NULL DEFAULT false,
  accommodation_provided boolean NOT NULL DEFAULT false,
  experience_required text NOT NULL DEFAULT 'none' CHECK (experience_required IN ('none', '1_plus_years', '3_plus_years', '5_plus_years')),
  contact_phone text,
  is_emergency boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'filled', 'paused', 'closed', 'removed')),
  is_demo boolean NOT NULL DEFAULT false,
  views_count integer NOT NULL DEFAULT 0 CHECK (views_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_jobs_status ON public.jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_category ON public.jobs(category_id);
CREATE INDEX IF NOT EXISTS idx_jobs_district ON public.jobs(district);
CREATE INDEX IF NOT EXISTS idx_jobs_pin_code ON public.jobs(pin_code) WHERE pin_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_jobs_emergency ON public.jobs(is_emergency) WHERE is_emergency = true;
CREATE INDEX IF NOT EXISTS idx_jobs_wage ON public.jobs(daily_wage_min, daily_wage_max);
CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON public.jobs(created_at DESC);

DROP TRIGGER IF EXISTS trg_jobs_updated_at ON public.jobs;
CREATE TRIGGER trg_jobs_updated_at
  BEFORE UPDATE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 11. job_applications
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.job_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  worker_id uuid NOT NULL REFERENCES public.worker_profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'applied' CHECK (status IN ('applied', 'viewed', 'shortlisted', 'accepted', 'rejected', 'withdrawn', 'completed')),
  cover_note text,
  proposed_daily_wage integer CHECK (proposed_daily_wage IS NULL OR proposed_daily_wage >= 0),
  compatibility_score integer CHECK (compatibility_score IS NULL OR (compatibility_score BETWEEN 0 AND 100)),
  employer_notes text,
  applied_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (job_id, worker_id)
);

CREATE INDEX IF NOT EXISTS idx_job_applications_job ON public.job_applications(job_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_worker ON public.job_applications(worker_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_status ON public.job_applications(status);

DROP TRIGGER IF EXISTS trg_job_applications_updated_at ON public.job_applications;
CREATE TRIGGER trg_job_applications_updated_at
  BEFORE UPDATE ON public.job_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 12. saved_jobs
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.saved_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  worker_id uuid NOT NULL REFERENCES public.worker_profiles(id) ON DELETE CASCADE,
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (worker_id, job_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_jobs_worker ON public.saved_jobs(worker_id);

-- -----------------------------------------------------------------------------
-- 13. job_matches (AI + Hybrid match cache)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.job_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  worker_id uuid NOT NULL REFERENCES public.worker_profiles(id) ON DELETE CASCADE,
  compatibility_score integer NOT NULL CHECK (compatibility_score BETWEEN 0 AND 100),
  score_breakdown jsonb NOT NULL DEFAULT '{}'::jsonb,
  explanation text NOT NULL,
  missing_skills text[] NOT NULL DEFAULT '{}',
  engine_source text NOT NULL DEFAULT 'rule_based' CHECK (engine_source IN ('hybrid_ai', 'rule_based')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (job_id, worker_id)
);

CREATE INDEX IF NOT EXISTS idx_job_matches_worker ON public.job_matches(worker_id, compatibility_score DESC);
CREATE INDEX IF NOT EXISTS idx_job_matches_job ON public.job_matches(job_id, compatibility_score DESC);

DROP TRIGGER IF EXISTS trg_job_matches_updated_at ON public.job_matches;
CREATE TRIGGER trg_job_matches_updated_at
  BEFORE UPDATE ON public.job_matches
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 14. notifications
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('matching_job', 'new_application', 'application_status', 'employer_acceptance', 'job_cancelled', 'job_reminder', 'announcement', 'verification_update', 'report_update', 'message')),
  title text NOT NULL,
  message text NOT NULL,
  link_url text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);

-- -----------------------------------------------------------------------------
-- 15. conversations & messages
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid REFERENCES public.jobs(id) ON DELETE SET NULL,
  worker_id uuid NOT NULL REFERENCES public.worker_profiles(id) ON DELETE CASCADE,
  employer_id uuid NOT NULL REFERENCES public.employer_profiles(id) ON DELETE CASCADE,
  worker_consent_contact boolean NOT NULL DEFAULT false,
  employer_consent_contact boolean NOT NULL DEFAULT false,
  last_message_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (job_id, worker_id, employer_id)
);

CREATE INDEX IF NOT EXISTS idx_conversations_worker ON public.conversations(worker_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_employer ON public.conversations(employer_id, last_message_at DESC);

CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 1 AND 2000),
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation ON public.messages(conversation_id, created_at ASC);

-- -----------------------------------------------------------------------------
-- 16. work_history (Digital work completion confirmation & earnings)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.work_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid REFERENCES public.jobs(id) ON DELETE SET NULL,
  application_id uuid UNIQUE REFERENCES public.job_applications(id) ON DELETE SET NULL,
  worker_id uuid NOT NULL REFERENCES public.worker_profiles(id) ON DELETE CASCADE,
  employer_id uuid NOT NULL REFERENCES public.employer_profiles(id) ON DELETE CASCADE,
  job_title text NOT NULL,
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  end_date date,
  agreed_daily_wage integer NOT NULL CHECK (agreed_daily_wage >= 0),
  days_worked integer NOT NULL DEFAULT 1 CHECK (days_worked >= 1),
  total_earned integer NOT NULL CHECK (total_earned >= 0),
  worker_confirmed boolean NOT NULL DEFAULT false,
  employer_confirmed boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'pending_confirmation', 'completed', 'disputed')),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_work_history_worker ON public.work_history(worker_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_work_history_employer ON public.work_history(employer_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_work_history_updated_at ON public.work_history;
CREATE TRIGGER trg_work_history_updated_at
  BEFORE UPDATE ON public.work_history
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 17. reviews (Strictly tied to verified work completions)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  work_history_id uuid REFERENCES public.work_history(id) ON DELETE SET NULL,
  reviewer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reviewee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text CHECK (comment IS NULL OR char_length(comment) <= 1000),
  is_verified_completion boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (job_id, reviewer_id, reviewee_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON public.reviews(reviewee_id);

-- -----------------------------------------------------------------------------
-- 18. reports (Fraud, suspicious jobs, and suspicious accounts)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('job', 'employer', 'worker', 'message')),
  target_id uuid NOT NULL,
  reason text NOT NULL CHECK (reason IN ('fraud_or_scam', 'fake_wage', 'unsafe_workplace', 'harassment', 'spam', 'impersonation', 'other')),
  description text NOT NULL CHECK (char_length(trim(description)) >= 5),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved', 'dismissed')),
  resolution_notes text,
  resolved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status, created_at DESC);

DROP TRIGGER IF EXISTS trg_reports_updated_at ON public.reports;
CREATE TRIGGER trg_reports_updated_at
  BEFORE UPDATE ON public.reports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 19. platform_settings (Announcements, feature config)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  description text,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_platform_settings_updated_at ON public.platform_settings;
CREATE TRIGGER trg_platform_settings_updated_at
  BEFORE UPDATE ON public.platform_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 20. audit_logs (Security & Admin activity trail)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs(actor_id);

-- -----------------------------------------------------------------------------
-- 21. Auth User Bootstrap Trigger (Safe profile creation on signup)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role text;
  user_name text;
  user_phone text;
BEGIN
  -- Never allow self-registration as 'admin' via auth metadata
  requested_role := COALESCE(NEW.raw_user_meta_data->>'role', 'worker');
  IF requested_role NOT IN ('worker', 'employer') THEN
    requested_role := 'worker';
  END IF;

  user_name := COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''), 'UdyogaMitra User');
  user_phone := COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'mobile_number'), ''), NEW.phone);

  INSERT INTO public.profiles (id, role, full_name, mobile_number, email, preferred_language)
  VALUES (
    NEW.id,
    requested_role,
    user_name,
    user_phone,
    NEW.email,
    CASE
      WHEN (NEW.raw_user_meta_data->>'preferred_language') IN ('en', 'kn', 'hi')
        THEN (NEW.raw_user_meta_data->>'preferred_language')
      ELSE 'en'
    END
  )
  ON CONFLICT (id) DO NOTHING;

  IF requested_role = 'worker' THEN
    INSERT INTO public.worker_profiles (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
  ELSIF requested_role = 'employer' THEN
    INSERT INTO public.employer_profiles (
      user_id,
      business_name,
      owner_name,
      mobile_number,
      email,
      business_category,
      business_location,
      business_address
    )
    VALUES (
      NEW.id,
      COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'business_name'), ''), user_name || ' Enterprise'),
      user_name,
      COALESCE(user_phone, ''),
      NEW.email,
      COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'business_category'), ''), 'General'),
      COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'business_location'), ''), 'Bengaluru, Karnataka'),
      COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'business_address'), ''), 'Pending address update')
    )
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
