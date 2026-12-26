'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { BrandMark, Card, PrimaryButton, SetupRequiredBanner } from '@/components/ui/Primitives';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getAuthEmailRedirectOrigin } from '@/lib/utils/navigation';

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

    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail.endsWith('@udyogamitra.in') || cleanEmail.endsWith('@mobile.udyogamitra.in')) {
      setError(
        `Addresses on @udyogamitra.in are internal system accounts without a real email inbox, so recovery emails cannot be delivered there. Open Supabase Dashboard → Authentication → Users → click ${cleanEmail} → Reset/Update Password, or sign up with a real Gmail/email address.`
      );
      setLoading(false);
      return;
    }

    try {
      const redirectOrigin = getAuthEmailRedirectOrigin();
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${redirectOrigin}/reset-password`,
      });
      if (resetErr) {
        const lower = resetErr.message.toLowerCase();
        if (lower.includes('rate limit') || lower.includes('429') || lower.includes('too many')) {
          setError(
            'Supabase email limit reached (default free plan built-in SMTP allows only 2 auth emails/hour across all users). Wait 15–60 minutes, or connect Custom SMTP (Resend/Gmail) in Supabase Dashboard → Authentication → SMTP Settings.'
          );
        } else if (lower.includes('smtp') || lower.includes('sending recovery')) {
          setError(
            `Email delivery failed in Supabase Auth (${resetErr.message}). Check Supabase Dashboard → Authentication → SMTP Settings & Rate Limits.`
          );
        } else {
          setError(resetErr.message);
        }
      } else {
        setMessage(
          `Password reset requested for ${cleanEmail}. Check Inbox, Spam & Promotions within 1–2 minutes. Note: if Supabase uses its built-in free mailer (capped at 2 emails/hour) or no user matches that email, configure Custom SMTP in Supabase Dashboard for reliable delivery.`
        );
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
            <div className="flex items-start gap-2 rounded-xl border border-[#138985]/30 bg-[#138985]/10 p-3 text-xs font-semibold text-[#0D4946]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#138985]" />
              <span>{message}</span>
            </div>
          )}
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-[#D9383A]/30 bg-[#D9383A]/10 p-3 text-xs font-semibold text-[#D9383A]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <PrimaryButton type="submit" disabled={loading || !supabase} className="w-full">
            {loading ? 'Sending Reset Link...' : 'Send Reset Link'}
          </PrimaryButton>
        </form>

        <div className="mt-5 flex items-center justify-between text-xs font-semibold">
          <Link href="/login" className="text-[#0D4946] hover:text-[#138985] hover:underline">
            ← Back to Sign In
          </Link>
          <Link href="/admin/login" className="text-[#E47B00] hover:underline">
            Admin Portal Sign In →
          </Link>
        </div>
      </Card>
    </div>
  );
}
