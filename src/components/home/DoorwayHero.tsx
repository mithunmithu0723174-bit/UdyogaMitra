'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Briefcase, ChevronDown, Hand, ShieldCheck, Users } from 'lucide-react';
import gsap from 'gsap';
import { useReducedMotion } from 'framer-motion';
import { useLanguage } from '@/components/providers/LanguageProvider';
import type { PlatformStats, SupportedLanguage } from '@/types/domain';

const HERO_COPY: Record<
  SupportedLanguage,
  {
    eyebrow: string;
    tagline: string;
    primaryCta: string;
    secondaryLink: string;
    hintClosed: string;
    hintOpen: string;
    workerMode: string;
    employerMode: string;
    workerInsight: string;
    employerInsight: string;
    openAction: string;
    hireAction: string;
    scrollCue: string;
  }
> = {
  en: {
    eyebrow: 'Verified Local Work • Karnataka & India',
    tagline: 'Daily work nearby. Direct wages, zero fees.',
    primaryCta: 'Explore Work Openings',
    secondaryLink: 'Hiring tradespeople?',
    hintClosed: 'Tap or drag door to open',
    hintOpen: 'Door opened • Tap handle to close',
    workerMode: 'Worker Shifts',
    employerMode: 'Hire Trades',
    workerInsight: 'Direct daily-wage jobs & verified worksites near you.',
    employerInsight: 'Browse vetted masons, electricians, plumbers & teams.',
    openAction: 'Browse Active Jobs',
    hireAction: 'Find Skilled Workers',
    scrollCue: 'Scroll to explore',
  },
  kn: {
    eyebrow: 'ಪರಿಶೀಲಿಸಿದ ಸ್ಥಳೀಯ ಕೆಲಸ • ಕರ್ನಾಟಕ ಮತ್ತು ಭಾರತ',
    tagline: 'ಹತ್ತಿರದಲ್ಲೇ ದಿನಗೂಲಿ ಕೆಲಸ. ನೇರ ಸಂಬಳ, ಶೂನ್ಯ ಶುಲ್ಕ.',
    primaryCta: 'ಕೆಲಸದ ಅವಕಾಶಗಳನ್ನು ನೋಡಿ',
    secondaryLink: 'ಕಾರ್ಮಿಕರನ್ನು ನೇಮಿಸಬೇಕೇ?',
    hintClosed: 'ತೆರೆಯಲು ಬಾಗಿಲನ್ನು ಟ್ಯಾಪ್ ಮಾಡಿ ಅಥವಾ ಎಳೆಯಿರಿ',
    hintOpen: 'ಬಾಗಿಲು ತೆರೆದಿದೆ • ಮುಚ್ಚಲು ಟ್ಯಾಪ್ ಮಾಡಿ',
    workerMode: 'ಕೆಲಸದ ಪಾಳಿಗಳು',
    employerMode: 'ಕಾರ್ಮಿಕರ ನೇಮಕಾತಿ',
    workerInsight: 'ನಿಮ್ಮ ಹತ್ತಿರದ ನೇರ ದಿನಗೂಲಿ ಮತ್ತು ಪರಿಶೀಲಿಸಿದ ಕೆಲಸದ ಸ್ಥಳಗಳು.',
    employerInsight: 'ಪರಿಶೀಲಿಸಿದ ಮೇಸ್ತ್ರಿ, ಎಲೆಕ್ಟ್ರಿಷಿಯನ್ ಮತ್ತು ಪ್ಲಂಬರ್‌ಗಳನ್ನು ಹುಡುಕಿ.',
    openAction: 'ಲಭ್ಯವಿರುವ ಕೆಲಸಗಳು',
    hireAction: 'ಕೌಶಲ್ಯಪೂರ್ಣ ಕಾರ್ಮಿಕರು',
    scrollCue: 'ಕೆಳಗೆ ಸ್ಕ್ರಾಲ್ ಮಾಡಿ',
  },
  hi: {
    eyebrow: 'सत्यापित स्थानीय काम • कर्नाटक और भारत',
    tagline: 'पास में रोज़ का काम। सीधा वेतन, शून्य शुल्क।',
    primaryCta: 'काम के अवसर देखें',
    secondaryLink: 'कारीगर नियुक्त करना है?',
    hintClosed: 'खोलने के लिए दरवाज़ा टैप करें या खींचें',
    hintOpen: 'दरवाज़ा खुला • बंद करने के लिए टैप करें',
    workerMode: 'दैनिक शिफ्ट',
    employerMode: 'श्रमिक नियुक्ति',
    workerInsight: 'आपके पास सीधे दैनिक वेतन वाले सत्यापित कार्यस्थल।',
    employerInsight: 'सत्यापित राजमिस्त्री, इलेक्ट्रीशियन और प्लंबर खोजें।',
    openAction: 'उपलब्ध काम देखें',
    hireAction: 'कुशल श्रमिक खोजें',
    scrollCue: 'नीचे स्क्रॉल करें',
  },
};

