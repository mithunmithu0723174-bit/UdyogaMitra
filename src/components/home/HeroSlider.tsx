'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useReducedMotion } from 'framer-motion';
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
  MapPin,
  ShieldCheck,
  Sparkles,
  Users,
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
  image: string;
  imageAlt: string;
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
    image: '/images/hero-slide-1.jpg',
    imageAlt: 'Smiling skilled Indian electrician holding blueprints inside a sunny workshop',
    primaryCta: { label: 'Find Work', href: '/find-jobs' },
    secondaryCta: { label: 'Hire Workers', href: '/find-workers' },
  },
  {
    id: 1,
    tag: 'Hyperlocal Radius & Google Maps Discovery',
    headline: 'Your Next Opportunity Is Closer Than You Think.',
    subtitle:
      'Explore nearby daily-wage sites with interactive district pins, travel-radius matching, food & accommodation badges, and direct directions.',
    image: '/images/hero-slide-2.jpg',
    imageAlt: 'Indian construction mason and site supervisor checking brickwork alignment',
    primaryCta: { label: 'Explore Nearby Jobs', href: '/find-jobs?view=map' },
    secondaryCta: { label: 'Open Interactive Map', href: '/find-jobs' },
  },
  {
    id: 2,
    tag: 'Verified Trade Workforce',
    headline: 'The Right Skills. The Right People. The Right Job.',
    subtitle:
      'Connect with electricians, plumbers, masons, painters, and carpenters backed by clear skill tags, experience profiles, and work completion records.',
    image: '/images/hero-slide-3.jpg',
    imageAlt: 'Master Indian carpenter and plumber working cleanly at an sunlit workbench',
    primaryCta: { label: 'Find Skilled Workers', href: '/find-workers' },
    secondaryCta: { label: 'Post a Requirement', href: '/register?role=employer' },
  },
  {
    id: 3,
    tag: 'AI Skill Matching & Career Readiness',
    headline: 'Your Skills Deserve Better Opportunities.',
    subtitle:
      'Build your mobile-friendly worker profile in minutes, view AI compatibility percentages, apply in one tap, and confirm completed payouts securely.',
    image: '/images/hero-slide-1.jpg',
    imageAlt: 'Skilled Indian tradesperson ready for verified employer matching',
    primaryCta: { label: 'Join UdyogaMitra', href: '/register' },
    secondaryCta: { label: 'How It Works', href: '/how-it-works' },
  },
];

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
      className="relative overflow-hidden border-b border-[#E5DFD1] bg-gradient-to-br from-[#FAF7F0] via-white to-[#EEF7F6]"
      aria-roledescription="carousel"
      aria-label="UdyogaMitra Platform Highlights"
    >
      {/* Subtle Architectural Backdrop */}
      <div className="bg-saas-grid pointer-events-none absolute inset-0 opacity-65" />
      <div className="pointer-events-none absolute -top-28 -right-24 h-80 w-80 rounded-full bg-[#138985]/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#E47B00]/10 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 sm:pt-10 lg:pb-16">
        <div className="um-swiper um-swiper-safe-edges">
          <Swiper
            modules={[A11y, Keyboard, Autoplay]}
            keyboard={{ enabled: true }}
            touchStartPreventDefault={false}
            threshold={12}
            touchAngle={38}
            autoplay={
              prefersReduced
                ? false
                : { delay: 5600, disableOnInteraction: true, pauseOnMouseEnter: true }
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
              const displaySecondaryLabel =
                idx === 0 ? t.hero.employerCta : slide.secondaryCta?.label;

              return (
                <SwiperSlide key={slide.id}>
                  <div className="grid items-center gap-8 pb-2 lg:grid-cols-12 lg:gap-10">
                    {/* Left Copy & CTAs */}
                    <div className="lg:col-span-6">
                      <div className="mb-4 flex flex-wrap items-center gap-2.5">
                        <BrandMark size="md" />
                        <Badge variant="teal">
                          <Sparkles className="h-3.5 w-3.5 text-[#E47B00]" />
                          {slide.tag}
                        </Badge>
                      </div>

                      {idx === 0 ? (
                        <h1 className="font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-[#173C3A] sm:text-5xl">
                          {displayHeadline}
                        </h1>
                      ) : (
                        <h2 className="font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-[#173C3A] sm:text-5xl">
                          {displayHeadline}
                        </h2>
                      )}

                      <p className="mt-4 max-w-xl text-base leading-relaxed text-[#526A68] sm:text-lg">
                        {displaySubtitle}
                      </p>

                      <div className="mt-6 flex flex-wrap items-center gap-3">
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

                      {/* Trust Strip + Optional Replay Guide */}
                      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-[#526A68] sm:text-sm">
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
                        {onOpenTour && (
                          <button
                            type="button"
                            onClick={onOpenTour}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#138985] underline decoration-[#138985]/40 underline-offset-4 hover:text-[#0D4946]"
                          >
                            Quick Welcome Tour
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Right Compressed Image Banner + Contextual Overlay Card */}
                    <div className="lg:col-span-6">
                      <div className="relative overflow-hidden rounded-3xl border border-[#E5DFD1] bg-white p-3 shadow-[0_20px_50px_-22px_rgba(13,73,70,0.22)] sm:p-4">
                        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#0D4946]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={slide.image}
                            alt={slide.imageAlt}
                            width={960}
                            height={540}
                            loading={idx === 0 ? 'eager' : 'lazy'}
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-[#0D4946]/85 via-[#0D4946]/20 to-transparent"
                          />

                          {/* Contextual Floating Live Preview Inside Image Banner */}
                          {idx === 0 && (
                            <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-white/25 bg-white/95 p-3.5 shadow-lg backdrop-blur-xs sm:inset-x-4 sm:bottom-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <p className="font-display text-xs font-bold text-[#0D4946] sm:text-sm">
                                    Live Daily-Wage Match Feed • Sample Preview
                                  </p>
                                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#526A68]">
                                    <MapPin className="h-3 w-3 text-[#E47B00]" />
                                    Yelahanka &amp; Peenya • Direct Employer Pay
                                  </p>
                                </div>
                                <span className="rounded-xl bg-[#0D4946] px-3 py-1 font-display text-xs font-extrabold text-white">
                                  ₹850–₹1,100/day
                                </span>
                              </div>
                            </div>
                          )}

                          {idx === 1 && (
                            <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-2xl border border-white/25 bg-[#0D4946]/92 px-4 py-3 text-white shadow-lg backdrop-blur-xs sm:inset-x-4 sm:bottom-4">
                              <div className="flex items-center gap-2.5">
                                <Compass className="h-5 w-5 text-[#E47B00]" />
                                <div>
                                  <p className="font-display text-xs font-bold sm:text-sm">
                                    Nearby Opportunity Radar
                                  </p>
                                  <p className="text-[11px] text-[#B6EDE8]">
                                    Plumbing 1.8 km • Masonry 3.2 km • Warehouse 4.6 km
                                  </p>
                                </div>
                              </div>
                              <Badge variant="saffron">5–15 km</Badge>
                            </div>
                          )}

                          {idx === 2 && (
                            <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/25 bg-white/95 px-4 py-3 shadow-lg backdrop-blur-xs sm:inset-x-4 sm:bottom-4">
                              <div className="flex flex-wrap gap-1.5">
                                {['Electrician', 'Mason', 'Plumber', 'Carpenter'].map((skill) => (
                                  <span
                                    key={skill}
                                    className="rounded-full border border-[#138985]/30 bg-[#FAF7F0] px-2.5 py-0.5 text-[11px] font-bold text-[#0D4946]"
                                  >
                                    {skill}
                                  </span>
                                ))}
                              </div>
                              <span className="text-xs font-extrabold text-[#E47B00]">
                                Verified Trades
                              </span>
                            </div>
                          )}

                          {idx === 3 && (
                            <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-2xl border border-white/25 bg-white/95 p-3 shadow-lg backdrop-blur-xs sm:inset-x-4 sm:bottom-4">
                              <div className="flex items-center gap-3">
                                <RadialProgressRing
                                  percentage={92}
                                  label="Profile Ready"
                                  sublabel="AI Match Active"
                                  accentColor="#138985"
                                />
                              </div>
                              <div className="hidden items-center gap-1.5 rounded-xl bg-[#0D4946] px-3 py-1.5 text-xs font-bold text-white sm:inline-flex">
                                <CheckCircle2 className="h-4 w-4 text-[#E47B00]" />
                                94% Fit Score
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </SwiperSlide>
              );
            })}
          </Swiper>
        </div>

        {/* Bottom Slider Controls: Accessible Dots + Previous / Next Buttons */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5DFD1]/80 pt-4">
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
              className="min-h-10 w-10 rounded-full px-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </SecondaryButton>
            <SecondaryButton
              type="button"
              onClick={() => goToSlide(activeIndex + 1)}
              aria-label="Next slide"
              className="min-h-10 w-10 rounded-full px-0"
            >
              <ArrowRight className="h-4 w-4" />
            </SecondaryButton>
          </div>
        </div>
      </div>
    </section>
  );
}
