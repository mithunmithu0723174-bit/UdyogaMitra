import React, { Suspense } from 'react';
import { getServerSessionContext } from '@/lib/auth/session';
import { listPublicWorkers } from '@/lib/data/workers-repository';
import { FindWorkersClient } from '@/components/workers/FindWorkersClient';
import { JobCardSkeleton } from '@/components/ui/Skeletons';

export const dynamic = 'force-dynamic';

async function FindWorkersContent() {
  const session = await getServerSessionContext();
  const canViewLiveWorkers =
    session.authenticated &&
    (session.profile?.role === 'employer' || session.profile?.role === 'admin');

  const { workers, source } = await listPublicWorkers(canViewLiveWorkers, 60);

  return (
    <FindWorkersClient
      workers={workers}
      dataSource={source}
      canViewLiveWorkers={canViewLiveWorkers}
    />
  );
}

export default function FindWorkersPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <JobCardSkeleton key={i} />
            ))}
          </div>
        </div>
      }
    >
      <FindWorkersContent />
    </Suspense>
  );
}
