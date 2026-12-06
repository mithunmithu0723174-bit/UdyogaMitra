import { createClient } from '@supabase/supabase-js';

async function verifyDatabase() {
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
