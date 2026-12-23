'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Bell,
  Bookmark,
  Briefcase,
  Globe,
  Home,
  LogOut,
  Menu,
  Settings,
  Shield,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { BrandMark } from '@/components/ui/Primitives';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { navigateHard } from '@/lib/utils/navigation';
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
  const prefersReduced = useReducedMotion();
  const isHome = pathname === '/';

  const dashboardHref =
    user.role === 'admin'
      ? '/admin'
      : user.role === 'employer'
      ? '/employer'
      : '/worker';

  const handleLogout = async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut().catch(() => undefined);
    }
    await fetch('/api/auth/logout', { method: 'POST' });
    navigateHard('/');
  };

  const navItems = [
    { href: '/', label: t.nav.home },
    { href: '/find-jobs', label: t.nav.findJobs },
    { href: '/find-workers', label: t.nav.findWorkers },
    { href: '/how-it-works', label: t.nav.howItWorks },
    { href: '/about', label: t.nav.about },
    { href: '/contact', label: t.nav.contact },
  ];

  const visibleNavItems = isHome ? navItems.slice(1, 4) : navItems;

  return (
    <>
      <header
        className={
          isHome
            ? 'fixed inset-x-0 top-0 z-40 border-b border-[#138985]/25 bg-[#051918]/80 text-[#FAF7F0] backdrop-blur-md'
            : 'sticky top-0 z-40 border-b border-[#E5DFD1]/90 bg-[#FAF7F0]/92 backdrop-blur-md'
        }
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 sm:py-3">
          <Link href="/" className="group flex shrink-0 items-center gap-2.5">
            <BrandMark size={isHome ? 'sm' : 'md'} surface={isHome ? 'dark' : 'light'} />
            <div className="leading-tight">
              <span
                className={`block font-display text-base font-extrabold tracking-tight transition sm:text-lg ${
                  isHome
                    ? 'text-[#FAF7F0] group-hover:text-[#B6EDE8]'
                    : 'text-[#0D4946] group-hover:text-[#138985]'
                }`}
              >
                {t.brandName}
              </span>
              <span
                className={`hidden text-[11px] font-medium xl:block ${
                  isHome ? 'text-[#B6EDE8]/75' : 'text-[#526A68]'
                }`}
              >
                {t.tagline}
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {visibleNavItems.map((item) => {
              const active =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    isHome
                      ? 'whitespace-nowrap rounded-xl px-3.5 py-2 text-[13px] font-semibold text-[#E2ECE9] transition-colors hover:bg-white/10 hover:text-[#FFB77F] xl:text-sm'
                      : `relative whitespace-nowrap rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-colors xl:px-3 xl:text-sm ${
                          active
                            ? 'bg-white text-[#0D4946] shadow-2xs ring-1 ring-[#138985]/30'
                            : 'text-[#526A68] hover:bg-white/75 hover:text-[#0D4946]'
                        }`
                  }
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Language Selector */}
            <div
              className={
                isHome
                  ? 'flex items-center gap-1 rounded-xl border border-[#138985]/40 bg-[#0B2927]/90 px-2.5 py-1.5'
                  : 'flex items-center gap-1 rounded-xl border border-[#E5DFD1] bg-white px-2.5 py-1.5 shadow-2xs'
              }
            >
              <Globe
                className={`h-3.5 w-3.5 ${isHome ? 'text-[#B6EDE8]' : 'text-[#138985]'}`}
                aria-hidden="true"
              />
              <label htmlFor="global-lang-select" className="sr-only">
                Select Language
              </label>
              <select
                id="global-lang-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                className={`bg-transparent text-xs font-bold focus:outline-none ${
                  isHome ? 'text-[#FAF7F0] [&>option]:bg-[#051918] [&>option]:text-[#FAF7F0]' : 'text-[#0F2928]'
                }`}
              >
                <option value="en">EN</option>
                <option value="kn">ಕನ್ನಡ</option>
                <option value="hi">हिन्दी</option>
              </select>
            </div>

            {isHome ? (
              user.authenticated ? (
                <Link
                  href={dashboardHref}
                  className="hidden min-h-10 items-center gap-1.5 rounded-xl bg-[#0D4946] px-4 py-2 text-xs font-semibold text-white ring-1 ring-[#138985]/45 transition hover:bg-[#138985] lg:inline-flex xl:text-sm"
                >
                  {user.role === 'admin' ? (
                    <Shield className="h-4 w-4 text-[#E47B00]" />
                  ) : (
                    <UserCheck className="h-4 w-4 text-[#E47B00]" />
                  )}
                  {t.nav.dashboard}
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="hidden min-h-10 items-center justify-center rounded-xl bg-[#0D4946] px-4 py-2 text-[13px] font-semibold text-white ring-1 ring-[#138985]/45 transition hover:bg-[#138985] lg:inline-flex"
                >
                  {t.nav.login}
                </Link>
              )
            ) : user.authenticated ? (
            <div className="hidden items-center gap-1.5 md:flex">
              <Link
                href="/saved-jobs"
                title={t.nav.savedJobs}
                className="rounded-xl border border-[#E5DFD1] bg-white p-2 text-[#526A68] transition hover:border-[#138985]/50 hover:text-[#0D4946]"
              >
                <Bookmark className="h-4 w-4" />
              </Link>
              <Link
                href="/notifications"
                title={t.nav.notifications}
                className="relative rounded-xl border border-[#E5DFD1] bg-white p-2 text-[#526A68] transition hover:border-[#138985]/50 hover:text-[#0D4946]"
              >
                <Bell className="h-4 w-4" />
                {(user.unreadNotifications ?? 0) > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E47B00] px-1 text-[10px] font-bold text-white">
                    {user.unreadNotifications}
                  </span>
                )}
              </Link>
              <Link
                href="/settings"
                title={t.nav.settings}
                className="rounded-xl border border-[#E5DFD1] bg-white p-2 text-[#526A68] transition hover:border-[#138985]/50 hover:text-[#0D4946]"
              >
                <Settings className="h-4 w-4" />
              </Link>
              <Link
                href={dashboardHref}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#0D4946] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#093533] xl:text-sm"
              >
                {user.role === 'admin' ? (
                  <Shield className="h-4 w-4 text-[#E47B00]" />
                ) : (
                  <UserCheck className="h-4 w-4 text-[#E47B00]" />
                )}
                {t.nav.dashboard}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title={t.nav.logout}
                className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-[#E5DFD1] bg-white px-2.5 py-2 text-xs font-semibold text-[#526A68] transition hover:border-red-200 hover:bg-red-50 hover:text-[#D9383A]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-1.5 md:flex">
              <Link
                href="/login"
                className="inline-flex min-h-10 items-center whitespace-nowrap rounded-xl px-3 py-2 text-[13px] font-semibold text-[#0F2928] transition hover:bg-white/80 hover:text-[#0D4946]"
              >
                {t.nav.login}
              </Link>
              <Link
                href="/register"
                className="inline-flex min-h-10 items-center whitespace-nowrap rounded-xl border border-[#E5DFD1] bg-white px-3 py-2 text-[13px] font-semibold text-[#0F2928] transition hover:border-[#138985]/50 hover:text-[#0D4946]"
              >
                {t.nav.register}
              </Link>
              <Link
                href="/register"
                className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#E47B00] px-3.5 py-2 text-[13px] font-semibold text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-[#C96A00]"
              >
                {t.nav.getStarted}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

            {!isHome && (
              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5DFD1] bg-white text-[#0D4946] transition hover:bg-white/90 lg:hidden"
                aria-label="Toggle Menu"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            )}
          </div>
        </div>

        {/* Animated Mobile Drawer (Working Screens) */}
        <AnimatePresence>
          {!isHome && mobileOpen && (
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={prefersReduced ? undefined : { opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-[#E5DFD1] bg-white px-4 py-4 shadow-lg lg:hidden"
          >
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
                        ? 'bg-[#0D4946]/8 text-[#0D4946]'
                        : 'text-[#0F2928] hover:bg-[#FAF7F0]'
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
                  className="rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 py-2 text-center text-xs font-semibold text-[#0F2928]"
                >
                  AI Assistant
                </Link>
                <Link
                  href="/help"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 py-2 text-center text-xs font-semibold text-[#0F2928]"
                >
                  {t.nav.help}
                </Link>
              </div>
              <div className="my-2 border-t border-[#E5DFD1]" />
              {user.authenticated ? (
                <>
                  <Link
                    href={dashboardHref}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl bg-[#0D4946] px-4 py-3 text-center text-sm font-semibold text-white"
                  >
                    {t.nav.dashboard} ({user.fullName ?? user.role})
                  </Link>
                  <div className="grid grid-cols-3 gap-2">
                    <Link
                      href="/saved-jobs"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-center gap-1 rounded-xl border border-[#E5DFD1] py-2.5 text-xs font-semibold text-[#0F2928]"
                    >
                      <Bookmark className="h-3.5 w-3.5" /> Saved
                    </Link>
                    <Link
                      href="/notifications"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-center gap-1 rounded-xl border border-[#E5DFD1] py-2.5 text-xs font-semibold text-[#0F2928]"
                    >
                      <Bell className="h-3.5 w-3.5" /> Alerts
                    </Link>
                    <Link
                      href="/settings"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-center gap-1 rounded-xl border border-[#E5DFD1] py-2.5 text-xs font-semibold text-[#0F2928]"
                    >
                      <Settings className="h-3.5 w-3.5" /> Settings
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-1 rounded-xl border border-red-200 bg-red-50 py-2.5 text-xs font-semibold text-[#D9383A]"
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
                      className="rounded-xl border border-[#E5DFD1] bg-white py-2.5 text-center text-sm font-semibold text-[#0F2928]"
                    >
                      {t.nav.login}
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] py-2.5 text-center text-sm font-semibold text-[#0F2928]"
                    >
                      {t.nav.register}
                    </Link>
                  </div>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#E47B00] py-3 text-center text-sm font-semibold text-white shadow-xs"
                  >
                    {t.nav.getStarted}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>

      {/* Thumb-Friendly Bottom Navigation Bar on Phones for Home Page */}
      {isHome && (
        <nav
          aria-label="Mobile Bottom Navigation"
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-[#138985]/30 bg-[#051918]/94 px-2 py-1.5 backdrop-blur-md lg:hidden"
        >
          {[
            { href: '/', label: t.nav.home, icon: Home, active: pathname === '/' },
            { href: '/find-jobs', label: t.nav.findJobs, icon: Briefcase, active: false },
            { href: '/find-workers', label: t.nav.findWorkers, icon: Users, active: false },
            {
              href: user.authenticated ? dashboardHref : '/login',
              label: user.authenticated ? t.nav.dashboard : t.nav.login,
              icon: user.authenticated ? UserCheck : Shield,
              active: false,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href + item.label}
                href={item.href}
                className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-semibold transition active:scale-95 ${
                  item.active
                    ? 'bg-[#0D4946] text-[#FAF7F0] ring-1 ring-[#138985]/50'
                    : 'text-[#B6EDE8] hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 ${item.active ? 'text-[#E47B00]' : ''}`} />
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </>
  );
}
