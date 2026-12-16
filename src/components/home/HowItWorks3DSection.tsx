'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  GraduationCap,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import LazyWebGLView from '@/components/three/LazyWebGLView';
import { useViewportCapability } from '@/components/three/useViewportCapability';
import { useLanguage } from '@/components/providers/LanguageProvider';

const HowItWorksPathCanvas = dynamic(
  () => import('@/components/three/HowItWorksPathCanvas'),
  { ssr: false }
);

interface JourneyStep {
  num: string;
  targetProgress: number;
  titleEn: string;
  titleKn: string;
  descEn: string;
  descKn: string;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
}

const JOURNEY_STEPS: JourneyStep[] = [
  {
    num: '01',
    targetProgress: 0.06,
    titleEn: 'Verify Profile & Skills',
    titleKn: 'ಪ್ರೊಫೈಲ್ ಮತ್ತು ಕೌಶಲ್ಯ ದೃಢೀಕರಣ',
    descEn:
      'Sign up in 60 seconds with OTP mobile verification and select your trades, district, or startup goals.',
    descKn:
      'OTP ಮೂಲಕ ಕ್ಷಣಾರ್ಧದಲ್ಲಿ ನೋಂದಾಯಿಸಿ ನಿಮ್ಮ ಕೌಶಲ್ಯ, ಜಿಲ್ಲೆ ಮತ್ತು ಉದ್ಯೋಗ/ಉದ್ಯಮ ಗುರಿಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
    accent: '#2AD1CA',
    icon: ShieldCheck,
  },
  {
    num: '02',
    targetProgress: 0.36,
    titleEn: 'Explore Training & Schemes',
    titleKn: 'ತರಬೇತಿ ಮತ್ತು ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು',
    descEn:
      'Match with certified upskilling bootcamps, Mudra business loans, and PM Vishwakarma grants effortlessly.',
    descKn:
      'ಪ್ರಮಾಣೀಕೃತ ಕೌಶಲ್ಯ ತರಬೇತಿ, ಮುದ್ರಾ ಸಾಲ ಮತ್ತು ಪಿಎಂ ವಿಶ್ವಕರ್ಮ ಯೋಜನೆಗಳ ಮಾಹಿತಿ ಪಡೆಯಿರಿ.',
    accent: '#F59E0B',
    icon: GraduationCap,
  },
  {
    num: '03',
    targetProgress: 0.68,
    titleEn: 'AI Matches Opportunities',
    titleKn: 'AI ಸ್ಮಾರ್ಟ್ ಮ್ಯಾಚಿಂಗ್',
    descEn:
      'Our multilingual matching engine recommends verified local employers, skilled tradespeople, or business mentors.',
    descKn:
      'ನಮ್ಮ AI ವ್ಯವಸ್ಥೆಯು ಹತ್ತಿರದ ಪರಿಶೀಲಿತ ಉದ್ಯೋಗಗಳು, ಕೆಲಸಗಾರರು ಮತ್ತು ವ್ಯಾಪಾರ ಮಾರ್ಗದರ್ಶಕರನ್ನು ಸೂಚಿಸುತ್ತದೆ.',
    accent: '#38BDF8',
    icon: Sparkles,
  },
  {
    num: '04',
    targetProgress: 0.94,
    titleEn: 'Connect Directly & Grow',
    titleKn: 'ನೇರ ಸಂಪರ್ಕ ಮತ್ತು ಪ್ರಗತಿ',
    descEn:
      'Call or meet employers without middlemen, track fair wages, or launch and scale your local enterprise.',
    descKn:
      'ಮಧ್ಯವರ್ತಿಗಳಿಲ್ಲದೆ ನೇರವಾಗಿ ಸಂಪರ್ಕಿಸಿ, ಪಾರದರ್ಶಕ ವೇತನ ಪಡೆಯಿರಿ ಅಥವಾ ನಿಮ್ಮ ಸ್ವಂತ ಉದ್ಯಮ ಬೆಳೆಸಿ.',
    accent: '#34D399',
    icon: CheckCircle2,
  },
];

