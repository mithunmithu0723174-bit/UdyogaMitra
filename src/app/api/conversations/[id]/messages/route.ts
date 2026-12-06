import { NextResponse } from 'next/server';
import { requireAuthenticatedRole } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { messageCreateSchema, uuidParamSchema } from '@/lib/security/validation';
import { sanitizeText } from '@/lib/utils/sanitize';
import { checkRateLimit } from '@/lib/utils/rate-limit';
import { createNotification } from '@/lib/notifications/dispatch';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuthenticatedRole(['worker', 'employer', 'admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { id } = await context.params;
    if (!uuidParamSchema.safeParse(id).success) {
      return NextResponse.json({ error: 'Invalid conversation identifier.' }, { status: 400 });
    }
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ messages: [] });

    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', id)
      .order('created_at', { ascending: true });

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ messages: data ?? [] });
  } catch (err) {
    console.error('GET /api/conversations/[id]/messages error:', err);
    return NextResponse.json({ error: 'Failed to fetch messages.' }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuthenticatedRole(['worker', 'employer']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const { id } = await context.params;
    if (!uuidParamSchema.safeParse(id).success) {
      return NextResponse.json({ error: 'Invalid conversation identifier.' }, { status: 400 });
    }

    const rl = await checkRateLimit({
      key: `msg:${session.userId}`,
      limit: 60,
      windowSeconds: 300,
    });
    if (!rl.allowed) {
      return NextResponse.json({ error: 'Message rate limit exceeded.' }, { status: 429 });
    }

    const body = await request.json();
    const parsed = messageCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Message text is required.' }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });

    const { data: conv } = await supabase
      .from('conversations')
      .select(
        'id, worker_id, employer_id, worker_profiles(user_id), employer_profiles(user_id)'
      )
      .eq('id', id)
      .maybeSingle();

    if (!conv) {
      return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });
    }

    const cleanBody = sanitizeText(parsed.data.body, 2000);
    const { data: message, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: id,
        sender_id: session.userId!,
        body: cleanBody,
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await supabase
      .from('conversations')
      .update({ last_message_at: new Date().toISOString() })
      .eq('id', id);

    const wp = Array.isArray(conv.worker_profiles) ? conv.worker_profiles[0] : conv.worker_profiles;
    const ep = Array.isArray(conv.employer_profiles)
      ? conv.employer_profiles[0]
      : conv.employer_profiles;

    const recipientUserId =
      session.workerProfile?.id === conv.worker_id ? ep?.user_id : wp?.user_id;

    if (recipientUserId) {
      await createNotification({
        userId: recipientUserId,
        type: 'message',
        title: `New message from ${session.profile?.full_name ?? 'UdyogaMitra user'}`,
        message: cleanBody.slice(0, 100),
        linkUrl: session.workerProfile ? '/employer' : '/worker',
      });
    }

    return NextResponse.json({ message }, { status: 201 });
  } catch (err) {
    console.error('POST /api/conversations/[id]/messages error:', err);
    return NextResponse.json({ error: 'Failed to send message.' }, { status: 500 });
  }
}
