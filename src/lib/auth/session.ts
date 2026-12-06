import 'server-only';
import {
  createSupabaseServerClient,
  createSupabaseTokenClient,
} from '@/lib/supabase/server';
import { getSupabaseAdminClient } from '@/lib/supabase/admin';
import type { EmployerProfile, Profile, UserRole, WorkerProfile } from '@/types/domain';

export interface SessionContext {
  configured: boolean;
  authenticated: boolean;
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  workerProfile: WorkerProfile | null;
  employerProfile: EmployerProfile | null;
  isAdmin: boolean;
}

export async function getServerSessionContext(): Promise<SessionContext> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      configured: false,
      authenticated: false,
      userId: null,
      email: null,
      profile: null,
      workerProfile: null,
      employerProfile: null,
      isAdmin: false,
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      configured: true,
      authenticated: false,
      userId: null,
      email: null,
      profile: null,
      workerProfile: null,
      employerProfile: null,
      isAdmin: false,
    };
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle<Profile>();

  let workerProfile: WorkerProfile | null = null;
  let employerProfile: EmployerProfile | null = null;
  let isAdmin = false;

  if (profile?.role === 'worker') {
    const { data } = await supabase
      .from('worker_profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle<WorkerProfile>();
    workerProfile = data ?? null;
  } else if (profile?.role === 'employer') {
    const { data } = await supabase
      .from('employer_profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle<EmployerProfile>();
    employerProfile = data ?? null;
  } else if (profile?.role === 'admin' && !profile.is_suspended && profile.is_active) {
    const { data: adminRow } = await supabase
      .from('admin_roles')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();
    isAdmin = Boolean(adminRow);
  }

  return {
    configured: true,
    authenticated: true,
    userId: user.id,
    email: user.email ?? null,
    profile: profile ?? null,
    workerProfile,
    employerProfile,
    isAdmin,
  };
}

export async function requireAuthenticatedRole(allowedRoles: UserRole[]): Promise<
  | { ok: true; session: SessionContext }
  | { ok: false; status: number; error: string }
> {
  const session = await getServerSessionContext();

  if (!session.configured) {
    return { ok: false, status: 503, error: 'Supabase backend is not configured yet.' };
  }
  if (!session.authenticated || !session.userId || !session.profile) {
    return { ok: false, status: 401, error: 'Authentication required.' };
  }
  if (session.profile.is_suspended || !session.profile.is_active) {
    return { ok: false, status: 403, error: 'Account is suspended or inactive.' };
  }
  if (allowedRoles.includes('admin') && session.profile.role === 'admin' && !session.isAdmin) {
    return { ok: false, status: 403, error: 'Verified administrator role required.' };
  }
  if (!allowedRoles.includes(session.profile.role)) {
    return { ok: false, status: 403, error: 'Insufficient permissions for this action.' };
  }

  return { ok: true, session };
}

export async function logAuditEvent(params: {
  actorId: string | null;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
  ipAddress?: string | null;
  accessToken?: string | null;
}): Promise<void> {
  const admin = getSupabaseAdminClient();
  const writer =
    admin ??
    (params.accessToken ? createSupabaseTokenClient(params.accessToken) : null) ??
    (await createSupabaseServerClient());
  if (!writer) return;
  try {
    await writer.from('audit_logs').insert({
      actor_id: params.actorId,
      actor_role: params.actorRole,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId ?? null,
      details: params.details ?? {},
      ip_address: params.ipAddress ?? null,
    });
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}
