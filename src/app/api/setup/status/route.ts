import { NextResponse } from 'next/server';
import { getSetupDiagnostics, isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { probeSupabasePhoneAuth } from '@/lib/auth/phone-provider-status';

export async function GET() {
  try {
    const [diagnostics, phoneStatus] = await Promise.all([
      Promise.resolve(getSetupDiagnostics()),
      probeSupabasePhoneAuth(),
    ]);

    let schemaReady = false;
    let categoriesCount = 0;

    if (isSupabaseConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { count, error } = await supabase
          .from('job_categories')
          .select('*', { count: 'exact', head: true });
        if (!error) {
          schemaReady = true;
          categoriesCount = count ?? 0;
        }
      }
    }

    return NextResponse.json(
      {
        ...diagnostics,
        smsConfigured: phoneStatus.phoneProviderEnabled,
        phoneProviderEnabled: phoneStatus.phoneProviderEnabled,
        smsProvider: phoneStatus.smsProvider,
        phoneAutoconfirm: phoneStatus.phoneAutoconfirm,
        phoneProbeError: phoneStatus.probeError ?? null,
        schemaReady,
        categoriesCount,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('Setup status probe failed:', err);
    return NextResponse.json(
      { error: 'Failed to inspect setup status.' },
      { status: 500 }
    );
  }
}
