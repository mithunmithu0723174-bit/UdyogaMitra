import React, { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { getServerSessionContext, logAuditEvent } from '@/lib/auth/session';
import { Card, SetupRequiredBanner } from '@/components/ui/Primitives';
import { AdminDashboardClient } from '@/components/dashboards/AdminDashboardClient';
import { DashboardSkeleton } from '@/components/ui/Skeletons';

async function AdminDashboardContent() {
  const session = await getServerSessionContext();

  if (!session.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <SetupRequiredBanner
          title="Administrator Dashboard — Connect Supabase First"
          message="Configure Supabase and run supabase/migrations/001 through 007 to enable verified administrator access and audit logging."
        />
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
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <Card className="border-[#D9383A]/30 bg-white p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D9383A]/10 text-[#D9383A]">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-[#173C3A]">
            403 — Administrator Authorization Required
          </h1>
          <p className="mt-2 text-sm text-[#526A68]">
            You are signed in with a <strong>{session.profile.role}</strong> account. Only
            verified UdyogaMitra administrators registered in{' '}
            <code className="font-mono text-xs text-[#0D4946]">admin_roles</code> may access this
            route.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={userDashboard}
              className="inline-flex min-h-11 items-center rounded-xl bg-[#0D4946] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#093533]"
            >
              Return to My Dashboard
            </Link>
            <Link
              href="/admin/login"
              className="inline-flex min-h-11 items-center rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-5 py-2.5 text-sm font-bold text-[#0D4946] transition hover:border-[#138985]"
            >
              Admin Sign In
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return <AdminDashboardClient adminEmail={session.email} adminName={session.profile.full_name} />;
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
