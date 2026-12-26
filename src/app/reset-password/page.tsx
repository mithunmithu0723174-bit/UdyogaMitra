'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { BrandMark, Card, PrimaryButton, SetupRequiredBanner } from '@/components/ui/Primitives';
import { LogoLoader } from '@/components/ui/LogoLoader';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { navigateHard } from '@/lib/utils/navigation';

function ResetPasswordInner() {
  const supabase = getSupabaseBrowserClient();
  const searchParams = useSearchParams();
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const linkType = searchParams.get('type');
  const linkError = searchParams.get('error');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!supabase) {
      return () => {
        active = false;
      };
    }

    async function initRecoverySession() {
      try {
        if (linkError === 'pkce_mismatch' && active) {
          setError(
            'Open the password reset link in the same browser where you requested it, or request a fresh reset link below.'
          );
        }

        if (code) {
          const { error: exErr } = await supabase!.auth.exchangeCodeForSession(code);
          if (exErr && active) {
            const msg = exErr.message.toLowerCase();
            setError(
              msg.includes('code verifier') || msg.includes('pkce')
                ? 'Open this password reset link in the same browser tab where you requested it, or request a new reset link on /forgot-password.'
                : 'This password reset link is invalid or already expired. Request a new reset link on /forgot-password.'
            );
          }
        } else if (tokenHash && linkType === 'recovery') {
          const { error: otpErr } = await supabase!.auth.verifyOtp({
            token_hash: tokenHash,
            type: 'recovery',
          });
          if (otpErr && active) {
            setError(
              'This password reset link is invalid or already expired. Request a new reset link on /forgot-password.'
            );
          }
        } else if (typeof window !== 'undefined' && window.location.hash.includes('access_token=')) {
          const hashParams = new URLSearchParams(window.location.hash.slice(1));
          const accessToken = hashParams.get('access_token');
          const refreshToken = hashParams.get('refresh_token');
          if (accessToken && refreshToken) {
            const { error: sessErr } = await supabase!.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });
            if (!sessErr) {
              window.history.replaceState(null, '', window.location.pathname + window.location.search);
            } else if (active) {
              setError('Could not restore recovery session from email link. Request a fresh link.');
            }
          }
        }

        const {
          data: { session },
        } = await supabase!.auth.getSession();
        if (active) {
          setSessionReady(Boolean(session));
          if (!session && !code && !tokenHash && !linkError) {
            setError(
              'No active password recovery session found. Open the reset link from your email inbox directly.'
            );
          }
        }
      } catch {
        if (active) {
          setError('Unable to verify recovery session cleanly. Request a fresh reset link.');
        }
      } finally {
        if (active) setCheckingSession(false);
      }
    }

    void initRecoverySession();

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY' || session) {
        setSessionReady(Boolean(session));
        setError(null);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [code, linkError, linkType, supabase, tokenHash]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || submitting) return;
    setError(null);
    setMessage(null);

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Re-enter both fields cleanly.');
      return;
    }

    setSubmitting(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) {
        setError(err.message);
      } else {
        setMessage('Password updated successfully! Redirecting to sign in...');
        setTimeout(() => {
          navigateHard('/login');
        }, 1200);
      }
    } finally {
      setSubmitting(false);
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

        {checkingSession ? (
          <div className="py-6">
            <LogoLoader variant="inline" label="Verifying recovery link..." />
          </div>
        ) : (
          <form onSubmit={handleUpdate} className="mt-5 space-y-4">
            {sessionReady && !error && (
              <div className="flex items-center gap-2 rounded-xl border border-[#138985]/30 bg-[#EEF8F7] px-3 py-2 text-xs font-semibold text-[#0D4946]">
                <CheckCircle2 className="h-4 w-4 text-[#138985]" />
                Recovery session active. Choose your new password below.
              </div>
            )}

            <div>
              <label className="block text-sm font-bold text-[#0F2928]">New Password</label>
              <div className="relative mt-1">
                <input
                  required
                  minLength={8}
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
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

            <div>
              <label className="block text-sm font-bold text-[#0F2928]">Confirm Password</label>
              <input
                required
                minLength={8}
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-[#D9383A]/30 bg-[#D9383A]/10 p-3 text-xs font-semibold text-[#D9383A]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {message && (
              <div className="flex items-start gap-2 rounded-xl border border-[#138985]/30 bg-[#EEF8F7] p-3 text-xs font-semibold text-[#0D4946]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#138985]" />
                <span>{message}</span>
              </div>
            )}

            <PrimaryButton
              type="submit"
              disabled={!supabase || !sessionReady || submitting}
              className="w-full"
            >
              {submitting ? 'Updating Password...' : 'Update Password'}
            </PrimaryButton>
          </form>
        )}

        <p className="mt-4 text-center text-xs font-semibold">
          <Link href="/forgot-password" className="text-[#0D4946] hover:text-[#138985] hover:underline">
            Need a new reset email? Request Reset Link
          </Link>
        </p>
      </Card>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex max-w-md justify-center px-4 py-16">
          <LogoLoader variant="route" label="Loading password reset..." />
        </div>
      }
    >
      <ResetPasswordInner />
    </Suspense>
  );
}
