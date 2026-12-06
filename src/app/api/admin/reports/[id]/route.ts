import { NextResponse } from 'next/server';
import { requireAuthenticatedRole, logAuditEvent } from '@/lib/auth/session';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createNotification } from '@/lib/notifications/dispatch';
import { sanitizeText } from '@/lib/utils/sanitize';
import { uuidParamSchema } from '@/lib/security/validation';
import { getClientIdentifier } from '@/lib/utils/rate-limit';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuthenticatedRole(['admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const { id } = await context.params;
    if (!uuidParamSchema.safeParse(id).success) {
      return NextResponse.json({ error: 'Invalid report identifier.' }, { status: 400 });
    }
    const admin = getSupabaseAdminClient() ?? (await createSupabaseServerClient());
    if (!admin) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });

    const body = (await request.json()) as {
      status?: 'investigating' | 'resolved' | 'dismissed';
      resolutionNotes?: string;
      removeTargetJob?: boolean;
    };

    if (!body.status || !['investigating', 'resolved', 'dismissed'].includes(body.status)) {
      return NextResponse.json({ error: 'Invalid report status.' }, { status: 400 });
    }

    const { data: reportRow, error } = await admin
      .from('reports')
      .update({
        status: body.status,
        resolution_notes: body.resolutionNotes ? sanitizeText(body.resolutionNotes, 500) : null,
        resolved_by: session.userId,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error || !reportRow) {
      return NextResponse.json({ error: error?.message ?? 'Report not found.' }, { status: 400 });
    }

    if (body.removeTargetJob && reportRow.target_type === 'job') {
      await admin
        .from('jobs')
        .update({ status: 'removed' })
        .eq('id', reportRow.target_id);
    }

    if (reportRow.reporter_id) {
      await createNotification({
        userId: reportRow.reporter_id,
        type: 'report_update',
        title: `Safety Report ${body.status}`,
        message: `Thank you for keeping UdyogaMitra safe. Report status: ${body.status}.`,
        linkUrl: '/notifications',
      });
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: 'admin',
      action: `report_${body.status}`,
      entityType: 'reports',
      entityId: id,
      details: { removeTargetJob: Boolean(body.removeTargetJob) },
      ipAddress: getClientIdentifier(request),
    });

    return NextResponse.json({ report: reportRow });
  } catch (err) {
    console.error('PATCH /api/admin/reports/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update report.' }, { status: 500 });
  }
}
