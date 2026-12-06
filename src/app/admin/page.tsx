import React, { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getServerSessionContext } from '@/lib/auth/session';
import { SetupRequiredBanner } from '@/components/ui/Primitives';
import { AdminDashboardClient } from '@/components/dashboards/AdminDashboardClient';
import { DashboardSkeleton } from '@/components/ui/Skeletons';

async function AdminDashboardContent() {
  const session = await getServerSessionContext();

  if (!session.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <SetupRequiredBanner
          title="Administrator Dashboard — Connect Supabase First"
          message="Configure Supabase and run supabase/migrations/001, 002, 003 to enable verified administrator access and audit logging."
        />
      </div>
    );
  }

  if (!session.authenticated || !session.profile) {
    redirect('/login?next=/admin');
  }

  if (!session.isAdmin || session.profile.role !== 'admin') {
    redirect(session.profile.role === 'employer' ? '/employer' : '/worker');
  }

  return <AdminDashboardClient />;
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
