'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y, Autoplay, Keyboard } from 'swiper/modules';
import type { Swiper as SwiperInstance } from 'swiper';
import 'swiper/css';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Compass,
  Play,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { AccentButton, Badge, PrimaryButton } from '@/components/ui/Primitives';
import { FloatingCard } from '@/components/ui/MotionPrimitives';
import { useLanguage } from '@/components/providers/LanguageProvider';
import type { PlatformStats } from '@/types/domain';

interface HeroSlideDef {
  id: number;
  tag: string;
  headline: string;
  highlightWords?: string;
  subtitle: string;
  image: string;
  imageAlt: string;
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href: string };
  spotlightTitle: string;
  spotlightMeta: string;
  spotlightMetric: string;
}

const SLIDE_META: HeroSlideDef[] = [
  {
    id: 0,
    tag: 'Karnataka & India Daily-Wage Employment Platform',
    headline: 'Connecting Skills With Opportunities.',
    highlightWords: 'Opportunities.',
    subtitle:
      'Discover verified daily-wage jobs, transparent pay, and trusted local tradespeople powered by explainable AI matching and interactive maps — in English, Kannada & Hindi.',
    image: '/images/hero-workforce.jpg',
    imageAlt:
      'Indian site manager holding a tablet standing with a construction worker in yellow hardhat, electrician with tool belt, and carpenter holding blueprints',
    primaryCta: { label: 'Find Work', href: '/find-jobs' },
    secondaryCta: { label: 'Hire Workers', href: '/find-workers' },
    spotlightTitle: 'Direct Employer Pay',
    spotlightMeta: 'Bengaluru • Mysuru • Hubballi',
    spotlightMetric: '₹850–₹1,200/day',
  },
  {
    id: 1,
    tag: 'Hyperlocal Radius & Google Maps Discovery',
    headline: 'Your Next Opportunity Is Closer Than You Think.',
    highlightWords: 'Closer Than You Think.',
    subtitle:
      'Explore nearby worksites with interactive district pins, travel-radius matching, food & accommodation badges, and direct turn-by-turn directions.',
    image: '/images/hero-slide-2.jpg',
    imageAlt: 'Indian construction mason and site supervisor checking brickwork alignment',
    primaryCta: { label: 'Explore Nearby Jobs', href: '/find-jobs?view=map' },
    secondaryCta: { label: 'Open Interactive Map', href: '/find-jobs' },
    spotlightTitle: 'Nearby Work Radar',
    spotlightMeta: 'Masonry 1.8 km • Electrical 3.2 km',
    spotlightMetric: '5–15 km Radius',
  },
  {
    id: 2,
    tag: 'Verified Trade Workforce',
    headline: 'The Right Skills. The Right People. The Right Job.',
    highlightWords: 'The Right Job.',
    subtitle:
      'Connect with electricians, plumbers, masons, painters, and carpenters backed by clear skill tags, experience records, and admin-verified employer badges.',
    image: '/images/hero-slide-3.jpg',
    imageAlt: 'Master Indian carpenter and plumber collaborating at a sunlit workbench',
    primaryCta: { label: 'Find Skilled Workers', href: '/find-workers' },
    secondaryCta: { label: 'Post a Requirement', href: '/register?role=employer' },
    spotlightTitle: 'Verified Trade Pool',
    spotlightMeta: 'Masons • Electricians • Plumbers',
    spotlightMetric: 'Zero Fees',
  },
  {
    id: 3,
    tag: 'AI Skill Matching & Career Readiness',
    headline: 'Your Skills Deserve Better Opportunities.',
    highlightWords: 'Better Opportunities.',
    subtitle:
      'Build your mobile-friendly worker QR card in minutes, view AI compatibility percentages, apply in one tap, and confirm completed payouts securely.',
    image: '/images/hero-slide-1.jpg',
    imageAlt: 'Smiling skilled Indian electrician holding blueprints inside a bright workshop',
    primaryCta: { label: 'Join UdyogaMitra', href: '/register' },
    secondaryCta: { label: 'How It Works', href: '/how-it-works' },
    spotlightTitle: 'AI Compatibility Active',
    spotlightMeta: 'Skills • Distance • Wage Alignment',
    spotlightMetric: '94% Match Fit',
  },
];

