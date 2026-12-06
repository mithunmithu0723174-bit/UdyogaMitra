import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/env';

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: 'Supabase is not configured yet.' },
        { status: 503 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    const { data, error } = await supabase.rpc('get_shared_worker_card', {
      p_share_token: token,
    });

    if (error || !data) {
      return NextResponse.json({ error: 'Shared worker profile not found.' }, { status: 404 });
    }

    return NextResponse.json({ workerCard: data });
  } catch (err) {
    console.error('GET /api/worker/share/[token] error:', err);
    return NextResponse.json({ error: 'Failed to load shared profile.' }, { status: 500 });
  }
}
