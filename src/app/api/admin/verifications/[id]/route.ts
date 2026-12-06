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
      return NextResponse.json({ error: 'Invalid verification identifier.' }, { status: 400 });
    }
    const admin = getSupabaseAdminClient() ?? (await createSupabaseServerClient());
    if (!admin) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });

    const body = (await request.json()) as {
      decision?: 'approved' | 'rejected';
      notes?: string;
    };

    if (body.decision !== 'approved' && body.decision !== 'rejected') {
      return NextResponse.json({ error: 'Decision must be approved or rejected.' }, { status: 400 });
    }

    const { data: verRow, error } = await admin
      .from('employer_verifications')
      .update({
        status: body.decision,
        reviewer_id: session.userId,
        reviewer_notes: body.notes ? sanitizeText(body.notes, 400) : null,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*, employer_profiles(id, user_id, business_name)')
      .single();

    if (error || !verRow) {
      return NextResponse.json({ error: error?.message ?? 'Verification not found.' }, { status: 400 });
    }

    const emp = Array.isArray(verRow.employer_profiles)
      ? verRow.employer_profiles[0]
      : verRow.employer_profiles;

    const isVerified = body.decision === 'approved';
    if (emp?.id) {
      await admin
        .from('employer_profiles')
        .update({
          verification_status: isVerified ? 'verified' : 'rejected',
          verification_badge: isVerified,
        })
        .eq('id', emp.id);

      if (emp.user_id) {
        await createNotification({
          userId: emp.user_id,
          type: 'verification_update',
          title: isVerified ? 'Employer Verified!' : 'Verification Rejected',
          message: isVerified
            ? `${emp.business_name} now displays the Verified Employer Badge.`
            : `Please re-submit clear verification documents. Note: ${sanitizeText(body.notes ?? 'Check document clarity', 180)}`,
          linkUrl: '/employer',
        });
      }
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: 'admin',
      action: `employer_verification_${body.decision}`,
      entityType: 'employer_verifications',
      entityId: id,
      details: { employerId: emp?.id, notes: body.notes ?? null },
      ipAddress: getClientIdentifier(request),
    });

    return NextResponse.json({ verification: verRow });
  } catch (err) {
    console.error('PATCH /api/admin/verifications/[id] error:', err);
    return NextResponse.json({ error: 'Failed to process verification.' }, { status: 500 });
  }
}