function renderHighlightedHeadline(text: string, highlight?: string) {
  if (!highlight || !text.endsWith(highlight)) {
    return text;
  }
  const prefix = text.slice(0, text.length - highlight.length);
  return (
    <>
      {prefix}
      <span className="text-gradient-emerald">{highlight}</span>
    </>
  );
}

export function HeroSlider({
  stats,
  onOpenTour,
}: {
  stats: PlatformStats;
  onOpenTour?: () => void;
}) {
  const { t } = useLanguage();
  const prefersReduced = useReducedMotion();
  const swiperRef = useRef<SwiperInstance | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const goToSlide = (idx: number) => {
    const wrapped = (idx + SLIDE_META.length) % SLIDE_META.length;
    swiperRef.current?.slideTo(wrapped);
    setActiveIndex(wrapped);
  };

  return (
    <section
      className="bg-hero-mesh relative overflow-hidden pb-20 pt-8 text-white sm:pt-12 lg:pb-24 lg:pt-14"
      aria-roledescription="carousel"
      aria-label="UdyogaMitra Platform Highlights"
    >
      {/* Animated Ambient Gradient Orbs & Grid */}
      <div className="bg-aurora-grid pointer-events-none absolute inset-0 opacity-45" />
      <motion.div
        aria-hidden="true"
        animate={prefersReduced ? undefined : { scale: [1, 1.12, 1], opacity: [0.35, 0.5, 0.35] }}
        transition={prefersReduced ? undefined : { duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -left-24 top-10 h-96 w-96 rounded-full bg-[#10B981]/25 blur-[110px]"
      />
      <motion.div
        aria-hidden="true"
        animate={prefersReduced ? undefined : { scale: [1, 1.15, 1], opacity: [0.28, 0.45, 0.28] }}
        transition={prefersReduced ? undefined : { duration: 11, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
        className="pointer-events-none absolute -right-20 bottom-6 h-96 w-96 rounded-full bg-[#F97316]/22 blur-[120px]"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <div className="um-swiper">
          <Swiper
            modules={[A11y, Keyboard, Autoplay]}
            keyboard={{ enabled: true }}
            touchStartPreventDefault={false}
            threshold={12}
            touchAngle={38}
            autoplay={
              prefersReduced
                ? false
                : { delay: 6200, disableOnInteraction: true, pauseOnMouseEnter: true }
            }
            onSwiper={(instance) => {
              swiperRef.current = instance;
            }}
            onSlideChange={(instance) => setActiveIndex(instance.activeIndex)}
          >
            {SLIDE_META.map((slide, idx) => {
              const displayHeadline = idx === 0 ? t.hero.title : slide.headline;
              const displaySubtitle = idx === 0 ? t.hero.subtitle : slide.subtitle;
              const displayPrimaryLabel = idx === 0 ? t.hero.workerCta : slide.primaryCta.label;
              const displaySecondaryLabel = idx === 0 ? t.hero.employerCta : slide.secondaryCta.label;

              return (
                <SwiperSlide key={slide.id}>
                  <div className="grid items-center gap-10 pb-2 lg:grid-cols-12 lg:gap-12">
                    {/* LEFT: Copy, Gradient Display Headline, Dual CTAs & Trust Row */}
                    <div className="lg:col-span-6">
                      <motion.div
                        initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-300/25 bg-emerald-400/10 px-3.5 py-1.5 backdrop-blur-md">
                          <span className="relative flex h-2.5 w-2.5">
                            <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#34D399]" />
                            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#10B981]" />
                          </span>
                          <span className="text-xs font-bold tracking-wide text-emerald-100">
                            {slide.tag}
                          </span>
                        </div>

                        {idx === 0 ? (
                          <h1 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl xl:text-[3.65rem]">
                            {renderHighlightedHeadline(displayHeadline, slide.highlightWords)}
                          </h1>
                        ) : (
                          <h2 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl xl:text-[3.65rem]">
                            {renderHighlightedHeadline(displayHeadline, slide.highlightWords)}
                          </h2>
                        )}

                        <p className="mt-5 max-w-xl text-base leading-relaxed text-emerald-100/80 sm:text-lg">
                          {displaySubtitle}
                        </p>

                        <div className="mt-7 flex flex-wrap items-center gap-3.5">
                          <Link href={slide.primaryCta.href}>
                            <AccentButton className="px-7 py-3.5 text-sm sm:text-base">
                              {displayPrimaryLabel}
                              <ArrowRight className="h-4 w-4" />
                            </AccentButton>
                          </Link>
                          <Link href={slide.secondaryCta.href}>
                            <PrimaryButton className="border border-white/25 bg-white/10 from-transparent via-transparent to-transparent px-7 py-3.5 text-sm backdrop-blur-md hover:bg-white hover:text-[#064E46] sm:text-base">
                              {displaySecondaryLabel}
                            </PrimaryButton>
                          </Link>
                        </div>

                        {/* Trust & Live Snapshot Row */}
                        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-white/12 pt-5 text-xs font-semibold text-emerald-100/85 sm:text-sm">
                          <span className="inline-flex items-center gap-1.5">
                            <ShieldCheck className="h-4 w-4 text-[#34D399]" />
                            Mobile OTP &amp; Verified Accounts
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="h-4 w-4 text-[#FB923C]" />
                            {stats.total_workers.toLocaleString('en-IN')} Workers
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Briefcase className="h-4 w-4 text-[#2DD4BF]" />
                            {stats.active_jobs.toLocaleString('en-IN')} Active Jobs
                          </span>
                          {onOpenTour && (
                            <button
                              type="button"
                              onClick={onOpenTour}
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold text-white transition hover:bg-white/20"
                            >
                              <Play className="h-3 w-3 fill-current text-[#FDBA74]" />
                              Welcome Tour
                            </button>
                          )}
                        </div>
                      </motion.div>
                    </div>

                    {/* RIGHT: Editorial Photography Frame + 3 Floating Glassmorphism Cards */}
                    <div className="relative lg:col-span-6">
                      <motion.div
                        initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 16 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                        className="relative mx-auto max-w-xl px-1 py-5 sm:px-5 lg:max-w-none lg:px-7 lg:py-6"
                      >
                        {/* Back Ambient Glow Plate */}
                        <div
                          aria-hidden="true"
                          className="absolute -inset-2 rounded-[2.25rem] bg-gradient-to-tr from-[#10B981]/30 via-[#0D9488]/15 to-[#F97316]/30 blur-xl"
                        />

                        {/* Main Image Showcase Card */}
                        <div className="relative overflow-hidden rounded-[2rem] border border-white/20 bg-[#042B27]/80 p-2.5 shadow-[0_32px_80px_-24px_rgba(0,0,0,0.65)] backdrop-blur-md">
                          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[1.5rem] bg-[#042B27]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={slide.image}
                              alt={slide.imageAlt}
                              width={960}
                              height={720}
                              loading={idx === 0 ? 'eager' : 'lazy'}
                              decoding="async"
                              className="h-full w-full object-cover object-top"
                            />
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 bg-gradient-to-t from-[#031F1C]/88 via-[#031F1C]/15 to-transparent"
                            />

                            {/* Bottom Integrated Glass Highlight Strip */}
                            <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-white/20 bg-[#031F1C]/75 p-3.5 backdrop-blur-md sm:inset-x-4 sm:bottom-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <p className="font-display text-xs font-extrabold text-white sm:text-sm">
                                    {slide.spotlightTitle}
                                  </p>
                                  <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-emerald-100/80">
                                    <Compass className="h-3.5 w-3.5 text-[#FB923C]" />
                                    {slide.spotlightMeta}
                                  </p>
                                </div>
                                <span className="rounded-xl bg-gradient-to-r from-[#F97316] to-[#EA580C] px-3 py-1.5 font-display text-xs font-extrabold text-white shadow-sm">
                                  {slide.spotlightMetric}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Floating Glass Card 1 — Job Availability (Top Left) */}
                        <FloatingCard
                          amplitude={7}
                          duration={5.4}
                          className="absolute left-0 top-2 hidden sm:block lg:left-0 lg:top-8"
                        >
                          <div className="glass-light rounded-2xl px-3.5 py-2.5 text-[#064E46] shadow-[0_18px_40px_-14px_rgba(0,0,0,0.45)]">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#059669] to-[#0D9488] text-white shadow-sm">
                                <Briefcase className="h-4 w-4" />
                              </span>
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-[#46635F]">
                                  Live Jobs
                                </p>
                                <p className="font-display text-sm font-extrabold leading-tight text-[#064E46]">
                                  {stats.active_jobs} Open Roles
                                </p>
                              </div>
                            </div>
                          </div>
                        </FloatingCard>

                        {/* Floating Glass Card 2 — Worker Statistics (Top Right) */}
                        <FloatingCard
                          amplitude={9}
                          duration={6.2}
                          delay={0.6}
                          className="absolute right-0 top-1/3 hidden md:block lg:right-0"
                        >
                          <div className="glass-dark rounded-2xl px-3.5 py-2.5 text-white shadow-[0_18px_44px_-12px_rgba(0,0,0,0.55)]">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F97316]/20 text-[#FDBA74] ring-1 ring-[#F97316]/35">
                                <TrendingUp className="h-4 w-4" />
                              </span>
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-200/80">
                                  Workforce
                                </p>
                                <p className="font-display text-sm font-extrabold leading-tight text-white">
                                  {stats.total_workers}+ Skilled
                                </p>
                              </div>
                            </div>
                          </div>
                        </FloatingCard>

                        {/* Floating Glass Card 3 — Successful Match Badge (Bottom Right above strip) */}
                        <FloatingCard
                          amplitude={6}
                          duration={4.8}
                          delay={1.1}
                          className="absolute bottom-0 right-8 hidden sm:block"
                        >
                          <div className="glass-light flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-[#064E46] shadow-[0_20px_42px_-12px_rgba(0,0,0,0.45)]">
                            <CheckCircle2 className="h-5 w-5 text-[#059669]" />
                            <div>
                              <p className="font-display text-xs font-extrabold leading-tight text-[#064E46]">
                                {stats.successful_matches} Successful Matches
                              </p>
                              <p className="text-[10px] font-semibold text-[#46635F]">
                                <Sparkles className="mr-0.5 inline h-3 w-3 text-[#F97316]" />
                                AI Skill Match Verified
                              </p>
                            </div>
                          </div>
                        </FloatingCard>
                      </motion.div>
                    </div>
                  </div>
                </SwiperSlide>
              );
            })}
          </Swiper>
        </div>

        {/* Accessible Slide Controls Row */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Hero slides">
            {SLIDE_META.map((slide, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Slide ${idx + 1}: ${slide.headline}`}
                  onClick={() => goToSlide(idx)}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-white text-[#064E46] shadow-md'
                      : 'border border-white/18 bg-white/8 text-emerald-100/80 hover:bg-white/16 hover:text-white'
                  }`}
                >
                  <span
                    className={`h-2 rounded-full transition-all ${
                      active ? 'w-5 bg-[#F97316]' : 'w-2 bg-emerald-300/60'
                    }`}
                  />
                  <span className="hidden sm:inline">0{idx + 1}</span>
                </button>
              );
            })}
            <Badge variant="glass" className="ml-1 hidden md:inline-flex">
              <Sparkles className="h-3.5 w-3.5 text-[#FDBA74]" />
              {stats.isLiveDatabase ? 'Live Supabase Feed' : 'Interactive Marketplace'}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => goToSlide(activeIndex - 1)}
              aria-label="Previous Hero Slide"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:bg-white hover:text-[#064E46]"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => goToSlide(activeIndex + 1)}
              aria-label="Next Hero Slide"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white backdrop-blur-md transition hover:bg-white hover:text-[#064E46]"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
