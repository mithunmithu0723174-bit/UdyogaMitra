import { NextResponse } from 'next/server';
import { requireAuthenticatedRole } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function GET() {
  try {
    const auth = await requireAuthenticatedRole(['worker']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const supabase = await createSupabaseServerClient();
    if (!supabase || !session.workerProfile) {
      return NextResponse.json({ savedJobs: [] });
    }

    const { data, error } = await supabase
      .from('saved_jobs')
      .select(
        `id, job_id, created_at,
         jobs(*, job_categories(slug, name_en), employer_profiles(id, business_name, verification_badge))`
      )
      .eq('worker_id', session.workerProfile.id)
      .order('created_at', { ascending: false });

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ savedJobs: data ?? [] });
  } catch (err) {
    console.error('GET /api/saved-jobs error:', err);
    return NextResponse.json({ error: 'Failed to load saved jobs.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuthenticatedRole(['worker']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const { jobId } = (await request.json()) as { jobId?: string };
    if (!jobId || !session.workerProfile) {
      return NextResponse.json({ error: 'Valid jobId required.' }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });

    const { error } = await supabase.from('saved_jobs').upsert(
      {
        worker_id: session.workerProfile.id,
        job_id: jobId,
      },
      { onConflict: 'worker_id,job_id' }
    );

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error('POST /api/saved-jobs error:', err);
    return NextResponse.json({ error: 'Failed to save job.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAuthenticatedRole(['worker']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get('jobId');
    if (!jobId || !session.workerProfile) {
      return NextResponse.json({ error: 'jobId query parameter required.' }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });

    const { error } = await supabase
      .from('saved_jobs')
      .delete()
      .eq('worker_id', session.workerProfile.id)
      .eq('job_id', jobId);

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/saved-jobs error:', err);
    return NextResponse.json({ error: 'Failed to remove saved job.' }, { status: 500 });
  }
}
