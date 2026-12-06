'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Compass,
  Hammer,
  HardHat,
  MapPin,
  Paintbrush,
  Ruler,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import { AccentButton, Badge, BrandMark, PrimaryButton, SecondaryButton } from '@/components/ui/Primitives';
import { RadialProgressRing } from '@/components/charts/AnalyticsCharts';
import { useLanguage } from '@/components/providers/LanguageProvider';
import type { PlatformStats } from '@/types/domain';

interface HeroSlideDef {
  id: number;
  tag: string;
  headline: string;
  subtitle: string;
  primaryCta: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
}

const SLIDE_META: HeroSlideDef[] = [
  {
    id: 0,
    tag: 'Karnataka & India Daily-Wage Employment Portal',
    headline: 'Connecting Skills With Opportunities.',
    subtitle:
      'UdyogaMitra connects skilled daily-wage workers with nearby verified employers, helping workers discover transparent daily wages and employers hire faster.',
    primaryCta: { label: 'Find Work', href: '/find-jobs' },
    secondaryCta: { label: 'Hire Workers', href: '/find-workers' },
  },
  {
    id: 1,
    tag: 'Hyperlocal Radius & Google Maps Discovery',
    headline: 'Your Next Opportunity Is Closer Than You Think.',
    subtitle:
      'Explore nearby daily-wage sites with interactive district pins, travel-radius matching, food & accommodation badges, and direct directions.',
    primaryCta: { label: 'Explore Nearby Jobs', href: '/find-jobs?view=map' },
    secondaryCta: { label: 'Open Interactive Map', href: '/find-jobs' },
  },
  {
    id: 2,
    tag: 'Verified Trade Workforce',
    headline: 'The Right Skills. The Right People. The Right Job.',
    subtitle:
      'Connect with electricians, plumbers, masons, painters, and carpenters backed by clear skill tags, experience profiles, and work completion records.',
    primaryCta: { label: 'Find Skilled Workers', href: '/find-workers' },
    secondaryCta: { label: 'Post a Requirement', href: '/register?role=employer' },
  },
  {
    id: 3,
    tag: 'AI Skill Matching & Career Readiness',
    headline: 'Your Skills Deserve Better Opportunities.',
    subtitle:
      'Build your mobile-friendly worker profile in minutes, view AI compatibility percentages, apply in one tap, and confirm completed payouts securely.',
    primaryCta: { label: 'Join UdyogaMitra', href: '/register' },
    secondaryCta: { label: 'How It Works', href: '/how-it-works' },
  },
];

const SHOWCASE_TRADES = [
  {
    role: 'Electrician',
    experience: '4+ yrs • House Wiring',
    wage: '₹900–₹1,100/day',
    area: 'Vijayanagar • Sample Preview',
    icon: Zap,
    accent: 'text-[#E47B00] bg-[#FFF5E8]',
  },
  {
    role: 'Plumber',
    experience: '5+ yrs • Pipe Fitting',
    wage: '₹850–₹1,050/day',
    area: 'Rajajinagar • Sample Preview',
    icon: Wrench,
    accent: 'text-[#138985] bg-[#EEF8F7]',
  },
  {
    role: 'Mason',
    experience: '6+ yrs • Brick & Plaster',
    wage: '₹900–₹1,200/day',
    area: 'Yelahanka • Sample Preview',
    icon: Hammer,
    accent: 'text-[#0D4946] bg-[#0D4946]/10',
  },
  {
    role: 'Painter',
    experience: '7+ yrs • Waterproofing',
    wage: '₹800–₹950/day',
    area: 'Hubballi • Sample Preview',
    icon: Paintbrush,
    accent: 'text-[#E47B00] bg-[#FFF5E8]',
  },
  {
    role: 'Carpenter',
    experience: '5+ yrs • Wood Shuttering',
    wage: '₹950–₹1,150/day',
    area: 'Peenya • Sample Preview',
    icon: Ruler,
    accent: 'text-[#138985] bg-[#EEF8F7]',
  },
];

