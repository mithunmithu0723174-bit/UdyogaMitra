'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BrandMark, Card, PrimaryButton, SetupRequiredBanner } from '@/components/ui/Primitives';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';

export default function ForgotPasswordPage() {
  const supabase = getSupabaseBrowserClient();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (resetErr) {
        setError(resetErr.message);
      } else {
        setMessage('Password reset instructions sent. Please check your email inbox.');
      }
    } finally {
      setLoading(false);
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
          <h1 className="font-heading text-2xl font-extrabold text-[#0F2928]">Reset Password</h1>
        </div>
        <p className="mt-1 text-sm text-[#526A68]">
          Enter your registered email address to receive a secure password reset link.
        </p>

        <form onSubmit={handleReset} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-bold text-[#0F2928]">Email Address</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
            />
          </div>
          {message && (
            <div className="rounded-xl border border-[#138985]/30 bg-[#138985]/10 p-3 text-xs font-semibold text-[#0D4946]">
              {message}
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-[#D9383A]/30 bg-[#D9383A]/10 p-3 text-xs font-semibold text-[#D9383A]">
              {error}
            </div>
          )}
          <PrimaryButton type="submit" disabled={loading || !supabase} className="w-full">
            {loading ? 'Sending...' : 'Send Reset Link'}
          </PrimaryButton>
        </form>

        <p className="mt-4 text-center text-sm">
          <Link href="/login" className="font-semibold text-[#0D4946] hover:text-[#138985] hover:underline">
            Back to Sign In
          </Link>
        </p>
      </Card>
    </div>
  );
}
