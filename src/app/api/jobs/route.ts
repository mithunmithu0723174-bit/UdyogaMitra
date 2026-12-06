import { NextResponse } from 'next/server';
import { searchJobs } from '@/lib/data/jobs-repository';
import { requireAuthenticatedRole, logAuditEvent, getServerSessionContext } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { jobPostingSchema } from '@/lib/security/validation';
import { normalizeIndianMobile, sanitizeText } from '@/lib/utils/sanitize';
import { checkRateLimit, getClientIdentifier } from '@/lib/utils/rate-limit';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const session = await getServerSessionContext();

    const latParam = searchParams.get('lat');
    const lngParam = searchParams.get('lng');
    const minWageParam = searchParams.get('minWage');
    const maxWageParam = searchParams.get('maxWage');
    const radiusParam = searchParams.get('radiusKm');

    const result = await searchJobs(
      {
        q: searchParams.get('q') ?? undefined,
        category: searchParams.get('category') ?? undefined,
        location: searchParams.get('location') ?? undefined,
        district: searchParams.get('district') ?? undefined,
        pinCode: searchParams.get('pinCode') ?? undefined,
        minWage: minWageParam ? Number(minWageParam) : undefined,
        maxWage: maxWageParam ? Number(maxWageParam) : undefined,
        experience: searchParams.get('experience') ?? undefined,
        jobType: searchParams.get('jobType') ?? undefined,
        emergencyOnly: searchParams.get('emergency') === 'true',
        lat: latParam ? Number(latParam) : undefined,
        lng: lngParam ? Number(lngParam) : undefined,
        radiusKm: radiusParam ? Number(radiusParam) : undefined,
        includeDemo: searchParams.get('includeDemo') !== 'false',
      },
      { exposeContact: session.authenticated }
    );

    return NextResponse.json(result);
  } catch (err) {
    console.error('GET /api/jobs error:', err);
    return NextResponse.json({ error: 'Failed to load jobs.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuthenticatedRole(['employer', 'admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;

    const rl = await checkRateLimit({
      key: `post-job:${session.userId}`,
      limit: 20,
      windowSeconds: 3600,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Job posting rate limit reached. Please wait before posting more.' },
        { status: 429 }
      );
    }

    if (!session.employerProfile) {
      return NextResponse.json(
        { error: 'Employer profile required before posting jobs.' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const parsed = jobPostingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid job posting fields.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const phone = normalizeIndianMobile(d.contactPhone);
    if (!phone) {
      return NextResponse.json(
        { error: 'Enter a valid 10-digit Indian contact phone number.' },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    const { data: platformConfigRow } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', 'platform_config')
      .maybeSingle();

    const platformConfig = (platformConfigRow?.value ?? {}) as {
      requireJobApproval?: boolean;
      requireEmployerVerificationToPost?: boolean;
    };

    if (
      session.profile?.role !== 'admin' &&
      platformConfig.requireEmployerVerificationToPost &&
      !session.employerProfile.verification_badge
    ) {
      return NextResponse.json(
        { error: 'Employer verification is currently required before posting jobs.' },
        { status: 403 }
      );
    }

    const initialStatus =
      session.profile?.role !== 'admin' && platformConfig.requireJobApproval ? 'pending_review' : 'open';

    const { data: inserted, error } = await supabase
      .from('jobs')
      .insert({
        employer_id: session.employerProfile.id,
        category_id: d.categoryId || null,
        title: sanitizeText(d.title, 160),
        description: sanitizeText(d.description, 3000),
        required_skills: d.requiredSkills.map((s) => sanitizeText(s, 60)),
        workers_needed: d.workersNeeded,
        daily_wage_min: d.dailyWageMin,
        daily_wage_max: d.dailyWageMax,
        work_location: sanitizeText(d.workLocation, 200),
        state: sanitizeText(d.state, 80),
        district: sanitizeText(d.district, 80),
        city_or_village: sanitizeText(d.cityOrVillage, 100),
        pin_code: d.pinCode || null,
        latitude: d.latitude ?? session.employerProfile.latitude ?? 12.9716,
        longitude: d.longitude ?? session.employerProfile.longitude ?? 77.5946,
        job_type: d.jobType,
        working_hours: sanitizeText(d.workingHours, 80),
        start_date: d.startDate || null,
        duration_text: sanitizeText(d.durationText, 80),
        food_provided: d.foodProvided,
        accommodation_provided: d.accommodationProvided,
        experience_required: d.experienceRequired,
        contact_phone: phone,
        is_emergency: d.isEmergency,
        status: initialStatus,
        is_demo: false,
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: session.profile?.role ?? null,
      action: 'job_created',
      entityType: 'jobs',
      entityId: inserted.id,
      details: { title: inserted.title, district: inserted.district },
      ipAddress: getClientIdentifier(request),
    });

    return NextResponse.json({ job: inserted }, { status: 201 });
  } catch (err) {
    console.error('POST /api/jobs error:', err);
    return NextResponse.json({ error: 'Failed to create job.' }, { status: 500 });
  }
}
