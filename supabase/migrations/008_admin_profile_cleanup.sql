-- =============================================================================
-- UdyogaMitra - Admin Profile Cleanup & Trigger Refinement (008_admin_profile_cleanup.sql)
-- Removes empty auto-created worker_profiles rows for promoted admin accounts
-- =============================================================================

-- 1. Remove placeholder worker_profiles rows belonging to verified admin accounts
DELETE FROM public.worker_profiles wp
USING public.profiles p
WHERE wp.user_id = p.id
  AND p.role = 'admin'
  AND coalesce(wp.experience_years, 0) = 0
  AND coalesce(wp.previous_experience, '') = ''
  AND coalesce(wp.verified_completions_count, 0) = 0;

-- 2. Replace generic trigger placeholder name for existing admin profiles
UPDATE public.profiles
SET full_name = 'UdyogaMitra Administrator'
WHERE role = 'admin'
  AND full_name = 'UdyogaMitra User';

-- 3. Update private.grant_admin_access_by_email so newly promoted admins clean placeholder worker rows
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
    full_name = CASE
      WHEN public.profiles.full_name = 'UdyogaMitra User' THEN 'UdyogaMitra Administrator'
      ELSE public.profiles.full_name
    END,
    is_active = true,
    is_suspended = false,
    suspension_reason = NULL;

  DELETE FROM public.worker_profiles
  WHERE user_id = target_user.id
    AND coalesce(experience_years, 0) = 0
    AND coalesce(previous_experience, '') = ''
    AND coalesce(verified_completions_count, 0) = 0;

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

REVOKE ALL ON FUNCTION private.grant_admin_access_by_email(text, text) FROM PUBLIC, anon, authenticated;
