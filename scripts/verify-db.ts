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

async function verifyDatabase() {
  loadLocalEnvFallback();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !anonKey) {
    console.error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY.');
    process.exitCode = 1;
    return;
  }

  const anon = createClient(url, anonKey);

  const { count: categoryCount, error: catErr } = await anon
    .from('job_categories')
    .select('id', { count: 'exact', head: true });

  if (catErr) {
    console.error('Schema check failed (job_categories):', catErr.message);
    process.exitCode = 1;
    return;
  }

  // Verify anon cannot read protected PII tables or sensitive columns
  const { data: leakedPriv, error: privErr } = await anon
    .from('worker_private_details')
    .select('worker_id')
    .limit(1);

  if (!privErr && leakedPriv && leakedPriv.length > 0) {
    console.error('SECURITY FAILURE: anon role was able to read worker_private_details!');
    process.exitCode = 1;
    return;
  }

  const { error: phoneLeakErr } = await anon
    .from('jobs')
    .select('contact_phone')
    .limit(1);

  const { data: statsData, error: statsErr } = await anon.rpc('get_public_platform_stats');
  if (statsErr) {
    console.error('RPC check failed (get_public_platform_stats):', statsErr.message);
    process.exitCode = 1;
    return;
  }

  console.log('Database Verification Summary:');
  console.log(`- Job Categories Seeded: ${categoryCount ?? 0}`);
  console.log(`- Public Stats RPC: OK (${JSON.stringify(statsData)})`);
  console.log(`- Anonymous Private Table Block: OK`);
  console.log(
    `- Anonymous contact_phone Column Block: ${phoneLeakErr ? 'ENFORCED (column revoked)' : 'WARN: run 004_security_hardening.sql'}`
  );
  console.log(`- Service Role Key Present: ${Boolean(serviceKey)}`);
}

verifyDatabase().catch((err) => {
  console.error('Database verification error:', err);
  process.exitCode = 1;
});
