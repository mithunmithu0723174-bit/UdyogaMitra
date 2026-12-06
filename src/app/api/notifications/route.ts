import { NextResponse } from 'next/server';
import { requireAuthenticatedRole } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function GET() {
  try {
    const auth = await requireAuthenticatedRole(['worker', 'employer', 'admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ notifications: [], unreadCount: 0 });
    }

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', session.userId!)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const list = data ?? [];
    const unreadCount = list.filter((n) => !n.is_read).length;
    return NextResponse.json({ notifications: list, unreadCount });
  } catch (err) {
    console.error('GET /api/notifications error:', err);
    return NextResponse.json({ error: 'Failed to load notifications.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAuthenticatedRole(['worker', 'employer', 'admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      id?: string;
      markAllRead?: boolean;
    };

    if (body.markAllRead) {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', session.userId!)
        .eq('is_read', false);
      return NextResponse.json({ ok: true });
    }

    if (body.id) {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', body.id)
        .eq('user_id', session.userId!);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Specify id or markAllRead.' }, { status: 400 });
  } catch (err) {
    console.error('PATCH /api/notifications error:', err);
    return NextResponse.json({ error: 'Failed to update notifications.' }, { status: 500 });
  }
}
