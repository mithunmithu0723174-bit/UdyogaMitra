import { NextResponse } from 'next/server';
import { getJobById } from '@/lib/data/jobs-repository';
import { getServerSessionContext, requireAuthenticatedRole, logAuditEvent } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { sanitizeText } from '@/lib/utils/sanitize';
import { getClientIdentifier } from '@/lib/utils/rate-limit';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const session = await getServerSessionContext();
    const job = await getJobById(id, { exposeContact: session.authenticated });
    if (!job) {
      return NextResponse.json({ error: 'Job not found.' }, { status: 404 });
    }
    return NextResponse.json({ job });
  } catch (err) {
    console.error('GET /api/jobs/[id] error:', err);
    return NextResponse.json({ error: 'Failed to load job.' }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuthenticatedRole(['employer', 'admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const { id } = await context.params;
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    const { data: existing } = await supabase
      .from('jobs')
      .select('id, employer_id, title')
      .eq('id', id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: 'Job not found.' }, { status: 404 });
    }

    if (!session.isAdmin && existing.employer_id !== session.employerProfile?.id) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const body = await request.json();
    const updates: Record<string, unknown> = {};
    if (typeof body.title === 'string') updates.title = sanitizeText(body.title, 160);
    if (typeof body.description === 'string') updates.description = sanitizeText(body.description, 3000);
    if (Array.isArray(body.requiredSkills)) {
      updates.required_skills = body.requiredSkills.map((s: unknown) => sanitizeText(String(s), 60));
    }
    if (typeof body.workersNeeded === 'number') updates.workers_needed = Math.max(1, body.workersNeeded);
    if (typeof body.dailyWageMin === 'number') updates.daily_wage_min = Math.max(0, body.dailyWageMin);
    if (typeof body.dailyWageMax === 'number') updates.daily_wage_max = Math.max(0, body.dailyWageMax);
    if (typeof body.workLocation === 'string') updates.work_location = sanitizeText(body.workLocation, 200);
    if (typeof body.isEmergency === 'boolean') updates.is_emergency = body.isEmergency;
    if (
      typeof body.status === 'string' &&
      ['open', 'filled', 'paused', 'closed', 'removed'].includes(body.status)
    ) {
      if (body.status === 'removed' && !session.isAdmin) {
        return NextResponse.json({ error: 'Only admins can mark a job removed.' }, { status: 403 });
      }
      updates.status = body.status;
    }

    const { data: updated, error } = await supabase
      .from('jobs')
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
      action: 'job_updated',
      entityType: 'jobs',
      entityId: id,
      details: { updates: Object.keys(updates) },
      ipAddress: getClientIdentifier(request),
    });

    return NextResponse.json({ job: updated });
  } catch (err) {
    console.error('PATCH /api/jobs/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update job.' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuthenticatedRole(['employer', 'admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const { id } = await context.params;
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    const { data: existing } = await supabase
      .from('jobs')
      .select('id, employer_id, title')
      .eq('id', id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: 'Job not found.' }, { status: 404 });
    }

    if (!session.isAdmin && existing.employer_id !== session.employerProfile?.id) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const { error } = await supabase.from('jobs').delete().eq('id', id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: session.profile?.role ?? null,
      action: 'job_deleted',
      entityType: 'jobs',
      entityId: id,
      details: { title: existing.title },
      ipAddress: getClientIdentifier(request),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/jobs/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete job.' }, { status: 500 });
  }
}
