import { NextResponse } from 'next/server';
import { requireAuthenticatedRole, logAuditEvent } from '@/lib/auth/session';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createNotification } from '@/lib/notifications/dispatch';
import { adminJobPatchSchema, uuidParamSchema } from '@/lib/security/validation';
import { sanitizeText } from '@/lib/utils/sanitize';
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
      return NextResponse.json({ error: 'Invalid job identifier.' }, { status: 400 });
    }

    const db = getSupabaseAdminClient() ?? (await createSupabaseServerClient());
    if (!db) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    const rawBody = await request.json();
    const parsed = adminJobPatchSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid job moderation payload.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { data: existingJob } = await db
      .from('jobs')
      .select('id, title, daily_wage_min, daily_wage_max, employer_id, employer_profiles(user_id)')
      .eq('id', id)
      .maybeSingle<{
        id: string;
        title: string;
        daily_wage_min: number;
        daily_wage_max: number;
        employer_id: string;
        employer_profiles?: { user_id?: string } | Array<{ user_id?: string }> | null;
      }>();

    if (!existingJob) {
      return NextResponse.json({ error: 'Job posting not found.' }, { status: 404 });
    }

    const d = parsed.data;
    const nextMin = d.dailyWageMin ?? existingJob.daily_wage_min;
    const nextMax = d.dailyWageMax ?? existingJob.daily_wage_max;
    if (nextMax < nextMin) {
      return NextResponse.json(
        { error: 'Maximum daily wage must be greater than or equal to minimum daily wage.' },
        { status: 400 }
      );
    }

    const updates: Record<string, unknown> = {
      moderated_by: session.userId,
      moderated_at: new Date().toISOString(),
    };
    if (d.title !== undefined) updates.title = sanitizeText(d.title, 160);
    if (d.description !== undefined) updates.description = sanitizeText(d.description, 3000);
    if (d.dailyWageMin !== undefined) updates.daily_wage_min = d.dailyWageMin;
    if (d.dailyWageMax !== undefined) updates.daily_wage_max = d.dailyWageMax;
    if (d.workLocation !== undefined) updates.work_location = sanitizeText(d.workLocation, 200);
    if (d.district !== undefined) updates.district = sanitizeText(d.district, 80);
    if (d.status !== undefined) updates.status = d.status;
    if (d.isEmergency !== undefined) updates.is_emergency = d.isEmergency;
    if (d.moderationNotes !== undefined) {
      updates.moderation_notes = d.moderationNotes ? sanitizeText(d.moderationNotes, 500) : null;
    }

    const { error: updateErr } = await db.from('jobs').update(updates).eq('id', id);
    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 400 });
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: 'admin',
      action:
        d.status === 'open'
          ? 'admin_job_approved'
          : d.status === 'rejected'
            ? 'admin_job_rejected'
            : d.status === 'removed'
              ? 'admin_job_removed'
              : 'admin_job_updated',
      entityType: 'jobs',
      entityId: id,
      details: {
        title: updates.title ?? existingJob.title,
        status: d.status ?? null,
        moderationNotes: updates.moderation_notes ?? null,
      },
      ipAddress: getClientIdentifier(request),
    });

    const empProfile = Array.isArray(existingJob.employer_profiles)
      ? existingJob.employer_profiles[0]
      : existingJob.employer_profiles;

    if (empProfile?.user_id && d.status) {
      await createNotification({
        userId: empProfile.user_id,
        type: 'report_update',
        title: `Job Posting Status: ${d.status.replace('_', ' ')}`,
        message:
          d.moderationNotes
            ? `"${existingJob.title}" status was updated by admin: ${d.moderationNotes}`
            : `An administrator updated the status of "${existingJob.title}" to ${d.status.replace('_', ' ')}.`,
        linkUrl: `/jobs/${id}`,
      });
    }

    return NextResponse.json({ ok: true, jobId: id });
  } catch (err) {
    console.error('PATCH /api/admin/jobs/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update job posting.' }, { status: 500 });
  }
}

export async function DELETE(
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
      return NextResponse.json({ error: 'Invalid job identifier.' }, { status: 400 });
    }

    const db = getSupabaseAdminClient() ?? (await createSupabaseServerClient());
    if (!db) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    const { data: existing } = await db
      .from('jobs')
      .select('id, title')
      .eq('id', id)
      .maybeSingle<{ id: string; title: string }>();

    if (!existing) {
      return NextResponse.json({ error: 'Job posting not found.' }, { status: 404 });
    }

    const { error } = await db.from('jobs').delete().eq('id', id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: 'admin',
      action: 'admin_job_deleted',
      entityType: 'jobs',
      entityId: id,
      details: { title: existing.title },
      ipAddress: getClientIdentifier(request),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/admin/jobs/[id] error:', err);
    return NextResponse.json({ error: 'Failed to delete job posting.' }, { status: 500 });
  }
}
