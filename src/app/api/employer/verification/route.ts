import { NextResponse } from 'next/server';
import { requireAuthenticatedRole, logAuditEvent } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { verifyFileMagicBytes } from '@/lib/security/file-signature';
import { maskDocumentNumber, sanitizeText } from '@/lib/utils/sanitize';
import { checkRateLimit, getClientIdentifier } from '@/lib/utils/rate-limit';

const ALLOWED_DOC_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const MAX_DOC_BYTES = 5 * 1024 * 1024; // 5 MB

export async function GET() {
  try {
    const auth = await requireAuthenticatedRole(['employer', 'admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const supabase = await createSupabaseServerClient();
    if (!supabase || !session.employerProfile) {
      return NextResponse.json({ verifications: [] });
    }

    const { data, error } = await supabase
      .from('employer_verifications')
      .select('*')
      .eq('employer_id', session.employerProfile.id)
      .order('submitted_at', { ascending: false });

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ verifications: data ?? [] });
  } catch (err) {
    console.error('GET /api/employer/verification error:', err);
    return NextResponse.json({ error: 'Failed to fetch verifications.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuthenticatedRole(['employer']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    if (!session.employerProfile) {
      return NextResponse.json({ error: 'Employer profile required.' }, { status: 400 });
    }

    const rl = await checkRateLimit({
      key: `verify-upload:${session.userId}`,
      limit: 6,
      windowSeconds: 3600,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many verification uploads. Please wait before submitting again.' },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const documentType = String(formData.get('documentType') ?? '');
    const documentNumber = String(formData.get('documentNumber') ?? '');
    const file = formData.get('file');

    const validTypes = [
      'gst_certificate',
      'udyam_msme',
      'shop_establishment',
      'trade_license',
      'contractor_license',
      'pan_business',
    ];
    if (!validTypes.includes(documentType)) {
      return NextResponse.json({ error: 'Invalid document type.' }, { status: 400 });
    }
    if (documentNumber.trim().length < 4) {
      return NextResponse.json({ error: 'Valid document reference number required.' }, { status: 400 });
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Verification document file required.' }, { status: 400 });
    }
    if (!ALLOWED_DOC_MIMES.has(file.type)) {
      return NextResponse.json(
        { error: 'Allowed formats: PDF, JPEG, PNG, or WebP.' },
        { status: 400 }
      );
    }
    if (file.size > MAX_DOC_BYTES) {
      return NextResponse.json({ error: 'File size must be <= 5 MB.' }, { status: 400 });
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) return NextResponse.json({ error: 'Storage unavailable.' }, { status: 503 });

    const ext =
      file.type === 'application/pdf'
        ? 'pdf'
        : file.type === 'image/png'
        ? 'png'
        : file.type === 'image/webp'
        ? 'webp'
        : 'jpg';
    const path = `${session.userId}/verify-${Date.now()}.${ext}`;
    const bytes = await file.arrayBuffer();

    if (!verifyFileMagicBytes(bytes, file.type)) {
      return NextResponse.json(
        { error: 'Uploaded file signature does not match declared PDF or image format.' },
        { status: 400 }
      );
    }

    const { error: uploadErr } = await supabase.storage
      .from('verification-docs')
      .upload(path, bytes, { contentType: file.type, upsert: false });

    if (uploadErr) {
      return NextResponse.json({ error: uploadErr.message }, { status: 400 });
    }

    const { data: row, error: dbErr } = await supabase
      .from('employer_verifications')
      .insert({
        employer_id: session.employerProfile.id,
        document_type: documentType,
        document_number_masked: maskDocumentNumber(sanitizeText(documentNumber, 40)),
        document_storage_path: path,
        status: 'pending',
      })
      .select('*')
      .single();

    if (dbErr) {
      return NextResponse.json({ error: dbErr.message }, { status: 400 });
    }

    const admin = getSupabaseAdminClient();
    await (admin ?? supabase)
      .from('employer_profiles')
      .update({ verification_status: 'pending' })
      .eq('id', session.employerProfile.id);

    await logAuditEvent({
      actorId: session.userId,
      actorRole: 'employer',
      action: 'verification_submitted',
      entityType: 'employer_verifications',
      entityId: row.id,
      details: { documentType },
      ipAddress: getClientIdentifier(request),
    });

    return NextResponse.json({ verification: row }, { status: 201 });
  } catch (err) {
    console.error('POST /api/employer/verification error:', err);
    return NextResponse.json({ error: 'Verification upload failed.' }, { status: 500 });
  }
}
