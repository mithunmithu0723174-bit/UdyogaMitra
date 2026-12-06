import { NextResponse } from 'next/server';
import { requireAuthenticatedRole, logAuditEvent } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { reportCreateSchema } from '@/lib/security/validation';
import { sanitizeText } from '@/lib/utils/sanitize';
import { checkRateLimit, getClientIdentifier } from '@/lib/utils/rate-limit';

export async function POST(request: Request) {
  try {
    const auth = await requireAuthenticatedRole(['worker', 'employer', 'admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;

    const rl = await checkRateLimit({
      key: `report:${session.userId}`,
      limit: 10,
      windowSeconds: 3600,
    });
    if (!rl.allowed) {
      return NextResponse.json({ error: 'Report limit exceeded.' }, { status: 429 });
    }

    const body = await request.json();
    const parsed = reportCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid report details.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    const { data, error } = await supabase
      .from('reports')
      .insert({
        reporter_id: session.userId,
        target_type: parsed.data.targetType,
        target_id: parsed.data.targetId,
        reason: parsed.data.reason,
        description: sanitizeText(parsed.data.description, 1500),
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: session.profile?.role ?? null,
      action: 'report_submitted',
      entityType: 'reports',
      entityId: data.id,
      details: { targetType: parsed.data.targetType, reason: parsed.data.reason },
      ipAddress: getClientIdentifier(request),
    });

    return NextResponse.json({ report: data }, { status: 201 });
  } catch (err) {
    console.error('POST /api/reports error:', err);
    return NextResponse.json({ error: 'Failed to submit report.' }, { status: 500 });
  }
}
