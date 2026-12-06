import { NextResponse } from 'next/server';
import { requireAuthenticatedRole, logAuditEvent } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { applicationStatusUpdateSchema, uuidParamSchema } from '@/lib/security/validation';
import { createNotification } from '@/lib/notifications/dispatch';
import { sanitizeText } from '@/lib/utils/sanitize';
import { getClientIdentifier } from '@/lib/utils/rate-limit';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuthenticatedRole(['worker', 'employer', 'admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const { id } = await context.params;
    if (!uuidParamSchema.safeParse(id).success) {
      return NextResponse.json({ error: 'Invalid application identifier.' }, { status: 400 });
    }
    const body = await request.json();
    const parsed = applicationStatusUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid status update.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    const admin = getSupabaseAdminClient();
    if (!supabase || !admin) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    const { data: appRow } = await admin
      .from('job_applications')
      .select(
        `*,
         jobs(id, title, employer_id, daily_wage_min, daily_wage_max, workers_needed, workers_filled, employer_profiles(id, user_id, business_name)),
         worker_profiles(id, user_id)`
      )
      .eq('id', id)
      .maybeSingle();

    if (!appRow) {
      return NextResponse.json({ error: 'Application not found.' }, { status: 404 });
    }

    const jobInfo = Array.isArray(appRow.jobs) ? appRow.jobs[0] : appRow.jobs;
    const workerInfo = Array.isArray(appRow.worker_profiles)
      ? appRow.worker_profiles[0]
      : appRow.worker_profiles;
    const empInfo = jobInfo
      ? Array.isArray(jobInfo.employer_profiles)
        ? jobInfo.employer_profiles[0]
        : jobInfo.employer_profiles
      : null;

    const isOwningWorker = session.workerProfile?.id === appRow.worker_id;
    const isOwningEmployer = session.employerProfile?.id === jobInfo?.employer_id;

    if (!session.isAdmin && !isOwningWorker && !isOwningEmployer) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const nextStatus = parsed.data.status;

    // Enforce state machine permissions by role
    if (isOwningWorker && !session.isAdmin) {
      const workerAllowed =
        nextStatus === 'withdrawn' ||
        (appRow.status === 'shortlisted' && (nextStatus === 'accepted' || nextStatus === 'rejected'));
      if (!workerAllowed) {
        return NextResponse.json(
          { error: 'Workers can withdraw applications or respond to shortlisted offers.' },
          { status: 403 }
        );
      }
    }

    if (isOwningEmployer && !session.isAdmin) {
      const empAllowed = ['viewed', 'shortlisted', 'accepted', 'rejected', 'completed'].includes(
        nextStatus
      );
      if (!empAllowed) {
        return NextResponse.json({ error: 'Invalid employer transition.' }, { status: 403 });
      }
    }

    const { data: updated, error } = await supabase
      .from('job_applications')
      .update({
        status: nextStatus,
        ...(parsed.data.employerNotes !== undefined
          ? { employer_notes: sanitizeText(parsed.data.employerNotes, 500) }
          : {}),
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Create work_history on acceptance and increment filled count
    if (nextStatus === 'accepted' && appRow.status !== 'accepted' && jobInfo && empInfo) {
      const agreedWage = appRow.proposed_daily_wage ?? jobInfo.daily_wage_min ?? 650;
      await admin.from('work_history').upsert(
        {
          job_id: jobInfo.id,
          application_id: appRow.id,
          worker_id: appRow.worker_id,
          employer_id: jobInfo.employer_id,
          job_title: jobInfo.title,
          agreed_daily_wage: agreedWage,
          days_worked: 1,
          total_earned: agreedWage,
          status: 'in_progress',
        },
        { onConflict: 'application_id' }
      );

      const newFilled = (jobInfo.workers_filled ?? 0) + 1;
      await admin
        .from('jobs')
        .update({
          workers_filled: newFilled,
          ...(newFilled >= (jobInfo.workers_needed ?? 1) ? { status: 'filled' } : {}),
        })
        .eq('id', jobInfo.id);
    }

    // Notify opposite party
    if (isOwningEmployer && workerInfo?.user_id && jobInfo) {
      await createNotification({
        userId: workerInfo.user_id,
        type: nextStatus === 'accepted' ? 'employer_acceptance' : 'application_status',
        title: `Application ${nextStatus}: ${jobInfo.title}`,
        message: `${empInfo?.business_name ?? 'Employer'} marked your application as ${nextStatus}.`,
        linkUrl: '/applications',
      });
    } else if (isOwningWorker && empInfo?.user_id && jobInfo) {
      await createNotification({
        userId: empInfo.user_id,
        type: 'application_status',
        title: `Applicant ${nextStatus}: ${jobInfo.title}`,
        message: `${session.profile?.full_name ?? 'Worker'} updated application status to ${nextStatus}.`,
        linkUrl: '/employer',
      });
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: session.profile?.role ?? null,
      action: `application_${nextStatus}`,
      entityType: 'job_applications',
      entityId: id,
      details: { previousStatus: appRow.status, nextStatus },
      ipAddress: getClientIdentifier(request),
    });

    return NextResponse.json({ application: updated });
  } catch (err) {
    console.error('PATCH /api/applications/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update application.' }, { status: 500 });
  }
}
