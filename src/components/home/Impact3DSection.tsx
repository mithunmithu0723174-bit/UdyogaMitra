'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { BarChart3, CheckCircle2, Info, Sparkles } from 'lucide-react';
import LazyWebGLView from '@/components/three/LazyWebGLView';
import { useViewportCapability } from '@/components/three/useViewportCapability';
import { AnimatedCounter } from '@/components/ui/MotionPrimitives';
import { useLanguage } from '@/components/providers/LanguageProvider';
import type { TowerBarSpec } from '@/components/three/ImpactTowersCanvas';
import type { PlatformStats } from '@/types/domain';

const ImpactTowersCanvas = dynamic(
  () => import('@/components/three/ImpactTowersCanvas'),
  { ssr: false }
);

interface PlaceholderImpactMetric {
  id: string;
  labelEn: string;
  labelKn: string;
  targetValue: number;
  suffix: string;
  note: string;
  barHeight: number;
  color: string;
}

const PLACEHOLDER_IMPACT_METRICS: PlaceholderImpactMetric[] = [
  {
    id: 'workers-placed',
    labelEn: 'Tradespeople Connected',
    labelKn: 'ಸಂಪರ್ಕಿತ ಕೆಲಸಗಾರರು',
    targetValue: 18400,
    suffix: '+',
    note: 'Placeholder Figure',
    barHeight: 2.35,
    color: '#2AD1CA',
  },
  {
    id: 'training-hours',
    labelEn: 'Skill Training Completions',
    labelKn: 'ಕೌಶಲ್ಯ ತರಬೇತಿ ಪೂರ್ಣ',
    targetValue: 6250,
    suffix: '+',
    note: 'Placeholder Figure',
    barHeight: 1.75,
    color: '#F59E0B',
  },
  {
    id: 'scheme-claims',
    labelEn: 'Govt Scheme Matches',
    labelKn: 'ಸರ್ಕಾರಿ ಯೋಜನೆ ನೆರವು',
    targetValue: 4120,
    suffix: '+',
    note: 'Placeholder Figure',
    barHeight: 1.45,
    color: '#38BDF8',
  },
  {
    id: 'micro-ventures',
    labelEn: 'Local Ventures Supported',
    labelKn: 'ಸ್ಥಳೀಯ ಉದ್ಯಮ ಬೆಂಬಲ',
    targetValue: 2890,
    suffix: '+',
    note: 'Placeholder Figure',
    barHeight: 1.25,
    color: '#34D399',
  },
];

