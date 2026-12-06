import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

function loadLocalEnvFallback() {
  const envPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const rawVal = trimmed.slice(eqIdx + 1).trim();
    const val = rawVal.replace(/^["']|["']$/g, '');
    if (key && !process.env[key]) {
      process.env[key] = val;
    }
  }
}

function parseArgs(): { email: string | null; roleLevel: 'super_admin' | 'moderator' } {
  let email: string | null = process.env.ADMIN_EMAIL?.trim() ?? null;
  let roleLevel: 'super_admin' | 'moderator' = 'super_admin';

  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith('--email=')) {
      email = arg.slice('--email='.length).trim();
    } else if (arg.startsWith('--level=')) {
      const lvl = arg.slice('--level='.length).trim();
      if (lvl === 'moderator') roleLevel = 'moderator';
    } else if (!arg.startsWith('--') && arg.includes('@') && !email) {
      email = arg.trim();
    }
  }

  return { email, roleLevel };
}

async function grantAdmin() {
  loadLocalEnvFallback();
  const { email, roleLevel } = parseArgs();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error('Usage: npm run admin:grant -- --email=admin@yourdomain.com [--level=super_admin|moderator]');
    process.exitCode = 1;
    return;
  }

  const normalizedEmail = email.toLowerCase();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceKey) {
    console.error(
      [
        'SUPABASE_SERVICE_ROLE_KEY is required to run this CLI script.',
        'Alternatively, create the user in Supabase Dashboard -> Authentication -> Users,',
        'then execute this trusted SQL in the Supabase SQL Editor:',
        `  SELECT private.grant_admin_access_by_email('${normalizedEmail}', '${roleLevel}');`,
      ].join('\n')
    );
    process.exitCode = 1;
    return;
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Locate auth user by iterating pages safely without exposing service keys
  let matchedUserId: string | null = null;
  let page = 1;
  while (matchedUserId === null) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) {
      console.error('Failed to query Supabase Auth users:', error.message);
      process.exitCode = 1;
      return;
    }
    const found = data.users.find((u) => u.email?.toLowerCase() === normalizedEmail);
    if (found) {
      matchedUserId = found.id;
      break;
    }
    if (data.users.length < 200) break;
    page += 1;
  }

  if (!matchedUserId) {
    console.error(
      `No Supabase Auth user found with email ${normalizedEmail}. Create the user in Supabase Dashboard -> Authentication -> Users first (no passwords are ever created by this script).`
    );
    process.exitCode = 1;
    return;
  }

  const { error: profileErr } = await admin
    .from('profiles')
    .update({
      role: 'admin',
      is_active: true,
      is_suspended: false,
      suspension_reason: null,
    })
    .eq('id', matchedUserId);

  if (profileErr) {
    console.error('Failed to elevate profile role:', profileErr.message);
    process.exitCode = 1;
    return;
  }

  const { error: roleErr } = await admin.from('admin_roles').upsert(
    {
      user_id: matchedUserId,
      role_level: roleLevel,
      permissions: { all: true },
    },
    { onConflict: 'user_id' }
  );

  if (roleErr) {
    console.error('Failed to upsert admin_roles:', roleErr.message);
    process.exitCode = 1;
    return;
  }

  await admin.from('audit_logs').insert({
    actor_id: matchedUserId,
    actor_role: 'admin',
    action: 'admin_access_granted_cli',
    entity_type: 'admin_roles',
    entity_id: matchedUserId,
    details: { email: normalizedEmail, roleLevel },
  });

  console.log(`Granted ${roleLevel} RBAC access to ${normalizedEmail} (user_id: ${matchedUserId}).`);
}

void grantAdmin();
