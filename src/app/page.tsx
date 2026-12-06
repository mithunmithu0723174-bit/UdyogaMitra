import React from 'react';
import {
  getPublicStats,
  listCategories,
  listHomepageReviews,
  searchJobs,
} from '@/lib/data/jobs-repository';
import { listPublicWorkers } from '@/lib/data/workers-repository';
import { getServerSessionContext } from '@/lib/auth/session';
import { LandingClient } from '@/components/home/LandingClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [
    session,
    stats,
    categories,
    { jobs, source: jobsSource },
    { reviews, source: reviewsSource },
  ] = await Promise.all([
    getServerSessionContext(),
    getPublicStats(),
    listCategories(),
    searchJobs({ includeDemo: true }, { exposeContact: false }),
    listHomepageReviews(),
  ]);

  const canViewLiveWorkers =
    session.authenticated &&
    (session.profile?.role === 'employer' || session.profile?.role === 'admin');

  const { workers: homepageWorkers, source: workersSource } = await listPublicWorkers(
    canViewLiveWorkers,
    6
  );

  return (
    <LandingClient
      stats={stats}
      categories={categories}
      jobs={jobs}
      jobsSource={jobsSource}
      workers={homepageWorkers}
      workersSource={workersSource}
      reviews={reviews}
      reviewsSource={reviewsSource}
    />
  );
}
