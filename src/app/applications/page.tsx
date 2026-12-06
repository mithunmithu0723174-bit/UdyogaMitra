'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ClipboardList } from 'lucide-react';
import { Badge, Card, SetupRequiredBanner } from '@/components/ui/Primitives';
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
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex items-center gap-3">
        <ClipboardList className="h-7 w-7 text-[#10243A]" />
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Application Tracking</h1>
          <p className="text-sm text-slate-600">
            Real-time progress across Applied, Viewed, Shortlisted, Accepted, and Completed stages.
          </p>
        </div>
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-slate-500">Loading applications...</p>
      ) : error ? (
        <Card className="mt-6 p-6 text-sm font-semibold text-slate-700">
          {error}{' '}
          <Link href="/login?next=/applications" className="text-[#10243A] underline">
            Sign In
          </Link>
        </Card>
      ) : applications.length === 0 ? (
        <Card className="mt-6 p-8 text-center">
          <p className="font-bold text-slate-800">No applications found.</p>
          <Link
            href="/find-jobs"
            className="mt-3 inline-flex min-h-10 items-center rounded-xl bg-[#10243A] px-4 py-2 text-sm font-semibold text-white"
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
                    <h2 className="text-lg font-bold text-slate-900">
                      {app.jobs?.title ?? 'Job Application'}
                    </h2>
                    <p className="text-xs text-slate-600">
                      {app.jobs?.work_location} • Applied{' '}
                      {new Date(app.applied_at).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <Badge
                    variant={
                      app.status === 'accepted' || app.status === 'completed'
                        ? 'green'
                        : app.status === 'rejected' || app.status === 'withdrawn'
                        ? 'red'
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
                            idx <= currentIdx ? 'bg-[#059669]' : 'bg-slate-200'
                          }`}
                        />
                        <span className="mt-1 block text-[11px] font-semibold capitalize text-slate-600">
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
