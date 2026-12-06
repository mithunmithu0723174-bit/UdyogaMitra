-- =============================================================================
-- UdyogaMitra - Supabase Advisor & Performance Hardening (005_advisor_hardening.sql)
-- Moves internal helper & trigger SECURITY DEFINER functions out of Data API schema,
-- moves pg_trgm extension out of public schema, splits admin write policies, and indexes all FKs.
-- =============================================================================

CREATE SCHEMA IF NOT EXISTS extensions;
ALTER EXTENSION pg_trgm SET SCHEMA extensions;

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO postgres, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_roles ar
    JOIN public.profiles p ON p.id = ar.user_id
    WHERE ar.user_id = (select auth.uid())
      AND p.role = 'admin'
      AND p.is_active = true
      AND p.is_suspended = false
  );
$$;

CREATE OR REPLACE FUNCTION private.current_worker_profile_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.worker_profiles WHERE user_id = (select auth.uid()) LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION private.current_employer_profile_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.employer_profiles WHERE user_id = (select auth.uid()) LIMIT 1;
$$;

REVOKE ALL ON FUNCTION private.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated, anon;
REVOKE ALL ON FUNCTION private.current_worker_profile_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.current_worker_profile_id() TO authenticated, anon;
REVOKE ALL ON FUNCTION private.current_employer_profile_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.current_employer_profile_id() TO authenticated, anon;

DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING ((select auth.uid()) = id OR private.is_admin());

DROP POLICY IF EXISTS "profiles_update_own_non_privileged" ON public.profiles;
CREATE POLICY "profiles_update_own_non_privileged" ON public.profiles
  FOR UPDATE USING ((select auth.uid()) = id OR private.is_admin())
  WITH CHECK (
    private.is_admin() OR (
      (select auth.uid()) = id
      AND role = (SELECT p.role FROM public.profiles p WHERE p.id = (select auth.uid()))
      AND is_suspended = (SELECT p.is_suspended FROM public.profiles p WHERE p.id = (select auth.uid()))
    )
  );

DROP POLICY IF EXISTS "admin_roles_admin_only" ON public.admin_roles;
CREATE POLICY "admin_roles_admin_only" ON public.admin_roles
  FOR ALL USING (private.is_admin()) WITH CHECK (private.is_admin());

DROP POLICY IF EXISTS "categories_public_read" ON public.job_categories;
DROP POLICY IF EXISTS "categories_admin_write" ON public.job_categories;
CREATE POLICY "categories_public_read" ON public.job_categories
  FOR SELECT USING (is_active = true OR private.is_admin());
CREATE POLICY "categories_admin_insert" ON public.job_categories
  FOR INSERT WITH CHECK (private.is_admin());
CREATE POLICY "categories_admin_update" ON public.job_categories
  FOR UPDATE USING (private.is_admin()) WITH CHECK (private.is_admin());
CREATE POLICY "categories_admin_delete" ON public.job_categories
  FOR DELETE USING (private.is_admin());

DROP POLICY IF EXISTS "skills_public_read" ON public.skills;
DROP POLICY IF EXISTS "skills_admin_write" ON public.skills;
CREATE POLICY "skills_public_read" ON public.skills
  FOR SELECT USING (is_active = true OR private.is_admin());
CREATE POLICY "skills_admin_insert" ON public.skills
  FOR INSERT WITH CHECK (private.is_admin());
CREATE POLICY "skills_admin_update" ON public.skills
  FOR UPDATE USING (private.is_admin()) WITH CHECK (private.is_admin());
CREATE POLICY "skills_admin_delete" ON public.skills
  FOR DELETE USING (private.is_admin());

DROP POLICY IF EXISTS "worker_profiles_select_policy" ON public.worker_profiles;
CREATE POLICY "worker_profiles_select_policy" ON public.worker_profiles
  FOR SELECT USING (
    (select auth.uid()) = user_id
    OR private.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.employer_profiles ep
      WHERE ep.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "worker_profiles_insert_own" ON public.worker_profiles;
CREATE POLICY "worker_profiles_insert_own" ON public.worker_profiles
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id OR private.is_admin());

