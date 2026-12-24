'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ClipboardList } from 'lucide-react';
import { Badge, Card, SetupRequiredBanner } from '@/components/ui/Primitives';
import { ListRowsSkeleton } from '@/components/ui/Skeletons';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';

interface AppRow {
  id: string;
  job_id: string;
  status: string;
  compatibility_score: number | null;
  applied_at: string;
  jobs?: { id: string; title: string; work_location: string; daily_wage_min: number; daily_wage_max: number } | null;
}

const TIMELINE_STEPS = ['applied', 'viewed', 'shortlisted', 'accepted', 'completed'];

export default function ApplicationsPage() {
  const supabase = getSupabaseBrowserClient();
  const [applications, setApplications] = useState<AppRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/applications')
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) setError(data.error || 'Sign in to track applications.');
        else setApplications(data.applications ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  if (!supabase) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <SetupRequiredBanner />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="bg-hero-mesh relative overflow-hidden rounded-[2rem] p-7 text-white shadow-[0_24px_60px_-24px_rgba(3,31,28,0.5)]">
        <div className="bg-aurora-grid pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative flex items-center gap-4">
          <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-white/12 text-[#34D399] ring-1 ring-white/20 backdrop-blur-md">
            <ClipboardList className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
              Application Tracking
            </h1>
            <p className="text-sm text-emerald-100/80">
              Real-time progress across Applied, Viewed, Shortlisted, Accepted, and Completed stages.
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="mt-6">
          <ListRowsSkeleton count={4} />
        </div>
      ) : error ? (
        <Card className="mt-6 p-6 text-sm font-semibold text-[#0F2928]">
          {error}{' '}
          <Link href="/login?next=/applications" className="text-[#0D4946] underline">
            Sign In
          </Link>
        </Card>
      ) : applications.length === 0 ? (
        <Card className="mt-6 p-8 text-center">
          <p className="font-bold text-[#0F2928]">No applications found.</p>
          <Link
            href="/find-jobs"
            className="mt-3 inline-flex min-h-10 items-center rounded-xl bg-[#0D4946] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#093533]"
          >
            Find Jobs
          </Link>
        </Card>
      ) : (
        <div className="mt-6 space-y-4">
          {applications.map((app) => {
            const currentIdx = TIMELINE_STEPS.indexOf(app.status);
            return (
              <Card key={app.id} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-heading text-lg font-bold text-[#0F2928]">
                      {app.jobs?.title ?? 'Job Application'}
                    </h2>
                    <p className="text-xs text-[#526A68]">
                      {app.jobs?.work_location} • Applied{' '}
                      {new Date(app.applied_at).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <Badge
                    variant={
                      app.status === 'accepted' || app.status === 'completed'
                        ? 'teal'
                        : app.status === 'rejected' || app.status === 'withdrawn'
                        ? 'red'
                        : app.status === 'shortlisted'
                        ? 'saffron'
                        : 'blue'
                    }
                  >
                    {app.status.toUpperCase()}
                  </Badge>
                </div>

                {currentIdx >= 0 && (
                  <div className="mt-4 grid grid-cols-5 gap-2">
                    {TIMELINE_STEPS.map((step, idx) => (
                      <div key={step} className="text-center">
                        <div
                          className={`h-2 rounded-full ${
                            idx <= currentIdx ? 'bg-[#138985]' : 'bg-[#EFE9DA]'
                          }`}
                        />
                        <span className="mt-1 block text-[11px] font-semibold capitalize text-[#526A68]">
                          {step}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
