import { NextResponse } from 'next/server';
import { requireAuthenticatedRole } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function GET() {
  try {
    const auth = await requireAuthenticatedRole(['employer']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    if (!session.employerProfile) {
      return NextResponse.json({ error: 'Employer profile missing.' }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });

    const empId = session.employerProfile.id;

    const [{ data: jobs }, { data: verifications }, { data: workHistory }, { count: unread }] =
      await Promise.all([
        supabase
          .from('jobs')
          .select('*, job_categories(slug, name_en)')
          .eq('employer_id', empId)
          .order('created_at', { ascending: false }),
        supabase
          .from('employer_verifications')
          .select('*')
          .eq('employer_id', empId)
          .order('submitted_at', { ascending: false }),
        supabase
          .from('work_history')
          .select('*, worker_profiles(id, district, profiles(full_name))')
          .eq('employer_id', empId)
          .order('created_at', { ascending: false }),
        supabase
          .from('notifications')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', session.userId!)
          .eq('is_read', false),
      ]);

    const jobList = jobs ?? [];
    const jobIds = jobList.map((j) => j.id);
    let applications: unknown[] = [];

    if (jobIds.length > 0) {
      const { data: appData } = await supabase
        .from('job_applications')
        .select(
          `*,
           jobs(id, title, daily_wage_min, daily_wage_max),
           worker_profiles(id, user_id, district, city_or_village, current_location_approx, experience_years, expected_daily_wage, reliability_score, verified_completions_count, share_token, profiles(full_name, avatar_url))`
        )
        .in('job_id', jobIds)
        .order('applied_at', { ascending: false });
      applications = appData ?? [];
    }

    const openJobsCount = jobList.filter((j) => j.status === 'open').length;
    const filledJobsCount = jobList.filter((j) => j.status === 'filled').length;

    return NextResponse.json({
      profile: session.profile,
      employerProfile: session.employerProfile,
      jobs: jobList,
      applications,
      verifications: verifications ?? [],
      workHistory: workHistory ?? [],
      unreadNotifications: unread ?? 0,
      analytics: {
        totalJobs: jobList.length,
        openJobsCount,
        filledJobsCount,
        totalApplications: applications.length,
        totalViews: jobList.reduce((acc, j) => acc + Number(j.views_count ?? 0), 0),
        totalHires: session.employerProfile.total_hires,
      },
    });
  } catch (err) {
    console.error('GET /api/employer/overview error:', err);
    return NextResponse.json({ error: 'Failed to load employer dashboard.' }, { status: 500 });
  }
}
