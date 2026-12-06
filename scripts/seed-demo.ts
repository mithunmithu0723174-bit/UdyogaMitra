import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnvLocal();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local.'
    );
    process.exit(1);
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  console.log('Seeding clearly-labelled development demo accounts & sample jobs...');

  const employerEmail = 'demo.employer@udyogamitra.in';
  const workerEmail = 'demo.worker@udyogamitra.in';

  const { data: empAuth } = await admin.auth.admin.createUser({
    email: employerEmail,
    password: 'DemoPassword!2026',
    email_confirm: true,
    user_metadata: {
      role: 'employer',
      full_name: 'Kaveri Civil Builders (Demo)',
      mobile_number: '+919800000001',
      business_name: 'Kaveri Civil Builders (Demo)',
      business_category: 'Construction',
      business_location: 'Yelahanka, Bengaluru',
      business_address: 'Demo Site 14, Yelahanka New Town, Bengaluru 560064',
    },
  });

  await admin.auth.admin.createUser({
    email: workerEmail,
    password: 'DemoPassword!2026',
    email_confirm: true,
    user_metadata: {
      role: 'worker',
      full_name: 'Raju Mason (Demo)',
      mobile_number: '+919800000002',
    },
  });

  if (empAuth.user) {
    const { data: empRow } = await admin
      .from('employer_profiles')
      .select('id')
      .eq('user_id', empAuth.user.id)
      .maybeSingle();

    const { data: catRow } = await admin
      .from('job_categories')
      .select('id')
      .eq('slug', 'construction')
      .maybeSingle();

    if (empRow) {
      await admin.from('jobs').insert({
        employer_id: empRow.id,
        category_id: catRow?.id ?? null,
        title: 'Construction Helper & Concrete Mixer (Demo Listing)',
        description:
          'Development demo listing: Need construction helpers for brick shifting and concrete mixing near Yelahanka New Town. Midday tea and safety helmet provided.',
        required_skills: ['Concrete Mixing', 'Brick Masonry'],
        workers_needed: 5,
        daily_wage_min: 720,
        daily_wage_max: 850,
        work_location: 'Yelahanka New Town, Bengaluru',
        state: 'Karnataka',
        district: 'Bengaluru Urban',
        city_or_village: 'Yelahanka',
        pin_code: '560064',
        latitude: 13.1007,
        longitude: 77.5963,
        job_type: 'daily_wage',
        working_hours: '8:30 AM - 5:30 PM',
        duration_text: '10 days',
        food_provided: true,
        accommodation_provided: false,
        experience_required: 'none',
        contact_phone: '+919800000001',
        is_emergency: true,
        status: 'open',
        is_demo: true,
      });
    }
  }

  console.log('Development demo seed completed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