export default function Impact3DSection({ stats }: { stats: PlatformStats }) {
  const { language } = useLanguage();
  const isKn = language === 'kn';
  const { isMobile, prefersReduced } = useViewportCapability();

  const sectionRef = useRef<HTMLElement>(null);
  const growthProgressRef = useRef<number>(prefersReduced ? 1 : 0.25);
  const [activeBarIndex, setActiveBarIndex] = useState(0);

  const towerBars: TowerBarSpec[] = useMemo(
    () =>
      PLACEHOLDER_IMPACT_METRICS.map((m) => ({
        id: m.id,
        targetHeight: m.barHeight,
        color: m.color,
      })),
    []
  );

  useEffect(() => {
    if (prefersReduced || !sectionRef.current) {
      growthProgressRef.current = 1;
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: 'top 78%',
        end: 'center 42%',
        scrub: 0.5,
        onUpdate: (self) => {
          growthProgressRef.current = Math.max(0.25, self.progress);
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [prefersReduced]);

  return (
    <section
      ref={sectionRef}
      id="impact"
      aria-labelledby="impact-section-heading"
      className="relative border-t border-white/10 bg-[#060916] py-16 text-white sm:py-22"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-indigo-grid opacity-45"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#F59E0B]/35 bg-[#E47B00]/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#FCD34D]">
              <BarChart3 className="h-3.5 w-3.5" />
              {isKn ? 'ಜಿಲ್ಲಾ ಮಟ್ಟದ ಪ್ರಭಾವ' : '3D Impact Telemetry'}
            </span>
            <h2
              id="impact-section-heading"
              className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
            >
              Platform Activity Across Districts
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
              {isKn
                ? 'ಲೈವ್ ಡೇಟಾಬೇಸ್ ಅಂಕಿಅಂಶಗಳೊಂದಿಗೆ ನಮೂದಿತ (Placeholder) ಗುರಿ ಪ್ರಗತಿ ಗೋಪುರಗಳು.'
                : 'Live UdyogaMitra database counts paired with rising 3D bar towers displaying regional placeholder impact targets.'}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-[#F59E0B]/40 bg-[#E47B00]/15 px-3.5 py-1.5 text-xs font-bold text-[#FCD34D]">
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span>Placeholder Figures Clearly Marked</span>
          </div>
        </div>

        {/* Live Verified DB Stats Row (Preserves Platform Stats Integrity & SSR Tests) */}
        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="glass-indigo rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#5EEAD4]">
              Registered Workers ({stats.isLiveDatabase ? 'Live DB' : 'Snapshot'})
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
              <AnimatedCounter value={stats.total_workers} />
            </p>
          </div>
          <div className="glass-indigo rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#FCD34D]">
              Active Employers
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
              <AnimatedCounter value={stats.total_employers} />
            </p>
          </div>
          <div className="glass-indigo rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
              Open Local Jobs
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
              <AnimatedCounter value={stats.active_jobs} />
            </p>
          </div>
          <div className="glass-indigo rounded-2xl p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Completed Matches
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
              <AnimatedCounter value={stats.successful_matches} />
            </p>
          </div>
        </div>

        {/* 3D Bar Towers + Count-Up Placeholder Impact Figures */}
        <div className="mt-8 grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="glass-indigo overflow-hidden rounded-3xl border border-white/15">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 text-xs">
                <span className="inline-flex items-center gap-2 font-bold text-white">
                  <Sparkles className="h-4 w-4 text-[#2AD1CA]" />
                  Architectural Quartz Telemetry Towers (Sample / Placeholder Scale)
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#FCD34D]">
                  Scroll Animated
                </span>
              </div>

              <LazyWebGLView
                ariaLabel="Interactive 3D impact bar towers showing regional milestones"
                className="h-72 w-full bg-[#050814] sm:h-80"
                fallback={
                  <div className="flex h-full items-end justify-around gap-4 p-8">
                    {PLACEHOLDER_IMPACT_METRICS.map((bar) => (
                      <div key={bar.id} className="flex flex-1 flex-col items-center gap-2">
                        <div
                          className="w-full max-w-12 rounded-t-xl"
                          style={{
                            height: `${Math.round(bar.barHeight * 56)}px`,
                            backgroundColor: bar.color,
                          }}
                        />
                        <span className="text-[10px] font-bold text-slate-300">
                          {bar.targetValue.toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>
                }
              >
                <ImpactTowersCanvas
                  bars={towerBars}
                  growthProgressRef={growthProgressRef}
                  activeIndex={activeBarIndex}
                  isMobile={isMobile}
                  prefersReduced={prefersReduced}
                />
              </LazyWebGLView>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
            {PLACEHOLDER_IMPACT_METRICS.map((metric, idx) => {
              const isSelected = idx === activeBarIndex;
              return (
                <button
                  key={metric.id}
                  type="button"
                  onClick={() => {
                    setActiveBarIndex(idx);
                    growthProgressRef.current = 1;
                  }}
                  onMouseEnter={() => {
                    if (!isMobile) setActiveBarIndex(idx);
                  }}
                  className={`glass-indigo rounded-3xl p-5 text-left transition ${
                    isSelected
                      ? 'border-[#2AD1CA]/65 bg-[#162458]/90 shadow-[0_14px_40px_-15px_rgba(42,209,202,0.45)]'
                      : 'hover:border-white/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="h-2.5 w-8 rounded-full"
                      style={{ backgroundColor: metric.color }}
                    />
                    <span className="rounded-full border border-[#F59E0B]/35 bg-[#E47B00]/15 px-2.5 py-0.5 text-[10px] font-bold text-[#FCD34D]">
                      {metric.note}
                    </span>
                  </div>

                  <p className="mt-4 font-display text-3xl font-extrabold text-white">
                    <AnimatedCounter value={metric.targetValue} suffix={metric.suffix} />
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-200">
                    {isKn ? metric.labelKn : metric.labelEn}
                  </p>
                  {!isKn && (
                    <p className="mt-0.5 text-xs text-slate-400">{metric.labelKn}</p>
                  )}

                  <div className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-[#5EEAD4]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{isSelected ? 'Tower highlighted' : 'Tap to spotlight tower'}</span>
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
