'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Eye, EyeOff, KeyRound, Smartphone } from 'lucide-react';
import { BrandMark, Card, PrimaryButton, SetupRequiredBanner } from '@/components/ui/Primitives';
import { LogoLoader } from '@/components/ui/LogoLoader';
import { PhoneOtpAuthCard } from '@/components/auth/PhoneOtpAuthCard';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import { savePersistedSessionTokens } from '@/lib/capacitor/native-bridge';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getAuthEmailRedirectOrigin, navigateHard } from '@/lib/utils/navigation';

function LoginFormInner() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next');
  const verifiedParam = searchParams.get('verified');
  const callbackError = searchParams.get('error');
  const supabase = getSupabaseBrowserClient();

  const [authTab, setAuthTab] = useState<'password' | 'otp'>('password');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(() => {
    if (callbackError === 'link_expired') {
      return 'That verification link has expired. Enter your email below and resend a fresh confirmation link, or sign in if already confirmed.';
    }
    if (callbackError === 'auth_callback_failed') {
      return 'Could not auto-complete email verification in this browser. If you already clicked the confirmation link, enter your registered email and password below to sign in.';
    }
    return null;
  });
  const [resendInfo, setResendInfo] = useState<string | null>(() =>
    verifiedParam === '1'
      ? 'Your email address is verified! Sign in below with your registered email and password to open your dashboard.'
      : null
  );

  const handleResendConfirmation = async () => {
    if (!supabase || !identifier.includes('@')) return;
    setResendInfo(null);
    setError(null);
    const cleanEmail = identifier.trim().toLowerCase();
    const { error: resendErr } = await supabase.auth.resend({
      type: 'signup',
      email: cleanEmail,
      options: {
        emailRedirectTo: `${getAuthEmailRedirectOrigin()}/auth/callback?next=/login`,
      },
    });
    if (resendErr) {
      const lower = resendErr.message.toLowerCase();
      if (lower.includes('rate limit') || lower.includes('429')) {
        setError(
          'Supabase email limit reached (free built-in SMTP allows 2 auth emails/hour). Wait 15–60 minutes or configure Custom SMTP in Supabase Dashboard.'
        );
      } else {
        setError(resendErr.message);
      }
    } else {
      setResendInfo(
        `Confirmation link resent to ${cleanEmail}. Check Inbox, Spam & Promotions and click the link before signing in.`
      );
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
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

      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session?.access_token && sessionData.session.refresh_token) {
        await savePersistedSessionTokens(
          sessionData.session.access_token,
          sessionData.session.refresh_token
        );
      }

      const fallbackRoleHome = data.redirectTo ?? '/worker';
      const targetPath =
        nextPath && nextPath !== '/' && nextPath !== '/login'
          ? nextPath
          : fallbackRoleHome;
      navigateHard(targetPath, fallbackRoleHome);
    } catch {
      setError('Sign-in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      {!supabase && (
        <div className="mb-6">
          <SetupRequiredBanner />
        </div>
      )}

      <div className="grid overflow-hidden rounded-[2rem] border border-[#D8E5E2] bg-white shadow-[0_28px_70px_-24px_rgba(6,78,70,0.22)] lg:grid-cols-12">
        <div className="bg-hero-mesh relative hidden flex-col justify-between p-9 text-white lg:col-span-5 lg:flex">
          <div className="bg-aurora-grid pointer-events-none absolute inset-0 opacity-30" />
          <div className="relative">
            <BrandMark size="lg" surface="dark" />
            <h2 className="mt-6 font-display text-3xl font-extrabold leading-tight text-white">
              Welcome Back to <span className="text-gradient-emerald">UdyogaMitra</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-emerald-100/80">
              Manage your daily-wage job matches, verified employer posts, QR worker card, and direct conversations securely.
            </p>
          </div>
          <div className="relative overflow-hidden rounded-2xl border border-white/20 bg-white/10 p-1.5 backdrop-blur-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/hero-slide-1.jpg"
              alt="Skilled Indian electrician holding blueprints"
              className="aspect-[16/10] w-full rounded-xl object-cover object-top"
            />
          </div>
        </div>

        <Card className="rounded-none border-0 p-6 shadow-none hover:shadow-none sm:p-9 lg:col-span-7">
        <div className="mb-4 flex items-center gap-3">
          <BrandMark size="lg" />
          <div>
            <h1 className="font-heading text-2xl font-extrabold text-[#0F2928]">
              Sign In to UdyogaMitra
            </h1>
            <p className="mt-0.5 text-sm text-[#526A68]">
              Workers, Employers, and Administrators
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-1">
          <button
            type="button"
            onClick={() => {
              setAuthTab('password');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              authTab === 'password' ? 'bg-[#0D4946] text-white shadow-xs' : 'text-[#526A68]'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" /> Email / Password
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab('otp');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              authTab === 'otp' ? 'bg-[#0D4946] text-white shadow-xs' : 'text-[#526A68]'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" /> Mobile OTP (SMS)
          </button>
        </div>

        {authTab === 'password' ? (
          <form onSubmit={handlePasswordLogin} className="mt-5 space-y-4">
            <div>
              <label className="block text-sm font-bold text-[#0F2928]">
                Registered Email Address (or Phone-Only Mobile)
              </label>
              <input
                required
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. business@example.com or 9876543210"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-sm font-bold text-[#0F2928]">Password</label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-[#138985] hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative mt-1">
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 pr-10 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-2.5 inline-flex h-6 w-6 items-center justify-center text-[#526A68] hover:text-[#0D4946]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="space-y-2 rounded-xl border border-[#D9383A]/30 bg-[#D9383A]/10 p-3 text-xs font-semibold text-[#D9383A]">
                <p>{error}</p>
                {(error.toLowerCase().includes('confirm your email') ||
                  error.toLowerCase().includes('link has expired')) &&
                  identifier.includes('@') && (
                    <button
                      type="button"
                      onClick={() => void handleResendConfirmation()}
                      className="font-bold text-[#0D4946] underline"
                    >
                      Resend email confirmation link
                    </button>
                  )}
              </div>
            )}
            {resendInfo && (
              <div className="rounded-xl border border-[#138985]/30 bg-[#EEF8F7] p-3 text-xs font-semibold text-[#0D4946]">
                {resendInfo}
              </div>
            )}

            <PrimaryButton type="submit" disabled={loading || !supabase} className="w-full">
              {loading ? 'Signing In...' : 'Sign In'}
            </PrimaryButton>
          </form>
        ) : (
          <div className="mt-5">
            <PhoneOtpAuthCard
              mode="login"
              nextPath={nextPath}
              onSwitchToPassword={() => {
                setAuthTab('password');
                setError(null);
              }}
            />
          </div>
        )}

        <div className="mt-4">
          <GoogleSignInButton redirectPath={nextPath ?? '/'} />
        </div>

        <p className="mt-6 text-center text-sm text-[#526A68]">
          New to UdyogaMitra?{' '}
          <Link href="/register" className="font-bold text-[#E47B00] hover:underline">
            Create Free Account
          </Link>
        </p>
      </Card>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex max-w-md justify-center px-4 py-16">
          <LogoLoader variant="route" label="Loading sign-in..." />
        </div>
      }
    >
      <LoginFormInner />
    </Suspense>
  );
}
