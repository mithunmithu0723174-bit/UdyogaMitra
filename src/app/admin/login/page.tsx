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
import { BrandMark, SetupRequiredBanner } from '@/components/ui/Primitives';
import { LogoLoader } from '@/components/ui/LogoLoader';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { ADMIN_THEMES, useAdminTheme } from '@/lib/admin/theme';
import { navigateHard } from '@/lib/utils/navigation';

function AdminLoginInner() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next');
  const supabase = getSupabaseBrowserClient();
  const { adminTheme, setAdminTheme } = useAdminTheme();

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
    <div
      className="admin-stitch-shell admin-grid-bg relative min-h-[calc(100vh-4.5rem)] w-full overflow-hidden px-4 py-10 sm:px-6 sm:py-14"
      data-admin-theme={adminTheme}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 right-0 h-80 w-80 rounded-full opacity-20 blur-3xl"
        style={{ background: 'radial-gradient(circle, var(--ad-primary) 0%, transparent 70%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-72 w-72 rounded-full opacity-15 blur-3xl"
        style={{ background: 'radial-gradient(circle, var(--ad-secondary) 0%, transparent 70%)' }}
      />

      <div className="relative mx-auto max-w-md">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ad-primary)] transition hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to UdyogaMitra Home
          </Link>

          <div
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--ad-border)] bg-[var(--ad-card-alt)] p-1"
            role="group"
            aria-label="Admin console color theme"
          >
            {ADMIN_THEMES.map((t) => {
              const active = adminTheme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setAdminTheme(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                    active
                      ? 'bg-[var(--ad-card-high)] text-[var(--ad-text)] shadow-xs'
                      : 'text-[var(--ad-muted)] hover:text-[var(--ad-text)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: t.accentDot }}
                  />
                  {t.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {!supabase && (
          <div className="mb-6">
            <SetupRequiredBanner />
          </div>
        )}

        {existingSession?.isAdmin && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--ad-primary)]/35 bg-[var(--ad-card)] p-4 text-xs text-[var(--ad-text)]">
            <span className="font-bold">
              Already signed in as Administrator
              {existingSession.email ? ` (${existingSession.email})` : ''}.
            </span>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--ad-primary)] px-3 py-1.5 font-bold text-[var(--ad-on-primary)] transition hover:opacity-90"
            >
              Open Admin Console <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {existingSession && !existingSession.isAdmin && (
          <div className="mb-4 rounded-2xl border border-[var(--ad-secondary)]/35 bg-[var(--ad-card)] p-3.5 text-xs text-[var(--ad-muted)]">
            Currently signed in as a <strong className="text-[var(--ad-text)]">{existingSession.role}</strong> account. Submitting
            authorized administrator credentials below switches your session cleanly.
          </div>
        )}

        <div className="admin-card overflow-hidden shadow-2xl">
          <div className="border-b border-[var(--ad-border)] bg-[var(--ad-card-alt)] px-6 py-6">
            <div className="flex items-center gap-3.5">
              <BrandMark size="lg" surface="dark" />
              <div>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--ad-secondary)]/35 bg-[var(--ad-secondary)]/12 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ad-secondary)]">
                  <Lock className="h-3 w-3" /> Restricted Governance Portal
                </span>
                <h1 className="mt-1.5 font-display text-2xl font-extrabold text-[var(--ad-text)]">
                  Administrator Sign In
                </h1>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-7">
            <div className="admin-subcard flex items-start gap-2.5 p-3.5 text-xs text-[var(--ad-muted)]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ad-primary)]" />
              <span>
                Access is enforced by Supabase Row Level Security and verified{' '}
                <code className="font-mono font-bold text-[var(--ad-primary)]">admin_roles</code> entries.
                Worker and Employer accounts cannot access this portal.
              </span>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-bold text-[var(--ad-text)]">
                  Administrator Email *
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@udyogamitra.in"
                  autoComplete="username"
                  className="admin-input mt-1.5 min-h-11 w-full px-3.5 text-sm placeholder:text-[var(--ad-muted)]/60"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-bold text-[var(--ad-text)]">Password *</label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-semibold text-[var(--ad-primary)] hover:underline"
                  >
                    Reset Password
                  </Link>
                </div>
                <div className="relative mt-1.5">
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter administrator password"
                    autoComplete="current-password"
                    className="admin-input min-h-11 w-full px-3.5 pr-10 text-sm placeholder:text-[var(--ad-muted)]/60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-2.5 inline-flex h-6 w-6 items-center justify-center text-[var(--ad-muted)] transition hover:text-[var(--ad-primary)]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-400/35 bg-red-500/12 p-3 text-xs font-semibold text-red-300">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="flex items-start gap-2 rounded-xl border border-[var(--ad-primary)]/40 bg-[var(--ad-primary)]/12 p-3 text-xs font-bold text-[var(--ad-primary)]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--ad-primary)] px-5 py-2.5 text-sm font-bold text-[var(--ad-on-primary)] shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <LogoLoader variant="inline" label="Verifying Admin Role..." />
                ) : (
                  <>
                    <KeyRound className="h-4 w-4" /> Sign In to Admin Console
                  </>
                )}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-[var(--ad-muted)]">
              Looking for Worker or Employer sign-in?{' '}
              <Link href="/login" className="font-bold text-[var(--ad-primary)] hover:underline">
                Standard Login
              </Link>
            </p>

            <details className="admin-subcard mt-4 p-3.5 text-xs text-[var(--ad-muted)]">
              <summary className="cursor-pointer font-bold text-[var(--ad-text)]">
                First-Time Admin Setup Guide
              </summary>
              <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-[11px] leading-relaxed text-[var(--ad-muted)]">
                <li>
                  Open <strong className="text-[var(--ad-text)]">Supabase Dashboard → Authentication → Users → Add user</strong> using
                  an admin email (e.g.{' '}
                  <code className="font-mono text-[var(--ad-primary)]">san@udyogamitra.in</code> or your real email) with{' '}
                  <strong className="text-[var(--ad-text)]">Auto Confirm User</strong> checked.
                </li>
                <li>
                  Run{' '}
                  <code className="font-mono text-[var(--ad-primary)]">
                    SELECT private.grant_admin_access_by_email(&apos;san@udyogamitra.in&apos;);
                  </code>{' '}
                  in the Supabase SQL Editor.
                </li>
                <li>
                  Forgot password on an <code className="font-mono text-[var(--ad-primary)]">@udyogamitra.in</code> account? Update it
                  directly in <strong className="text-[var(--ad-text)]">Supabase Dashboard → Authentication → Users → Update Password</strong> (internal addresses have no mail inbox).
                </li>
              </ol>
            </details>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="admin-stitch-shell flex min-h-[calc(100vh-4.5rem)] w-full justify-center px-4 py-16">
          <LogoLoader variant="route" label="Loading Admin Portal..." />
        </div>
      }
    >
      <AdminLoginInner />
    </Suspense>
  );
}
