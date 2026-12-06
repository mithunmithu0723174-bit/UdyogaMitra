import { NextResponse } from 'next/server';
import { requireAuthenticatedRole } from '@/lib/auth/session';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { listCategories, listSkills } from '@/lib/data/jobs-repository';

export async function GET() {
  try {
    const auth = await requireAuthenticatedRole(['admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const admin = getSupabaseAdminClient();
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

    return NextResponse.json({
      metrics: {
        totalWorkers,
        totalEmployers,
        activeJobs,
        filledJobs,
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
      employers: empList,
      jobs: jobList,
      applications: appList,
      verifications: verList,
      reports: repList,
      auditLogs: auditLogs ?? [],
      announcement: announcementRow?.value ?? null,
      categories,
      skills,
    });
  } catch (err) {
    console.error('GET /api/admin/overview error:', err);
    return NextResponse.json({ error: 'Failed to load admin overview.' }, { status: 500 });
  }
}
