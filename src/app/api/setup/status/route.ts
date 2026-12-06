import { NextResponse } from 'next/server';
import { getSetupDiagnostics, isSupabaseConfigured } from '@/lib/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function GET() {
  try {
    const diagnostics = getSetupDiagnostics();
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

    return NextResponse.json({
      ...diagnostics,
      schemaReady,
      categoriesCount,
    });
  } catch (err) {
    console.error('Setup status probe failed:', err);
    return NextResponse.json(
      { error: 'Failed to inspect setup status.' },
      { status: 500 }
    );
  }
}
