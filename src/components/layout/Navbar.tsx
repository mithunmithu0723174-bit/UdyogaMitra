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
      <header className="sticky top-0 z-40 border-b border-[#D8E5E2]/80 bg-white/85 backdrop-blur-xl shadow-[0_4px_24px_-16px_rgba(6,78,70,0.18)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="group flex shrink-0 items-center gap-2.5">
            <BrandMark size="md" />
            <div className="leading-tight">
              <span className="block font-display text-lg font-extrabold tracking-tight text-[#064E46] transition group-hover:text-[#0D9488]">
                {t.brandName}
              </span>
              <span className="hidden text-[11px] font-semibold text-[#647E7A] xl:block">
                {t.tagline}
              </span>
            </div>
          </Link>

          {/* Desktop Nav Pill Rail */}
          <nav
            className="hidden items-center gap-1 rounded-2xl border border-[#DCE8E5] bg-[#F2F7F6]/90 p-1 lg:flex"
            aria-label="Main navigation"
          >
            {navItems.map((item) => {
              const active =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative whitespace-nowrap rounded-xl px-3 py-1.5 text-[13px] font-bold transition-colors xl:px-3.5 ${
                    active ? 'text-[#064E46]' : 'text-[#46635F] hover:text-[#064E46]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active-pill"
                      transition={
                        prefersReduced
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 34 }
                      }
                      className="absolute inset-0 -z-0 rounded-xl bg-white shadow-sm ring-1 ring-[#064E46]/10"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Language Selector */}
            <div className="flex items-center gap-1 rounded-xl border border-[#D8E5E2] bg-[#F2F7F6]/80 px-2.5 py-1.5 transition hover:border-[#0D9488]/45">
              <Globe className="h-3.5 w-3.5 text-[#0D9488]" aria-hidden="true" />
              <label htmlFor="global-lang-select" className="sr-only">
                Select Language
              </label>
              <select
                id="global-lang-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                className="cursor-pointer bg-transparent text-xs font-extrabold text-[#064E46] focus:outline-none"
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
                  className="rounded-xl border border-[#D8E5E2] bg-white p-2 text-[#46635F] transition hover:border-[#0D9488]/50 hover:text-[#064E46]"
                >
                  <Bookmark className="h-4 w-4" />
                </Link>
                <Link
                  href="/notifications"
                  title={t.nav.notifications}
                  className="relative rounded-xl border border-[#D8E5E2] bg-white p-2 text-[#46635F] transition hover:border-[#0D9488]/50 hover:text-[#064E46]"
                >
                  <Bell className="h-4 w-4" />
                  {(user.unreadNotifications ?? 0) > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F97316] px-1 text-[10px] font-bold text-white shadow-xs">
                      {user.unreadNotifications}
                    </span>
                  )}
                </Link>
                <Link
                  href="/settings"
                  title={t.nav.settings}
                  className="rounded-xl border border-[#D8E5E2] bg-white p-2 text-[#46635F] transition hover:border-[#0D9488]/50 hover:text-[#064E46]"
                >
                  <Settings className="h-4 w-4" />
                </Link>
                <Link
                  href={dashboardHref}
                  className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#064E46] to-[#0F766E] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:brightness-110"
                >
                  {user.role === 'admin' ? (
                    <Shield className="h-3.5 w-3.5 text-[#FDBA74]" />
                  ) : (
                    <UserCheck className="h-3.5 w-3.5 text-[#34D399]" />
                  )}
                  <span>{user.fullName ? user.fullName.split(' ')[0] : t.nav.dashboard}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title={t.nav.logout}
                  className="rounded-xl border border-[#D8E5E2] bg-white p-2 text-[#46635F] transition hover:border-red-300 hover:bg-red-50 hover:text-[#DC2626]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  href="/login"
                  className="whitespace-nowrap rounded-xl border border-[#D8E5E2] bg-white px-3.5 py-2 text-xs font-bold text-[#064E46] transition hover:border-[#0D9488]/50 hover:bg-[#F2F7F6]"
                >
                  {t.nav.login}
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] px-4 py-2 text-xs font-extrabold text-white shadow-[0_6px_18px_-6px_rgba(249,115,22,0.6)] transition hover:-translate-y-0.5 hover:brightness-105"
                >
                  {t.nav.getStarted}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            {/* Mobile Drawer Trigger */}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open Navigation Menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#D8E5E2] bg-white text-[#064E46] shadow-2xs transition hover:border-[#0D9488] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Mobile Slide-In Side Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <div className="fixed inset-0 z-50 lg:hidden">
              <motion.button
                type="button"
                aria-label="Close Menu Overlay"
                initial={prefersReduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={prefersReduced ? undefined : { opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setMobileOpen(false)}
                className="fixed inset-0 bg-[#031F1C]/60 backdrop-blur-xs"
              />
              <motion.aside
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={{ left: 0, right: 0.45 }}
                onDragEnd={handleDrawerDragEnd}
                initial={prefersReduced ? false : { x: '100%' }}
                animate={{ x: 0 }}
                exit={prefersReduced ? undefined : { x: '100%' }}
                transition={{ type: 'spring', stiffness: 360, damping: 36 }}
                className="fixed inset-y-0 right-0 flex w-[84vw] max-w-xs flex-col justify-between overflow-y-auto border-l border-[#D8E5E2] bg-white p-5 shadow-2xl"
              >
                <div>
                  <div className="mb-6 flex items-center justify-between border-b border-[#E7EFED] pb-4">
                    <div className="flex items-center gap-2.5">
                      <BrandMark size="sm" />
                      <span className="font-display text-base font-extrabold text-[#064E46]">
                        {t.brandName}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMobileOpen(false)}
                      aria-label="Close Menu"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#D8E5E2] bg-[#F2F7F6] text-[#064E46]"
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
                          className={`flex min-h-11 items-center rounded-2xl px-4 py-2.5 text-sm font-bold transition ${
                            active
                              ? 'bg-gradient-to-r from-[#064E46] to-[#0F766E] text-white shadow-sm'
                              : 'text-[#0B2421] hover:bg-[#F2F7F6]'
                          }`}
                        >
                          {item.label}
                        </Link>
                      );
                    })}
                    <div className="grid grid-cols-2 gap-2 pt-3">
                      <Link
                        href="/assistant"
                        onClick={() => setMobileOpen(false)}
                        className="flex min-h-10 items-center justify-center gap-1 rounded-xl border border-[#D8E5E2] bg-[#F2F7F6] px-3 py-2 text-xs font-bold text-[#064E46]"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#F97316]" /> AI Assistant
                      </Link>
                      <Link
                        href="/help"
                        onClick={() => setMobileOpen(false)}
                        className="flex min-h-10 items-center justify-center rounded-xl border border-[#D8E5E2] bg-[#F2F7F6] px-3 py-2 text-xs font-bold text-[#064E46]"
                      >
                        {t.nav.help}
                      </Link>
                    </div>
                  </div>
                </div>

                <div className="mt-6 border-t border-[#E7EFED] pt-4">
                  {user.authenticated ? (
                    <div className="flex flex-col gap-2">
                      <Link
                        href={dashboardHref}
                        onClick={() => setMobileOpen(false)}
                        className="flex min-h-11 items-center justify-center rounded-2xl bg-gradient-to-r from-[#064E46] to-[#0F766E] px-4 py-3 text-center text-sm font-bold text-white"
                      >
                        {t.nav.dashboard} ({user.fullName ?? user.role})
                      </Link>
                      <div className="grid grid-cols-3 gap-2">
                        <Link
                          href="/saved-jobs"
                          onClick={() => setMobileOpen(false)}
                          className="flex min-h-10 items-center justify-center gap-1 rounded-xl border border-[#D8E5E2] text-xs font-bold text-[#0B2421]"
                        >
                          <Bookmark className="h-3.5 w-3.5" /> Saved
                        </Link>
                        <Link
                          href="/notifications"
                          onClick={() => setMobileOpen(false)}
                          className="flex min-h-10 items-center justify-center gap-1 rounded-xl border border-[#D8E5E2] text-xs font-bold text-[#0B2421]"
                        >
                          <Bell className="h-3.5 w-3.5" /> Alerts
                        </Link>
                        <Link
                          href="/settings"
                          onClick={() => setMobileOpen(false)}
                          className="flex min-h-10 items-center justify-center gap-1 rounded-xl border border-[#D8E5E2] text-xs font-bold text-[#0B2421]"
                        >
                          <Settings className="h-3.5 w-3.5" /> Settings
                        </Link>
                      </div>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="mt-1 min-h-10 rounded-xl border border-red-200 bg-red-50 py-2.5 text-xs font-bold text-[#DC2626]"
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
                          className="flex min-h-11 items-center justify-center rounded-xl border border-[#D8E5E2] bg-white text-sm font-bold text-[#064E46]"
                        >
                          {t.nav.login}
                        </Link>
                        <Link
                          href="/register"
                          onClick={() => setMobileOpen(false)}
                          className="flex min-h-11 items-center justify-center rounded-xl border border-[#D8E5E2] bg-[#F2F7F6] text-sm font-bold text-[#064E46]"
                        >
                          {t.nav.register}
                        </Link>
                      </div>
                      <Link
                        href="/register"
                        onClick={() => setMobileOpen(false)}
                        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] text-center text-sm font-extrabold text-white shadow-sm"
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
          className="fixed inset-x-0 bottom-0 z-40 border-t border-[#D8E5E2] bg-white/95 px-1.5 pt-1 pb-[calc(0.35rem+env(safe-area-inset-bottom))] backdrop-blur-xl shadow-[0_-8px_28px_-12px_rgba(6,78,70,0.2)] lg:hidden"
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
                  className={`relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 text-[11px] font-bold transition ${
                    active
                      ? 'bg-[#064E46]/10 text-[#064E46]'
                      : 'text-[#647E7A] hover:text-[#064E46]'
                  }`}
                >
                  <span className="relative">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    {item.badgeCount > 0 && (
                      <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F97316] px-1 text-[9px] font-extrabold text-white">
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
