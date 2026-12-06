import { NextResponse } from 'next/server';
import { requireAuthenticatedRole, logAuditEvent } from '@/lib/auth/session';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { buildCsv } from '@/lib/utils/sanitize';
import { getClientIdentifier } from '@/lib/utils/rate-limit';

export async function GET(request: Request) {
  try {
    const auth = await requireAuthenticatedRole(['admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const admin = getSupabaseAdminClient() ?? (await createSupabaseServerClient());
    if (!admin) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });

    const { searchParams } = new URL(request.url);
    const dataset = searchParams.get('type') ?? 'jobs';

    let csv = '';
    if (dataset === 'users') {
      const { data } = await admin
        .from('profiles')
        .select('id, role, full_name, mobile_number, email, preferred_language, is_active, is_suspended, created_at')
        .order('created_at', { ascending: false });
      csv = buildCsv(
        ['ID', 'Role', 'Full Name', 'Mobile', 'Email', 'Language', 'Active', 'Suspended', 'Created At'],
        (data ?? []).map((r) => [
          r.id,
          r.role,
          r.full_name,
          r.mobile_number,
          r.email,
          r.preferred_language,
          r.is_active,
          r.is_suspended,
          r.created_at,
        ])
      );
    } else if (dataset === 'applications') {
      const { data } = await admin
        .from('job_applications')
        .select('id, job_id, worker_id, status, compatibility_score, proposed_daily_wage, applied_at')
        .order('applied_at', { ascending: false });
      csv = buildCsv(
        ['Application ID', 'Job ID', 'Worker ID', 'Status', 'Match %', 'Proposed Wage (INR)', 'Applied At'],
        (data ?? []).map((r) => [
          r.id,
          r.job_id,
          r.worker_id,
          r.status,
          r.compatibility_score,
          r.proposed_daily_wage,
          r.applied_at,
        ])
      );
    } else if (dataset === 'audit_logs') {
      const { data } = await admin
        .from('audit_logs')
        .select('id, actor_id, actor_role, action, entity_type, entity_id, ip_address, created_at')
        .order('created_at', { ascending: false })
        .limit(500);
      csv = buildCsv(
        ['Log ID', 'Actor ID', 'Role', 'Action', 'Entity Type', 'Entity ID', 'IP', 'Timestamp'],
        (data ?? []).map((r) => [
          r.id,
          r.actor_id,
          r.actor_role,
          r.action,
          r.entity_type,
          r.entity_id,
          r.ip_address,
          r.created_at,
        ])
      );
    } else {
      const { data } = await admin
        .from('jobs')
        .select('id, title, district, work_location, daily_wage_min, daily_wage_max, workers_needed, workers_filled, status, is_demo, created_at')
        .order('created_at', { ascending: false });
      csv = buildCsv(
        ['Job ID', 'Title', 'District', 'Location', 'Min Wage', 'Max Wage', 'Workers Needed', 'Filled', 'Status', 'Demo', 'Created At'],
        (data ?? []).map((r) => [
          r.id,
          r.title,
          r.district,
          r.work_location,
          r.daily_wage_min,
          r.daily_wage_max,
          r.workers_needed,
          r.workers_filled,
          r.status,
          r.is_demo,
          r.created_at,
        ])
      );
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: 'admin',
      action: 'admin_csv_export',
      entityType: dataset,
      ipAddress: getClientIdentifier(request),
    });

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="udyogamitra-${dataset}-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (err) {
    console.error('GET /api/admin/export error:', err);
    return NextResponse.json({ error: 'CSV export failed.' }, { status: 500 });
  }
}
