'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bookmark } from 'lucide-react';
import { Card, SetupRequiredBanner } from '@/components/ui/Primitives';
import { JobCardSkeleton } from '@/components/ui/Skeletons';
import { JobCard } from '@/components/jobs/JobCard';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type { Job } from '@/types/domain';

export default function SavedJobsPage() {
  const supabase = getSupabaseBrowserClient();
  const [saved, setSaved] = useState<Array<{ id: string; job_id: string; jobs: Job }>>([]);
  const [loading, setLoading] = useState(true);

  const loadSaved = async () => {
    const res = await fetch('/api/saved-jobs');
    if (res.ok) {
      const data = await res.json();
      setSaved(data.savedJobs ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    fetch('/api/saved-jobs')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setSaved(data.savedJobs ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleUnsave = async (jobId: string) => {
    await fetch(`/api/saved-jobs?jobId=${encodeURIComponent(jobId)}`, { method: 'DELETE' });
    void loadSaved();
  };

  if (!supabase) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <SetupRequiredBanner />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="bg-hero-mesh relative overflow-hidden rounded-[2rem] p-7 text-white shadow-[0_24px_60px_-24px_rgba(3,31,28,0.5)]">
        <div className="bg-aurora-grid pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative flex items-center gap-4">
          <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-white/12 text-[#FDBA74] ring-1 ring-white/20 backdrop-blur-md">
            <Bookmark className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
              Saved Favourite Jobs
            </h1>
            <p className="text-sm text-emerald-100/80">
              Quickly revisit daily-wage opportunities you bookmarked.
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <JobCardSkeleton key={i} />
          ))}
        </div>
      ) : saved.length === 0 ? (
        <Card className="mt-6 p-8 text-center">
          <p className="font-bold text-[#0F2928]">No saved jobs yet.</p>
          <Link
            href="/find-jobs"
            className="mt-3 inline-flex min-h-10 items-center rounded-xl bg-[#0D4946] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#093533]"
          >
            Browse Jobs
          </Link>
        </Card>
      ) : (
        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {saved.map((item) => (
            <JobCard
              key={item.id}
              job={item.jobs}
              isSaved={true}
              onToggleSave={handleUnsave}
            />
          ))}
        </div>
      )}
    </div>
  );
}
