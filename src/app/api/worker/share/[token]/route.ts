import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/env';
import { shareTokenSchema } from '@/lib/security/validation';
import { checkRateLimit, getClientIdentifier } from '@/lib/utils/rate-limit';

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const ip = getClientIdentifier(request);
    const rl = await checkRateLimit({
      key: `share-card:${ip}`,
      limit: 30,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return NextResponse.json({ error: 'Too many requests.' }, { status: 429 });
    }

    const { token } = await context.params;
    if (!shareTokenSchema.safeParse(token).success) {
      return NextResponse.json({ error: 'Invalid share token format.' }, { status: 400 });
    }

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
