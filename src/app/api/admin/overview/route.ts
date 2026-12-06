import { NextResponse } from 'next/server';
import { requireAuthenticatedRole } from '@/lib/auth/session';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { DEFAULT_PLATFORM_CONFIG } from '@/lib/security/platform-config';
import { listCategories, listSkills } from '@/lib/data/jobs-repository';

export async function GET() {
  try {
    const auth = await requireAuthenticatedRole(['admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const admin = getSupabaseAdminClient() ?? (await createSupabaseServerClient());
    if (!admin) {
      return NextResponse.json({ error: 'Admin database client unavailable.' }, { status: 503 });
    }

    const [
      { data: profiles },
      { data: employers },
      { data: jobs },
      { data: applications },
      { data: verifications },
      { data: reports },
      { data: auditLogs },
      { data: announcementRow },
      categories,
      skills,
    ] = await Promise.all([
      admin
        .from('profiles')
        .select('id, role, full_name, mobile_number, email, is_active, is_suspended, suspension_reason, created_at')
        .order('created_at', { ascending: false })
        .limit(100),
      admin
        .from('employer_profiles')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100),
      admin
        .from('jobs')
        .select('*, job_categories(slug, name_en), employer_profiles(business_name, verification_badge)')
        .order('created_at', { ascending: false })
        .limit(100),
      admin
        .from('job_applications')
        .select('id, job_id, worker_id, status, compatibility_score, applied_at')
        .order('applied_at', { ascending: false })
        .limit(150),
      admin
        .from('employer_verifications')
        .select('*, employer_profiles(business_name, owner_name, business_location)')
        .order('submitted_at', { ascending: false })
        .limit(50),
      admin
        .from('reports')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50),
      admin
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(80),
      admin
        .from('platform_settings')
        .select('*')
        .eq('key', 'announcement_banner')
        .maybeSingle(),
      listCategories(),
      listSkills(),
    ]);

    const userList = profiles ?? [];
    const empList = employers ?? [];
    const jobList = jobs ?? [];
    const appList = applications ?? [];
    const verList = verifications ?? [];
    const repList = reports ?? [];

    const totalWorkers = userList.filter((u) => u.role === 'worker').length;
    const totalEmployers = empList.length;
    const activeJobs = jobList.filter((j) => j.status === 'open' && !j.is_demo).length;
    const filledJobs = jobList.filter((j) => j.status === 'filled').length;
    const totalApplications = appList.length;
    const successfulMatches = appList.filter((a) =>
      ['accepted', 'completed'].includes(a.status)
    ).length;
    const pendingVerifications = verList.filter((v) => v.status === 'pending').length;
    const openReports = repList.filter((r) => r.status === 'open' || r.status === 'investigating').length;

    // Category demand & location analytics from real DB jobs
    const categoryCounts = new Map<string, number>();
    const districtCounts = new Map<string, number>();
    const skillCounts = new Map<string, number>();

    for (const job of jobList) {
      const cat =
        (Array.isArray(job.job_categories)
          ? job.job_categories[0]?.name_en
          : job.job_categories?.name_en) ?? 'Uncategorized';
      categoryCounts.set(cat, (categoryCounts.get(cat) ?? 0) + 1);

      const dist = job.district || 'Unknown';
      districtCounts.set(dist, (districtCounts.get(dist) ?? 0) + 1);

      for (const sk of (job.required_skills as string[]) ?? []) {
        skillCounts.set(sk, (skillCounts.get(sk) ?? 0) + 1);
      }
    }

    const [
      { data: workerRows },
      { data: detailedEmployers },
      { data: detailedJobs },
      { data: detailedApplications },
      { count: completedWorkCount },
      { data: platformConfigRow },
    ] = await Promise.all([
      admin
        .from('worker_profiles')
        .select(
          'id, user_id, district, city_or_village, expected_daily_wage, experience_years, is_available, is_verified, verification_notes, verified_at, profile_completion_pct, reliability_score, verified_completions_count, bio_ai_enhanced, created_at, profiles(full_name, mobile_number, email, is_active, is_suspended, suspension_reason), worker_skills(skills(name_en))'
        )
        .order('created_at', { ascending: false }),
      admin
        .from('employer_profiles')
        .select(
          'id, user_id, business_name, owner_name, mobile_number, email, business_category, business_location, business_address, district, verification_status, verification_badge, total_hires, created_at, profiles(is_active, is_suspended, suspension_reason)'
        )
        .order('created_at', { ascending: false }),
      admin
        .from('jobs')
        .select(
          'id, employer_id, title, description, work_location, district, daily_wage_min, daily_wage_max, job_type, status, is_demo, is_emergency, moderation_notes, moderated_at, created_at, employer_profiles(business_name, owner_name, verification_badge)'
        )
        .order('created_at', { ascending: false }),
      admin
        .from('job_applications')
        .select(
          'id, job_id, worker_id, status, compatibility_score, proposed_daily_wage, applied_at, jobs(title, district), worker_profiles(id, district, profiles(full_name, mobile_number))'
        )
        .order('applied_at', { ascending: false })
        .limit(120),
      admin
        .from('work_history')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'completed'),
      admin
        .from('platform_settings')
        .select('value')
        .eq('key', 'platform_config')
        .maybeSingle(),
    ]);

    const resolvedJobs = detailedJobs ?? jobList;
    const pendingJobs = resolvedJobs.filter((j) => j.status === 'pending_review').length;

    return NextResponse.json({
      metrics: {
        totalWorkers,
        totalEmployers,
        activeJobs,
        filledJobs,
        pendingJobs,
        completedWorkCount: completedWorkCount ?? 0,
        totalApplications,
        successfulMatches,
        pendingVerifications,
        openReports,
      },
      analytics: {
        popularCategories: Array.from(categoryCounts.entries())
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 8),
        locationActivity: Array.from(districtCounts.entries())
          .map(([district, count]) => ({ district, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 8),
        demandedSkills: Array.from(skillCounts.entries())
          .map(([skill, count]) => ({ skill, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10),
      },
      users: userList,
      workers: workerRows ?? [],
      employers: detailedEmployers ?? empList,
      jobs: resolvedJobs,
      applications: detailedApplications ?? appList,
      verifications: verList,
      reports: repList,
      auditLogs: auditLogs ?? [],
      recentRegistrations: (userList ?? []).slice(0, 8),
      announcement: announcementRow?.value ?? null,
      platformConfig: {
        ...DEFAULT_PLATFORM_CONFIG,
        ...((platformConfigRow?.value as Record<string, unknown> | null) ?? {}),
      },
      categories,
      skills,
    });
  } catch (err) {
    console.error('GET /api/admin/overview error:', err);
    return NextResponse.json({ error: 'Failed to load admin overview.' }, { status: 500 });
  }
}
