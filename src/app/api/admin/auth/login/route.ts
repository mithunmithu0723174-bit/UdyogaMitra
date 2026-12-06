import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/env';
import { logAuditEvent } from '@/lib/auth/session';
import { adminLoginSchema } from '@/lib/security/validation';
import { checkRateLimit, getClientIdentifier } from '@/lib/utils/rate-limit';

export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: 'Supabase is not configured yet.' }, { status: 503 });
    }

    const clientIp = getClientIdentifier(request);
    const ipRate = await checkRateLimit({
      key: `admin-login-ip:${clientIp}`,
      limit: 12,
      windowSeconds: 300,
    });
    if (!ipRate.allowed) {
      return NextResponse.json(
        { error: 'Too many admin sign-in attempts from this network. Please wait before retrying.' },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = adminLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please enter a valid administrator email address and password.' },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const accountRate = await checkRateLimit({
      key: `admin-login-acct:${email}`,
      limit: 5,
      windowSeconds: 900,
    });
    if (!accountRate.allowed) {
      return NextResponse.json(
        { error: 'Administrator sign-in temporarily locked for 15 minutes due to repeated failures.' },
        { status: 429 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Authentication service unavailable.' }, { status: 503 });
    }

    const { data, error: authErr } = await supabase.auth.signInWithPassword({
      email,
      password: parsed.data.password,
    });

    if (authErr || !data.user) {
      await logAuditEvent({
        actorId: null,
        actorRole: 'visitor',
        action: 'admin_login_failed',
        entityType: 'auth',
        details: { emailSuffix: email.slice(-14) },
        ipAddress: clientIp,
      });
      return NextResponse.json(
        { error: 'Invalid administrator credentials.' },
        { status: 401 }
      );
    }

    const db = getSupabaseAdminClient() ?? supabase;
    const [{ data: profile }, { data: adminRoleRow }] = await Promise.all([
      db
        .from('profiles')
        .select('id, role, full_name, is_active, is_suspended')
        .eq('id', data.user.id)
        .maybeSingle<{
          id: string;
          role: string;
          full_name: string;
          is_active: boolean;
          is_suspended: boolean;
        }>(),
      db
        .from('admin_roles')
        .select('id, role_level')
        .eq('user_id', data.user.id)
        .maybeSingle<{ id: string; role_level: string }>(),
    ]);

    const isAuthorizedAdmin =
      profile?.role === 'admin' &&
      Boolean(adminRoleRow?.id) &&
      profile.is_active &&
      !profile.is_suspended;

    if (!isAuthorizedAdmin) {
      // Immediately clear unauthorized session so non-admin accounts never stay authenticated via admin portal
      await supabase.auth.signOut();
      await logAuditEvent({
        actorId: data.user.id,
        actorRole: profile?.role ?? 'unknown',
        action: 'admin_unauthorized_login_rejected',
        entityType: 'admin_roles',
        entityId: data.user.id,
        details: { attemptedRole: profile?.role ?? 'none' },
        ipAddress: clientIp,
      });
      return NextResponse.json(
        {
          error:
            'Unauthorized: Only explicitly authorized UdyogaMitra administrators can access the Admin Portal.',
        },
        { status: 403 }
      );
    }

    await logAuditEvent({
      actorId: data.user.id,
      actorRole: 'admin',
      action: 'admin_login_succeeded',
      entityType: 'admin_roles',
      entityId: adminRoleRow?.id ?? data.user.id,
      details: { roleLevel: adminRoleRow?.role_level ?? 'admin' },
      ipAddress: clientIp,
    });

    return NextResponse.json({
      ok: true,
      roleLevel: adminRoleRow?.role_level ?? 'admin',
      redirectTo: '/admin',
    });
  } catch (err) {
    console.error('POST /api/admin/auth/login error:', err);
    return NextResponse.json({ error: 'Admin sign-in failed.' }, { status: 500 });
  }
}
