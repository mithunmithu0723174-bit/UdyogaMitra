import { NextResponse } from 'next/server';
import { requireAuthenticatedRole, logAuditEvent } from '@/lib/auth/session';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { adminSettingsSchema } from '@/lib/security/validation';
import { sanitizeText } from '@/lib/utils/sanitize';
import { getClientIdentifier } from '@/lib/utils/rate-limit';

import { DEFAULT_PLATFORM_CONFIG } from '@/lib/security/platform-config';

export async function GET() {
  try {
    const auth = await requireAuthenticatedRole(['admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const db = getSupabaseAdminClient() ?? (await createSupabaseServerClient());
    if (!db) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    const { data, error } = await db
      .from('platform_settings')
      .select('value, updated_at')
      .eq('key', 'platform_config')
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      settings: {
        ...DEFAULT_PLATFORM_CONFIG,
        ...((data?.value as Record<string, unknown> | null) ?? {}),
      },
      updatedAt: data?.updated_at ?? null,
    });
  } catch (err) {
    console.error('GET /api/admin/settings error:', err);
    return NextResponse.json({ error: 'Failed to load platform settings.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuthenticatedRole(['admin']);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { session } = auth;

    const db = getSupabaseAdminClient() ?? (await createSupabaseServerClient());
    if (!db) {
      return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
    }

    const rawBody = await request.json();
    const parsed = adminSettingsSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid platform configuration.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const cleanConfig = {
      requireJobApproval: parsed.data.requireJobApproval,
      requireEmployerVerificationToPost: parsed.data.requireEmployerVerificationToPost,
      allowWorkerRegistration: parsed.data.allowWorkerRegistration,
      allowEmployerRegistration: parsed.data.allowEmployerRegistration,
      maintenanceBannerEnabled: parsed.data.maintenanceBannerEnabled,
      supportEmail: sanitizeText(parsed.data.supportEmail, 120),
      supportPhone: sanitizeText(parsed.data.supportPhone, 32),
    };

    const { error } = await db.from('platform_settings').upsert({
      key: 'platform_config',
      value: cleanConfig,
      description: 'Core platform moderation, registration, and support configuration',
      updated_by: session.userId,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await logAuditEvent({
      actorId: session.userId,
      actorRole: 'admin',
      action: 'admin_platform_settings_updated',
      entityType: 'platform_settings',
      entityId: 'platform_config',
      details: cleanConfig,
      ipAddress: getClientIdentifier(request),
    });

    return NextResponse.json({ ok: true, settings: cleanConfig });
  } catch (err) {
    console.error('POST /api/admin/settings error:', err);
    return NextResponse.json({ error: 'Failed to save platform settings.' }, { status: 500 });
  }
}
