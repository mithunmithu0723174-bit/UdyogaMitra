'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { BrandMark, Card, PrimaryButton, SetupRequiredBanner } from '@/components/ui/Primitives';
import { LogoLoader } from '@/components/ui/LogoLoader';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { navigateHard } from '@/lib/utils/navigation';

function AdminLoginInner() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next');
  const supabase = getSupabaseBrowserClient();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [existingSession, setExistingSession] = useState<{
    role?: string;
    email?: string;
    isAdmin?: boolean;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/account/profile', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            profile?: { role?: string; email?: string } | null;
            isAdmin?: boolean;
          } | null
        ) => {
          if (!active || !data?.profile) return;
          setExistingSession({
            role: data.profile.role,
            email: data.profile.email ?? undefined,
            isAdmin: Boolean(data.isAdmin),
          });
        }
      )
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        redirectTo?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Unable to verify administrator credentials.');
        return;
      }

      const safeDest =
        nextPath && nextPath.startsWith('/admin') && !nextPath.startsWith('//')
          ? nextPath
          : data.redirectTo ?? '/admin';

      setSuccess('Administrator credentials verified! Opening Admin Console...');
      navigateHard(safeDest, '/admin');
    } catch {
      setError('Network error while connecting to the Admin Portal.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <Link
        href="/"
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#0D4946] hover:text-[#138985] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to UdyogaMitra Home
      </Link>

      {!supabase && (
        <div className="mb-6">
          <SetupRequiredBanner />
        </div>
      )}

      {existingSession?.isAdmin && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#138985]/35 bg-[#EEF8F7] p-4 text-xs text-[#0D4946]">
          <span className="font-bold">
            Already signed in as Administrator
            {existingSession.email ? ` (${existingSession.email})` : ''}.
          </span>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1 rounded-lg bg-[#0D4946] px-3 py-1.5 font-bold text-white hover:bg-[#093533]"
          >
            Open Admin Console <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {existingSession && !existingSession.isAdmin && (
        <div className="mb-4 rounded-2xl border border-[#E47B00]/35 bg-[#FFF5E8] p-3.5 text-xs text-[#173C3A]">
          Currently signed in as a <strong>{existingSession.role}</strong> account. Submitting
          authorized administrator credentials below switches your session cleanly.
        </div>
      )}

      <Card className="overflow-hidden border-[#E5DFD1] bg-white p-0 shadow-md">
        <div className="border-b border-[#138985]/20 bg-gradient-to-br from-[#0D4946] via-[#0D4946] to-[#138985] px-6 py-6 text-white">
          <div className="flex items-center gap-3">
            <BrandMark size="lg" surface="dark" />
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#F6B25E]">
                <Lock className="h-3 w-3" /> Restricted Governance Portal
              </span>
              <h1 className="mt-1 font-display text-2xl font-extrabold">
                Administrator Sign In
              </h1>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-7">
          <div className="flex items-start gap-2.5 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-3 text-xs text-[#173C3A]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#138985]" />
            <span>
              Access is enforced by Supabase Row Level Security and verified{' '}
              <code className="font-mono font-bold text-[#0D4946]">admin_roles</code> entries.
              Worker and Employer accounts cannot access this portal.
            </span>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-sm font-bold text-[#173C3A]">
                Administrator Email *
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@udyogamitra.in"
                autoComplete="username"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#173C3A] focus:border-[#138985] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-sm font-bold text-[#173C3A]">Password *</label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-[#138985] hover:underline"
                >
                  Reset Password
                </Link>
              </div>
              <div className="relative mt-1">
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter administrator password"
                  autoComplete="current-password"
                  className="min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 pr-10 text-sm text-[#173C3A] focus:border-[#138985] focus:bg-white focus:outline-none"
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
              <div className="flex items-start gap-2 rounded-xl border border-[#D9383A]/30 bg-[#D9383A]/10 p-3 text-xs font-semibold text-[#D9383A]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="flex items-start gap-2 rounded-xl border border-[#138985]/35 bg-[#EEF8F7] p-3 text-xs font-bold text-[#0D4946]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#138985]" />
                <span>{success}</span>
              </div>
            )}

            <PrimaryButton type="submit" disabled={loading} className="w-full">
              {loading ? (
                <LogoLoader variant="inline" label="Verifying Admin Role..." />
              ) : (
                <>
                  <KeyRound className="h-4 w-4" /> Sign In to Admin Console
                </>
              )}
            </PrimaryButton>
          </form>

          <p className="mt-5 text-center text-xs text-[#526A68]">
            Looking for Worker or Employer sign-in?{' '}
            <Link href="/login" className="font-bold text-[#0D4946] hover:underline">
              Standard Login
            </Link>
          </p>

          <details className="mt-4 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-3 text-xs text-[#173C3A]">
            <summary className="cursor-pointer font-bold text-[#0D4946]">
              First-Time Admin Setup Guide
            </summary>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-[11px] leading-relaxed text-[#526A68]">
              <li>
                Open <strong>Supabase Dashboard → Authentication → Users → Add user</strong> using
                a valid email (e.g.{' '}
                <code className="font-mono text-[#0D4946]">sanika@udyogamitra.in</code>) with{' '}
                <strong>Auto Confirm User</strong> checked.
              </li>
              <li>
                Run{' '}
                <code className="font-mono text-[#0D4946]">
                  SELECT private.grant_admin_access_by_email(&apos;sanika@udyogamitra.in&apos;);
                </code>{' '}
                in the SQL Editor.
              </li>
            </ol>
          </details>
        </div>
      </Card>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex max-w-md justify-center px-4 py-16">
          <LogoLoader variant="route" label="Loading Admin Portal..." />
        </div>
      }
    >
      <AdminLoginInner />
    </Suspense>
  );
}
