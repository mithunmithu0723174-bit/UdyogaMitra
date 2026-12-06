import React, { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getServerSessionContext } from '@/lib/auth/session';
import { listCategories } from '@/lib/data/jobs-repository';
import { SetupRequiredBanner } from '@/components/ui/Primitives';
import { EmployerDashboardClient } from '@/components/dashboards/EmployerDashboardClient';
import { DashboardSkeleton } from '@/components/ui/Skeletons';

async function EmployerDashboardContent() {
  const session = await getServerSessionContext();

  if (!session.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <SetupRequiredBanner
          title="Employer Dashboard — Connect Supabase First"
          message="Configure Supabase environment variables and run the SQL migrations to post live jobs, manage applications, and upload business verification documents."
        />
      </div>
    );
  }

  if (!session.authenticated || !session.profile) {
    redirect('/login?next=/employer');
  }

  if (session.profile.role === 'worker') redirect('/worker');
  if (session.profile.role === 'admin') redirect('/admin');
  if (!session.employerProfile) {
    redirect('/register/employer');
  }

  const categories = await listCategories();

  return (
    <EmployerDashboardClient
      initialProfile={session.profile}
      initialEmployer={session.employerProfile}
      categories={categories}
    />
  );
}

export default function EmployerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <EmployerDashboardContent />
    </Suspense>
  );
}
