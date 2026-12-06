import { NextResponse } from 'next/server';
import { getSetupDiagnostics } from '@/lib/env';
import { probeSupabasePhoneAuth } from '@/lib/auth/phone-provider-status';

export async function GET() {
  try {
    const [diagnostics, phoneStatus] = await Promise.all([
      Promise.resolve(getSetupDiagnostics()),
      probeSupabasePhoneAuth(),
    ]);
    return NextResponse.json(
      {
        status: 'ok',
        service: 'UdyogaMitra',
        timestamp: new Date().toISOString(),
        ...diagnostics,
        smsConfigured: diagnostics.smsConfigured || phoneStatus.phoneProviderEnabled,
        phoneProviderEnabled: phoneStatus.phoneProviderEnabled,
        smsProvider: phoneStatus.smsProvider,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('Health check error:', err);
    return NextResponse.json({ status: 'error' }, { status: 500 });
  }
}
