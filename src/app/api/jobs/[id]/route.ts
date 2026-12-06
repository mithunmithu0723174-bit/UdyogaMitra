import { NextResponse } from 'next/server';
import { getJobById } from '@/lib/data/jobs-repository';
import { getServerSessionContext, requireAuthenticatedRole, logAuditEvent } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { jobUpdateSchema, uuidParamSchema } from '@/lib/security/validation';
import { sanitizeText } from '@/lib/utils/sanitize';
import { getClientIdentifier } from '@/lib/utils/rate-limit';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id.startsWith('demo-job-') && !uuidParamSchema.safeParse(id).success) {
      return NextResponse.json({ error: 'Invalid job identifier.' }, { status: 400 });
    }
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
    if (!uuidParamSchema.safeParse(id).success) {
      return NextResponse.json({ error: 'Invalid job identifier.' }, { status: 400 });
    }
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

    const body = await request.json().catch(() => null);
    const parsed = jobUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid job update fields.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updates: Record<string, unknown> = {};
    if (d.title !== undefined) updates.title = sanitizeText(d.title, 160);
    if (d.description !== undefined) updates.description = sanitizeText(d.description, 3000);
    if (d.requiredSkills !== undefined) {
      updates.required_skills = d.requiredSkills.map((s) => sanitizeText(s, 60));
    }
    if (d.workersNeeded !== undefined) updates.workers_needed = d.workersNeeded;
    if (d.dailyWageMin !== undefined) updates.daily_wage_min = d.dailyWageMin;
    if (d.dailyWageMax !== undefined) updates.daily_wage_max = d.dailyWageMax;
    if (d.workLocation !== undefined) updates.work_location = sanitizeText(d.workLocation, 200);
    if (d.isEmergency !== undefined) updates.is_emergency = d.isEmergency;
    if (d.status !== undefined) {
      if (d.status === 'removed' && !session.isAdmin) {
        return NextResponse.json({ error: 'Only admins can mark a job removed.' }, { status: 403 });
      }
      updates.status = d.status;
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
    const { session: delSession } = auth;
    const { id: delId } = await context.params;
    if (!uuidParamSchema.safeParse(delId).success) {
      return NextResponse.json({ error: 'Invalid job identifier.' }, { status: 400 });
    }
    const delSupabase = await createSupabaseServerClient();
    if (!delSupabase) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    const { data: delExisting } = await delSupabase
      .from('jobs')
      .select('id, employer_id, title')
      .eq('id', delId)
      .maybeSingle();

    if (!delExisting) {
      return NextResponse.json({ error: 'Job not found.' }, { status: 404 });
    }

    if (!delSession.isAdmin && delExisting.employer_id !== delSession.employerProfile?.id) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const { error } = await delSupabase.from('jobs').delete().eq('id', delId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logAuditEvent({
      actorId: delSession.userId,
      actorRole: delSession.profile?.role ?? null,
      action: 'job_deleted',
      entityType: 'jobs',
      entityId: delId,
      details: { title: delExisting.title },
      ipAddress: getClientIdentifier(request),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/jobs/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete job.' }, { status: 500 });
  }
}
