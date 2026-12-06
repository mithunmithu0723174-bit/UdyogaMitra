import { NextResponse } from 'next/server';
import { requireAuthenticatedRole } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { sanitizeText } from '@/lib/utils/sanitize';

export async function POST(request: Request) {
  try {
    const auth = await requireAuthenticatedRole(['worker', 'employer']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });

    const body = (await request.json()) as {
      jobId?: string;
      workHistoryId?: string;
      revieweeUserId?: string;
      rating?: number;
      comment?: string;
    };

    if (
      !body.jobId ||
      !body.workHistoryId ||
      !body.revieweeUserId ||
      typeof body.rating !== 'number' ||
      body.rating < 1 ||
      body.rating > 5
    ) {
      return NextResponse.json({ error: 'Invalid review details.' }, { status: 400 });
    }

    const { data: wh } = await supabase
      .from('work_history')
      .select('id, status')
      .eq('id', body.workHistoryId)
      .eq('status', 'completed')
      .maybeSingle();

    if (!wh) {
      return NextResponse.json(
        { error: 'Reviews can only be submitted after verified work completion.' },
        { status: 403 }
      );
    }

    const { data, error } = await supabase
      .from('reviews')
      .insert({
        job_id: body.jobId,
        work_history_id: body.workHistoryId,
        reviewer_id: session.userId,
        reviewee_id: body.revieweeUserId,
        rating: Math.round(body.rating),
        comment: body.comment ? sanitizeText(body.comment, 1000) : null,
        is_verified_completion: true,
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ review: data }, { status: 201 });
  } catch (err) {
    console.error('POST /api/reviews error:', err);
    return NextResponse.json({ error: 'Failed to submit review.' }, { status: 500 });
  }
}
