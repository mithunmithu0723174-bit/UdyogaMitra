import { NextResponse } from 'next/server';
import { requireAuthenticatedRole, logAuditEvent } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getClientIdentifier } from '@/lib/utils/rate-limit';
import { uuidParamSchema } from '@/lib/security/validation';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuthenticatedRole(['worker', 'employer']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const { id } = await context.params;
    if (!uuidParamSchema.safeParse(id).success) {
      return NextResponse.json({ error: 'Invalid work history identifier.' }, { status: 400 });
    }
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    const { data: wh } = await supabase
      .from('work_history')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (!wh) {
      return NextResponse.json({ error: 'Work record not found.' }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    const daysWorked =
      typeof body.daysWorked === 'number' && body.daysWorked >= 1
        ? Math.min(365, Math.round(body.daysWorked))
        : wh.days_worked;

    const updates: Record<string, unknown> = {};
    if (session.workerProfile?.id === wh.worker_id) {
      updates.worker_confirmed = true;
    } else if (session.employerProfile?.id === wh.employer_id) {
      updates.employer_confirmed = true;
      updates.days_worked = daysWorked;
      updates.total_earned = daysWorked * wh.agreed_daily_wage;
      updates.end_date = new Date().toISOString().slice(0, 10);
    } else {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const { data: updated, error } = await supabase
      .from('work_history')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: session.profile?.role ?? null,
      action: 'work_completion_confirmed',
      entityType: 'work_history',
      entityId: id,
      details: updates,
      ipAddress: getClientIdentifier(request),
    });

    return NextResponse.json({ workHistory: updated });
  } catch (err) {
    console.error('Work history confirm error:', err);
    return NextResponse.json({ error: 'Confirmation failed.' }, { status: 500 });
  }
}
