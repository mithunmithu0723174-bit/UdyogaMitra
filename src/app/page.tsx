import React, { Suspense } from 'react';
import { getPublicStats, listCategories, searchJobs } from '@/lib/data/jobs-repository';
import { LandingClient } from '@/components/home/LandingClient';

async function LandingContent() {
  const [categories, jobsResult, stats] = await Promise.all([
    listCategories(),
    searchJobs({ includeDemo: true }),
    getPublicStats(),
  ]);

  return (
    <LandingClient
      categories={categories}
      featuredJobs={jobsResult.jobs}
      stats={stats}
      dataSource={jobsResult.source}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm font-semibold text-slate-500">
          Loading UdyogaMitra...
        </div>
      }
    >
      <LandingContent />
    </Suspense>
  );
}
