'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from 'framer-motion';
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
  Sparkles,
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

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [mobileOpen]);

  const handleDrawerDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x > 65 || info.velocity.x > 380) {
      setMobileOpen(false);
    }
  };

  const navItems = [
    { href: '/', label: t.nav.home },
    { href: '/find-jobs', label: t.nav.findJobs },
    { href: '/find-workers', label: t.nav.findWorkers },
    { href: '/how-it-works', label: t.nav.howItWorks },
    { href: '/about', label: t.nav.about },
    { href: '/contact', label: t.nav.contact },
  ];

  const isAdminRoute = pathname.startsWith('/admin');
  const bottomNavItems = [
    { href: '/', label: t.nav.home, icon: Home, badgeCount: 0 },
    { href: '/find-jobs', label: 'Jobs', icon: Briefcase, badgeCount: 0 },
    { href: '/find-workers', label: 'Workers', icon: Users, badgeCount: 0 },
    user.authenticated
      ? {
          href: '/notifications',
          label: 'Alerts',
          icon: Bell,
          badgeCount: user.unreadNotifications ?? 0,
        }
      : { href: '/assistant', label: 'AI Help', icon: Sparkles, badgeCount: 0 },
    user.authenticated
      ? { href: dashboardHref, label: 'Account', icon: UserCheck, badgeCount: 0 }
      : { href: '/login', label: t.nav.login, icon: UserCheck, badgeCount: 0 },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#E5DFD1]/90 bg-[#FAF7F0]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="group flex shrink-0 items-center gap-2.5">
          <BrandMark size="md" />
          <div className="leading-tight">
            <span className="block font-display text-lg font-extrabold tracking-tight text-[#0D4946] transition group-hover:text-[#138985]">
              {t.brandName}
            </span>
            <span className="hidden text-[11px] font-medium text-[#526A68] xl:block">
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
                className={`relative whitespace-nowrap rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-colors xl:px-3 xl:text-sm ${
                  active
                    ? 'bg-white text-[#0D4946] shadow-2xs ring-1 ring-[#138985]/30'
                    : 'text-[#526A68] hover:bg-white/75 hover:text-[#0D4946]'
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
          <div className="flex items-center gap-1 rounded-xl border border-[#E5DFD1] bg-white px-2.5 py-1.5 shadow-2xs">
            <Globe className="h-3.5 w-3.5 text-[#138985]" aria-hidden="true" />
            <label htmlFor="global-lang-select" className="sr-only">
              Select Language
            </label>
            <select
              id="global-lang-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              className="bg-transparent text-xs font-bold text-[#0F2928] focus:outline-none"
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

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5DFD1] bg-white text-[#0D4946] transition hover:bg-white/90 lg:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Slide-In App Navigation Drawer (<lg) */}
      <AnimatePresence>
        {mobileOpen && (
          <div
            className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation Drawer"
          >
            <button
              type="button"
              tabIndex={-1}
              aria-label="Close side menu"
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 cursor-default"
            />
            <motion.aside
              drag={prefersReduced ? false : 'x'}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={{ left: 0, right: 0.45 }}
              onDragEnd={handleDrawerDragEnd}
              initial={prefersReduced ? false : { x: '100%' }}
              animate={{ x: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { x: '100%' }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 flex h-full w-[84vw] max-w-sm flex-col justify-between overflow-y-auto bg-white p-5 shadow-2xl"
            >
              <div>
                <div className="mb-4 flex items-center justify-between border-b border-[#E5DFD1] pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <BrandMark size="sm" />
                    <span className="font-display text-base font-extrabold text-[#0D4946]">
                      {t.brandName}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close Menu"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] text-[#0D4946]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="flex flex-col gap-1.5">
                  {navItems.map((item) => {
                    const active =
                      item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`flex min-h-11 items-center rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                          active
                            ? 'bg-[#0D4946] text-white shadow-2xs'
                            : 'text-[#0F2928] hover:bg-[#FAF7F0]'
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <Link
                      href="/assistant"
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-10 items-center justify-center rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 py-2 text-xs font-semibold text-[#0F2928]"
                    >
                      AI Assistant
                    </Link>
                    <Link
                      href="/help"
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-10 items-center justify-center rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 py-2 text-xs font-semibold text-[#0F2928]"
                    >
                      {t.nav.help}
                    </Link>
                  </div>
                </div>
              </div>

              <div className="mt-6 border-t border-[#E5DFD1] pt-4">
                {user.authenticated ? (
                  <div className="flex flex-col gap-2">
                    <Link
                      href={dashboardHref}
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-11 items-center justify-center rounded-xl bg-[#0D4946] px-4 py-3 text-center text-sm font-semibold text-white"
                    >
                      {t.nav.dashboard} ({user.fullName ?? user.role})
                    </Link>
                    <div className="grid grid-cols-3 gap-2">
                      <Link
                        href="/saved-jobs"
                        onClick={() => setMobileOpen(false)}
                        className="flex min-h-10 items-center justify-center gap-1 rounded-xl border border-[#E5DFD1] text-xs font-semibold text-[#0F2928]"
                      >
                        <Bookmark className="h-3.5 w-3.5" /> Saved
                      </Link>
                      <Link
                        href="/notifications"
                        onClick={() => setMobileOpen(false)}
                        className="flex min-h-10 items-center justify-center gap-1 rounded-xl border border-[#E5DFD1] text-xs font-semibold text-[#0F2928]"
                      >
                        <Bell className="h-3.5 w-3.5" /> Alerts
                      </Link>
                      <Link
                        href="/settings"
                        onClick={() => setMobileOpen(false)}
                        className="flex min-h-10 items-center justify-center gap-1 rounded-xl border border-[#E5DFD1] text-xs font-semibold text-[#0F2928]"
                      >
                        <Settings className="h-3.5 w-3.5" /> Settings
                      </Link>
                    </div>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-1 min-h-10 rounded-xl border border-red-200 bg-red-50 py-2.5 text-xs font-semibold text-[#D9383A]"
                    >
                      {t.nav.logout}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href="/login"
                        onClick={() => setMobileOpen(false)}
                        className="flex min-h-11 items-center justify-center rounded-xl border border-[#E5DFD1] bg-white text-sm font-semibold text-[#0F2928]"
                      >
                        {t.nav.login}
                      </Link>
                      <Link
                        href="/register"
                        onClick={() => setMobileOpen(false)}
                        className="flex min-h-11 items-center justify-center rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] text-sm font-semibold text-[#0F2928]"
                      >
                        {t.nav.register}
                      </Link>
                    </div>
                    <Link
                      href="/register"
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#E47B00] text-center text-sm font-semibold text-white shadow-xs"
                    >
                      {t.nav.getStarted}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
      </header>

      {!isAdminRoute && (
        <nav
          aria-label="Mobile Bottom Navigation"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5DFD1] bg-[#FAF7F0]/95 px-1.5 pt-1 pb-[calc(0.35rem+env(safe-area-inset-bottom))] backdrop-blur-md shadow-[0_-6px_20px_-10px_rgba(13,73,70,0.2)] lg:hidden"
        >
          <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
            {bottomNavItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-bold transition ${
                    active
                      ? 'bg-[#0D4946]/10 text-[#0D4946]'
                      : 'text-[#526A68] hover:text-[#0D4946]'
                  }`}
                >
                  <span className="relative">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    {item.badgeCount > 0 && (
                      <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E47B00] px-1 text-[9px] font-extrabold text-white">
                        {item.badgeCount > 9 ? '9+' : item.badgeCount}
                      </span>
                    )}
                  </span>
                  <span className="max-w-full truncate leading-none">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </>
  );
}
