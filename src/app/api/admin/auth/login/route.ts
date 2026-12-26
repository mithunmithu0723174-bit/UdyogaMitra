import { NextResponse } from 'next/server';
import {
  createSupabaseServerClient,
  createSupabaseTokenClient,
} from '@/lib/supabase/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import { isSupabaseConfigured } from '@/lib/env';
import { logAuditEvent } from '@/lib/auth/session';
import { adminLoginSchema } from '@/lib/security/validation';
import {
  checkRateLimit,
  clearRateLimit,
  getClientIdentifier,
  peekRateLimit,
} from '@/lib/utils/rate-limit';

export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ error: 'Supabase is not configured yet.' }, { status: 503 });
    }

    const clientIp = getClientIdentifier(request);
    const ipRate = await checkRateLimit({
      key: `admin-login-ip:${clientIp}`,
      limit: 20,
      windowSeconds: 300,
    });
    if (!ipRate.allowed) {
      const retrySec = Math.max(1, Math.ceil((ipRate.resetAtMs - Date.now()) / 1000));
      return NextResponse.json(
        { error: `Too many sign-in attempts from this network. Please retry in ${retrySec}s.` },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = adminLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please enter a valid administrator email address (e.g. admin@udyogamitra.in) and password.' },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const accountRateKey = `admin-login-acct:${email}`;
    const accountRate = await peekRateLimit({
      key: accountRateKey,
      limit: 5,
      windowSeconds: 300,
    });
    if (!accountRate.allowed) {
      const retrySec = Math.max(1, Math.ceil((accountRate.resetAtMs - Date.now()) / 1000));
      return NextResponse.json(
        {
          error: `Administrator sign-in temporarily paused after 5 failed attempts. Wait ${retrySec}s or verify the user exists in Supabase Authentication.`,
        },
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
      await checkRateLimit({
        key: accountRateKey,
        limit: 5,
        windowSeconds: 300,
      });
      await logAuditEvent({
        actorId: null,
        actorRole: 'visitor',
        action: 'admin_login_failed',
        entityType: 'auth',
        details: { emailSuffix: email.slice(-14) },
        ipAddress: clientIp,
      });

      if (authErr?.message.toLowerCase().includes('email not confirmed')) {
        return NextResponse.json(
          {
            error:
              'Account exists in Supabase Auth, but its email is unconfirmed. Turn ON "Auto Confirm User" in Supabase Dashboard -> Authentication -> Users.',
          },
          { status: 403 }
        );
      }

      return NextResponse.json(
        {
          error:
            'Invalid administrator credentials. Ensure this email exists in Supabase Authentication -> Users and has been granted Admin RBAC.',
        },
        { status: 401 }
      );
    }

    const db =
      getSupabaseAdminClient() ??
      (data.session?.access_token
        ? createSupabaseTokenClient(data.session.access_token)
        : null) ??
      supabase;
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
      await checkRateLimit({
        key: accountRateKey,
        limit: 5,
        windowSeconds: 300,
      });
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
          error: `Unauthorized: Account ${email} currently has role '${profile?.role ?? 'none'}' and is not authorized in public.admin_roles. Grant Admin RBAC in Supabase SQL Editor: SELECT private.grant_admin_access_by_email('${email}', 'super_admin');`,
        },
        { status: 403 }
      );
    }

    await clearRateLimit(accountRateKey);

    await logAuditEvent({
      actorId: data.user.id,
      actorRole: 'admin',
      action: 'admin_login_succeeded',
      entityType: 'admin_roles',
      entityId: adminRoleRow?.id ?? data.user.id,
      details: { roleLevel: adminRoleRow?.role_level ?? 'admin' },
      ipAddress: clientIp,
      accessToken: data.session?.access_token,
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