DROP POLICY IF EXISTS "worker_profiles_update_own" ON public.worker_profiles;
CREATE POLICY "worker_profiles_update_own" ON public.worker_profiles
  FOR UPDATE USING ((select auth.uid()) = user_id OR private.is_admin())
  WITH CHECK ((select auth.uid()) = user_id OR private.is_admin());

DROP POLICY IF EXISTS "worker_private_own_only" ON public.worker_private_details;
CREATE POLICY "worker_private_own_only" ON public.worker_private_details
  FOR ALL USING (worker_id = private.current_worker_profile_id() OR private.is_admin())
  WITH CHECK (worker_id = private.current_worker_profile_id() OR private.is_admin());

DROP POLICY IF EXISTS "worker_skills_select" ON public.worker_skills;
DROP POLICY IF EXISTS "worker_skills_write_own" ON public.worker_skills;
CREATE POLICY "worker_skills_select" ON public.worker_skills
  FOR SELECT USING (
    worker_id = private.current_worker_profile_id()
    OR private.is_admin()
    OR EXISTS (SELECT 1 FROM public.employer_profiles ep WHERE ep.user_id = (select auth.uid()))
  );
CREATE POLICY "worker_skills_insert_own" ON public.worker_skills
  FOR INSERT WITH CHECK (worker_id = private.current_worker_profile_id() OR private.is_admin());
CREATE POLICY "worker_skills_update_own" ON public.worker_skills
  FOR UPDATE USING (worker_id = private.current_worker_profile_id() OR private.is_admin())
  WITH CHECK (worker_id = private.current_worker_profile_id() OR private.is_admin());
CREATE POLICY "worker_skills_delete_own" ON public.worker_skills
  FOR DELETE USING (worker_id = private.current_worker_profile_id() OR private.is_admin());

DROP POLICY IF EXISTS "employer_profiles_insert_own" ON public.employer_profiles;
CREATE POLICY "employer_profiles_insert_own" ON public.employer_profiles
  FOR INSERT WITH CHECK ((select auth.uid()) = user_id OR private.is_admin());

DROP POLICY IF EXISTS "employer_profiles_update_own_non_verified" ON public.employer_profiles;
CREATE POLICY "employer_profiles_update_own_non_verified" ON public.employer_profiles
  FOR UPDATE USING ((select auth.uid()) = user_id OR private.is_admin())
  WITH CHECK (
    private.is_admin() OR (
      (select auth.uid()) = user_id
      AND verification_status = (SELECT ep.verification_status FROM public.employer_profiles ep WHERE ep.user_id = (select auth.uid()))
      AND verification_badge = (SELECT ep.verification_badge FROM public.employer_profiles ep WHERE ep.user_id = (select auth.uid()))
    )
  );

DROP POLICY IF EXISTS "employer_verifications_select" ON public.employer_verifications;
CREATE POLICY "employer_verifications_select" ON public.employer_verifications
  FOR SELECT USING (employer_id = private.current_employer_profile_id() OR private.is_admin());

DROP POLICY IF EXISTS "employer_verifications_insert_own" ON public.employer_verifications;
CREATE POLICY "employer_verifications_insert_own" ON public.employer_verifications
  FOR INSERT WITH CHECK (employer_id = private.current_employer_profile_id());

DROP POLICY IF EXISTS "employer_verifications_admin_update" ON public.employer_verifications;
CREATE POLICY "employer_verifications_admin_update" ON public.employer_verifications
  FOR UPDATE USING (private.is_admin()) WITH CHECK (private.is_admin());

DROP POLICY IF EXISTS "jobs_select" ON public.jobs;
CREATE POLICY "jobs_select" ON public.jobs
  FOR SELECT USING (
    status IN ('open', 'filled')
    OR employer_id = private.current_employer_profile_id()
    OR private.is_admin()
  );

