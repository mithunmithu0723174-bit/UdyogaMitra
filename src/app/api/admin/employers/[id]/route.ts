import { NextResponse } from 'next/server';
import { requireAuthenticatedRole, logAuditEvent } from '@/lib/auth/session';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { createNotification } from '@/lib/notifications/dispatch';
import { adminEmployerPatchSchema, uuidParamSchema } from '@/lib/security/validation';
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
      return NextResponse.json({ error: 'Invalid employer identifier.' }, { status: 400 });
    }

    const db = getSupabaseAdminClient() ?? (await createSupabaseServerClient());
    if (!db) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    const rawBody = await request.json();
    const parsed = adminEmployerPatchSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid employer update payload.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;

    let { data: employerRow } = await db
      .from('employer_profiles')
      .select('id, user_id, business_name, verification_badge')
      .eq('id', id)
      .maybeSingle<{
        id: string;
        user_id: string;
        business_name: string;
        verification_badge: boolean;
      }>();

    if (!employerRow) {
      const fallback = await db
        .from('employer_profiles')
        .select('id, user_id, business_name, verification_badge')
        .eq('user_id', id)
        .maybeSingle<{
          id: string;
          user_id: string;
          business_name: string;
          verification_badge: boolean;
        }>();
      employerRow = fallback.data ?? null;
    }

    if (!employerRow) {
      return NextResponse.json({ error: 'Employer profile not found.' }, { status: 404 });
    }

    const employerUpdates: Record<string, unknown> = {};
    if (d.businessName !== undefined) {
      employerUpdates.business_name = sanitizeText(d.businessName, 160);
    }
    if (d.ownerName !== undefined) {
      employerUpdates.owner_name = sanitizeText(d.ownerName, 120);
    }
    if (d.businessCategory !== undefined) {
      employerUpdates.business_category = sanitizeText(d.businessCategory, 80);
    }
    if (d.businessLocation !== undefined) {
      employerUpdates.business_location = sanitizeText(d.businessLocation, 180);
    }
    if (d.businessAddress !== undefined) {
      employerUpdates.business_address = sanitizeText(d.businessAddress, 300);
    }
    if (d.district !== undefined) {
      employerUpdates.district = sanitizeText(d.district, 80);
    }
    if (d.verificationBadge !== undefined) {
      employerUpdates.verification_badge = d.verificationBadge;
      if (d.verificationStatus === undefined) {
        employerUpdates.verification_status = d.verificationBadge ? 'verified' : 'unverified';
      }
    }
    if (d.verificationStatus !== undefined) {
      employerUpdates.verification_status = d.verificationStatus;
      if (d.verificationBadge === undefined) {
        employerUpdates.verification_badge = d.verificationStatus === 'verified';
      }
    }

    if (Object.keys(employerUpdates).length > 0) {
      const { error: empErr } = await db
        .from('employer_profiles')
        .update(employerUpdates)
        .eq('id', employerRow.id);
      if (empErr) {
        return NextResponse.json({ error: empErr.message }, { status: 400 });
      }
    }

    const profileUpdates: Record<string, unknown> = {};
    if (d.ownerName !== undefined) {
      profileUpdates.full_name = sanitizeText(d.ownerName, 120);
    }
    if (d.isSuspended !== undefined) {
      profileUpdates.is_suspended = d.isSuspended;
      profileUpdates.is_active = !d.isSuspended;
      profileUpdates.suspension_reason = d.isSuspended
        ? sanitizeText(d.suspensionReason ?? 'Suspended by administrator', 400)
        : null;
    }

    if (Object.keys(profileUpdates).length > 0) {
      const { error: profileErr } = await db
        .from('profiles')
        .update(profileUpdates)
        .eq('id', employerRow.user_id);
      if (profileErr) {
        return NextResponse.json({ error: profileErr.message }, { status: 400 });
      }
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: 'admin',
      action:
        d.verificationBadge !== undefined || d.verificationStatus !== undefined
          ? 'admin_employer_verification_updated'
          : d.isSuspended !== undefined
            ? d.isSuspended
              ? 'admin_employer_suspended'
              : 'admin_employer_reactivated'
            : 'admin_employer_updated',
      entityType: 'employer_profiles',
      entityId: employerRow.id,
      details: {
        businessName: employerUpdates.business_name ?? employerRow.business_name,
        updatedEmployerFields: Object.keys(employerUpdates),
        updatedProfileFields: Object.keys(profileUpdates),
      },
      ipAddress: getClientIdentifier(request),
    });

    if (d.verificationBadge !== undefined || d.isSuspended !== undefined) {
      await createNotification({
        userId: employerRow.user_id,
        type: 'verification_update',
        title:
          d.verificationBadge === true
            ? 'Employer Account Verified'
            : d.isSuspended === true
              ? 'Employer Account Status Updated'
              : 'Employer Status Updated',
        message:
          d.verificationBadge === true
            ? 'Your employer profile has been verified by UdyogaMitra administration.'
            : d.isSuspended === true
              ? 'Your employer account has been temporarily suspended by moderation.'
              : 'An UdyogaMitra administrator updated your employer verification status.',
        linkUrl: '/employer',
      });
    }

    return NextResponse.json({ ok: true, employerId: employerRow.id });
  } catch (err) {
    console.error('PATCH /api/admin/employers/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update employer record.' }, { status: 500 });
  }
}
