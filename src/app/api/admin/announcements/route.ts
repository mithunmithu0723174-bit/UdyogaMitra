import { NextResponse } from 'next/server';
import { requireAuthenticatedRole, logAuditEvent } from '@/lib/auth/session';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { sanitizeText } from '@/lib/utils/sanitize';
import { getClientIdentifier } from '@/lib/utils/rate-limit';

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ announcement: null });
    const { data } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', 'announcement_banner')
      .maybeSingle();
    return NextResponse.json({ announcement: data?.value ?? null });
  } catch {
    return NextResponse.json({ announcement: null });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuthenticatedRole(['admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const admin = getSupabaseAdminClient() ?? (await createSupabaseServerClient());
    if (!admin) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });

    const body = (await request.json()) as {
      enabled?: boolean;
      title?: string;
      message?: string;
      level?: 'info' | 'warning' | 'urgent';
      broadcastToUsers?: boolean;
    };

    const payload = {
      enabled: body.enabled ?? true,
      title: sanitizeText(body.title ?? 'Platform Update', 120),
      message: sanitizeText(body.message ?? '', 400),
      level: body.level ?? 'info',
    };

    const { error } = await admin.from('platform_settings').upsert({
      key: 'announcement_banner',
      value: payload,
      description: 'Global platform announcement displayed on dashboards',
      updated_by: session.userId,
    });

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    if (body.broadcastToUsers && payload.message) {
      const { data: users } = await admin
        .from('profiles')
        .select('id')
        .eq('is_active', true)
        .eq('is_suspended', false)
        .limit(500);

      if (users && users.length > 0) {
        await admin.from('notifications').insert(
          users.map((u) => ({
            user_id: u.id,
            type: 'announcement',
            title: payload.title,
            message: payload.message,
            link_url: '/notifications',
          }))
        );
      }
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: 'admin',
      action: 'announcement_updated',
      entityType: 'platform_settings',
      entityId: 'announcement_banner',
      details: { title: payload.title, broadcast: Boolean(body.broadcastToUsers) },
      ipAddress: getClientIdentifier(request),
    });

    return NextResponse.json({ ok: true, announcement: payload });
  } catch (err) {
    console.error('POST /api/admin/announcements error:', err);
    return NextResponse.json({ error: 'Failed to update announcement.' }, { status: 500 });
  }
}