const REST_ANGLE = 14;
const OPEN_ANGLE = 84;

export function DoorwayHero({ stats }: { stats: PlatformStats }) {
  const { language } = useLanguage();
  const copy = HERO_COPY[language];
  const prefersReduced = useReducedMotion();

  const heroRef = useRef<HTMLElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);
  const doorwayStageRef = useRef<HTMLDivElement>(null);
  const focalRef = useRef<HTMLDivElement>(null);

  const [doorAngle, setDoorAngle] = useState<number>(REST_ANGLE);
  const [dragging, setDragging] = useState(false);
  const [doorMode, setDoorMode] = useState<'worker' | 'employer'>('worker');

  const dragStartRef = useRef<{ x: number; startAngle: number; moved: boolean } | null>(null);

  const isWideOpen = doorAngle >= 46;
  const openProgress = Math.min(1, Math.max(0, (doorAngle - 12) / (OPEN_ANGLE - 12)));

  useEffect(() => {
    if (prefersReduced) return undefined;
    const ctx = gsap.context(() => {
      gsap.from(wordmarkRef.current, {
        y: 22,
        opacity: 0.25,
        duration: 0.85,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
      gsap.from(doorwayStageRef.current, {
        y: 18,
        scale: 0.96,
        duration: 0.8,
        delay: 0.08,
        ease: 'power3.out',
        clearProps: 'transform',
      });
      gsap.from(focalRef.current, {
        y: 16,
        duration: 0.75,
        delay: 0.16,
        ease: 'power3.out',
        clearProps: 'transform',
      });
    }, heroRef);

    return () => ctx.revert();
  }, [prefersReduced]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow buttons/links inside the revealed doorway interior to be clicked cleanly without starting a drag
    if ((e.target as HTMLElement).closest('a, button[data-door-inner="true"]')) {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = { x: e.clientX, startAngle: doorAngle, moved: false };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    const deltaX = start.x - e.clientX; // pulling left or dragging right->left swings door wide open
    if (Math.abs(deltaX) > 6) {
      start.moved = true;
    }
    // Accept drag in either natural horizontal direction to make opening forgiving on touch devices
    const signedDelta = Math.abs(deltaX) > 6 ? (deltaX > 0 ? deltaX : -deltaX * 0.5) : 0;
    const computed = Math.max(8, Math.min(82, start.startAngle + signedDelta * 0.36));
    if (start.moved) {
      setDoorAngle(computed);
    }
  };

  const handlePointerUp = () => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    setDragging(false);
    if (!start) return;

    if (!start.moved) {
      setDoorAngle((prev) => (prev >= 46 ? REST_ANGLE : OPEN_ANGLE));
    } else {
      setDoorAngle((prev) => (prev >= 42 ? OPEN_ANGLE : REST_ANGLE));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setDoorAngle((prev) => (prev >= 46 ? REST_ANGLE : OPEN_ANGLE));
    }
  };

  return (
    <section
      ref={heroRef}
      className="hero-doorway-atmosphere relative flex min-h-[calc(100svh)] flex-col justify-between overflow-hidden px-4 pb-24 pt-20 text-[#FAF7F0] sm:px-6 sm:pb-16 sm:pt-24"
    >
      {/* Dynamic sunlight radial bloom reacting to door opening */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[44%] h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-opacity duration-500 sm:h-[480px] sm:w-[480px]"
        style={{
          background:
            'radial-gradient(circle, rgba(228,123,0,0.44) 0%, rgba(19,137,133,0.28) 46%, transparent 74%)',
          opacity: prefersReduced ? 0.65 : 0.42 + openProgress * 0.55,
        }}
      />

      {/* Eyebrow Badge */}
      <div className="relative z-20 mx-auto flex justify-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#138985]/40 bg-[#0B2927]/80 px-3.5 py-1 text-[11px] font-semibold tracking-wide text-[#B6EDE8] backdrop-blur-xs">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#E47B00]" />
          {copy.eyebrow}
        </span>
      </div>

      {/* Centerpiece Stage: Giant Embossed Headline + Interactive 3D Doorway */}
      <div className="relative z-10 mx-auto my-4 flex w-full max-w-6xl flex-1 items-center justify-center py-2">
        {/* Giant 3D Embossed Display Typography Behind Centerpiece (2 lines on mobile) */}
        <div
          ref={wordmarkRef}
          aria-hidden="true"
          className="embossed-doorway-wordmark pointer-events-none absolute inset-x-0 top-1/2 z-0 -translate-y-1/2 select-none text-center"
        >
          <span className="hidden whitespace-nowrap tracking-[-0.045em] sm:inline-block sm:text-[clamp(86px,13.2vw,186px)] sm:leading-[0.92]">
            FAIR WORK
          </span>
          <span className="flex flex-col items-center text-[82px] leading-[0.86] tracking-[-0.04em] sm:hidden">
            <span>FAIR</span>
            <span>WORK</span>
          </span>
        </div>

        {/* Interactive 3D Workshop Doorway overlapping the centerpiece */}
        <div ref={doorwayStageRef} className="relative z-10 flex flex-col items-center">
          <div
            style={{ perspective: '1350px' }}
            className="select-none"
          >
            <div
              role="button"
              tabIndex={0}
              aria-expanded={isWideOpen}
              aria-label={`Interactive workshop doorway. ${isWideOpen ? copy.hintOpen : copy.hintClosed}`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onKeyDown={handleKeyDown}
              className="group relative h-[300px] w-[238px] cursor-grab touch-pan-y rounded-t-[18px] rounded-b-[4px] p-[11px] pb-0 shadow-[0_34px_70px_-14px_rgba(0,0,0,0.88)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E47B00] active:cursor-grabbing sm:h-[380px] sm:w-[304px] sm:p-[13px] sm:pb-0"
              style={{
                background: 'linear-gradient(165deg, #744926 0%, #4C2F16 52%, #29180A 100%)',
                boxShadow:
                  '0 34px 70px -14px rgba(0, 0, 0, 0.88), 0 0 70px rgba(228, 123, 0, 0.25), inset 0 2px 2px rgba(255, 224, 194, 0.22)',
              }}
            >
              {/* Inside Door Frame Vista */}
              <div className="relative h-full w-full overflow-hidden rounded-t-[10px] bg-[#07201E] shadow-[inset_0_8px_28px_rgba(0,0,0,0.8)]">
                {/* Compressed Sunlit Indian Workshop Courtyard Vista */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/worksite-courtyard.jpg"
                  alt="Sunlit local Indian trades courtyard inside the doorway"
                  width={720}
                  height={960}
                  loading="eager"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500"
                  style={{
                    transform: prefersReduced ? 'none' : `scale(${1.08 - openProgress * 0.08})`,
                    filter: `brightness(${0.55 + openProgress * 0.45})`,
                  }}
                />

                {/* Golden morning light gradient overlay */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(5,25,24,0.35) 0%, rgba(5,25,24,0.18) 42%, rgba(5,25,24,0.86) 100%)',
                  }}
                />

                {/* Revealed Interactive Live Opportunity HUD (padded cleanly clear of the open left door stile) */}
                <div
                  className="absolute inset-0 flex flex-col justify-between p-2.5 pb-4 pl-9 transition-opacity duration-300 sm:p-3.5 sm:pb-4 sm:pl-11"
                  style={{
                    opacity: openProgress >= 0.45 ? Math.min(1, (openProgress - 0.45) * 2) : 0,
                    pointerEvents: isWideOpen ? 'auto' : 'none',
                  }}
                >
                  <div className="flex items-center justify-between gap-1 rounded-xl border border-white/15 bg-[#051918]/85 p-1 backdrop-blur-md">
                    <button
                      type="button"
                      data-door-inner="true"
                      onClick={() => setDoorMode('worker')}
                      className={`flex-1 whitespace-nowrap rounded-lg px-1.5 py-1.5 text-[10px] font-bold transition sm:px-2 sm:text-[11px] ${
                        doorMode === 'worker'
                          ? 'bg-[#E47B00] text-[#1C1C18]'
                          : 'text-[#B6EDE8] hover:text-white'
                      }`}
                    >
                      {copy.workerMode}
                    </button>
                    <button
                      type="button"
                      data-door-inner="true"
                      onClick={() => setDoorMode('employer')}
                      className={`flex-1 whitespace-nowrap rounded-lg px-1.5 py-1.5 text-[10px] font-bold transition sm:px-2 sm:text-[11px] ${
                        doorMode === 'employer'
                          ? 'bg-[#138985] text-white'
                          : 'text-[#B6EDE8] hover:text-white'
                      }`}
                    >
                      {copy.employerMode}
                    </button>
                  </div>

                  <div className="rounded-2xl border border-white/15 bg-[#051918]/90 p-3 shadow-xl backdrop-blur-md sm:p-3.5">
                    <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-wider text-[#B6EDE8] sm:text-[10px]">
                      <ShieldCheck className="h-3 w-3 shrink-0 text-[#E47B00] sm:h-3.5 sm:w-3.5" />
                      <span>Direct Pay Verified</span>
                    </div>
                    <p className="mt-1 flex items-baseline gap-1.5 font-display text-xl font-extrabold text-white tabular-nums sm:text-2xl">
                      {doorMode === 'worker' ? stats.active_jobs : stats.total_workers}
                      <span className="text-[11px] font-semibold text-[#B6EDE8] sm:text-xs">
                        {doorMode === 'worker' ? 'Open Shifts' : 'Registered Trades'}
                      </span>
                    </p>
                    <p className="mt-1 text-[10px] leading-snug text-[#E2ECE9] sm:text-[11px]">
                      {doorMode === 'worker' ? copy.workerInsight : copy.employerInsight}
                    </p>
                    <Link
                      href={doorMode === 'worker' ? '/find-jobs' : '/find-workers'}
                      className="mt-2.5 inline-flex w-full items-center justify-center gap-1 rounded-xl bg-[#E47B00] px-2.5 py-2 text-[11px] font-bold text-[#1C1C18] transition hover:bg-[#FFB77F] sm:mt-3 sm:px-3 sm:text-xs"
                    >
                      {doorMode === 'worker' ? (
                        <>
                          <Briefcase className="h-3.5 w-3.5 shrink-0" />
                          <span>{copy.openAction}</span>
                        </>
                      ) : (
                        <>
                          <Users className="h-3.5 w-3.5 shrink-0" />
                          <span>{copy.hireAction}</span>
                        </>
                      )}
                      <ArrowRight className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
                    </Link>
                  </div>
                </div>

                {/* Hinged Realistic Teak & Emerald Workshop Door Leaf (swings cleanly inward along left jamb) */}
                <div
                  className="pointer-events-none absolute inset-0 origin-left overflow-hidden rounded-t-[8px]"
                  style={{
                    transform: `rotateY(${doorAngle}deg)`,
                    transition: dragging || prefersReduced
                      ? 'none'
                      : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
                    willChange: 'transform',
                    boxShadow: '12px 0 32px rgba(0,0,0,0.78)',
                  }}
                >
                  {/* Compressed Teak & Brushed-Brass Door Photograph */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/workshop-door.jpg"
                    alt="Handcrafted emerald and teak workshop door"
                    width={640}
                    height={853}
                    loading="eager"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />

                  {/* Dynamic shadow veil as door turns away from the light */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 transition-opacity duration-300"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.34) 100%)',
                      opacity: openProgress * 0.65,
                    }}
                  />

                  {/* Subtle metallic edge highlight along brass lock stile */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 right-0 w-[3px] bg-gradient-to-b from-[#FFE0A8]/70 via-[#E47B00] to-[#8C5B12]/80"
                  />
                </div>

                {/* Glowing Saffron Light Seam along floor threshold */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 left-2 right-2 z-20 h-[5px] rounded-full"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(228,123,0,0.45) 0%, #FFD6A3 55%, #E47B00 100%)',
                    boxShadow: `0 0 ${18 + openProgress * 18}px ${4 + openProgress * 4}px rgba(228,123,0,${0.55 + openProgress * 0.35})`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Warm Amber Floor Spill Reflection */}
          <div
            aria-hidden="true"
            className="h-5 w-[260px] rounded-full blur-md transition-opacity duration-300 sm:w-[340px]"
            style={{
              background:
                'radial-gradient(ellipse at 50% 0%, rgba(228,123,0,0.48) 0%, rgba(19,137,133,0.16) 55%, transparent 80%)',
              opacity: 0.55 + openProgress * 0.45,
            }}
          />

          {/* Interactive Cue Chip */}
          <button
            type="button"
            onClick={() => setDoorAngle((prev) => (prev >= 46 ? REST_ANGLE : OPEN_ANGLE))}
            className="mt-2 inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/15 bg-[#0B2927]/75 px-3.5 py-1 text-[11px] font-semibold text-[#B6EDE8] backdrop-blur-xs transition hover:border-[#E47B00]/60 hover:text-white"
          >
            <Hand className="h-3.5 w-3.5 text-[#E47B00]" />
            {isWideOpen ? copy.hintOpen : copy.hintClosed}
          </button>
        </div>
      </div>

      {/* Bottom Focal Stack: Friendly Tagline + Single Clear Accent Button */}
      <div
        ref={focalRef}
        className="relative z-20 mx-auto flex w-full max-w-2xl flex-col items-center text-center"
      >
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#FAF7F0] text-balance sm:text-4xl">
          {copy.tagline}
        </h1>

        <div className="mt-5 flex flex-col items-center gap-2.5">
          <Link
            href="/find-jobs"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#E47B00] px-7 py-3 text-sm font-extrabold text-[#1C1C18] shadow-[0_12px_30px_-8px_rgba(228,123,0,0.65)] transition hover:-translate-y-0.5 hover:bg-[#F5921E] active:translate-y-0 active:scale-[0.98] sm:text-base"
          >
            {copy.primaryCta}
            <ArrowRight className="h-4 w-4" />
          </Link>

          <Link
            href="/find-workers"
            className="text-xs font-semibold text-[#B6EDE8] underline decoration-[#B6EDE8]/45 underline-offset-4 transition hover:text-white"
          >
            {copy.secondaryLink}
          </Link>
        </div>

        <a
          href="#find-work-band"
          className="mt-5 hidden items-center gap-1 text-[11px] font-semibold uppercase tracking-widest text-[#B6EDE8]/70 transition hover:text-[#FAF7F0] sm:inline-flex"
        >
          {copy.scrollCue}
          <ChevronDown className="h-3.5 w-3.5" />
        </a>
      </div>
    </section>
  );
}