DROP POLICY IF EXISTS "jobs_insert_employer" ON public.jobs;
CREATE POLICY "jobs_insert_employer" ON public.jobs
  FOR INSERT WITH CHECK (employer_id = private.current_employer_profile_id() OR private.is_admin());

DROP POLICY IF EXISTS "jobs_update_employer_or_admin" ON public.jobs;
CREATE POLICY "jobs_update_employer_or_admin" ON public.jobs
  FOR UPDATE USING (employer_id = private.current_employer_profile_id() OR private.is_admin())
  WITH CHECK (employer_id = private.current_employer_profile_id() OR private.is_admin());

DROP POLICY IF EXISTS "jobs_delete_employer_or_admin" ON public.jobs;
CREATE POLICY "jobs_delete_employer_or_admin" ON public.jobs
  FOR DELETE USING (employer_id = private.current_employer_profile_id() OR private.is_admin());

DROP POLICY IF EXISTS "applications_select" ON public.job_applications;
CREATE POLICY "applications_select" ON public.job_applications
  FOR SELECT USING (
    worker_id = private.current_worker_profile_id()
    OR EXISTS (
      SELECT 1 FROM public.jobs j
      WHERE j.id = job_id AND j.employer_id = private.current_employer_profile_id()
    )
    OR private.is_admin()
  );

DROP POLICY IF EXISTS "applications_insert_worker" ON public.job_applications;
CREATE POLICY "applications_insert_worker" ON public.job_applications
  FOR INSERT WITH CHECK (
    worker_id = private.current_worker_profile_id()
    AND EXISTS (SELECT 1 FROM public.jobs j WHERE j.id = job_id AND j.status = 'open')
  );

DROP POLICY IF EXISTS "applications_update_worker_or_employer" ON public.job_applications;
CREATE POLICY "applications_update_worker_or_employer" ON public.job_applications
  FOR UPDATE USING (
    worker_id = private.current_worker_profile_id()
    OR EXISTS (
      SELECT 1 FROM public.jobs j
      WHERE j.id = job_id AND j.employer_id = private.current_employer_profile_id()
    )
    OR private.is_admin()
  );

DROP POLICY IF EXISTS "saved_jobs_worker_own" ON public.saved_jobs;
CREATE POLICY "saved_jobs_worker_own" ON public.saved_jobs
  FOR ALL USING (worker_id = private.current_worker_profile_id() OR private.is_admin())
  WITH CHECK (worker_id = private.current_worker_profile_id() OR private.is_admin());

DROP POLICY IF EXISTS "job_matches_select" ON public.job_matches;
CREATE POLICY "job_matches_select" ON public.job_matches
  FOR SELECT USING (
    worker_id = private.current_worker_profile_id()
    OR EXISTS (
      SELECT 1 FROM public.jobs j
      WHERE j.id = job_id AND j.employer_id = private.current_employer_profile_id()
    )
    OR private.is_admin()
  );

DROP POLICY IF EXISTS "notifications_own_select_update" ON public.notifications;
CREATE POLICY "notifications_own_select_update" ON public.notifications
  FOR SELECT USING (user_id = (select auth.uid()) OR private.is_admin());

DROP POLICY IF EXISTS "notifications_own_update" ON public.notifications;
CREATE POLICY "notifications_own_update" ON public.notifications
  FOR UPDATE USING (user_id = (select auth.uid()) OR private.is_admin())
  WITH CHECK (user_id = (select auth.uid()) OR private.is_admin());

DROP POLICY IF EXISTS "conversations_participants" ON public.conversations;
CREATE POLICY "conversations_participants" ON public.conversations
  FOR ALL USING (
    worker_id = private.current_worker_profile_id()
    OR employer_id = private.current_employer_profile_id()
    OR private.is_admin()
  )
  WITH CHECK (
    worker_id = private.current_worker_profile_id()
    OR employer_id = private.current_employer_profile_id()
    OR private.is_admin()
  );

