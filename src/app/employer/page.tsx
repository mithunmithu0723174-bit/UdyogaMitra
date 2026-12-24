import React, { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getServerSessionContext } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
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

  let employerProfile = session.employerProfile;
  if (!employerProfile && session.userId) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
      const { data: inserted } = await supabase
        .from('employer_profiles')
        .insert({
          user_id: session.userId,
          business_name:
            typeof meta.business_name === 'string' && meta.business_name.trim()
              ? meta.business_name.trim()
              : `${session.profile.full_name} Enterprise`,
          owner_name:
            typeof meta.owner_name === 'string' && meta.owner_name.trim()
              ? meta.owner_name.trim()
              : session.profile.full_name,
          mobile_number: session.profile.mobile_number ?? '',
          email: session.email,
          business_category:
            typeof meta.business_category === 'string' && meta.business_category.trim()
              ? meta.business_category.trim()
              : 'Construction',
          business_location:
            typeof meta.business_location === 'string' && meta.business_location.trim()
              ? meta.business_location.trim()
              : 'Bengaluru, Karnataka',
          business_address:
            typeof meta.business_address === 'string' && meta.business_address.trim()
              ? meta.business_address.trim()
              : 'Address pending update',
        })
        .select('*')
        .single();
      employerProfile = inserted ?? null;
    }
  }

  if (!employerProfile) {
    redirect('/register/employer');
  }

  const categories = await listCategories();

  return (
    <EmployerDashboardClient
      initialProfile={session.profile}
      initialEmployer={employerProfile}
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