export default function HowItWorks3DSection() {
  const { language } = useLanguage();
  const isKn = language === 'kn';
  const { isMobile, prefersReduced } = useViewportCapability();

  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef<number>(0.06);
  const [activeStep, setActiveStep] = useState(0);
  const [scrollPercent, setScrollPercent] = useState(6);

  useEffect(() => {
    if (prefersReduced || !sectionRef.current) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top 68%',
        end: 'bottom 42%',
        scrub: 0.65,
        onUpdate: (self) => {
          const p = Math.min(Math.max(self.progress, 0), 1);
          progressRef.current = p;
          setScrollPercent(Math.round(p * 100));
          const stepIndex = Math.min(
            JOURNEY_STEPS.length - 1,
            Math.floor(p * JOURNEY_STEPS.length)
          );
          setActiveStep(stepIndex);
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReduced]);

  const jumpToStep = (index: number) => {
    const step = JOURNEY_STEPS[index];
    if (!step) return;
    setActiveStep(index);
    progressRef.current = step.targetProgress;
    setScrollPercent(Math.round(step.targetProgress * 100));
  };

  return (
    <section
      ref={sectionRef}
      id="how-it-works-3d"
      aria-labelledby="how-it-works-heading"
      className="relative border-t border-white/10 bg-[#070C1D] py-16 text-white sm:py-24"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-indigo-grid opacity-45"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#2AD1CA]/35 bg-[#138985]/20 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#5EEAD4]">
              <Compass className="h-3.5 w-3.5" />
              {isKn ? 'ಕಾರ್ಯವಿಧಾನ' : '3D Guided Journey'}
            </span>
            <h2
              id="how-it-works-heading"
              className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
            >
              How UdyogaMitra Works
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300 sm:text-base">
              {isKn
                ? 'ನೀವು ಸ್ಕ್ರಾಲ್ ಮಾಡಿದಂತೆ ಕ್ಯಾಮೆರಾ ಪ್ರತಿಯೊಂದು ಹಂತದ 3D ನಿಲ್ದಾಣದ ಮೂಲಕ ಚಲಿಸುತ್ತದೆ.'
                : prefersReduced
                  ? 'Explore all four stages from verification to earning or enterprise launch.'
                  : 'Scroll to fly the camera smoothly along the glowing opportunity path — or select any stage below.'}
            </p>
          </div>

          <Link
            href="/how-it-works"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/8 px-4 py-2 text-xs font-bold text-white transition hover:border-[#F59E0B] hover:bg-[#E47B00]"
          >
            <span>{isKn ? 'ಪೂರ್ಣ ಮಾರ್ಗದರ್ಶಿ' : 'Full Platform Guide'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Sticky 3D Camera Path Viewport */}
          <div className="lg:sticky lg:top-24 lg:col-span-7">
            <div className="glass-indigo relative overflow-hidden rounded-3xl border border-white/15">
              {/* Top HUD */}
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-xs sm:px-5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#2AD1CA]" />
                  <span className="font-bold text-slate-200">
                    Step {JOURNEY_STEPS[activeStep]?.num}:{' '}
                    {isKn
                      ? JOURNEY_STEPS[activeStep]?.titleKn
                      : JOURNEY_STEPS[activeStep]?.titleEn}
                  </span>
                </div>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#FCD34D]">
                  {scrollPercent}% Path
                </span>
              </div>

              <LazyWebGLView
                ariaLabel="Interactive 3D camera journey through how UdyogaMitra works"
                className="relative h-72 w-full bg-[#060916] sm:h-96 lg:h-[430px]"
                fallback={
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0B1026] via-[#131F49] to-[#0D1A3A] p-6 text-center">
                    <Compass className="mb-3 h-10 w-10 text-[#2AD1CA]" />
                    <p className="font-display text-lg font-bold text-white">
                      {JOURNEY_STEPS[activeStep]?.titleEn}
                    </p>
                    <p className="mt-1 max-w-md text-xs text-slate-300">
                      {JOURNEY_STEPS[activeStep]?.descEn}
                    </p>
                  </div>
                }
              >
                <HowItWorksPathCanvas
                  progressRef={progressRef}
                  activeStep={activeStep}
                  isMobile={isMobile}
                  prefersReduced={prefersReduced}
                />
              </LazyWebGLView>

              {/* Progress Track Pill Bar */}
              <div className="grid grid-cols-4 gap-1.5 border-t border-white/10 bg-[#060916]/90 p-3">
                {JOURNEY_STEPS.map((st, idx) => {
                  const isCurrent = idx === activeStep;
                  return (
                    <button
                      key={st.num}
                      type="button"
                      onClick={() => jumpToStep(idx)}
                      className={`rounded-xl px-2 py-2 text-left transition ${
                        isCurrent
                          ? 'bg-white/15 ring-1 ring-[#2AD1CA]/60'
                          : 'bg-white/5 hover:bg-white/10'
                      }`}
                    >
                      <span
                        className="block font-mono text-[10px] font-bold"
                        style={{ color: st.accent }}
                      >
                        {st.num}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] font-bold text-white">
                        {isKn ? st.titleKn : st.titleEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Scrollable Step Cards */}
          <div className="space-y-4 lg:col-span-5">
            {JOURNEY_STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isCurrent = idx === activeStep;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => jumpToStep(idx)}
                  className={`glass-indigo w-full rounded-3xl p-5 text-left transition duration-300 sm:p-6 ${
                    isCurrent
                      ? 'border-[#2AD1CA]/70 bg-[#152354]/85 shadow-[0_16px_45px_-16px_rgba(42,209,202,0.45)]'
                      : 'opacity-80 hover:border-white/30 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10"
                      style={{ color: step.accent }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-mono text-xs font-extrabold uppercase tracking-wider"
                          style={{ color: step.accent }}
                        >
                          Station {step.num}
                        </span>
                        {isCurrent && (
                          <span className="rounded-full bg-[#E47B00]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#FCD34D]">
                            Active Camera View
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 font-display text-lg font-bold text-white">
                        {isKn ? step.titleKn : step.titleEn}
                      </h3>
                      {!isKn && (
                        <p className="text-xs font-medium text-slate-400">
                          {step.titleKn}
                        </p>
                      )}
                      <p className="mt-2 text-sm leading-relaxed text-slate-300">
                        {isKn ? step.descKn : step.descEn}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
