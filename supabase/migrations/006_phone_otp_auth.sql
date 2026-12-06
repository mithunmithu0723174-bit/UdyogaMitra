-- =============================================================================
-- UdyogaMitra - Phone OTP Auth Hardening & RLS Policy Migration (006_phone_otp_auth.sql)
-- Reuses existing auth.users, public.profiles, worker_profiles, employer_profiles
-- Adds E.164 phone normalization in auth user trigger and strict authenticated INSERT RLS
-- =============================================================================

-- 1. Harden Auth User Bootstrap Trigger for Phone OTP & Metadata Normalization
CREATE OR REPLACE FUNCTION private.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role text;
  user_name text;
  raw_phone text;
  user_phone text;
  worker_wage integer;
BEGIN
  -- Never allow self-registration as 'admin' via auth metadata
  requested_role := COALESCE(NEW.raw_user_meta_data->>'role', 'worker');
  IF requested_role NOT IN ('worker', 'employer') THEN
    requested_role := 'worker';
  END IF;

  user_name := COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'full_name'), ''), 'UdyogaMitra User');

  -- GoTrue stores NEW.phone without leading '+' (e.g. '919876543210'); normalize cleanly to '+91...'
  raw_phone := NULLIF(trim(COALESCE(NEW.raw_user_meta_data->>'mobile_number', NEW.phone, '')), '');
  IF raw_phone IS NOT NULL THEN
    IF left(raw_phone, 1) <> '+' THEN
      user_phone := '+' || regexp_replace(raw_phone, '[^0-9]', '', 'g');
    ELSE
      user_phone := '+' || regexp_replace(raw_phone, '[^0-9]', '', 'g');
    END IF;
    IF char_length(user_phone) < 11 THEN
      user_phone := NULL;
    END IF;
  ELSE
    user_phone := NULL;
  END IF;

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
  ON CONFLICT (id) DO UPDATE SET
    mobile_number = COALESCE(public.profiles.mobile_number, EXCLUDED.mobile_number),
    email = COALESCE(public.profiles.email, EXCLUDED.email);

  IF requested_role = 'worker' THEN
    worker_wage := CASE
      WHEN (NEW.raw_user_meta_data->>'expected_daily_wage') ~ '^[0-9]{1,6}$'
        THEN (NEW.raw_user_meta_data->>'expected_daily_wage')::integer
      ELSE NULL
    END;

    INSERT INTO public.worker_profiles (
      user_id,
      state,
      district,
      city_or_village,
      current_location_approx,
      expected_daily_wage
    )
    VALUES (
      NEW.id,
      COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'state'), ''), 'Karnataka'),
      COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'district'), ''), ''),
      COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'city_or_village'), ''), ''),
      COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'current_location_approx'), ''), ''),
      worker_wage
    )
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
      business_address,
      state,
      district
    )
    VALUES (
      NEW.id,
      COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'business_name'), ''), user_name || ' Enterprise'),
      COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'owner_name'), ''), user_name),
      COALESCE(user_phone, ''),
      NEW.email,
      COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'business_category'), ''), 'General'),
      COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'business_location'), ''), 'Bengaluru, Karnataka'),
      COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'business_address'), ''), 'Pending address update'),
      COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'state'), ''), 'Karnataka'),
      COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'district'), ''), '')
    )
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

-- 2. Strict Authenticated Profile Insert RLS (Fallback if profile creation runs under user session)
-- Prevents authenticated users from inserting admin accounts or accounts for other UIDs.
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "profiles_insert_own_non_privileged" ON public.profiles;
CREATE POLICY "profiles_insert_own_non_privileged" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (
    (select auth.uid()) = id
    AND role IN ('worker', 'employer')
    AND is_suspended = false
    AND is_active = true
  );