export function HeroSlider({ stats }: { stats: PlatformStats }) {
  const { t } = useLanguage();
  const prefersReduced = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || prefersReduced) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDE_META.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [paused, prefersReduced]);

  const goToSlide = (idx: number) => {
    setActiveIndex((idx + SLIDE_META.length) % SLIDE_META.length);
  };

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -55) {
      goToSlide(activeIndex + 1);
    } else if (info.offset.x > 55) {
      goToSlide(activeIndex - 1);
    }
  };

  const slide = SLIDE_META[activeIndex];
  const displayHeadline = activeIndex === 0 ? t.hero.title : slide.headline;
  const displayPrimaryLabel = activeIndex === 0 ? t.hero.workerCta : slide.primaryCta.label;
  const displaySecondaryLabel =
    activeIndex === 0 ? t.hero.employerCta : slide.secondaryCta?.label;

  return (
    <section
      className="relative overflow-hidden border-b border-[#E5DFD1] bg-gradient-to-br from-[#FAF7F0] via-white to-[#EEF7F6]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="UdyogaMitra Platform Highlights"
    >
      {/* Subtle Architectural Backdrop */}
      <div className="bg-saas-grid pointer-events-none absolute inset-0 opacity-65" />
      <div className="pointer-events-none absolute -top-28 -right-24 h-80 w-80 rounded-full bg-[#138985]/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#E47B00]/10 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-8 sm:px-6 sm:pt-12 lg:pb-16">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={slide.id}
            drag={prefersReduced ? false : 'x'}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.12}
            onDragEnd={handleDragEnd}
            initial={prefersReduced ? false : { opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={prefersReduced ? { opacity: 1 } : { opacity: 0, x: -18 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="grid items-center gap-10 lg:grid-cols-12"
          >
            {/* Left Content Column */}
            <div className="lg:col-span-6">
              <div className="mb-4 flex flex-wrap items-center gap-2.5">
                <BrandMark size="md" />
                <Badge variant="teal">
                  <Sparkles className="h-3.5 w-3.5 text-[#E47B00]" />
                  {slide.tag}
                </Badge>
              </div>

              {activeIndex === 0 ? (
                <h1 className="font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-[#173C3A] sm:text-5xl">
                  {displayHeadline}
                </h1>
              ) : (
                <h2 className="font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-[#173C3A] sm:text-5xl">
                  {displayHeadline}
                </h2>
              )}

              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#526A68] sm:text-lg">
                {activeIndex === 0 ? t.hero.subtitle : slide.subtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <Link href={slide.primaryCta.href}>
                  <PrimaryButton className="px-6 py-3 text-sm sm:text-base">
                    {displayPrimaryLabel}
                    <ArrowRight className="h-4 w-4" />
                  </PrimaryButton>
                </Link>
                {slide.secondaryCta && displaySecondaryLabel && (
                  <Link href={slide.secondaryCta.href}>
                    <AccentButton className="px-6 py-3 text-sm sm:text-base">
                      {displaySecondaryLabel}
                    </AccentButton>
                  </Link>
                )}
              </div>

              {/* Trust Strip */}
              <div className="mt-7 flex flex-wrap items-center gap-4 text-xs font-semibold text-[#526A68] sm:text-sm">
                <span className="inline-flex items-center gap-1.5 text-[#0D4946]">
                  <ShieldCheck className="h-4 w-4 text-[#138985]" />
                  Mobile OTP &amp; Verified Accounts
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[#E47B00]" />
                  {stats.total_workers} Registered Workers
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Briefcase className="h-4 w-4 text-[#138985]" />
                  {stats.active_jobs} Active Jobs
                </span>
              </div>
            </div>

            {/* Right Interactive Visual Canvas */}
            <div className="lg:col-span-6">
              {/* SLIDE 1 VISUAL: Floating Job Cards & Brand Hub */}
              {activeIndex === 0 && (
                <div className="relative rounded-3xl border border-[#E5DFD1] bg-white/90 p-5 shadow-[0_20px_50px_-22px_rgba(13,73,70,0.22)] backdrop-blur-sm sm:p-6">
                  <div className="mb-4 flex items-center justify-between border-b border-[#E5DFD1]/80 pb-3">
                    <div className="flex items-center gap-2.5">
                      <BrandMark size="sm" />
                      <div>
                        <p className="font-display text-sm font-bold text-[#173C3A]">
                          Live Daily-Wage Match Feed
                        </p>
                        <p className="text-[11px] text-[#526A68]">
                          Sample Preview • Direct Employer Pay
                        </p>
                      </div>
                    </div>
                    <Badge variant="saffron">Zero Fees</Badge>
                  </div>

                  <div className="space-y-3">
                    {[
                      {
                        title: 'Site Mason & Plastering Helper',
                        area: 'Yelahanka, Bengaluru Urban',
                        wage: '₹850 – ₹950 / day',
                        badge: 'Food Included',
                        icon: HardHat,
                      },
                      {
                        title: 'Residential Electrical Wiring Support',
                        area: 'Vijayanagar, Mysuru',
                        wage: '₹900 – ₹1,100 / day',
                        badge: 'Urgent Hiring',
                        icon: Zap,
                      },
                      {
                        title: 'Warehouse Packaging & Dispatch Assistant',
                        area: 'Peenya Industrial Area',
                        wage: '₹700 – ₹800 / day',
                        badge: 'Daily Settlement',
                        icon: Briefcase,
                      },
                    ].map((card, i) => {
                      const CardIcon = card.icon;
                      return (
                        <motion.div
                          key={card.title}
                          initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.08, duration: 0.25 }}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5DFD1] bg-[#FAF7F0] px-4 py-3 transition hover:border-[#138985]/45 hover:bg-white"
                        >
                          <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D4946]/10 text-[#0D4946]">
                              <CardIcon className="h-5 w-5" />
                            </span>
                            <div>
                              <p className="text-sm font-bold text-[#173C3A]">{card.title}</p>
                              <p className="flex items-center gap-1 text-xs text-[#526A68]">
                                <MapPin className="h-3 w-3 text-[#E47B00]" />
                                {card.area}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-display text-sm font-extrabold text-[#0D4946]">
                              {card.wage}
                            </p>
                            <span className="text-[11px] font-semibold text-[#138985]">
                              {card.badge}
                            </span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* SLIDE 2 VISUAL: Interactive Radius Map */}
              {activeIndex === 1 && (
                <div className="relative overflow-hidden rounded-3xl border border-[#E5DFD1] bg-[#0D4946] p-5 text-white shadow-[0_20px_50px_-22px_rgba(13,73,70,0.35)] sm:p-6">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Compass className="h-5 w-5 text-[#E47B00]" />
                      <span className="font-display text-sm font-bold">
                        Nearby Opportunity Radar (Sample View)
                      </span>
                    </div>
                    <span className="rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-semibold">
                      5 km – 15 km Radius
                    </span>
                  </div>

                  {/* Interactive Vector Neighborhood Map Canvas */}
                  <div className="relative h-60 overflow-hidden rounded-2xl border border-white/15 bg-[#093634]">
                    <svg viewBox="0 0 400 220" className="h-full w-full opacity-45" aria-hidden="true">
                      <defs>
                        <pattern id="mapGrid" width="32" height="32" patternUnits="userSpaceOnUse">
                          <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#138985" strokeWidth="0.8" />
                        </pattern>
                      </defs>
                      <rect width="400" height="220" fill="url(#mapGrid)" />
                      <circle cx="200" cy="110" r="48" fill="none" stroke="#138985" strokeDasharray="4 4" />
                      <circle cx="200" cy="110" r="88" fill="none" stroke="#E47B00" strokeDasharray="5 5" opacity="0.65" />
                      <path d="M 20 160 Q 150 90 380 120" fill="none" stroke="#14a39e" strokeWidth="2.5" opacity="0.6" />
                      <path d="M 110 15 Q 200 110 265 210" fill="none" stroke="#14a39e" strokeWidth="2" opacity="0.45" />
                    </svg>

                    {/* Center Pin */}
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#E47B00] text-white shadow-lg ring-4 ring-[#E47B00]/30">
                        <MapPin className="h-5 w-5" />
                      </span>
                      <span className="mt-1 block rounded-md bg-black/50 px-2 py-0.5 text-[10px] font-bold text-white">
                        Your Location
                      </span>
                    </div>

                    {/* Surrounding Job Pins */}
                    <div className="absolute left-6 top-6 rounded-xl border border-white/20 bg-white/95 px-3 py-2 text-[#173C3A] shadow-md">
                      <p className="text-xs font-bold">Plumbing • 1.8 km</p>
                      <p className="text-[11px] font-semibold text-[#138985]">₹900/day</p>
                    </div>
                    <div className="absolute right-6 top-8 rounded-xl border border-white/20 bg-white/95 px-3 py-2 text-[#173C3A] shadow-md">
                      <p className="text-xs font-bold">Masonry • 3.2 km</p>
                      <p className="text-[11px] font-semibold text-[#E47B00]">₹950/day</p>
                    </div>
                    <div className="absolute bottom-5 left-10 rounded-xl border border-white/20 bg-white/95 px-3 py-2 text-[#173C3A] shadow-md">
                      <p className="text-xs font-bold">Warehouse • 4.6 km</p>
                      <p className="text-[11px] font-semibold text-[#0D4946]">₹750/day</p>
                    </div>
                  </div>
                </div>
              )}

              {/* SLIDE 3 VISUAL: 5 Trade Showcase Cards */}
              {activeIndex === 2 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {SHOWCASE_TRADES.map((trade) => {
                    const TradeIcon = trade.icon;
                    return (
                      <div
                        key={trade.role}
                        className="rounded-2xl border border-[#E5DFD1] bg-white p-4 shadow-xs transition hover:border-[#138985]/45 hover:shadow-md"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${trade.accent}`}>
                              <TradeIcon className="h-4.5 w-4.5" />
                            </span>
                            <div>
                              <p className="font-display text-sm font-bold text-[#173C3A]">
                                {trade.role}
                              </p>
                              <p className="text-[11px] text-[#526A68]">{trade.experience}</p>
                            </div>
                          </div>
                          <span className="rounded-full bg-[#FAF7F0] px-2 py-0.5 text-[10px] font-semibold text-[#0D4946]">
                            Available
                          </span>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between text-xs">
                          <span className="font-bold text-[#0D4946]">{trade.wage}</span>
                          <span className="text-[11px] text-[#526A68]">{trade.area}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* SLIDE 4 VISUAL: Profile Ring + AI Match + 5-Step Progress */}
              {activeIndex === 3 && (
                <div className="rounded-3xl border border-[#E5DFD1] bg-white p-6 shadow-[0_20px_50px_-22px_rgba(13,73,70,0.22)]">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5DFD1] pb-4">
                    <RadialProgressRing
                      percentage={92}
                      label="Worker Profile Strength"
                      sublabel="Verified skills & location ready"
                      accentColor="#138985"
                    />
                    <div className="rounded-2xl bg-[#EEF8F7] px-4 py-2.5 text-right">
                      <span className="block text-[11px] font-semibold uppercase tracking-wide text-[#526A68]">
                        AI Skill Match
                      </span>
                      <span className="font-display text-2xl font-extrabold text-[#0D4946]">
                        94% Fit
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {['House Wiring', 'Electrical Maintenance', 'Kannada & Hindi', 'Bengaluru Urban'].map(
                      (chip) => (
                        <span
                          key={chip}
                          className="rounded-full border border-[#138985]/30 bg-[#FAF7F0] px-3 py-1 text-xs font-semibold text-[#0D4946]"
                        >
                          {chip}
                        </span>
                      )
                    )}
                  </div>

                  <div className="mt-5">
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#526A68]">
                      Hiring Progress Tracker
                    </p>
                    <div className="grid grid-cols-5 gap-1.5 text-center text-[11px] font-semibold">
                      {['Profile', 'AI Match', 'Applied', 'Hired', 'Paid'].map((step, idx) => (
                        <div
                          key={step}
                          className={`rounded-xl px-1.5 py-2 ${
                            idx < 4
                              ? 'bg-[#0D4946] text-white'
                              : 'border border-[#E47B00]/40 bg-[#FFF5E8] text-[#B85F00]'
                          }`}
                        >
                          <CheckCircle2 className="mx-auto mb-0.5 h-3.5 w-3.5" />
                          {step}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Bottom Slider Controls: Dots + Arrows */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5DFD1]/80 pt-5">
          <div className="flex items-center gap-2" role="tablist" aria-label="Choose slide">
            {SLIDE_META.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Slide ${idx + 1}: ${item.headline}`}
                  onClick={() => goToSlide(idx)}
                  className={`h-2.5 rounded-full transition-all ${
                    active ? 'w-9 bg-[#0D4946]' : 'w-2.5 bg-[#0D4946]/25 hover:bg-[#138985]'
                  }`}
                />
              );
            })}
            <span className="ml-2 text-xs font-semibold text-[#526A68]">
              {activeIndex + 1} / {SLIDE_META.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <SecondaryButton
              type="button"
              onClick={() => goToSlide(activeIndex - 1)}
              aria-label="Previous slide"
              className="min-h-9 w-9 rounded-full px-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </SecondaryButton>
            <SecondaryButton
              type="button"
              onClick={() => goToSlide(activeIndex + 1)}
              aria-label="Next slide"
              className="min-h-9 w-9 rounded-full px-0"
            >
              <ArrowRight className="h-4 w-4" />
            </SecondaryButton>
          </div>
        </div>
      </div>
    </section>
  );
}
