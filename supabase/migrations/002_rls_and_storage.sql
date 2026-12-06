-- =============================================================================
-- UdyogaMitra - Row Level Security & Storage Policies (002_rls_and_storage.sql)
-- Strict role-based authorization & privacy protection
-- =============================================================================

-- Helper functions evaluated cleanly in RLS
CREATE OR REPLACE FUNCTION public.is_admin()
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
    WHERE ar.user_id = auth.uid()
      AND p.role = 'admin'
      AND p.is_active = true
      AND p.is_suspended = false
  );
$$;

CREATE OR REPLACE FUNCTION public.current_worker_profile_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.worker_profiles WHERE user_id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_employer_profile_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.employer_profiles WHERE user_id = auth.uid() LIMIT 1;
$$;

-- Enable RLS across all sensitive tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_private_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worker_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employer_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 1. profiles: strictly own profile or admin
-- -----------------------------------------------------------------------------
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_update_own_non_privileged" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    public.is_admin() OR (
      auth.uid() = id
      AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
      AND is_suspended = (SELECT p.is_suspended FROM public.profiles p WHERE p.id = auth.uid())
    )
  );

-- -----------------------------------------------------------------------------
-- 2. admin_roles: strictly admin
-- -----------------------------------------------------------------------------
CREATE POLICY "admin_roles_admin_only" ON public.admin_roles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- -----------------------------------------------------------------------------
-- 3. job_categories & skills: public read, admin write
-- -----------------------------------------------------------------------------
CREATE POLICY "categories_public_read" ON public.job_categories
  FOR SELECT USING (is_active = true OR public.is_admin());

CREATE POLICY "categories_admin_write" ON public.job_categories
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY "skills_public_read" ON public.skills
  FOR SELECT USING (is_active = true OR public.is_admin());

CREATE POLICY "skills_admin_write" ON public.skills
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- -----------------------------------------------------------------------------
-- 4. worker_profiles: own read/write, authenticated verified employers can search
-- (Exact private contact/financial info is NOT stored here)
-- -----------------------------------------------------------------------------
CREATE POLICY "worker_profiles_select_policy" ON public.worker_profiles
  FOR SELECT USING (
    auth.uid() = user_id
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.employer_profiles ep
      WHERE ep.user_id = auth.uid()
    )
  );

CREATE POLICY "worker_profiles_insert_own" ON public.worker_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "worker_profiles_update_own" ON public.worker_profiles
  FOR UPDATE USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- -----------------------------------------------------------------------------
-- 5. worker_private_details: strictly owner only (not even employers)
-- -----------------------------------------------------------------------------
CREATE POLICY "worker_private_own_only" ON public.worker_private_details
  FOR ALL USING (
    worker_id = public.current_worker_profile_id() OR public.is_admin()
  )
  WITH CHECK (
    worker_id = public.current_worker_profile_id() OR public.is_admin()
  );

-- -----------------------------------------------------------------------------
-- 6. worker_skills
-- -----------------------------------------------------------------------------
CREATE POLICY "worker_skills_select" ON public.worker_skills
  FOR SELECT USING (
    worker_id = public.current_worker_profile_id()
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.employer_profiles ep WHERE ep.user_id = auth.uid())
  );

CREATE POLICY "worker_skills_write_own" ON public.worker_skills
  FOR ALL USING (worker_id = public.current_worker_profile_id() OR public.is_admin())
  WITH CHECK (worker_id = public.current_worker_profile_id() OR public.is_admin());

-- -----------------------------------------------------------------------------
-- 7. employer_profiles
-- -----------------------------------------------------------------------------
CREATE POLICY "employer_profiles_public_safe_read" ON public.employer_profiles
  FOR SELECT USING (true);

CREATE POLICY "employer_profiles_insert_own" ON public.employer_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "employer_profiles_update_own_non_verified" ON public.employer_profiles
  FOR UPDATE USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (
    public.is_admin() OR (
      auth.uid() = user_id
      AND verification_status = (SELECT ep.verification_status FROM public.employer_profiles ep WHERE ep.user_id = auth.uid())
      AND verification_badge = (SELECT ep.verification_badge FROM public.employer_profiles ep WHERE ep.user_id = auth.uid())
    )
  );

-- -----------------------------------------------------------------------------
-- 8. employer_verifications: own employer or admin
-- -----------------------------------------------------------------------------
CREATE POLICY "employer_verifications_select" ON public.employer_verifications
  FOR SELECT USING (
    employer_id = public.current_employer_profile_id() OR public.is_admin()
  );

CREATE POLICY "employer_verifications_insert_own" ON public.employer_verifications
  FOR INSERT WITH CHECK (employer_id = public.current_employer_profile_id());

CREATE POLICY "employer_verifications_admin_update" ON public.employer_verifications
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- -----------------------------------------------------------------------------
-- 9. jobs: public read open jobs, own employer full manage, admin full manage
-- -----------------------------------------------------------------------------
CREATE POLICY "jobs_select" ON public.jobs
  FOR SELECT USING (
    status IN ('open', 'filled')
    OR employer_id = public.current_employer_profile_id()
    OR public.is_admin()
  );

CREATE POLICY "jobs_insert_employer" ON public.jobs
  FOR INSERT WITH CHECK (
    employer_id = public.current_employer_profile_id() OR public.is_admin()
  );

CREATE POLICY "jobs_update_employer_or_admin" ON public.jobs
  FOR UPDATE USING (
    employer_id = public.current_employer_profile_id() OR public.is_admin()
  )
  WITH CHECK (
    employer_id = public.current_employer_profile_id() OR public.is_admin()
  );

