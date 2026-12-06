import { NextResponse } from 'next/server';
import { requireAuthenticatedRole } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function GET() {
  try {
    const auth = await requireAuthenticatedRole(['worker', 'employer']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ conversations: [] });

    const query = supabase
      .from('conversations')
      .select(
        `*,
         jobs(id, title, work_location),
         worker_profiles(id, user_id, current_location_approx, profiles(full_name, avatar_url, mobile_number)),
         employer_profiles(id, user_id, business_name, owner_name, business_location, verification_badge, mobile_number)`
      )
      .order('last_message_at', { ascending: false });

    const { data, error } = session.workerProfile
      ? await query.eq('worker_id', session.workerProfile.id)
      : await query.eq('employer_id', session.employerProfile!.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    // Respect explicit contact-sharing consent
    const sanitized = (data ?? []).map((conv) => {
      const wp = Array.isArray(conv.worker_profiles) ? conv.worker_profiles[0] : conv.worker_profiles;
      const ep = Array.isArray(conv.employer_profiles) ? conv.employer_profiles[0] : conv.employer_profiles;
      return {
        ...conv,
        worker_profiles: wp
          ? {
              ...wp,
              profiles: wp.profiles
                ? {
                    full_name: wp.profiles.full_name,
                    avatar_url: wp.profiles.avatar_url,
                    mobile_number: conv.worker_consent_contact ? wp.profiles.mobile_number : null,
                  }
                : null,
            }
          : null,
        employer_profiles: ep
          ? {
              ...ep,
              mobile_number: conv.employer_consent_contact ? ep.mobile_number : null,
            }
          : null,
      };
    });

    return NextResponse.json({ conversations: sanitized });
  } catch (err) {
    console.error('GET /api/conversations error:', err);
    return NextResponse.json({ error: 'Failed to load conversations.' }, { status: 500 });
  }
}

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
      jobId?: string | null;
      workerId?: string;
      employerId?: string;
    };

    const workerId = session.workerProfile?.id ?? body.workerId;
    const employerId = session.employerProfile?.id ?? body.employerId;

    if (!workerId || !employerId) {
      return NextResponse.json(
        { error: 'Both workerId and employerId are required.' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('conversations')
      .upsert(
        {
          job_id: body.jobId ?? null,
          worker_id: workerId,
          employer_id: employerId,
        },
        { onConflict: 'job_id,worker_id,employer_id' }
      )
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ conversation: data }, { status: 201 });
  } catch (err) {
    console.error('POST /api/conversations error:', err);
    return NextResponse.json({ error: 'Failed to start conversation.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAuthenticatedRole(['worker', 'employer']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });

    const body = (await request.json()) as {
      conversationId?: string;
      consentShareContact?: boolean;
    };

    if (!body.conversationId || typeof body.consentShareContact !== 'boolean') {
      return NextResponse.json({ error: 'Invalid consent payload.' }, { status: 400 });
    }

    const updateCol = session.workerProfile
      ? { worker_consent_contact: body.consentShareContact }
      : { employer_consent_contact: body.consentShareContact };

    const { data, error } = await supabase
      .from('conversations')
      .update(updateCol)
      .eq('id', body.conversationId)
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ conversation: data });
  } catch (err) {
    console.error('PATCH /api/conversations error:', err);
    return NextResponse.json({ error: 'Failed to update contact consent.' }, { status: 500 });
  }
}
