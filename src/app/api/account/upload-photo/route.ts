import { NextResponse } from 'next/server';
import { requireAuthenticatedRole } from '@/lib/auth/session';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { verifyFileMagicBytes } from '@/lib/security/file-signature';
import { checkRateLimit, getClientIdentifier } from '@/lib/utils/rate-limit';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB

export async function POST(request: Request) {
  try {
    const auth = await requireAuthenticatedRole(['worker', 'employer', 'admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;

    const rl = await checkRateLimit({
      key: `upload-avatar:${session.userId}`,
      limit: 10,
      windowSeconds: 300,
    });
    if (!rl.allowed) {
      return NextResponse.json({ error: 'Upload rate limit exceeded.' }, { status: 429 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No image file provided.' }, { status: 400 });
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: 'Only JPEG, PNG, and WebP images are allowed.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_AVATAR_BYTES) {
      return NextResponse.json(
        { error: 'Profile photo must be 2 MB or smaller.' },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Storage service unavailable.' }, { status: 503 });
    }

    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const path = `${session.userId}/avatar-${Date.now()}.${ext}`;
    const arrayBuffer = await file.arrayBuffer();
    if (!verifyFileMagicBytes(arrayBuffer, file.type)) {
      return NextResponse.json(
        { error: 'File contents do not match a valid JPEG, PNG, or WebP image.' },
        { status: 400 }
      );
    }

    const { error: uploadErr } = await supabase.storage
      .from('avatars')
      .upload(path, arrayBuffer, {
        contentType: file.type,
        upsert: true,
      });

    if (uploadErr) {
      return NextResponse.json({ error: uploadErr.message }, { status: 400 });
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from('avatars').getPublicUrl(path);

    await supabase
      .from('profiles')
      .update({ avatar_url: publicUrl })
      .eq('id', session.userId!);

    return NextResponse.json({
      ok: true,
      avatarUrl: publicUrl,
      ip: getClientIdentifier(request),
    });
  } catch (err) {
    console.error('Upload photo error:', err);
    return NextResponse.json({ error: 'Photo upload failed.' }, { status: 500 });
  }
}
