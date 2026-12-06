import React, { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getJobById } from '@/lib/data/jobs-repository';
import { getServerSessionContext } from '@/lib/auth/session';
import { JobDetailsClient } from '@/components/jobs/JobDetailsClient';
import { LogoLoader } from '@/components/ui/LogoLoader';

async function JobDetailsLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSessionContext();
  const job = await getJobById(id, { exposeContact: session.authenticated });

  if (!job) {
    notFound();
  }

  return (
    <JobDetailsClient
      job={job}
      authenticated={session.authenticated}
      userRole={session.profile?.role ?? null}
    />
  );
}

export default function JobDetailsPage(props: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex max-w-6xl justify-center px-4 py-16">
          <LogoLoader variant="route" label="Loading job details..." />
        </div>
      }
    >
      <JobDetailsLoader params={props.params} />
    </Suspense>
  );
}
