'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  HardHat,
  MapPin,
  ShieldCheck,
  Sparkles,
  Store,
  UserCheck,
} from 'lucide-react';
import LazyWebGLView from '@/components/three/LazyWebGLView';
import { useViewportCapability } from '@/components/three/useViewportCapability';
import { useLanguage } from '@/components/providers/LanguageProvider';
import type { PlatformStats } from '@/types/domain';

const HeroCityCanvas = dynamic(
  () => import('@/components/three/HeroCityCanvas'),
  { ssr: false }
);

interface SlideMeta {
  id: string;
  tag: string;
  tagKn: string;
  headline: string;
  headlineKn: string;
  subtext: string;
  subtextKn: string;
  districtLabel: string;
  districtMetric: string;
}

const SLIDE_META: SlideMeta[] = [
  {
    id: 'opportunity-city',
    tag: 'Karnataka 3D Opportunity Network',
    tagKn: 'ಕರ್ನಾಟಕ 3D ಉದ್ಯೋಗ ಜಾಲ',
    headline: 'Connecting Skills With Opportunities.',
    headlineKn: 'ಕೌಶಲ್ಯಗಳನ್ನು ಅವಕಾಶಗಳೊಂದಿಗೆ ಜೋಡಿಸುವ ವೇದಿಕೆ.',
    subtext:
      'Discover direct local jobs, government training schemes, and entrepreneur support across offices, workshops, and neighborhood businesses.',
    subtextKn:
      'ಕಚೇರಿಗಳು, ಕಾರ್ಯಾಗಾರಗಳು ಮತ್ತು ಸ್ಥಳೀಯ ಉದ್ಯಮಗಳಲ್ಲಿ ನೇರ ಉದ್ಯೋಗ, ತರಬೇತಿ ಮತ್ತು ಸರ್ಕಾರಿ ಯೋಜನೆಗಳ ಬೆಂಬಲ ಪಡೆಯಿರಿ.',
    districtLabel: 'Central Hub • Offices, Workshops & Shops',
    districtMetric: 'Zero Middlemen',
  },
  {
    id: 'nearby-radius',
    tag: 'Neighborhood Workshop Discovery',
    tagKn: 'ಸ್ಥಳೀಯ ಕಾರ್ಯಾಗಾರಗಳ ಶೋಧ',
    headline: 'Your Next Opportunity Is Closer Than You Think.',
    headlineKn: 'ನಿಮ್ಮ ಮುಂದಿನ ಉದ್ಯೋಗಾವಕಾಶ ನಿಮಗೆ ಅತ್ಯಂತ ಹತ್ತಿರದಲ್ಲಿದೆ.',
    subtext:
      'Locate manufacturing bays, electrical contractors, construction teams, and skilling centers within a practical travel radius.',
    subtextKn:
      'ನಿಮ್ಮ ಜಿಲ್ಲೆ ಮತ್ತು ತಾಲೂಕಿನ ಹತ್ತಿರವೇ ಕಾರ್ಖಾನೆಗಳು, ತಾಂತ್ರಿಕ ಕೆಲಸಗಳು ಮತ್ತು ತರಬೇತಿ ಕೇಂದ್ರಗಳನ್ನು ಹುಡುಕಿ.',
    districtLabel: 'Workshops & Skilling District',
    districtMetric: '5 km – 25 km Radius',
  },
  {
    id: 'right-people',
    tag: 'Trusted Employers & Tradespeople',
    tagKn: 'ನಂಬಿಕಸ್ತ ಉದ್ಯೋಗದಾತರು ಮತ್ತು ಕಾರ್ಮಿಕರು',
    headline: 'The Right Skills. The Right People. The Right Job.',
    headlineKn: 'ಸರಿಯಾದ ಕೌಶಲ್ಯ. ಸರಿಯಾದ ಜನರು. ಸರಿಯಾದ ಉದ್ಯೋಗ.',
    subtext:
      'Offices, logistics hubs, and MSMEs verify requirements via mobile OTP so skilled workers connect safely and get paid transparently.',
    subtextKn:
      'OTP ಪರಿಶೀಲಿತ ಕಂಪನಿಗಳು ಮತ್ತು ಉದ್ಯಮಿಗಳು ನೇರವಾಗಿ ನುರಿತ ಕೆಲಸಗಾರರನ್ನು ಸಂಪರ್ಕಿಸುತ್ತಾರೆ.',
    districtLabel: 'Offices & Enterprise Towers',
    districtMetric: 'OTP Verified Direct Pay',
  },
  {
    id: 'start-business',
    tag: 'Jobs, Schemes & Entrepreneurship',
    tagKn: 'ಉದ್ಯೋಗ, ಯೋಜನೆಗಳು ಮತ್ತು ಸ್ವಂತ ಉದ್ಯಮ',
    headline: 'Your Skills Deserve Better Opportunities.',
    headlineKn: 'ನಿಮ್ಮ ಕೌಶಲ್ಯಕ್ಕೆ ಉತ್ತಮ ಅವಕಾಶಗಳು ಸಿಗಬೇಕು.',
    subtext:
      'Step up with PM Vishwakarma & Mudra scheme guidance or open your own verified service shop and hire apprentices locally.',
    subtextKn:
      'ಪಿಎಂ ವಿಶ್ವಕರ್ಮ, ಮುದ್ರಾ ಸಾಲ ಮಾರ್ಗದರ್ಶನದೊಂದಿಗೆ ನಿಮ್ಮದೇ ಸ್ವಂತ ವ್ಯಾಪಾರ ಅಥವಾ ಸೇವಾ ಕೇಂದ್ರವನ್ನು ಪ್ರಾರಂಭಿಸಿ.',
    districtLabel: 'Community Shops & MSME Row',
    districtMetric: 'Entrepreneur Desk Ready',
  },
];

