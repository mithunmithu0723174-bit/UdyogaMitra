import { NextResponse } from 'next/server';
import { probeSupabasePhoneAuth } from '@/lib/auth/phone-provider-status';

export async function GET() {
  const status = await probeSupabasePhoneAuth();
  return NextResponse.json(status, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