DROP POLICY IF EXISTS "messages_participants" ON public.messages;
CREATE POLICY "messages_participants" ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
        AND (c.worker_id = private.current_worker_profile_id() OR c.employer_id = private.current_employer_profile_id())
    )
    OR private.is_admin()
  );

DROP POLICY IF EXISTS "messages_insert_participant" ON public.messages;
CREATE POLICY "messages_insert_participant" ON public.messages
  FOR INSERT WITH CHECK (
    sender_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
        AND (c.worker_id = private.current_worker_profile_id() OR c.employer_id = private.current_employer_profile_id())
    )
  );

DROP POLICY IF EXISTS "work_history_participants" ON public.work_history;
CREATE POLICY "work_history_participants" ON public.work_history
  FOR SELECT USING (
    worker_id = private.current_worker_profile_id()
    OR employer_id = private.current_employer_profile_id()
    OR private.is_admin()
  );

DROP POLICY IF EXISTS "work_history_update_participants" ON public.work_history;
CREATE POLICY "work_history_update_participants" ON public.work_history
  FOR UPDATE USING (
    worker_id = private.current_worker_profile_id()
    OR employer_id = private.current_employer_profile_id()
    OR private.is_admin()
  );

DROP POLICY IF EXISTS "reviews_insert_verified_participant" ON public.reviews;
CREATE POLICY "reviews_insert_verified_participant" ON public.reviews
  FOR INSERT WITH CHECK (
    reviewer_id = (select auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.work_history wh
      WHERE wh.job_id = reviews.job_id
        AND wh.status = 'completed'
        AND (
          wh.worker_id = private.current_worker_profile_id()
          OR wh.employer_id = private.current_employer_profile_id()
        )
    )
  );

DROP POLICY IF EXISTS "reports_select_own_or_admin" ON public.reports;
CREATE POLICY "reports_select_own_or_admin" ON public.reports
  FOR SELECT USING (reporter_id = (select auth.uid()) OR private.is_admin());

DROP POLICY IF EXISTS "reports_admin_update" ON public.reports;
CREATE POLICY "reports_admin_update" ON public.reports
  FOR UPDATE USING (private.is_admin()) WITH CHECK (private.is_admin());

DROP POLICY IF EXISTS "platform_settings_public_read" ON public.platform_settings;
DROP POLICY IF EXISTS "platform_settings_admin_write" ON public.platform_settings;
CREATE POLICY "platform_settings_public_read" ON public.platform_settings
  FOR SELECT USING (true);
CREATE POLICY "platform_settings_admin_insert" ON public.platform_settings
  FOR INSERT WITH CHECK (private.is_admin());
CREATE POLICY "platform_settings_admin_update" ON public.platform_settings
  FOR UPDATE USING (private.is_admin()) WITH CHECK (private.is_admin());
CREATE POLICY "platform_settings_admin_delete" ON public.platform_settings
  FOR DELETE USING (private.is_admin());

DROP POLICY IF EXISTS "audit_logs_admin_read" ON public.audit_logs;
CREATE POLICY "audit_logs_admin_read" ON public.audit_logs
  FOR SELECT USING (private.is_admin());

DROP POLICY IF EXISTS "verification_docs_owner_or_admin_read" ON storage.objects;
CREATE POLICY "verification_docs_owner_or_admin_read" ON storage.objects
  FOR SELECT TO authenticated USING (
    bucket_id = 'verification-docs'
    AND ((storage.foldername(name))[1] = (select auth.uid())::text OR private.is_admin())
  );

CREATE OR REPLACE FUNCTION private.handle_new_auth_user()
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
      user_id, business_name, owner_name, mobile_number, email,
      business_category, business_location, business_address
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

CREATE OR REPLACE FUNCTION private.sync_worker_completion_metrics()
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

