import React, { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getServerSessionContext } from '@/lib/auth/session';
import { listCategories, listSkills } from '@/lib/data/jobs-repository';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { SetupRequiredBanner } from '@/components/ui/Primitives';
import { WorkerDashboardClient } from '@/components/dashboards/WorkerDashboardClient';
import { DashboardSkeleton } from '@/components/ui/Skeletons';
import type { WorkerPrivateDetails } from '@/types/domain';

async function WorkerDashboardContent() {
  const session = await getServerSessionContext();

  if (!session.configured) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <SetupRequiredBanner
          title="Worker Dashboard — Connect Supabase First"
          message="Configure Supabase environment variables and run the SQL migrations to enable live worker registration, AI job matching, applications, and earnings tracking."
        />
      </div>
    );
  }

  if (!session.authenticated || !session.profile) {
    redirect('/login?next=/worker');
  }

  if (session.profile.role === 'employer') redirect('/employer');
  if (session.profile.role === 'admin') redirect('/admin');
  if (!session.workerProfile) {
    redirect('/register/worker');
  }

  const supabase = await createSupabaseServerClient();
  const [allSkills, allCategories, skillRows, privRow] = await Promise.all([
    listSkills(),
    listCategories(),
    supabase
      ? supabase
          .from('worker_skills')
          .select('skill_id')
          .eq('worker_id', session.workerProfile.id)
      : Promise.resolve({ data: [] }),
    supabase
      ? supabase
          .from('worker_private_details')
          .select('*')
          .eq('worker_id', session.workerProfile.id)
          .maybeSingle<WorkerPrivateDetails>()
      : Promise.resolve({ data: null }),
  ]);

  const skillIds = ((skillRows.data ?? []) as Array<{ skill_id: string }>).map((r) => r.skill_id);

  return (
    <WorkerDashboardClient
      initialProfile={session.profile}
      initialWorker={session.workerProfile}
      initialPrivate={privRow.data ?? null}
      initialSkillIds={skillIds}
      allSkills={allSkills}
      allCategories={allCategories}
    />
  );
}

export default function WorkerDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <DashboardSkeleton />
        </div>
      }
    >
      <WorkerDashboardContent />
    </Suspense>
  );
}
