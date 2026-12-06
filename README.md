# UdyogaMitra — AI-Powered Local Job & Skill Matching Portal

**Tagline:** *"Connecting Skills. Creating Opportunities."*

UdyogaMitra is a full-stack employment portal built for daily-wage workers and local employers across India (construction, masonry, agriculture, factories, shops, restaurants, driving, delivery, and more), designed with high-contrast accessibility, voice search, and **Kannada (`ಕನ್ನಡ`), English, and Hindi (`हिन्दी`)** support.

---

## Core Architecture & Tech Stack

- **Frontend & Server APIs:** Next.js 16 (App Router, TypeScript, Node.js Fluid Compute)
- **Styling & Animation:** Tailwind CSS v4, Lucide React, Framer Motion
- **Backend, Auth, PostgreSQL & Storage:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`, Row Level Security across 21 tables)
- **AI Integration:** Vercel AI SDK 7 (`ai`) with Vercel AI Gateway (`VERCEL_OIDC_TOKEN` / `AI_GATEWAY_API_KEY`) or Gemini/OpenAI fallback + deterministic hybrid matching & grounded chatbot fallback
- **Maps:** OpenStreetMap + Leaflet interactive discovery (zero API key required) + optional Google Maps link integration
- **PWA & Accessibility:** Web Speech API Voice Search (`en-IN`, `kn-IN`, `hi-IN`), QR worker profile sharing (`qrcode`), offline static shell caching (`public/sw.js`)

---

## Quick Setup & Installation

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Variables

Copy `.env.example` to `.env.local` (or pull from Vercel via `vercel env pull .env.local --yes`):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `AI_GATEWAY_API_KEY` or `VERCEL_OIDC_TOKEN` (optional; deterministic hybrid AI fallback works out of the box)
- `GEMINI_API_KEY` / `OPENAI_API_KEY` (optional direct AI fallbacks)
- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` (optional; OpenStreetMap Leaflet is active by default)
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER` (optional SMS notifications)

### 3. Provision & Migrate Supabase Database

Run the SQL files in order inside the **Supabase SQL Editor** (see [`supabase/README.md`](supabase/README.md)):

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_rls_and_storage.sql`
3. `supabase/migrations/003_functions_and_analytics.sql`
4. `supabase/migrations/004_security_hardening.sql`
5. `supabase/migrations/005_advisor_hardening.sql`
6. `supabase/migrations/006_phone_otp_auth.sql`
7. `supabase/migrations/007_admin_access_system.sql`
8. `supabase/seed.sql`

### 4. Authorize an Initial Admin Account (Secure RBAC)

No admin passwords or backdoors are ever hardcoded. After creating a user inside **Supabase Dashboard -> Authentication -> Users**, elevate that account via the Supabase SQL Editor:

```sql
SELECT private.grant_admin_access_by_email('your-admin@example.com');
```

Or run the CLI helper when `SUPABASE_SERVICE_ROLE_KEY` is configured:

```bash
npm run admin:grant -- --email=your-admin@example.com
```

Then sign in via [`/admin/login`](/admin/login).

Optional development demo data (clearly marked `is_demo = true`):

```bash
npm run db:seed-demo
```

### 5. Run Locally

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) and inspect live configuration status at [http://localhost:3000/setup](http://localhost:3000/setup).

---

## Testing & Verification

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

---

## Security & Privacy Highlights

- **Strict Row Level Security (RLS):** Enabled on all 21 database tables (`profiles`, `worker_profiles`, `worker_private_details`, `employer_profiles`, `jobs`, `job_applications`, `work_history`, `audit_logs`, etc.).
- **Financial & Address Privacy:** Worker bank/UPI preferences are isolated inside `worker_private_details` (self-only RLS). Exact street addresses are never publicly exposed.
- **No Self-Registered Admins:** Administrator access requires an explicit `admin_roles` entry + `profiles.role = 'admin'`, enforced at PostgreSQL trigger, RLS, and Next.js server boundaries.
- **Validation, Rate Limiting & Audit Logs:** Zod schemas validate every mutation; sliding-window rate limiting guards auth/AI/upload routes; sensitive actions write to `audit_logs`.

---

## Documentation

- [API Endpoints Reference](docs/API.md)
- [Supabase Migrations & Admin Setup](supabase/README.md)

---

## Deployment on Vercel

```bash
vercel link
vercel install supabase --meta region=bom1
vercel env pull .env.local --yes
vercel --prod
```