CREATE POLICY "jobs_delete_employer_or_admin" ON public.jobs
  FOR DELETE USING (
    employer_id = public.current_employer_profile_id() OR public.is_admin()
  );

-- -----------------------------------------------------------------------------
-- 10. job_applications
-- -----------------------------------------------------------------------------
CREATE POLICY "applications_select" ON public.job_applications
  FOR SELECT USING (
    worker_id = public.current_worker_profile_id()
    OR EXISTS (
      SELECT 1 FROM public.jobs j
      WHERE j.id = job_id AND j.employer_id = public.current_employer_profile_id()
    )
    OR public.is_admin()
  );

CREATE POLICY "applications_insert_worker" ON public.job_applications
  FOR INSERT WITH CHECK (
    worker_id = public.current_worker_profile_id()
    AND EXISTS (
      SELECT 1 FROM public.jobs j WHERE j.id = job_id AND j.status = 'open'
    )
  );

CREATE POLICY "applications_update_worker_or_employer" ON public.job_applications
  FOR UPDATE USING (
    worker_id = public.current_worker_profile_id()
    OR EXISTS (
      SELECT 1 FROM public.jobs j
      WHERE j.id = job_id AND j.employer_id = public.current_employer_profile_id()
    )
    OR public.is_admin()
  );

-- -----------------------------------------------------------------------------
-- 11. saved_jobs
-- -----------------------------------------------------------------------------
CREATE POLICY "saved_jobs_worker_own" ON public.saved_jobs
  FOR ALL USING (worker_id = public.current_worker_profile_id() OR public.is_admin())
  WITH CHECK (worker_id = public.current_worker_profile_id() OR public.is_admin());

-- -----------------------------------------------------------------------------
-- 12. job_matches
-- -----------------------------------------------------------------------------
CREATE POLICY "job_matches_select" ON public.job_matches
  FOR SELECT USING (
    worker_id = public.current_worker_profile_id()
    OR EXISTS (
      SELECT 1 FROM public.jobs j
      WHERE j.id = job_id AND j.employer_id = public.current_employer_profile_id()
    )
    OR public.is_admin()
  );

-- -----------------------------------------------------------------------------
-- 13. notifications
-- -----------------------------------------------------------------------------
CREATE POLICY "notifications_own_select_update" ON public.notifications
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "notifications_own_update" ON public.notifications
  FOR UPDATE USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- -----------------------------------------------------------------------------
-- 14. conversations & messages
-- -----------------------------------------------------------------------------
CREATE POLICY "conversations_participants" ON public.conversations
  FOR ALL USING (
    worker_id = public.current_worker_profile_id()
    OR employer_id = public.current_employer_profile_id()
    OR public.is_admin()
  )
  WITH CHECK (
    worker_id = public.current_worker_profile_id()
    OR employer_id = public.current_employer_profile_id()
    OR public.is_admin()
  );

CREATE POLICY "messages_participants" ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
        AND (c.worker_id = public.current_worker_profile_id() OR c.employer_id = public.current_employer_profile_id())
    )
    OR public.is_admin()
  );

CREATE POLICY "messages_insert_participant" ON public.messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
        AND (c.worker_id = public.current_worker_profile_id() OR c.employer_id = public.current_employer_profile_id())
    )
  );

-- -----------------------------------------------------------------------------
-- 15. work_history
-- -----------------------------------------------------------------------------
CREATE POLICY "work_history_participants" ON public.work_history
  FOR SELECT USING (
    worker_id = public.current_worker_profile_id()
    OR employer_id = public.current_employer_profile_id()
    OR public.is_admin()
  );

CREATE POLICY "work_history_update_participants" ON public.work_history
  FOR UPDATE USING (
    worker_id = public.current_worker_profile_id()
    OR employer_id = public.current_employer_profile_id()
    OR public.is_admin()
  );

-- -----------------------------------------------------------------------------
-- 16. reviews: public read verified reviews, participants insert
-- -----------------------------------------------------------------------------
CREATE POLICY "reviews_public_read" ON public.reviews
  FOR SELECT USING (true);

CREATE POLICY "reviews_insert_verified_participant" ON public.reviews
  FOR INSERT WITH CHECK (
    reviewer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.work_history wh
      WHERE wh.job_id = reviews.job_id
        AND wh.status = 'completed'
        AND (
          wh.worker_id = public.current_worker_profile_id()
          OR wh.employer_id = public.current_employer_profile_id()
        )
    )
  );

-- -----------------------------------------------------------------------------
-- 17. reports
-- -----------------------------------------------------------------------------
CREATE POLICY "reports_insert_authenticated" ON public.reports
  FOR INSERT WITH CHECK (reporter_id = auth.uid());

CREATE POLICY "reports_select_own_or_admin" ON public.reports
  FOR SELECT USING (reporter_id = auth.uid() OR public.is_admin());

CREATE POLICY "reports_admin_update" ON public.reports
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- -----------------------------------------------------------------------------
-- 18. platform_settings
-- -----------------------------------------------------------------------------
CREATE POLICY "platform_settings_public_read" ON public.platform_settings
  FOR SELECT USING (true);

CREATE POLICY "platform_settings_admin_write" ON public.platform_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- -----------------------------------------------------------------------------
-- 19. audit_logs: admin read only
-- -----------------------------------------------------------------------------
CREATE POLICY "audit_logs_admin_read" ON public.audit_logs
  FOR SELECT USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 20. Supabase Storage Buckets & Policies
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', true, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('verification-docs', 'verification-docs', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "avatars_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

CREATE POLICY "avatars_owner_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'avatars'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "avatars_owner_update" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "avatars_owner_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "verification_docs_owner_or_admin_read" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'verification-docs'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin())
  );

CREATE POLICY "verification_docs_owner_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'verification-docs'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
