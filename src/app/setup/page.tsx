import React, { Suspense } from 'react';
import Link from 'next/link';
import { CheckCircle2, Database, KeyRound, Map, MessageSquare, Sparkles, XCircle } from 'lucide-react';
import { getSetupDiagnostics, isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { Badge, Card } from '@/components/ui/Primitives';

export const dynamic = 'force-dynamic';

async function SetupDiagnosticsContent() {
  const diag = getSetupDiagnostics();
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
          ? 'Google Maps API key configured alongside OpenStreetMap Leaflet.'
          : 'OpenStreetMap + Leaflet active out of the box (zero API key required).',
      icon: Map,
    },
    {
      name: 'SMS Notifications (Optional)',
      ok: diag.smsConfigured,
      detail: diag.smsConfigured
        ? 'Twilio SMS gateway configured.'
        : 'Optional: Add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER for SMS alerts.',
      icon: MessageSquare,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant={diag.supabaseConfigured && schemaReady ? 'green' : 'amber'}>
            System Configuration & Setup Diagnostics
          </Badge>
          <h1 className="mt-3 text-3xl font-extrabold text-slate-900">
            UdyogaMitra Environment & Database Setup
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Inspect active services, missing environment keys, and database migration steps. Secret values are never displayed.
          </p>
        </div>
        <Link
          href="/find-jobs"
          className="inline-flex min-h-11 items-center rounded-xl bg-[#10243A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B1B2C]"
        >
          Browse Jobs
        </Link>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {checks.map((item) => (
          <Card key={item.name} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <item.icon className="h-5 w-5 text-[#10243A]" />
                <h2 className="text-base font-bold text-slate-900">{item.name}</h2>
              </div>
              {item.ok ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#059669]" />
              ) : (
                <XCircle className="h-5 w-5 shrink-0 text-amber-600" />
              )}
            </div>
            <p className="mt-2 text-sm text-slate-600">{item.detail}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-8 p-6">
        <h2 className="text-lg font-extrabold text-slate-900">
          Quick Setup Checklist (Vercel + Supabase)
        </h2>
        <ol className="mt-4 list-decimal space-y-2.5 pl-5 text-sm text-slate-700">
          <li>
            Accept Supabase Marketplace terms on Vercel or create a free Supabase project, then run{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">
              vercel install supabase --meta region=bom1
            </code>{' '}
            and{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">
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
            <code className="font-mono text-xs">supabase/seed.sql</code>.
          </li>
          <li>
            Optional demo jobs & accounts for testing:{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">
              npm run db:seed-demo
            </code>
          </li>
          <li>
            Missing env vars right now:{' '}
            {diag.missingEnvKeys.length === 0 ? (
              <span className="font-bold text-[#059669]">None! All core keys are present.</span>
            ) : (
              <span className="font-mono text-xs font-bold text-rose-700">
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
        <div className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-slate-500">
          Checking setup diagnostics...
        </div>
      }
    >
      <SetupDiagnosticsContent />
    </Suspense>
  );
}
