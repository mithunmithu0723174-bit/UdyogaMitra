import { NextResponse } from 'next/server';
import { requireAuthenticatedRole, logAuditEvent } from '@/lib/auth/session';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createNotification } from '@/lib/notifications/dispatch';
import { adminWorkerPatchSchema, uuidParamSchema } from '@/lib/security/validation';
import { normalizeIndianMobile, sanitizeText } from '@/lib/utils/sanitize';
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
      return NextResponse.json({ error: 'Invalid worker identifier.' }, { status: 400 });
    }

    const db = getSupabaseAdminClient() ?? (await createSupabaseServerClient());
    if (!db) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    const rawBody = await request.json();
    const parsed = adminWorkerPatchSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid worker update payload.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;

    let { data: workerRow } = await db
      .from('worker_profiles')
      .select('id, user_id, district, is_verified')
      .eq('id', id)
      .maybeSingle<{ id: string; user_id: string; district: string; is_verified: boolean }>();

    if (!workerRow) {
      const fallback = await db
        .from('worker_profiles')
        .select('id, user_id, district, is_verified')
        .eq('user_id', id)
        .maybeSingle<{ id: string; user_id: string; district: string; is_verified: boolean }>();
      workerRow = fallback.data ?? null;
    }

    if (!workerRow) {
      return NextResponse.json({ error: 'Worker profile not found.' }, { status: 404 });
    }

    const profileUpdates: Record<string, unknown> = {};
    if (d.fullName !== undefined) {
      profileUpdates.full_name = sanitizeText(d.fullName, 120);
    }
    if (d.mobileNumber !== undefined) {
      if (d.mobileNumber === null || d.mobileNumber === '') {
        profileUpdates.mobile_number = null;
      } else {
        const phone = normalizeIndianMobile(d.mobileNumber);
        if (!phone) {
          return NextResponse.json(
            { error: 'Enter a valid 10-digit Indian mobile number.' },
            { status: 400 }
          );
        }
        profileUpdates.mobile_number = phone;
      }
    }
    if (d.isSuspended !== undefined) {
      profileUpdates.is_suspended = d.isSuspended;
      profileUpdates.is_active = !d.isSuspended;
      profileUpdates.suspension_reason = d.isSuspended
        ? sanitizeText(d.suspensionReason ?? 'Suspended by administrator', 400)
        : null;
    } else if (d.suspensionReason !== undefined) {
      profileUpdates.suspension_reason = d.suspensionReason
        ? sanitizeText(d.suspensionReason, 400)
        : null;
    }

    if (Object.keys(profileUpdates).length > 0) {
      const { error: profileErr } = await db
        .from('profiles')
        .update(profileUpdates)
        .eq('id', workerRow.user_id);
      if (profileErr) {
        return NextResponse.json({ error: profileErr.message }, { status: 400 });
      }
    }

    const workerUpdates: Record<string, unknown> = {};
    if (d.district !== undefined) workerUpdates.district = sanitizeText(d.district, 80);
    if (d.cityOrVillage !== undefined) {
      workerUpdates.city_or_village = sanitizeText(d.cityOrVillage, 100);
    }
    if (d.expectedDailyWage !== undefined) {
      workerUpdates.expected_daily_wage = d.expectedDailyWage;
    }
    if (d.isAvailable !== undefined) {
      workerUpdates.is_available = d.isAvailable;
    }
    if (d.verificationNotes !== undefined) {
      workerUpdates.verification_notes = d.verificationNotes
        ? sanitizeText(d.verificationNotes, 400)
        : null;
    }
    if (d.isVerified !== undefined) {
      workerUpdates.is_verified = d.isVerified;
      workerUpdates.verified_by = d.isVerified ? session.userId : null;
      workerUpdates.verified_at = d.isVerified ? new Date().toISOString() : null;
    }

    if (Object.keys(workerUpdates).length > 0) {
      const { error: workerErr } = await db
        .from('worker_profiles')
        .update(workerUpdates)
        .eq('id', workerRow.id);
      if (workerErr) {
        return NextResponse.json({ error: workerErr.message }, { status: 400 });
      }
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: 'admin',
      action:
        d.isVerified !== undefined
          ? d.isVerified
            ? 'admin_worker_verified'
            : 'admin_worker_unverified'
          : d.isSuspended !== undefined
            ? d.isSuspended
              ? 'admin_worker_suspended'
              : 'admin_worker_reactivated'
            : 'admin_worker_updated',
      entityType: 'worker_profiles',
      entityId: workerRow.id,
      details: {
        userId: workerRow.user_id,
        updatedProfileFields: Object.keys(profileUpdates),
        updatedWorkerFields: Object.keys(workerUpdates),
      },
      ipAddress: getClientIdentifier(request),
    });

    if (d.isVerified !== undefined || d.isSuspended !== undefined) {
      await createNotification({
        userId: workerRow.user_id,
        type: 'verification_update',
        title:
          d.isVerified === true
            ? 'Worker Profile Verified'
            : d.isSuspended === true
              ? 'Account Status Updated'
              : 'Worker Profile Reviewed',
        message:
          d.isVerified === true
            ? 'An UdyogaMitra administrator verified your worker profile.'
            : d.isSuspended === true
              ? 'Your account was temporarily suspended by platform moderation.'
              : 'An UdyogaMitra administrator updated your worker profile status.',
        linkUrl: '/worker',
      });
    }

    return NextResponse.json({ ok: true, workerId: workerRow.id });
  } catch (err) {
    console.error('PATCH /api/admin/workers/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update worker record.' }, { status: 500 });
  }
}
