'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  Bookmark,
  Briefcase,
  Globe,
  LogOut,
  Menu,
  Settings,
  Shield,
  UserCheck,
  X,
} from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import type { SupportedLanguage, UserRole } from '@/types/domain';

export interface NavbarUserSummary {
  authenticated: boolean;
  fullName?: string | null;
  role?: UserRole | null;
  unreadNotifications?: number;
}

export function Navbar({ user }: { user: NavbarUserSummary }) {
  const { language, setLanguage, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const dashboardHref =
    user.role === 'admin'
      ? '/admin'
      : user.role === 'employer'
      ? '/employer'
      : '/worker';

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  };

  const navItems = [
    { href: '/find-jobs', label: t.nav.findJobs },
    { href: '/how-it-works', label: t.nav.howItWorks },
    { href: '/about', label: t.nav.about },
    { href: '/assistant', label: 'AI Assistant' },
    { href: '/help', label: t.nav.help },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F3D7A] text-white shadow-sm">
            <Briefcase className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <span className="block text-lg font-extrabold tracking-tight text-[#0F3D7A]">
              {t.brandName}
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
              {t.tagline}
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                  active
                    ? 'bg-blue-50 text-[#0F3D7A]'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-[#0F3D7A]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Language Selector */}
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1.5">
            <Globe className="h-4 w-4 text-[#0F3D7A]" aria-hidden="true" />
            <label htmlFor="global-lang-select" className="sr-only">
              Select Language
            </label>
            <select
              id="global-lang-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none sm:text-sm"
            >
              <option value="en">English</option>
              <option value="kn">ಕನ್ನಡ</option>
              <option value="hi">हिन्दी</option>
            </select>
          </div>

          {user.authenticated ? (
            <div className="hidden items-center gap-2 md:flex">
              <Link
                href="/saved-jobs"
                title={t.nav.savedJobs}
                className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100"
              >
                <Bookmark className="h-4 w-4" />
              </Link>
              <Link
                href="/notifications"
                title={t.nav.notifications}
                className="relative rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100"
              >
                <Bell className="h-4 w-4" />
                {(user.unreadNotifications ?? 0) > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-600 px-1 text-[10px] font-bold text-white">
                    {user.unreadNotifications}
                  </span>
                )}
              </Link>
              <Link
                href="/settings"
                title={t.nav.settings}
                className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100"
              >
                <Settings className="h-4 w-4" />
              </Link>
              <Link
                href={dashboardHref}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#0F3D7A] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#0A2D5C]"
              >
                {user.role === 'admin' ? (
                  <Shield className="h-4 w-4 text-emerald-300" />
                ) : (
                  <UserCheck className="h-4 w-4 text-emerald-300" />
                )}
                {t.nav.dashboard}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title={t.nav.logout}
                className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link
                href="/login"
                className="inline-flex min-h-10 items-center rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                {t.nav.login}
              </Link>
              <Link
                href="/register"
                className="inline-flex min-h-10 items-center rounded-xl bg-[#15803D] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#166534]"
              >
                {t.nav.register}
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 lg:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-base font-semibold text-slate-800 hover:bg-slate-100"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/setup"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl px-3 py-2.5 text-base font-semibold text-slate-700 hover:bg-slate-100"
            >
              {t.nav.setup}
            </Link>
            <div className="my-2 border-t border-slate-200" />
            {user.authenticated ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-[#0F3D7A] px-4 py-3 text-center text-base font-semibold text-white"
                >
                  {t.nav.dashboard} ({user.fullName ?? user.role})
                </Link>
                <div className="grid grid-cols-3 gap-2">
                  <Link
                    href="/saved-jobs"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold"
                  >
                    <Bookmark className="h-4 w-4" /> Saved
                  </Link>
                  <Link
                    href="/notifications"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold"
                  >
                    <Bell className="h-4 w-4" /> Alerts
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold"
                  >
                    <Settings className="h-4 w-4" /> Settings
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1 rounded-xl border border-rose-200 bg-rose-50 py-2.5 text-sm font-semibold text-rose-700"
                >
                  {t.nav.logout}
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-slate-300 py-3 text-center text-base font-semibold text-slate-800"
                >
                  {t.nav.login}
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-[#15803D] py-3 text-center text-base font-semibold text-white"
                >
                  {t.nav.register}
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
