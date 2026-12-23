import React, { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { getServerSessionContext, logAuditEvent } from '@/lib/auth/session';
import { SetupRequiredBanner } from '@/components/ui/Primitives';
import { AdminDashboardClient } from '@/components/dashboards/AdminDashboardClient';
import { AdminSwitchAccountButton } from '@/components/auth/AdminSwitchAccountButton';
import { DashboardSkeleton } from '@/components/ui/Skeletons';

async function AdminDashboardContent() {
  const session = await getServerSessionContext();

  if (!session.configured) {
    return (
      <div className="admin-stitch-shell min-h-[calc(100vh-4.5rem)] w-full px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <SetupRequiredBanner
            title="Administrator Dashboard — Connect Supabase First"
            message="Configure Supabase and run supabase/migrations/001 through 007 to enable verified administrator access and audit logging."
          />
        </div>
      </div>
    );
  }

  if (!session.authenticated || !session.profile) {
    redirect('/admin/login?next=/admin');
  }

  if (!session.isAdmin || session.profile.role !== 'admin') {
    await logAuditEvent({
      actorId: session.userId,
      actorRole: session.profile.role,
      action: 'admin_route_access_denied',
      entityType: 'admin_portal',
      entityId: session.userId,
      details: { role: session.profile.role },
    });

    const userDashboard = session.profile.role === 'employer' ? '/employer' : '/worker';

    return (
      <div className="admin-stitch-shell min-h-[calc(100vh-4.5rem)] w-full px-4 py-16 sm:px-6">
        <div className="admin-card mx-auto max-w-xl p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-400/30 bg-red-500/10 text-red-400">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-[var(--ad-text)]">
            403 — Administrator Authorization Required
          </h1>
          <p className="mt-2 text-sm text-[var(--ad-muted)]">
            You are signed in with a <strong className="text-[var(--ad-text)]">{session.profile.role}</strong> account. Only
            verified UdyogaMitra administrators registered in{' '}
            <code className="font-mono text-xs text-[var(--ad-primary)]">admin_roles</code> may access this
            route.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={userDashboard}
              className="inline-flex min-h-11 items-center rounded-xl bg-[var(--ad-primary)] px-5 py-2.5 text-sm font-bold text-[var(--ad-on-primary)] transition hover:opacity-90"
            >
              Return to My Dashboard
            </Link>
            <AdminSwitchAccountButton variant="dark" />
          </div>
        </div>
      </div>
    );
  }

  return <AdminDashboardClient adminEmail={session.email} adminName={session.profile.full_name} />;
}

export default function AdminDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="admin-stitch-shell min-h-[calc(100vh-4.5rem)] w-full px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1440px]">
            <DashboardSkeleton variant="dark" />
          </div>
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
