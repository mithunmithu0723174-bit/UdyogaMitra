# UdyogaMitra API Documentation

All API endpoints are implemented as Next.js Route Handlers running on Node.js (`Fluid Compute` compatible) with Zod input validation, Supabase session authentication, Role-Based Access Control (RBAC), rate limiting, and audit logging.

---

## Security Controls Across All Endpoints

- **Authentication**: Supabase Auth session verified server-side via `@supabase/ssr` (`supabase.auth.getUser()`). Never trusts client-supplied `userId` or `role`.
- **Authorization**: Role verified against `public.profiles` and `public.admin_roles` in PostgreSQL + Supabase Row Level Security (RLS).
- **Rate Limiting**: Sliding-window per-IP and per-user rate limiting (Upstash Redis when configured, bounded in-memory sliding window fallback).
- **Validation & Sanitization**: Strict Zod schemas on all request bodies and query parameters; HTML/XSS stripping on text inputs; MIME-type & size checks on uploads.
- **Audit Logging**: Privileged and sensitive actions (job creation/deletion, application decisions, account suspension, employer verification, reports, category management) write immutable rows to `public.audit_logs`.

---

## Endpoints Overview

### Health & Setup Diagnostics
- `GET /api/health` — Returns service availability, Supabase configuration status, AI engine status (`ai_gateway` | `gemini` | `rule_based_fallback`), and maps status (`google_maps` | `openstreetmap`).
- `GET /api/setup/status` — Checks missing environment variables (names only, never secret values) and verifies database schema readiness when Supabase is configured.

### Authentication & Account
- `POST /api/auth/register` — Registers a Worker or Employer (`role` restricted strictly to `worker | employer`; `admin` cannot be self-registered), creates auth user, triggers profile bootstrap.
- `POST /api/auth/logout` — Clears Supabase session cookies securely.
- `POST /api/account/profile` — Updates current user's `profiles` + role-specific `worker_profiles` (and `worker_private_details` for workers) or `employer_profiles`, recomputes worker profile completion %, and updates skills.
- `POST /api/account/upload-photo` — Validates MIME (`jpeg|png|webp`) & size (`<= 2MB`), uploads avatar to Supabase Storage `avatars` bucket under `${userId}/...`, updates `profiles.avatar_url`.
- `DELETE /api/account/delete` — Permanently deletes or deactivates the authenticated user's account via `SUPABASE_SERVICE_ROLE_KEY`, logs audit event, and signs out.

### Jobs & Discovery
- `GET /api/jobs` — Search & filter jobs (`q`, `category`, `location`, `district`, `pinCode`, `minWage`, `maxWage`, `experience`, `jobType`, `emergency`, `lat`, `lng`, `radiusKm`, `includeDemo`). Automatically computes distance when `lat`/`lng` provided and masks private contact phone numbers unless authorized.
- `POST /api/jobs` — *(Employer only)* Creates a validated job posting, computes geocoded coordinates if supplied, and writes an audit log.
- `GET /api/jobs/[id]` — Returns full job details, employer verification status, verified reviews, and masked/authorized contact details.
- `PATCH /api/jobs/[id]` — *(Owning Employer or Admin)* Updates job fields or status (`open | filled | paused | closed`).
- `DELETE /api/jobs/[id]` — *(Owning Employer or Admin)* Deletes or soft-removes a job posting and logs to `audit_logs`.

### Applications & Work Completion
- `GET /api/applications` — *(Authenticated)* Returns worker's own applications or employer's incoming applications for their jobs.
- `POST /api/applications` — *(Worker only)* Submits an application (`unique(job_id, worker_id)` prevents duplicates), stores compatibility score, creates employer notification.
- `PATCH /api/applications/[id]` — *(Worker or Owning Employer)* Handles status transitions (`viewed`, `shortlisted`, `accepted`, `rejected`, `withdrawn`, `completed`), creates `work_history` on acceptance, updates notifications, and writes audit logs.
- `POST /api/work-history/[id]/confirm` — *(Worker or Employer participant)* Records digital work completion confirmation; when both confirm, marks work completed and updates `verified_completions_count`.

### Saved Jobs & Notifications & Messaging
- `GET /api/saved-jobs` & `POST /api/saved-jobs` & `DELETE /api/saved-jobs` — *(Worker only)* Manage favourite jobs.
- `GET /api/notifications` & `PATCH /api/notifications` — List notifications and mark read/all-read.
- `GET /api/conversations` & `POST /api/conversations` — Privacy-preserving worker-employer threads with explicit contact-sharing consent toggles.
- `GET /api/conversations/[id]/messages` & `POST /api/conversations/[id]/messages` — Send and read messages inside an authorized conversation.

### AI Matching & UdyogaMitra Assistant
- `POST /api/ai/match` — Computes compatibility scores (`0-100%`), skill gap analysis, wage comparison, distance scoring, and human-readable explanations using a hybrid rule-based + Vercel AI SDK (`generateText` / `Output.object`) pipeline with automatic deterministic fallback.
- `POST /api/ai/chat` — UdyogaMitra Assistant endpoint supporting English, Kannada (`kn`), and Hindi (`hi`). Queries real database records for live jobs and employer verification badges so the assistant never fabricates jobs or verification statuses.
- `POST /api/ai/profile-enhance` — Generates concise, professional worker bio/skill descriptions or employer job descriptions in the selected language, with deterministic template fallback when AI API is unavailable.

### Verification, Reporting & Admin
- `POST /api/employer/verification` — *(Employer only)* Uploads verification document to private `verification-docs` bucket and submits `employer_verifications` record.
- `POST /api/reports` — *(Authenticated)* Reports suspicious jobs, employers, workers, or messages.
- `GET /api/admin/overview` — *(Admin only)* Platform analytics, counts, pending verifications, open reports, category demand, location distribution, and audit logs.
- `PATCH /api/admin/users/[id]` — *(Admin only)* Suspend/activate user accounts with audit log.
- `PATCH /api/admin/verifications/[id]` — *(Admin only)* Approve/reject employer verification and grant/revoke `verification_badge`.
- `PATCH /api/admin/reports/[id]` — *(Admin only)* Resolve/dismiss reports and optionally remove fraudulent jobs.
- `POST /api/admin/categories` & `POST /api/admin/skills` — *(Admin only)* Create new job categories or skills.
- `POST /api/admin/announcements` — *(Admin only)* Update global platform announcement in `platform_settings`.
- `GET /api/admin/export` — *(Admin only)* Exports platform jobs, applications, users, or audit logs in RFC-4180 CSV format.
