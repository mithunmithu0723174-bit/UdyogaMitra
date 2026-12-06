'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { BrandMark, Card, PrimaryButton, SetupRequiredBanner } from '@/components/ui/Primitives';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  const supabase = getSupabaseBrowserClient();
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    const { error: err } = await supabase.auth.updateUser({ password });
    if (err) {
      setError(err.message);
    } else {
      setMessage('Password updated! Redirecting to login...');
      setTimeout(() => router.push('/login'), 1500);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      {!supabase && (
        <div className="mb-6">
          <SetupRequiredBanner />
        </div>
      )}
      <Card className="p-6 sm:p-8">
        <div className="mb-4 flex items-center gap-3">
          <BrandMark size="md" />
          <h1 className="font-heading text-2xl font-extrabold text-[#0F2928]">Set New Password</h1>
        </div>
        <form onSubmit={handleUpdate} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-bold text-[#0F2928]">New Password</label>
            <input
              required
              minLength={8}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
            />
          </div>
          {error && <p className="text-xs font-semibold text-[#D9383A]">{error}</p>}
          {message && <p className="text-xs font-semibold text-[#138985]">{message}</p>}
          <PrimaryButton type="submit" disabled={!supabase} className="w-full">
            Update Password
          </PrimaryButton>
        </form>
      </Card>
    </div>
  );
}
