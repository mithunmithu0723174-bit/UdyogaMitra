-- =============================================================================
-- UdyogaMitra - Database Functions, Triggers & Safe Analytics Views (003)
-- =============================================================================

-- 1. Safe aggregate platform stats for Landing Page & public metrics
-- Never exposes PII or private user records to anonymous callers.
CREATE OR REPLACE FUNCTION public.get_public_platform_stats()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'total_workers', (SELECT count(*) FROM public.worker_profiles),
    'total_employers', (SELECT count(*) FROM public.employer_profiles),
    'active_jobs', (SELECT count(*) FROM public.jobs WHERE status = 'open' AND is_demo = false),
    'demo_jobs', (SELECT count(*) FROM public.jobs WHERE status = 'open' AND is_demo = true),
    'total_applications', (SELECT count(*) FROM public.job_applications),
    'successful_matches', (SELECT count(*) FROM public.job_applications WHERE status IN ('accepted', 'completed'))
  );
$$;

GRANT EXECUTE ON FUNCTION public.get_public_platform_stats() TO anon, authenticated;

-- 2. Recompute worker verified completions & reliability strictly from genuine data
CREATE OR REPLACE FUNCTION public.sync_worker_completion_metrics()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  completed_cnt integer;
  avg_rating numeric(3,2);
  worker_user_uuid uuid;
BEGIN
  IF NEW.worker_confirmed = true AND NEW.employer_confirmed = true AND NEW.status <> 'completed' THEN
    NEW.status := 'completed';
    NEW.completed_at := COALESCE(NEW.completed_at, now());
  ELSIF (NEW.worker_confirmed = true OR NEW.employer_confirmed = true) AND NEW.status = 'in_progress' THEN
    NEW.status := 'pending_confirmation';
  END IF;

  IF NEW.status = 'completed' AND (OLD.status IS DISTINCT FROM 'completed') THEN
    SELECT count(*) INTO completed_cnt
    FROM public.work_history
    WHERE worker_id = NEW.worker_id AND (status = 'completed' OR id = NEW.id);

    SELECT user_id INTO worker_user_uuid FROM public.worker_profiles WHERE id = NEW.worker_id;

    SELECT COALESCE(AVG(rating)::numeric(3,2), 0) INTO avg_rating
    FROM public.reviews
    WHERE reviewee_id = worker_user_uuid AND is_verified_completion = true;

    UPDATE public.worker_profiles
    SET
      verified_completions_count = completed_cnt,
      reliability_score = avg_rating
    WHERE id = NEW.worker_id;

    UPDATE public.employer_profiles
    SET total_hires = total_hires + 1
    WHERE id = NEW.employer_id;

    IF NEW.application_id IS NOT NULL THEN
      UPDATE public.job_applications
      SET status = 'completed'
      WHERE id = NEW.application_id AND status = 'accepted';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_work_history_completion ON public.work_history;
CREATE TRIGGER trg_work_history_completion
  BEFORE UPDATE ON public.work_history
  FOR EACH ROW EXECUTE FUNCTION public.sync_worker_completion_metrics();

-- 3. Public-safe worker card lookup by share_token (QR worker profile sharing)
-- Excludes private financial details and exact street addresses.
CREATE OR REPLACE FUNCTION public.get_shared_worker_card(p_share_token text)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'id', wp.id,
    'full_name', p.full_name,
    'avatar_url', p.avatar_url,
    'district', wp.district,
    'state', wp.state,
    'city_or_village', wp.city_or_village,
    'current_location_approx', wp.current_location_approx,
    'preferred_work_location', wp.preferred_work_location,
    'experience_years', wp.experience_years,
    'previous_experience', wp.previous_experience,
    'expected_daily_wage', wp.expected_daily_wage,
    'available_days', wp.available_days,
    'is_available', wp.is_available,
    'languages_known', wp.languages_known,
    'bio_ai_enhanced', wp.bio_ai_enhanced,
    'reliability_score', wp.reliability_score,
    'verified_completions_count', wp.verified_completions_count,
    'profile_completion_pct', wp.profile_completion_pct,
    'skills', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'slug', s.slug,
        'name_en', s.name_en,
        'name_kn', s.name_kn,
        'name_hi', s.name_hi,
        'proficiency_level', ws.proficiency_level
      ))
      FROM public.worker_skills ws
      JOIN public.skills s ON s.id = ws.skill_id
      WHERE ws.worker_id = wp.id
    ), '[]'::jsonb)
  )
  FROM public.worker_profiles wp
  JOIN public.profiles p ON p.id = wp.user_id
  WHERE wp.share_token = p_share_token
    AND p.is_active = true
    AND p.is_suspended = false
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_shared_worker_card(text) TO anon, authenticated;
