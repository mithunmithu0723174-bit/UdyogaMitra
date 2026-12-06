import React, { Suspense } from 'react';
import { listCategories, searchJobs } from '@/lib/data/jobs-repository';
import { FindJobsClient } from '@/components/jobs/FindJobsClient';

async function FindJobsContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; location?: string }>;
}) {
  const params = await searchParams;
  const [categories, jobsResult] = await Promise.all([
    listCategories(),
    searchJobs({ includeDemo: true }),
  ]);

  return (
    <FindJobsClient
      initialJobs={jobsResult.jobs}
      categories={categories}
      dataSource={jobsResult.source}
      initialQuery={params.q ?? ''}
      initialCategory={params.category ?? ''}
      initialLocation={params.location ?? ''}
    />
  );
}

export default function FindJobsPage(props: {
  searchParams: Promise<{ q?: string; category?: string; location?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm font-semibold text-[#64748B]">
          Loading local jobs...
        </div>
      }
    >
      <FindJobsContent searchParams={props.searchParams} />
    </Suspense>
  );
}
