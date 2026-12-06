'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowRight,
  Bell,
  Bookmark,
  Globe,
  LogOut,
  Menu,
  Settings,
  Shield,
  UserCheck,
  X,
} from 'lucide-react';
import { BrandMark } from '@/components/ui/Primitives';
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
    { href: '/', label: t.nav.home },
    { href: '/find-jobs', label: t.nav.findJobs },
    { href: '/find-workers', label: t.nav.findWorkers },
    { href: '/how-it-works', label: t.nav.howItWorks },
    { href: '/about', label: t.nav.about },
    { href: '/contact', label: t.nav.contact },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 group">
          <BrandMark size="md" />
          <div className="leading-tight">
            <span className="block font-display text-lg font-extrabold tracking-tight text-[#10243A] transition group-hover:text-[#059669]">
              {t.brandName}
            </span>
            <span className="hidden text-[11px] font-medium text-[#64748B] xl:block">
              {t.tagline}
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main navigation">
          {navItems.map((item) => {
            const active =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-colors xl:px-3 xl:text-sm ${
                  active
                    ? 'bg-[#10243A]/6 text-[#10243A] ring-1 ring-[#10243A]/10'
                    : 'text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#10243A]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-2">
          {/* Language Selector */}
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5">
            <Globe className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
            <label htmlFor="global-lang-select" className="sr-only">
              Select Language
            </label>
            <select
              id="global-lang-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="bg-transparent text-xs font-bold text-[#172B3A] focus:outline-none"
            >
              <option value="en">EN</option>
              <option value="kn">ಕನ್ನಡ</option>
              <option value="hi">हिन्दी</option>
            </select>
          </div>

          {user.authenticated ? (
            <div className="hidden items-center gap-1.5 md:flex">
              <Link
                href="/saved-jobs"
                title={t.nav.savedJobs}
                className="rounded-xl border border-slate-200 bg-white p-2 text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#10243A]"
              >
                <Bookmark className="h-4 w-4" />
              </Link>
              <Link
                href="/notifications"
                title={t.nav.notifications}
                className="relative rounded-xl border border-slate-200 bg-white p-2 text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#10243A]"
              >
                <Bell className="h-4 w-4" />
                {(user.unreadNotifications ?? 0) > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#10B981] px-1 text-[10px] font-bold text-white">
                    {user.unreadNotifications}
                  </span>
                )}
              </Link>
              <Link
                href="/settings"
                title={t.nav.settings}
                className="rounded-xl border border-slate-200 bg-white p-2 text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#10243A]"
              >
                <Settings className="h-4 w-4" />
              </Link>
              <Link
                href={dashboardHref}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#10243A] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0B1B2C] xl:text-sm"
              >
                {user.role === 'admin' ? (
                  <Shield className="h-4 w-4 text-[#10B981]" />
                ) : (
                  <UserCheck className="h-4 w-4 text-[#10B981]" />
                )}
                {t.nav.dashboard}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title={t.nav.logout}
                className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-[#64748B] transition hover:border-red-200 hover:bg-red-50 hover:text-[#EF4444]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-1.5 md:flex">
              <Link
                href="/login"
                className="inline-flex min-h-10 items-center whitespace-nowrap rounded-xl px-3 py-2 text-[13px] font-semibold text-[#172B3A] transition hover:bg-[#F8FAFC] hover:text-[#10243A]"
              >
                {t.nav.login}
              </Link>
              <Link
                href="/register"
                className="inline-flex min-h-10 items-center whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] font-semibold text-[#172B3A] transition hover:border-slate-300 hover:bg-[#F8FAFC]"
              >
                {t.nav.register}
              </Link>
              <Link
                href="/register"
                className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#059669] px-3.5 py-2 text-[13px] font-semibold text-white shadow-xs transition hover:bg-[#047857]"
              >
                {t.nav.getStarted}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#172B3A] transition hover:bg-[#F8FAFC] lg:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg lg:hidden">
          <div className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const active =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    active
                      ? 'bg-[#10243A]/6 text-[#10243A]'
                      : 'text-[#172B3A] hover:bg-[#F8FAFC]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <Link
                href="/assistant"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-center text-xs font-semibold text-[#172B3A]"
              >
                AI Assistant
              </Link>
              <Link
                href="/help"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-center text-xs font-semibold text-[#172B3A]"
              >
                {t.nav.help}
              </Link>
            </div>
            <div className="my-2 border-t border-slate-200" />
            {user.authenticated ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-[#10243A] px-4 py-3 text-center text-sm font-semibold text-white"
                >
                  {t.nav.dashboard} ({user.fullName ?? user.role})
                </Link>
                <div className="grid grid-cols-3 gap-2">
                  <Link
                    href="/saved-jobs"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-[#172B3A]"
                  >
                    <Bookmark className="h-3.5 w-3.5" /> Saved
                  </Link>
                  <Link
                    href="/notifications"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-[#172B3A]"
                  >
                    <Bell className="h-3.5 w-3.5" /> Alerts
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-[#172B3A]"
                  >
                    <Settings className="h-3.5 w-3.5" /> Settings
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="mt-1 rounded-xl border border-red-200 bg-red-50 py-2.5 text-xs font-semibold text-[#EF4444]"
                >
                  {t.nav.logout}
                </button>
              </>
            ) : (
              <div className="flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl border border-slate-200 bg-white py-2.5 text-center text-sm font-semibold text-[#172B3A]"
                  >
                    {t.nav.login}
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl border border-slate-200 bg-[#F8FAFC] py-2.5 text-center text-sm font-semibold text-[#172B3A]"
                  >
                    {t.nav.register}
                  </Link>
                </div>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#059669] py-3 text-center text-sm font-semibold text-white shadow-xs"
                >
                  {t.nav.getStarted}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