CREATE OR REPLACE FUNCTION private.guard_worker_profile_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role')
     OR current_setting('request.jwt.claim.role', true) = 'service_role'
     OR private.is_admin() THEN
    RETURN NEW;
  END IF;

  NEW.reliability_score := OLD.reliability_score;
  NEW.verified_completions_count := OLD.verified_completions_count;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION private.guard_employer_profile_integrity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('postgres', 'supabase_admin', 'service_role')
     OR current_setting('request.jwt.claim.role', true) = 'service_role'
     OR private.is_admin() THEN
    RETURN NEW;
  END IF;

  NEW.verification_status := OLD.verification_status;
  NEW.verification_badge := OLD.verification_badge;
  NEW.total_hires := OLD.total_hires;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION private.guard_work_history_party_flags()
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
     OR private.is_admin() THEN
    RETURN NEW;
  END IF;

  caller_worker_id := private.current_worker_profile_id();
  caller_employer_id := private.current_employer_profile_id();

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

CREATE OR REPLACE FUNCTION private.guard_review_integrity()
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
        wh.worker_id = private.current_worker_profile_id()
        OR wh.employer_id = private.current_employer_profile_id()
      )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.handle_new_auth_user();

DROP TRIGGER IF EXISTS trg_work_history_completion ON public.work_history;
CREATE TRIGGER trg_work_history_completion
  BEFORE UPDATE ON public.work_history
  FOR EACH ROW EXECUTE FUNCTION private.sync_worker_completion_metrics();

DROP TRIGGER IF EXISTS trg_guard_worker_profile_integrity ON public.worker_profiles;
CREATE TRIGGER trg_guard_worker_profile_integrity
  BEFORE UPDATE ON public.worker_profiles
  FOR EACH ROW EXECUTE FUNCTION private.guard_worker_profile_integrity();

DROP TRIGGER IF EXISTS trg_guard_employer_profile_integrity ON public.employer_profiles;
CREATE TRIGGER trg_guard_employer_profile_integrity
  BEFORE UPDATE ON public.employer_profiles
  FOR EACH ROW EXECUTE FUNCTION private.guard_employer_profile_integrity();

DROP TRIGGER IF EXISTS trg_guard_work_history_party_flags ON public.work_history;
CREATE TRIGGER trg_guard_work_history_party_flags
  BEFORE UPDATE ON public.work_history
  FOR EACH ROW EXECUTE FUNCTION private.guard_work_history_party_flags();

DROP TRIGGER IF EXISTS trg_guard_review_integrity ON public.reviews;
CREATE TRIGGER trg_guard_review_integrity
  BEFORE INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION private.guard_review_integrity();

DROP FUNCTION IF EXISTS public.is_admin();
DROP FUNCTION IF EXISTS public.current_worker_profile_id();
DROP FUNCTION IF EXISTS public.current_employer_profile_id();
DROP FUNCTION IF EXISTS public.handle_new_auth_user();
DROP FUNCTION IF EXISTS public.sync_worker_completion_metrics();
DROP FUNCTION IF EXISTS public.guard_worker_profile_integrity();
DROP FUNCTION IF EXISTS public.guard_employer_profile_integrity();
DROP FUNCTION IF EXISTS public.guard_work_history_party_flags();
DROP FUNCTION IF EXISTS public.guard_review_integrity();

CREATE INDEX IF NOT EXISTS idx_admin_roles_granted_by ON public.admin_roles(granted_by);
CREATE INDEX IF NOT EXISTS idx_employer_verifications_employer_id ON public.employer_verifications(employer_id);
CREATE INDEX IF NOT EXISTS idx_employer_verifications_reviewer_id ON public.employer_verifications(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_jobs_employer_id ON public.jobs(employer_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON public.messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_platform_settings_updated_by ON public.platform_settings(updated_by);
CREATE INDEX IF NOT EXISTS idx_reports_reporter_id ON public.reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_reports_resolved_by ON public.reports(resolved_by);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewer_id ON public.reviews(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_reviews_work_history_id ON public.reviews(work_history_id);
CREATE INDEX IF NOT EXISTS idx_saved_jobs_job_id ON public.saved_jobs(job_id);
CREATE INDEX IF NOT EXISTS idx_work_history_job_id ON public.work_history(job_id);