export function HeroSlider({ stats }: { stats: PlatformStats }) {
  const { language, t } = useLanguage();
  const isKn = language === 'kn';
  const { isMobile, prefersReduced } = useViewportCapability();

  const [activeIndex, setActiveIndex] = useState(0);
  const [tapImpulse, setTapImpulse] = useState(0);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (prefersReduced) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDE_META.length);
    }, 7500);
    return () => window.clearInterval(timer);
  }, [prefersReduced]);

  const goToSlide = (nextIdx: number) => {
    const normalized = ((nextIdx % SLIDE_META.length) + SLIDE_META.length) % SLIDE_META.length;
    setActiveIndex(normalized);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (isMobile || prefersReduced || !sectionRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1);
    pointerRef.current.x = Math.max(-1, Math.min(1, nx));
    pointerRef.current.y = Math.max(-1, Math.min(1, ny));
  };

  const handlePointerLeave = () => {
    pointerRef.current.x = 0;
    pointerRef.current.y = 0;
  };

  const currentSlide = SLIDE_META[activeIndex] ?? SLIDE_META[0];

  return (
    <section
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label="UdyogaMitra 3D City of Opportunity"
      className="bg-indigo-canvas relative overflow-hidden border-b border-white/10 text-white"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-indigo-grid opacity-65"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-[#138985]/22 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute right-0 top-20 h-96 w-96 rounded-full bg-[#E47B00]/16 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-14 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          {/* Left Content & Action Controls */}
          <div className="lg:col-span-6">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#2AD1CA]/35 bg-[#138985]/20 px-3.5 py-1.5 text-xs font-semibold text-[#5EEAD4]">
              <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
              <span>{isKn ? currentSlide.tagKn : currentSlide.tag}</span>
            </div>

            <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
              {isKn ? currentSlide.headlineKn : currentSlide.headline}
            </h1>
            {!isKn && (
              <p className="mt-2 text-sm font-semibold text-[#5EEAD4]/95">
                {currentSlide.headlineKn}
              </p>
            )}

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {isKn ? currentSlide.subtextKn : currentSlide.subtext}
            </p>

            {/* Primary Required CTAs: Find a Job & Start a Business */}
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link
                href="/find-jobs"
                className="inline-flex min-h-12 items-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#E47B00] to-[#F59E0B] px-6 py-3 text-sm font-extrabold text-[#0B1026] shadow-[0_12px_30px_-8px_rgba(245,158,11,0.65)] transition hover:-translate-y-0.5 hover:brightness-105"
              >
                <Briefcase className="h-4.5 w-4.5" />
                <span>{isKn ? 'ಉದ್ಯೋಗ ಹುಡುಕಿ' : 'Find a Job'}</span>
              </Link>

              <Link
                href="/register/employer?intent=business"
                className="glass-indigo inline-flex min-h-12 items-center gap-2.5 rounded-2xl border border-[#2AD1CA]/50 px-6 py-3 text-sm font-extrabold text-white transition hover:-translate-y-0.5 hover:border-[#2AD1CA] hover:bg-[#138985]/35"
              >
                <Store className="h-4.5 w-4.5 text-[#2AD1CA]" />
                <span>{isKn ? 'ಉದ್ಯಮ ಪ್ರಾರಂಭಿಸಿ' : 'Start a Business'}</span>
              </Link>
            </div>

            {/* Preserved Direct Role Onboarding Links (Worker & Employer CTA Tests) */}
            <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-semibold">
              <Link
                href="/register/worker"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3.5 py-2 text-slate-200 transition hover:border-[#2AD1CA]/60 hover:bg-white/15 hover:text-white"
              >
                <HardHat className="h-3.5 w-3.5 text-[#F59E0B]" />
                <span>{t.hero.workerCta}</span>
              </Link>
              <Link
                href="/register/employer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3.5 py-2 text-slate-200 transition hover:border-[#2AD1CA]/60 hover:bg-white/15 hover:text-white"
              >
                <Building2 className="h-3.5 w-3.5 text-[#2AD1CA]" />
                <span>{t.hero.employerCta}</span>
              </Link>
              <Link
                href="#services"
                className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-[#5EEAD4] transition hover:text-white"
              >
                <span>{isKn ? 'ತರಬೇತಿ ಮತ್ತು ಯೋಜನೆಗಳು' : 'Schemes & Training'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Live Database Quick Telemetry Glass Strip */}
            <div className="mt-7 grid grid-cols-3 gap-3 sm:max-w-lg">
              <div className="glass-indigo rounded-2xl px-3.5 py-3">
                <p className="text-[11px] font-semibold text-slate-400">Open Roles</p>
                <p className="mt-0.5 font-display text-xl font-extrabold text-[#5EEAD4]">
                  {stats.active_jobs.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="glass-indigo rounded-2xl px-3.5 py-3">
                <p className="text-[11px] font-semibold text-slate-400">Skilled Talent</p>
                <p className="mt-0.5 font-display text-xl font-extrabold text-[#FCD34D]">
                  {stats.total_workers.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="glass-indigo rounded-2xl px-3.5 py-3">
                <p className="text-[11px] font-semibold text-slate-400">Employers</p>
                <p className="mt-0.5 font-display text-xl font-extrabold text-white">
                  {stats.total_employers.toLocaleString('en-IN')}
                </p>
              </div>
            </div>
          </div>

          {/* Right 3D Floating "City of Opportunity" Canvas */}
          <div className="lg:col-span-6">
            <div
              onClick={() => isMobile && setTapImpulse((prev) => prev + 1)}
              className="glass-indigo relative overflow-hidden rounded-3xl border border-white/18 shadow-[0_30px_70px_-20px_rgba(4,9,28,0.85)]"
            >
              {/* Top City HUD Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0B122B]/80 px-4 py-3 text-xs">
                <div className="flex items-center gap-2 font-bold text-white">
                  <Compass className="h-4 w-4 text-[#2AD1CA]" />
                  <span>City of Opportunity 3D</span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/35 bg-[#E47B00]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#FCD34D]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {currentSlide.districtMetric}
                </span>
              </div>

              {/* 3D WebGL Scene */}
              <LazyWebGLView
                ariaLabel="Interactive 3D City of Opportunity showing offices, factories, and shops connected by glowing paths"
                className="relative h-72 w-full bg-gradient-to-b from-[#0C1432] via-[#101C44] to-[#0B1026] sm:h-96"
                fallback={
                  <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
                    <div className="grid grid-cols-3 gap-3 text-left">
                      <div className="rounded-2xl border border-[#2AD1CA]/30 bg-white/5 p-3">
                        <Building2 className="h-5 w-5 text-[#2AD1CA]" />
                        <p className="mt-2 text-xs font-bold text-white">Offices</p>
                      </div>
                      <div className="rounded-2xl border border-[#F59E0B]/35 bg-white/5 p-3">
                        <HardHat className="h-5 w-5 text-[#F59E0B]" />
                        <p className="mt-2 text-xs font-bold text-white">Factories</p>
                      </div>
                      <div className="rounded-2xl border border-sky-400/35 bg-white/5 p-3">
                        <Store className="h-5 w-5 text-sky-400" />
                        <p className="mt-2 text-xs font-bold text-white">Local Shops</p>
                      </div>
                    </div>
                    <p className="mt-4 text-xs font-semibold text-slate-300">
                      Connected Opportunity Paths across Offices, Workshops & Shops
                    </p>
                  </div>
                }
              >
                <HeroCityCanvas
                  pointerRef={pointerRef}
                  tapImpulse={tapImpulse}
                  isMobile={isMobile}
                  prefersReduced={prefersReduced}
                  activeDistrict={activeIndex}
                />
              </LazyWebGLView>

              {/* Floating District Caption Overlay */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0A1026]/88 px-4 py-3 text-xs">
                <div className="flex items-center gap-2 text-slate-200">
                  <MapPin className="h-3.5 w-3.5 text-[#F59E0B]" />
                  <span className="font-semibold">{currentSlide.districtLabel}</span>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5EEAD4]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {prefersReduced
                    ? 'Reduced motion active'
                    : isMobile
                      ? 'Tap 3D city to pulse paths'
                      : 'Move mouse to tilt 3D city'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Slider Controls: Dots + Arrows */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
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
                    active ? 'w-9 bg-[#F59E0B]' : 'w-2.5 bg-white/25 hover:bg-[#2AD1CA]'
                  }`}
                />
              );
            })}
            <span className="ml-2 text-xs font-semibold text-slate-300">
              {activeIndex + 1} / {SLIDE_META.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold text-slate-300 sm:inline-flex">
              <UserCheck className="h-3.5 w-3.5 text-[#2AD1CA]" />
              Interactive District Focus
            </span>
            <button
              type="button"
              onClick={() => goToSlide(activeIndex - 1)}
              aria-label="Previous slide"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:border-[#2AD1CA] hover:bg-white/20"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => goToSlide(activeIndex + 1)}
              aria-label="Next slide"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:border-[#2AD1CA] hover:bg-white/20"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroSlider;
