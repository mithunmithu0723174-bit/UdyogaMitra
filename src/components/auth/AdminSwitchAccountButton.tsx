'use client';

import React, { useState } from 'react';
import { LogOut } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { navigateHard } from '@/lib/utils/navigation';

export function AdminSwitchAccountButton({ variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const [busy, setBusy] = useState(false);

  const handleSwitch = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase.auth.signOut().catch(() => undefined);
      }
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      navigateHard('/admin/login?next=/admin', '/admin/login');
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleSwitch()}
      disabled={busy}
      className={
        variant === 'dark'
          ? 'inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--ad-border)] bg-[var(--ad-card-alt)] px-5 py-2.5 text-sm font-bold text-[var(--ad-text)] transition hover:border-[var(--ad-primary)] disabled:opacity-60'
          : 'inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-5 py-2.5 text-sm font-bold text-[#0D4946] transition hover:border-[#138985] disabled:opacity-60'
      }
    >
      <LogOut className="h-4 w-4" />
      {busy ? 'Signing Out...' : 'Sign Out & Switch to Admin Account'}
    </button>
  );
}
