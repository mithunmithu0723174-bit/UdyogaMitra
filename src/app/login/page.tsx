'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { KeyRound, Smartphone } from 'lucide-react';
import { BrandMark, Card, PrimaryButton, SetupRequiredBanner } from '@/components/ui/Primitives';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { normalizeIndianMobile } from '@/lib/utils/sanitize';

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next');
  const supabase = getSupabaseBrowserClient();

  const [authTab, setAuthTab] = useState<'password' | 'otp'>('password');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [otpPhone, setOtpPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const redirectUserByRole = async (userId: string) => {
    if (!supabase) return;
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle();

    if (nextPath && nextPath.startsWith('/')) {
      router.push(nextPath);
    } else if (profile?.role === 'admin') {
      router.push('/admin');
    } else if (profile?.role === 'employer') {
      router.push('/employer');
    } else {
      router.push('/worker');
    }
    router.refresh();
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      const data = (await res.json()) as {
        error?: string;
        redirectTo?: string;
      };

      if (!res.ok) {
        setError(data.error ?? 'Invalid credentials.');
        setLoading(false);
        return;
      }

      if (nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//')) {
        router.push(nextPath);
      } else {
        router.push(data.redirectTo ?? '/worker');
      }
      router.refresh();
    } catch {
      setError('Sign-in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    setMessage(null);
    const phone = normalizeIndianMobile(otpPhone);
    if (!phone) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setLoading(true);
    try {
      const { error: otpErr } = await supabase.auth.signInWithOtp({ phone });
      if (otpErr) {
        setError(
          `${otpErr.message} (Note: Supabase Phone Auth requires an SMS provider such as Twilio configured in your Supabase project.)`
        );
      } else {
        setOtpSent(true);
        setMessage(`OTP sent to ${phone}. Enter the 6-digit verification code below.`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    const phone = normalizeIndianMobile(otpPhone);
    if (!phone) return;
    setLoading(true);
    try {
      const { data, error: verifyErr } = await supabase.auth.verifyOtp({
        phone,
        token: otpCode.trim(),
        type: 'sms',
      });
      if (verifyErr || !data.user) {
        setError(verifyErr?.message ?? 'OTP verification failed.');
      } else {
        await redirectUserByRole(data.user.id);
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
          <BrandMark size="lg" />
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#10243A]">Sign In to UdyogaMitra</h1>
            <p className="mt-0.5 text-sm text-[#64748B]">
              Workers, Employers, and Administrators
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
          <button
            type="button"
            onClick={() => setAuthTab('password')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              authTab === 'password' ? 'bg-[#10243A] text-white shadow-2xs' : 'text-[#64748B]'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" /> Email / Mobile
          </button>
          <button
            type="button"
            onClick={() => setAuthTab('otp')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              authTab === 'otp' ? 'bg-[#10243A] text-white shadow-2xs' : 'text-[#64748B]'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" /> Mobile OTP
          </button>
        </div>

        {authTab === 'password' ? (
          <form onSubmit={handlePasswordLogin} className="mt-5 space-y-4">
            <div>
              <label className="block text-sm font-bold text-[#172B3A]">
                Mobile Number or Email
              </label>
              <input
                required
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. 9876543210 or name@example.com"
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm text-[#172B3A] focus:border-[#10B981] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-sm font-bold text-[#172B3A]">Password</label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-[#059669] hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm text-[#172B3A] focus:border-[#10B981] focus:bg-white focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-[#EF4444]">
                {error}
              </div>
            )}

            <PrimaryButton type="submit" disabled={loading || !supabase} className="w-full">
              {loading ? 'Signing In...' : 'Sign In'}
            </PrimaryButton>
          </form>
        ) : (
          <form onSubmit={otpSent ? handleVerifyOtp : handleSendOtp} className="mt-5 space-y-4">
            <div>
              <label className="block text-sm font-bold text-[#172B3A]">Mobile Number</label>
              <input
                required
                type="tel"
                value={otpPhone}
                onChange={(e) => setOtpPhone(e.target.value)}
                placeholder="10-digit Indian mobile number"
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm text-[#172B3A] focus:border-[#10B981] focus:bg-white focus:outline-none"
              />
            </div>
            {otpSent && (
              <div>
                <label className="block text-sm font-bold text-[#172B3A]">6-Digit OTP</label>
                <input
                  required
                  type="text"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="Enter SMS OTP"
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 text-sm text-[#172B3A] focus:border-[#10B981] focus:bg-white focus:outline-none"
                />
              </div>
            )}
            {message && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-[#059669]">
                {message}
              </div>
            )}
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-[#EF4444]">
                {error}
              </div>
            )}
            <PrimaryButton type="submit" disabled={loading || !supabase} className="w-full">
              {loading ? 'Processing...' : otpSent ? 'Verify OTP & Sign In' : 'Send OTP'}
            </PrimaryButton>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-[#64748B]">
          New to UdyogaMitra?{' '}
          <Link href="/register" className="font-bold text-[#059669] hover:underline">
            Create Free Account
          </Link>
        </p>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-12 text-center text-sm text-slate-500">
          Loading sign-in form...
        </div>
      }
    >
      <LoginFormInner />
    </Suspense>
  );
}
