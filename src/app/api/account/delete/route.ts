import { NextResponse } from 'next/server';
import { requireAuthenticatedRole, logAuditEvent } from '@/lib/auth/session';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getClientIdentifier } from '@/lib/utils/rate-limit';

export async function DELETE(request: Request) {
  try {
    const auth = await requireAuthenticatedRole(['worker', 'employer']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const admin = getSupabaseAdminClient();
    if (!admin || !session.userId) {
      return NextResponse.json(
        { error: 'Admin service role key missing for account deletion.' },
        { status: 503 }
      );
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: session.profile?.role ?? null,
      action: 'account_deleted',
      entityType: 'profiles',
      entityId: session.userId,
      ipAddress: getClientIdentifier(request),
    });

    const { error } = await admin.auth.admin.deleteUser(session.userId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (supabase) {
      await supabase.auth.signOut();
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Account deletion error:', err);
    return NextResponse.json({ error: 'Failed to delete account.' }, { status: 500 });
  }
}
