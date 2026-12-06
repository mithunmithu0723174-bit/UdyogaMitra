import { NextResponse } from 'next/server';
import { getSetupDiagnostics } from '@/lib/env';

export async function GET() {
  try {
    const diagnostics = getSetupDiagnostics();
    return NextResponse.json({
      status: 'ok',
      service: 'UdyogaMitra',
      timestamp: new Date().toISOString(),
      ...diagnostics,
    });
  } catch (err) {
    console.error('Health check error:', err);
    return NextResponse.json({ status: 'error' }, { status: 500 });
  }
}
