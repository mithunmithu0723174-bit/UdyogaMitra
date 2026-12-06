# Supabase Database Setup for UdyogaMitra

## 1. Migration Order

Run the SQL files in the Supabase SQL Editor (or via `supabase db push` / `psql`) in this exact order:

1. [`migrations/001_initial_schema.sql`](./migrations/001_initial_schema.sql) — Creates all 21 core tables (`profiles`, `worker_profiles`, `worker_private_details`, `employer_profiles`, `admin_roles`, `skills`, `worker_skills`, `job_categories`, `jobs`, `job_applications`, `saved_jobs`, `job_matches`, `notifications`, `conversations`, `messages`, `employer_verifications`, `reports`, `reviews`, `work_history`, `platform_settings`, `audit_logs`), indexes, constraints, and the `handle_new_auth_user` auth trigger.
2. [`migrations/002_rls_and_storage.sql`](./migrations/002_rls_and_storage.sql) — Enables Row Level Security (RLS) on every table, isolates worker private financial details (`worker_private_details`), restricts admin operations via `public.is_admin()`, and configures `avatars` and `verification-docs` storage buckets.
3. [`migrations/003_functions_and_analytics.sql`](./migrations/003_functions_and_analytics.sql) — Adds safe aggregate stats RPC (`get_public_platform_stats`), digital work completion triggers (`sync_worker_completion_metrics`), and QR shared profile lookup (`get_shared_worker_card`).
4. [`migrations/004_security_hardening.sql`](./migrations/004_security_hardening.sql) — Applies column-level anonymous PII protection, locks `search_path` on functions, and enforces tamper-proof integrity triggers on scores, badges, work confirmations, and reviews.
5. [`migrations/005_advisor_hardening.sql`](./migrations/005_advisor_hardening.sql) — Moves `pg_trgm` to `extensions`, moves internal `SECURITY DEFINER` helpers/triggers to `private` schema, splits admin write policies, and adds covering foreign-key indexes.
6. [`migrations/006_phone_otp_auth.sql`](./migrations/006_phone_otp_auth.sql) — Adds phone normalization, duplicate phone conflict checks, and phone OTP profile initialization safeguards.
7. [`migrations/007_admin_access_system.sql`](./migrations/007_admin_access_system.sql) — Adds worker verification fields, job moderation states & triggers, admin RLS policies for `audit_logs`/`notifications`, `platform_config` defaults, and trusted `private.grant_admin_access_by_email(...)` RPC.
8. [`seed.sql`](./seed.sql) — Seeds the 20 job categories (English, Kannada, Hindi), core trade skills, announcement banner, and regional daily wage benchmarks.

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

Self-registration as `admin` is blocked at API, Zod validation, and PostgreSQL trigger levels. First create the administrator account in **Supabase Dashboard → Authentication → Users** (using email & password), then elevate it via the trusted SQL function:

```sql
SELECT private.grant_admin_access_by_email('admin@yourdomain.in', 'super_admin');
```

Or run the CLI helper when `SUPABASE_SERVICE_ROLE_KEY` is configured locally:

```bash
npm run admin:grant -- --email=admin@yourdomain.in
```

Once authorized, sign in strictly via `/admin/login`.

## 4. Mobile OTP Configuration (Twilio / SMS & India DLT)

Reference settings are documented in [`config.toml`](./config.toml). To activate genuine SMS OTP delivery:
1. Open **Supabase Dashboard → Authentication → Providers → Phone** and toggle **Enable Phone provider** ON.
2. Select **Twilio** (or MSG91 / Vonage / Textlocal) and configure your **Account SID**, **Auth Token**, and **Messaging Service SID / Verify Service SID** (or sender number).
3. Keep auto-confirm (`Confirm Phone` bypass) **disabled** in production so real 6-digit SMS verification codes are required.
4. For Indian `+91` numbers, complete **TRAI DLT** registration (Principal Entity ID, 6-character Sender Header, and approved OTP message template) with your SMS provider so carriers do not drop OTP messages.
5. Verify live activation on `/setup` or `/api/auth/otp/status` (`phoneProviderEnabled: true`).
