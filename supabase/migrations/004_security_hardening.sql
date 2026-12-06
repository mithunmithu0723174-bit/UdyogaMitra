-- =============================================================================
-- UdyogaMitra - Production Security Hardening Migration (004_security_hardening.sql)
-- Defense-in-depth PostgreSQL security:
--   1. Lock search_path on trigger functions
--   2. Column-level REVOKE/GRANT blocking anonymous PII & phone scraping
--   3. Integrity triggers preventing client tampering of scores, badges, or dual-confirmation flags
--   4. Strict table privileges on audit logs, admin roles, private bank details, and notifications
-- =============================================================================

-- 1. Harden trigger helper function search_path
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 2. Protect public tables against anonymous PostgREST scraping of sensitive columns
-- Public/anonymous job browsing uses explicit safe columns excluding jobs.contact_phone
-- and employer_profiles.(mobile_number, email, business_address).
REVOKE ALL ON public.jobs FROM anon;
GRANT SELECT (
  id,
  employer_id,
  category_id,
  title,
  description,
  required_skills,
  workers_needed,
  workers_filled,
  daily_wage_min,
  daily_wage_max,
  work_location,
  state,
  district,
  city_or_village,
  pin_code,
  latitude,
  longitude,
  job_type,
  working_hours,
  start_date,
  duration_text,
  food_provided,
  accommodation_provided,
  experience_required,
  is_emergency,
  status,
  is_demo,
  views_count,
  created_at,
  updated_at
) ON public.jobs TO anon;

REVOKE ALL ON public.employer_profiles FROM anon;
GRANT SELECT (
  id,
  user_id,
  business_name,
  owner_name,
  business_category,
  business_location,
  state,
  district,
  latitude,
  longitude,
  verification_status,
  verification_badge,
  total_hires,
  created_at,
  updated_at
) ON public.employer_profiles TO anon;

-- Anonymous role must never write or directly query private tables
REVOKE ALL ON public.worker_profiles FROM anon;
REVOKE ALL ON public.worker_private_details FROM anon;
REVOKE ALL ON public.worker_skills FROM anon;
REVOKE ALL ON public.employer_verifications FROM anon;
REVOKE ALL ON public.job_applications FROM anon;
REVOKE ALL ON public.saved_jobs FROM anon;
REVOKE ALL ON public.job_matches FROM anon;
REVOKE ALL ON public.notifications FROM anon;
REVOKE ALL ON public.conversations FROM anon;
REVOKE ALL ON public.messages FROM anon;
REVOKE ALL ON public.work_history FROM anon;
REVOKE ALL ON public.reports FROM anon;
REVOKE ALL ON public.admin_roles FROM anon;
REVOKE ALL ON public.audit_logs FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.reviews FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.job_categories FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.skills FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.platform_settings FROM anon;

-- Authenticated clients must never mutate append-only security audit logs or directly write notifications
REVOKE INSERT, UPDATE, DELETE ON public.audit_logs FROM authenticated;
REVOKE INSERT, DELETE ON public.notifications FROM authenticated;

-- 3. Integrity Trigger: prevent workers from self-inflating server-computed reliability/completion stats
CREATE OR REPLACE FUNCTION public.guard_worker_profile_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role')
     OR current_setting('request.jwt.claim.role', true) = 'service_role'
     OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  NEW.reliability_score := OLD.reliability_score;
  NEW.verified_completions_count := OLD.verified_completions_count;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_worker_profile_integrity ON public.worker_profiles;
CREATE TRIGGER trg_guard_worker_profile_integrity
  BEFORE UPDATE ON public.worker_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_worker_profile_integrity();

-- 4. Integrity Trigger: prevent employers from spoofing verification badge or total hires
CREATE OR REPLACE FUNCTION public.guard_employer_profile_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role')
     OR current_setting('request.jwt.claim.role', true) = 'service_role'
     OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  NEW.verification_status := OLD.verification_status;
  NEW.verification_badge := OLD.verification_badge;
  NEW.total_hires := OLD.total_hires;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_employer_profile_integrity ON public.employer_profiles;
CREATE TRIGGER trg_guard_employer_profile_integrity
  BEFORE UPDATE ON public.employer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_employer_profile_integrity();

-- 5. Integrity Trigger: enforce strict participant isolation on dual work completion confirmation
CREATE OR REPLACE FUNCTION public.guard_work_history_party_flags()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_worker_id uuid;
  caller_employer_id uuid;
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role')
     OR current_setting('request.jwt.claim.role', true) = 'service_role'
     OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  caller_worker_id := public.current_worker_profile_id();
  caller_employer_id := public.current_employer_profile_id();

  IF caller_worker_id = OLD.worker_id THEN
    NEW.employer_confirmed := OLD.employer_confirmed;
    NEW.agreed_daily_wage := OLD.agreed_daily_wage;
    NEW.days_worked := OLD.days_worked;
    NEW.total_earned := OLD.total_earned;
    NEW.status := OLD.status;
  ELSIF caller_employer_id = OLD.employer_id THEN
    NEW.worker_confirmed := OLD.worker_confirmed;
  ELSE
    RAISE EXCEPTION 'Unauthorized work_history mutation attempt';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_work_history_party_flags ON public.work_history;
CREATE TRIGGER trg_guard_work_history_party_flags
  BEFORE UPDATE ON public.work_history
  FOR EACH ROW EXECUTE FUNCTION public.guard_work_history_party_flags();

-- 6. Prevent direct self-review spoofing or fake verified completion flag on reviews
CREATE OR REPLACE FUNCTION public.guard_review_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.reviewer_id = NEW.reviewee_id THEN
    RAISE EXCEPTION 'Self-reviews are not permitted';
  END IF;

  NEW.is_verified_completion := EXISTS (
    SELECT 1
    FROM public.work_history wh
    WHERE wh.job_id = NEW.job_id
      AND wh.status = 'completed'
      AND (
        wh.worker_id = public.current_worker_profile_id()
        OR wh.employer_id = public.current_employer_profile_id()
      )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_review_integrity ON public.reviews;
CREATE TRIGGER trg_guard_review_integrity
  BEFORE INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.guard_review_integrity();
