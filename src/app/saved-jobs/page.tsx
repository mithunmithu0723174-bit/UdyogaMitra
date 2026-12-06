'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bookmark } from 'lucide-react';
import { Card, SetupRequiredBanner } from '@/components/ui/Primitives';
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
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex items-center gap-3">
        <Bookmark className="h-7 w-7 text-[#10243A]" />
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Saved Favourite Jobs</h1>
          <p className="text-sm text-slate-600">
            Quickly revisit daily-wage opportunities you bookmarked.
          </p>
        </div>
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-slate-500">Loading saved jobs...</p>
      ) : saved.length === 0 ? (
        <Card className="mt-6 p-8 text-center">
          <p className="font-bold text-slate-800">No saved jobs yet.</p>
          <Link
            href="/find-jobs"
            className="mt-3 inline-flex min-h-10 items-center rounded-xl bg-[#10243A] px-4 py-2 text-sm font-semibold text-white"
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
