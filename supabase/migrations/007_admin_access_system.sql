-- =============================================================================
-- UdyogaMitra - Admin Access Management & Moderation System (007_admin_access_system.sql)
-- Adds:
--   1. Worker verification fields & tamper-proof trigger guard
--   2. Job moderation / approval workflow statuses & trigger guard
--   3. Verified Admin RLS insert policies for audit_logs and notifications
--   4. Default platform configuration row in platform_settings
--   5. Trusted server/SQL initial admin promotion helper in private schema
-- =============================================================================

-- 1. Worker Verification Columns & Integrity Trigger Guard
ALTER TABLE public.worker_profiles
  ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS verification_notes text,
  ADD COLUMN IF NOT EXISTS verified_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS verified_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_worker_profiles_verified ON public.worker_profiles(is_verified);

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
  NEW.is_verified := OLD.is_verified;
  NEW.verification_notes := OLD.verification_notes;
  NEW.verified_by := OLD.verified_by;
  NEW.verified_at := OLD.verified_at;
  RETURN NEW;
END;
$$;

-- 2. Job Approval & Moderation Columns + Safe Status Constraint
DO $$
DECLARE
  con_name text;
BEGIN
  SELECT c.conname INTO con_name
  FROM pg_constraint c
  JOIN pg_class t ON t.oid = c.conrelid
  JOIN pg_namespace n ON n.oid = t.relnamespace
  WHERE n.nspname = 'public'
    AND t.relname = 'jobs'
    AND c.contype = 'c'
    AND pg_get_constraintdef(c.oid) ILIKE '%status%';

  IF con_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.jobs DROP CONSTRAINT %I', con_name);
  END IF;
END;
$$;

ALTER TABLE public.jobs
  ADD CONSTRAINT jobs_status_check
  CHECK (status IN ('open', 'pending_review', 'rejected', 'filled', 'paused', 'closed', 'removed'));

ALTER TABLE public.jobs
  ADD COLUMN IF NOT EXISTS moderation_notes text,
  ADD COLUMN IF NOT EXISTS moderated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS moderated_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_jobs_moderated_by ON public.jobs(moderated_by);

CREATE OR REPLACE FUNCTION private.guard_job_moderation_integrity()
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

  -- Non-admins can never un-reject, un-remove, or self-approve a pending job
  IF OLD.status IN ('pending_review', 'rejected', 'removed') AND NEW.status IS DISTINCT FROM OLD.status THEN
    NEW.status := OLD.status;
  END IF;

  IF NEW.status IN ('rejected', 'removed') AND OLD.status IS DISTINCT FROM NEW.status THEN
    NEW.status := OLD.status;
  END IF;

  NEW.moderation_notes := OLD.moderation_notes;
  NEW.moderated_by := OLD.moderated_by;
  NEW.moderated_at := OLD.moderated_at;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_job_moderation_integrity ON public.jobs;
CREATE TRIGGER trg_guard_job_moderation_integrity
  BEFORE UPDATE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION private.guard_job_moderation_integrity();

-- 3. Authenticated Admin Audit Log & Notification Insert Policies
GRANT INSERT ON public.audit_logs TO authenticated;
DROP POLICY IF EXISTS "audit_logs_admin_insert" ON public.audit_logs;
CREATE POLICY "audit_logs_admin_insert" ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (private.is_admin() AND actor_id = (select auth.uid()));

GRANT INSERT ON public.notifications TO authenticated;
DROP POLICY IF EXISTS "notifications_admin_insert" ON public.notifications;
CREATE POLICY "notifications_admin_insert" ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (private.is_admin());

-- 4. Seed Default Platform Configuration in platform_settings
INSERT INTO public.platform_settings (key, value, description)
VALUES (
  'platform_config',
  jsonb_build_object(
    'requireJobApproval', false,
    'requireEmployerVerificationToPost', false,
    'allowWorkerRegistration', true,
    'allowEmployerRegistration', true,
    'maintenanceBannerEnabled', false,
    'supportEmail', 'support@udyogamitra.in',
    'supportPhone', '+91 80000 00000'
  ),
  'Core UdyogaMitra governance and moderation configuration'
)
ON CONFLICT (key) DO NOTHING;

-- 5. Trusted Initial Admin Grant Helper (Callable ONLY by postgres / service_role in SQL Editor)
CREATE OR REPLACE FUNCTION private.grant_admin_access_by_email(
  p_email text,
  p_role_level text DEFAULT 'super_admin'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  target_user record;
  clean_email text;
  safe_level text;
BEGIN
  clean_email := lower(trim(p_email));
  IF clean_email IS NULL OR clean_email = '' THEN
    RAISE EXCEPTION 'Email address is required.';
  END IF;

  safe_level := CASE
    WHEN p_role_level IN ('moderator', 'admin', 'super_admin') THEN p_role_level
    ELSE 'super_admin'
  END;

  SELECT id, email, raw_user_meta_data, phone
  INTO target_user
  FROM auth.users
  WHERE lower(email) = clean_email
  LIMIT 1;

  IF target_user.id IS NULL THEN
    RAISE EXCEPTION 'No auth.users account found for %. Create the user in Supabase Authentication -> Users first.', clean_email;
  END IF;

  INSERT INTO public.profiles (id, role, full_name, email, mobile_number, is_active, is_suspended)
  VALUES (
    target_user.id,
    'admin',
    COALESCE(NULLIF(trim(target_user.raw_user_meta_data->>'full_name'), ''), 'UdyogaMitra Administrator'),
    target_user.email,
    CASE
      WHEN target_user.phone IS NOT NULL AND target_user.phone <> ''
        THEN CASE WHEN left(target_user.phone, 1) = '+' THEN target_user.phone ELSE '+' || target_user.phone END
      ELSE NULL
    END,
    true,
    false
  )
  ON CONFLICT (id) DO UPDATE SET
    role = 'admin',
    is_active = true,
    is_suspended = false,
    suspension_reason = NULL;

  INSERT INTO public.admin_roles (user_id, role_level, permissions)
  VALUES (
    target_user.id,
    safe_level,
    ARRAY['manage_users', 'verify_employers', 'verify_workers', 'moderate_jobs', 'view_audit_logs', 'manage_taxonomy', 'manage_settings']
  )
  ON CONFLICT (user_id) DO UPDATE SET
    role_level = safe_level,
    permissions = ARRAY['manage_users', 'verify_employers', 'verify_workers', 'moderate_jobs', 'view_audit_logs', 'manage_taxonomy', 'manage_settings'];

  INSERT INTO public.audit_logs (actor_id, actor_role, action, entity_type, entity_id, details)
  VALUES (
    target_user.id,
    'admin',
    'admin_access_granted',
    'admin_roles',
    target_user.id::text,
    jsonb_build_object('email', clean_email, 'role_level', safe_level, 'method', 'trusted_sql_grant')
  );

  RETURN target_user.id;
END;
$$;

REVOKE ALL ON FUNCTION private.grant_admin_access_by_email(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.grant_admin_access_by_email(text, text) FROM anon;
REVOKE ALL ON FUNCTION private.grant_admin_access_by_email(text, text) FROM authenticated;
