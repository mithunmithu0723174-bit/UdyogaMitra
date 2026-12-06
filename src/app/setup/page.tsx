import React, { Suspense } from 'react';
import Link from 'next/link';
import { CheckCircle2, Database, KeyRound, Map, MessageSquare, ShieldCheck, Sparkles, XCircle } from 'lucide-react';
import { getSetupDiagnostics, isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { probeSupabasePhoneAuth } from '@/lib/auth/phone-provider-status';
import { Badge, Card } from '@/components/ui/Primitives';
import { LogoLoader } from '@/components/ui/LogoLoader';

export const dynamic = 'force-dynamic';

async function SetupDiagnosticsContent() {
  const [diag, phoneStatus] = await Promise.all([
    Promise.resolve(getSetupDiagnostics()),
    probeSupabasePhoneAuth(),
  ]);
  let schemaReady = false;
  let categoriesCount = 0;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { count, error } = await supabase
        .from('job_categories')
        .select('*', { count: 'exact', head: true });
      if (!error) {
        schemaReady = true;
        categoriesCount = count ?? 0;
      }
    }
  }

  const checks = [
    {
      name: 'Supabase URL & Anon Key',
      ok: diag.supabaseConfigured,
      detail: diag.supabaseConfigured
        ? 'NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are configured.'
        : 'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY.',
      icon: Database,
    },
    {
      name: 'Supabase Service Role Key',
      ok: diag.serviceRoleConfigured,
      detail: diag.serviceRoleConfigured
        ? 'SUPABASE_SERVICE_ROLE_KEY is configured for server-side registration & admin ops.'
        : 'Missing SUPABASE_SERVICE_ROLE_KEY in server environment.',
      icon: KeyRound,
    },
    {
      name: 'PostgreSQL Schema & Seeded Categories',
      ok: schemaReady,
      detail: schemaReady
        ? `Connected to Supabase PostgreSQL (${categoriesCount} active job categories found).`
        : 'Run supabase/migrations/001, 002, 003 and supabase/seed.sql in Supabase SQL Editor.',
      icon: Database,
    },
    {
      name: 'AI Integration Engine',
      ok: true,
      detail:
        diag.aiMode === 'rule_based_fallback'
          ? 'Deterministic hybrid matching & grounded assistant active (add AI_GATEWAY_API_KEY or GEMINI_API_KEY for LLM generation).'
          : `Active LLM mode: ${diag.aiMode} (with automatic deterministic fallback).`,
      icon: Sparkles,
    },
    {
      name: 'Maps Discovery',
      ok: true,
      detail:
        diag.mapsMode === 'google_maps'
          ? 'Google Maps JavaScript API configured alongside OpenStreetMap Leaflet fallback.'
          : 'Google Maps directions & OpenStreetMap Leaflet active out of the box (set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY for live Google Maps tiles & interactive picker).',
      icon: Map,
    },
    {
      name: 'Supabase Phone OTP & SMS Provider',
      ok: phoneStatus.phoneProviderEnabled,
      detail: phoneStatus.phoneProviderEnabled
        ? `Live Supabase Auth Phone provider is enabled (SMS backend: ${phoneStatus.smsProvider ?? 'configured'}, autoconfirm: ${phoneStatus.phoneAutoconfirm ? 'on' : 'off'}).`
        : phoneStatus.probeError
          ? `Could not reach Supabase Auth settings probe (${phoneStatus.probeError}). Verify Authentication -> Providers -> Phone in Supabase Dashboard.`
          : `Live Supabase Auth check returned external.phone = false (configured backend: ${phoneStatus.smsProvider ?? 'not configured'}). Enable Phone Provider & add Twilio / MSG91 + India DLT credentials in Supabase Dashboard -> Authentication -> Providers -> Phone.`,
      icon: MessageSquare,
    },
    {
      name: 'OTP Anti-Spam CAPTCHA & Rate Limiting',
      ok: true,
      detail:
        diag.captchaMode === 'cloudflare_turnstile'
          ? 'Cloudflare Turnstile widget & server siteverify active alongside sliding-window IP/phone rate limits.'
          : 'Server-signed anti-spam challenge & sliding-window rate limits active (add NEXT_PUBLIC_TURNSTILE_SITE_KEY + TURNSTILE_SECRET for Cloudflare Turnstile).',
      icon: ShieldCheck,
    },
    {
      name: 'RBAC Admin Access & Security Audit',
      ok: diag.supabaseConfigured && schemaReady,
      detail:
        'Protected /admin routes verify both profiles.role = admin and admin_roles table membership. Visit /admin/login after authorizing an admin user via SQL or npm run admin:grant.',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant={diag.supabaseConfigured && schemaReady ? 'teal' : 'saffron'}>
            System Configuration &amp; Setup Diagnostics
          </Badge>
          <h1 className="mt-3 font-heading text-3xl font-extrabold text-[#0F2928]">
            UdyogaMitra Environment &amp; Database Setup
          </h1>
          <p className="mt-1 text-sm text-[#526A68]">
            Inspect active services, missing environment keys, and database migration steps. Secret values are never displayed.
          </p>
        </div>
        <Link
          href="/find-jobs"
          className="inline-flex min-h-11 items-center rounded-xl bg-[#0D4946] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#093533]"
        >
          Browse Jobs
        </Link>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {checks.map((item) => (
          <Card key={item.name} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <item.icon className="h-5 w-5 text-[#0D4946]" />
                <h2 className="font-heading text-base font-bold text-[#0F2928]">{item.name}</h2>
              </div>
              {item.ok ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#138985]" />
              ) : (
                <XCircle className="h-5 w-5 shrink-0 text-[#E47B00]" />
              )}
            </div>
            <p className="mt-2 text-sm text-[#526A68]">{item.detail}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-8 p-6">
        <h2 className="font-heading text-lg font-extrabold text-[#0F2928]">
          Quick Setup Checklist (Vercel + Supabase)
        </h2>
        <ol className="mt-4 list-decimal space-y-2.5 pl-5 text-sm text-[#0F2928]">
          <li>
            Accept Supabase Marketplace terms on Vercel or create a free Supabase project, then run{' '}
            <code className="rounded bg-[#FAF7F0] px-1.5 py-0.5 font-mono text-xs text-[#0D4946]">
              vercel install supabase --meta region=bom1
            </code>{' '}
            and{' '}
            <code className="rounded bg-[#FAF7F0] px-1.5 py-0.5 font-mono text-xs text-[#0D4946]">
              vercel env pull .env.local --yes
            </code>.
          </li>
          <li>
            Execute SQL files in Supabase SQL Editor in order:{' '}
            <code className="font-mono text-xs">001</code> →{' '}
            <code className="font-mono text-xs">002</code> →{' '}
            <code className="font-mono text-xs">003</code> →{' '}
            <code className="font-mono text-xs">004</code> →{' '}
            <code className="font-mono text-xs">005</code> →{' '}
            <code className="font-mono text-xs">006</code> →{' '}
            <code className="font-mono text-xs">007</code> →{' '}
            <code className="font-mono text-xs">supabase/seed.sql</code>.
          </li>
          <li>
            Authorize your first Admin account safely (create the user in Supabase Auth → Users first, then run in Supabase SQL Editor):{' '}
            <code className="rounded bg-[#FAF7F0] px-1.5 py-0.5 font-mono text-xs text-[#0D4946]">
              SELECT private.grant_admin_access_by_email(&apos;your-admin@example.com&apos;);
            </code>{' '}
            or run{' '}
            <code className="rounded bg-[#FAF7F0] px-1.5 py-0.5 font-mono text-xs text-[#0D4946]">
              npm run admin:grant -- --email=your-admin@example.com
            </code>.
          </li>
          <li>
            Optional demo jobs &amp; accounts for testing:{' '}
            <code className="rounded bg-[#FAF7F0] px-1.5 py-0.5 font-mono text-xs text-[#0D4946]">
              npm run db:seed-demo
            </code>
          </li>
          <li>
            Missing env vars right now:{' '}
            {diag.missingEnvKeys.length === 0 ? (
              <span className="font-bold text-[#138985]">None! All core keys are present.</span>
            ) : (
              <span className="font-mono text-xs font-bold text-[#D9383A]">
                {diag.missingEnvKeys.join(', ')}
              </span>
            )}
          </li>
        </ol>
      </Card>
    </div>
  );
}

export default function SetupPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex max-w-5xl justify-center px-4 py-16">
          <LogoLoader variant="route" label="Checking setup diagnostics..." />
        </div>
      }
    >
      <SetupDiagnosticsContent />
    </Suspense>
  );
}
