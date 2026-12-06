# Supabase Database Setup for UdyogaMitra

## 1. Migration Order

Run the SQL files in the Supabase SQL Editor (or via `supabase db push` / `psql`) in this exact order:

1. [`migrations/001_initial_schema.sql`](./migrations/001_initial_schema.sql) — Creates all 21 core tables (`profiles`, `worker_profiles`, `worker_private_details`, `employer_profiles`, `admin_roles`, `skills`, `worker_skills`, `job_categories`, `jobs`, `job_applications`, `saved_jobs`, `job_matches`, `notifications`, `conversations`, `messages`, `employer_verifications`, `reports`, `reviews`, `work_history`, `platform_settings`, `audit_logs`), indexes, constraints, and the `handle_new_auth_user` auth trigger.
2. [`migrations/002_rls_and_storage.sql`](./migrations/002_rls_and_storage.sql) — Enables Row Level Security (RLS) on every table, isolates worker private financial details (`worker_private_details`), restricts admin operations via `public.is_admin()`, and configures `avatars` and `verification-docs` storage buckets.
3. [`migrations/003_functions_and_analytics.sql`](./migrations/003_functions_and_analytics.sql) — Adds safe aggregate stats RPC (`get_public_platform_stats`), digital work completion triggers (`sync_worker_completion_metrics`), and QR shared profile lookup (`get_shared_worker_card`).
4. [`migrations/004_security_hardening.sql`](./migrations/004_security_hardening.sql) — Applies column-level anonymous PII protection, locks `search_path` on functions, and enforces tamper-proof integrity triggers on scores, badges, work confirmations, and reviews.
5. [`migrations/005_advisor_hardening.sql`](./migrations/005_advisor_hardening.sql) — Moves `pg_trgm` to `extensions`, moves internal `SECURITY DEFINER` helpers/triggers to `private` schema, splits admin write policies, and adds covering foreign-key indexes.
6. [`seed.sql`](./seed.sql) — Seeds the 20 job categories (English, Kannada, Hindi), core trade skills, announcement banner, and regional daily wage benchmarks.

Verify schema & security readiness anytime via:

```bash
npm run db:verify
```

## 2. Optional Development Demo Data

Live platform statistics exclude `jobs.is_demo = true` from active live counts and clearly label demo listings in the UI. To populate clearly-labelled development demo jobs and test accounts via Supabase Admin API:

```bash
npm run db:seed-demo
```

## 3. Creating the First Administrator

Self-registration as `admin` is blocked at both API and PostgreSQL trigger levels. To promote a trusted user to Administrator, run in the Supabase SQL Editor:

```sql
UPDATE public.profiles SET role = 'admin' WHERE email = 'admin@yourdomain.in';
INSERT INTO public.admin_roles (user_id, role_level)
SELECT id, 'super_admin' FROM public.profiles WHERE email = 'admin@yourdomain.in'
ON CONFLICT (user_id) DO NOTHING;
```

## 4. Mobile OTP Configuration

To enable real SMS OTP sign-in and phone verification in Supabase Auth:
1. Open **Authentication → Providers → Phone** in your Supabase Dashboard.
2. Connect Twilio, MessageBird, or Textlocal credentials.
3. Set `ENABLE_PHONE_AUTOCONFIRM=false` in production so real OTP codes are delivered via SMS.
