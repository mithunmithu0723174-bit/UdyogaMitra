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
      return NextResponse.json({ error: 'Invalid user identifier.' }, { status: 400 });
    }
    const admin = getSupabaseAdminClient() ?? (await createSupabaseServerClient());
    if (!admin) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });

    if (id === session.userId) {
      return NextResponse.json({ error: 'Admins cannot suspend themselves.' }, { status: 400 });
    }

    const body = (await request.json()) as {
      isSuspended?: boolean;
      isActive?: boolean;
      reason?: string;
    };

    const updates: Record<string, unknown> = {};
    if (typeof body.isSuspended === 'boolean') updates.is_suspended = body.isSuspended;
    if (typeof body.isActive === 'boolean') updates.is_active = body.isActive;
    if (typeof body.reason === 'string') updates.suspension_reason = sanitizeText(body.reason, 400);

    const { data, error } = await admin
      .from('profiles')
      .update(updates)
      .eq('id', id)
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await createNotification({
      userId: id,
      type: 'announcement',
      title: body.isSuspended ? 'Account Suspended' : 'Account Activated',
      message: body.isSuspended
        ? `Your account was suspended: ${sanitizeText(body.reason ?? 'Policy review', 200)}`
        : 'Your account has been restored and activated by an administrator.',
      linkUrl: '/help',
    });

    await logAuditEvent({
      actorId: session.userId,
      actorRole: 'admin',
      action: body.isSuspended ? 'user_suspended' : 'user_activated',
      entityType: 'profiles',
      entityId: id,
      details: updates,
      ipAddress: getClientIdentifier(request),
    });

    return NextResponse.json({ user: data });
  } catch (err) {
    console.error('PATCH /api/admin/users/[id] error:', err);
    return NextResponse.json({ error: 'Failed to update user status.' }, { status: 500 });
  }
}
