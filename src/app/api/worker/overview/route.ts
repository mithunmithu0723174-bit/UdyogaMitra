import { NextResponse } from 'next/server';
import { requireAuthenticatedRole } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function GET() {
  try {
    const auth = await requireAuthenticatedRole(['worker']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    if (!session.workerProfile) {
      return NextResponse.json({ error: 'Worker profile missing.' }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });

    const [
      { data: applications },
      { data: savedJobs },
      { data: workHistory },
      { data: skills },
      { data: privateDetails },
      { count: unreadNotifications },
    ] = await Promise.all([
      supabase
        .from('job_applications')
        .select(
          `*,
           jobs(id, title, work_location, district, daily_wage_min, daily_wage_max, status, employer_profiles(id, business_name, verification_badge))`
        )
        .eq('worker_id', session.workerProfile.id)
        .order('applied_at', { ascending: false }),
      supabase
        .from('saved_jobs')
        .select('job_id')
        .eq('worker_id', session.workerProfile.id),
      supabase
        .from('work_history')
        .select('*, employer_profiles(business_name)')
        .eq('worker_id', session.workerProfile.id)
        .order('created_at', { ascending: false }),
      supabase
        .from('worker_skills')
        .select('skill_id, skills(id, slug, name_en, name_kn, name_hi)')
        .eq('worker_id', session.workerProfile.id),
      supabase
        .from('worker_private_details')
        .select('payment_method, upi_id_masked, bank_account_last4, ifsc_code')
        .eq('worker_id', session.workerProfile.id)
        .maybeSingle(),
      supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', session.userId!)
        .eq('is_read', false),
    ]);

    const historyList = workHistory ?? [];
    const totalEarningsInr = historyList
      .filter((w) => w.status === 'completed')
      .reduce((sum, w) => sum + Number(w.total_earned ?? 0), 0);

    return NextResponse.json({
      profile: session.profile,
      workerProfile: session.workerProfile,
      privateDetails: privateDetails ?? null,
      skills: skills ?? [],
      applications: applications ?? [],
      savedJobIds: (savedJobs ?? []).map((s) => s.job_id),
      workHistory: historyList,
      totalEarningsInr,
      unreadNotifications: unreadNotifications ?? 0,
    });
  } catch (err) {
    console.error('GET /api/worker/overview error:', err);
    return NextResponse.json({ error: 'Failed to load worker dashboard.' }, { status: 500 });
  }
}
