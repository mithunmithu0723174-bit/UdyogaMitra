import { NextResponse } from 'next/server';
import { requireAuthenticatedRole, logAuditEvent } from '@/lib/auth/session';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { listCategories, listSkills } from '@/lib/data/jobs-repository';
import { sanitizeText } from '@/lib/utils/sanitize';
import { getClientIdentifier } from '@/lib/utils/rate-limit';

export async function GET() {
  try {
    const [categories, skills] = await Promise.all([listCategories(), listSkills()]);
    return NextResponse.json({ categories, skills });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch categories.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuthenticatedRole(['admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;
    const admin = getSupabaseAdminClient() ?? (await createSupabaseServerClient());
    if (!admin) return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });

    const body = (await request.json()) as {
      type?: 'category' | 'skill';
      nameEn?: string;
      nameKn?: string;
      nameHi?: string;
      iconName?: string;
      description?: string;
      categoryId?: string;
    };

    if (!body.nameEn || body.nameEn.trim().length < 2) {
      return NextResponse.json({ error: 'English name required.' }, { status: 400 });
    }

    const nameEn = sanitizeText(body.nameEn, 80);
    const slug = nameEn
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    if (body.type === 'skill') {
      const { data, error } = await admin
        .from('skills')
        .insert({
          slug,
          name_en: nameEn,
          name_kn: sanitizeText(body.nameKn || nameEn, 80),
          name_hi: sanitizeText(body.nameHi || nameEn, 80),
          category_id: body.categoryId || null,
        })
        .select('*')
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });

      await logAuditEvent({
        actorId: session.userId,
        actorRole: 'admin',
        action: 'skill_created',
        entityType: 'skills',
        entityId: data.id,
        details: { slug },
        ipAddress: getClientIdentifier(request),
      });

      return NextResponse.json({ skill: data }, { status: 201 });
    }

    const { data, error } = await admin
      .from('job_categories')
      .insert({
        slug,
        name_en: nameEn,
        name_kn: sanitizeText(body.nameKn || nameEn, 80),
        name_hi: sanitizeText(body.nameHi || nameEn, 80),
        icon_name: sanitizeText(body.iconName || 'Briefcase', 40),
        description: body.description ? sanitizeText(body.description, 200) : null,
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    await logAuditEvent({
      actorId: session.userId,
      actorRole: 'admin',
      action: 'category_created',
      entityType: 'job_categories',
      entityId: data.id,
      details: { slug },
      ipAddress: getClientIdentifier(request),
    });

    return NextResponse.json({ category: data }, { status: 201 });
  } catch (err) {
    console.error('POST /api/admin/categories error:', err);
    return NextResponse.json({ error: 'Failed to save taxonomy item.' }, { status: 500 });
  }
}
