'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

const DEFAULT_SIMULATION_STAGES = [
  'Initializing secure workspace...',
  'Verifying regional skill & job index...',
  'Syncing verified workers & employers...',
  'Ready — Connecting Skills With Opportunities.',
];

const TELEMETRY_MILESTONES = [
  { label: 'Auth', threshold: 20 },
  { label: 'Skills', threshold: 48 },
  { label: 'Jobs', threshold: 76 },
  { label: 'Ready', threshold: 96 },
];

function resolveStageLabel(stages: string[], progress: number): string {
  if (stages.length === 0) return '';
  if (stages.length === 1) return stages[0];
  if (progress >= 94) return stages[stages.length - 1];
  const bucketSize = 94 / Math.max(1, stages.length - 1);
  const idx = Math.min(stages.length - 2, Math.floor(progress / bucketSize));
  return stages[Math.max(0, idx)];
}

export function LogoLoader({
  variant = 'inline',
  label = 'Loading UdyogaMitra...',
  stages = DEFAULT_SIMULATION_STAGES,
  progressOverride,
  showTelemetry = true,
  surface = 'aurora',
}: {
  variant?: 'fullscreen' | 'route' | 'inline';
  label?: string;
  stages?: string[];
  progressOverride?: number;
  showTelemetry?: boolean;
  surface?: 'aurora' | 'cream';
}) {
  const prefersReduced = useReducedMotion();
  const [simulatedProgress, setSimulatedProgress] = useState(22);

  useEffect(() => {
    if (variant === 'inline' || typeof progressOverride === 'number' || prefersReduced) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setSimulatedProgress((prev) => {
        if (prev >= 94) return 94;
        const step = prev < 46 ? 7 : prev < 74 ? 4 : 1;
        return Math.min(94, prev + step);
      });
    }, 110);

    return () => window.clearInterval(timer);
  }, [prefersReduced, progressOverride, variant]);

  if (variant === 'inline') {
    return (
      <div
        role="status"
        aria-label={label}
        className="inline-flex items-center gap-2.5 rounded-xl border border-[#138985]/30 bg-[#0D4946] px-3.5 py-2 text-xs font-semibold text-white shadow-sm"
      >
        <span className="relative flex h-6 w-6 shrink-0 items-center justify-center">
          <motion.svg
            viewBox="0 0 36 36"
            className="absolute inset-0 h-full w-full"
            animate={prefersReduced ? undefined : { rotate: 360 }}
            transition={
              prefersReduced ? undefined : { duration: 1.5, repeat: Infinity, ease: 'linear' }
            }
          >
            <circle
              cx="18"
              cy="18"
              r="15"
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="2"
            />
            <circle
              cx="18"
              cy="18"
              r="15"
              fill="none"
              stroke="#2AD1CA"
              strokeWidth="2.5"
              strokeDasharray="34 62"
              strokeLinecap="round"
            />
            <circle
              cx="18"
              cy="18"
              r="11"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="1.75"
              strokeDasharray="18 52"
              strokeDashoffset="28"
              strokeLinecap="round"
            />
          </motion.svg>
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white p-0.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="" className="h-3 w-3 object-contain" />
          </span>
        </span>
        <span>{label}</span>
        {!prefersReduced && (
          <span className="flex items-center gap-0.5 pl-0.5" aria-hidden="true">
            {[0, 1, 2].map((dot) => (
              <motion.span
                key={dot}
                className="h-1 w-1 rounded-full bg-[#2AD1CA]"
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{
                  duration: 1.05,
                  repeat: Infinity,
                  delay: dot * 0.18,
                  ease: 'easeInOut',
                }}
              />
            ))}
          </span>
        )}
      </div>
    );
  }

  const isFullscreen = variant === 'fullscreen';
  const isAurora = surface === 'aurora';
  const effectiveProgress = prefersReduced
    ? typeof progressOverride === 'number'
      ? Math.max(0, Math.min(100, Math.round(progressOverride)))
      : 100
    : typeof progressOverride === 'number'
      ? Math.max(0, Math.min(100, Math.round(progressOverride)))
      : simulatedProgress;
  const activeStage = resolveStageLabel(stages, effectiveProgress);

  const containerBackground = isAurora
    ? 'relative overflow-hidden bg-[radial-gradient(ellipse_at_top,_#146B66_0%,_#0B3D3A_48%,_#062220_100%)] text-white'
    : 'relative overflow-hidden bg-[#FAF7F0] bg-saas-grid text-[#0D4946]';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={
        isFullscreen
          ? `fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center ${containerBackground}`
          : `mx-auto my-4 flex min-h-[62vh] max-w-6xl flex-col items-center justify-center rounded-3xl px-6 py-16 text-center shadow-lg ${containerBackground}`
      }
    >
      {/* Distinct ambient aurora glows & architectural grid overlay */}
      {isAurora && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-aurora-grid opacity-80"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#14A39E]/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#E47B00]/20 blur-3xl"
          />
        </>
      )}

      {/* Triple Orbital Constellation Medallion */}
      <div className="relative z-10 flex h-36 w-36 items-center justify-center">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-2 rounded-full blur-xl ${
            isAurora ? 'bg-[#2AD1CA]/30' : 'bg-[#138985]/16'
          }`}
        />

        {/* Outer dashed precision dial */}
        <motion.svg
          viewBox="0 0 144 144"
          className="absolute inset-0 h-full w-full"
          animate={prefersReduced ? undefined : { rotate: 360 }}
          transition={
            prefersReduced ? undefined : { duration: 16, repeat: Infinity, ease: 'linear' }
          }
        >
          <circle
            cx="72"
            cy="72"
            r="67"
            fill="none"
            stroke={isAurora ? 'rgba(255,255,255,0.28)' : 'rgba(13,73,70,0.18)'}
            strokeWidth="1.5"
            strokeDasharray="3 8"
          />
        </motion.svg>

        {/* Primary Turquoise arc */}
        <motion.svg
          viewBox="0 0 144 144"
          className="absolute inset-0 h-full w-full"
          animate={prefersReduced ? undefined : { rotate: 360 }}
          transition={
            prefersReduced ? undefined : { duration: 2.5, repeat: Infinity, ease: 'linear' }
          }
        >
          <circle
            cx="72"
            cy="72"
            r="58"
            fill="none"
            stroke={isAurora ? 'rgba(255,255,255,0.16)' : '#E5DFD1'}
            strokeWidth="2.5"
          />
          <circle
            cx="72"
            cy="72"
            r="58"
            fill="none"
            stroke={isAurora ? '#2AD1CA' : '#138985'}
            strokeWidth="3.5"
            strokeDasharray="115 260"
            strokeLinecap="round"
          />
        </motion.svg>

        {/* Counter-rotating Saffron precision arc */}
        <motion.svg
          viewBox="0 0 144 144"
          className="absolute inset-0 h-full w-full"
          animate={prefersReduced ? undefined : { rotate: -360 }}
          transition={
            prefersReduced ? undefined : { duration: 3.9, repeat: Infinity, ease: 'linear' }
          }
        >
          <circle
            cx="72"
            cy="72"
            r="50"
            fill="none"
            stroke={isAurora ? '#F59E0B' : '#E47B00'}
            strokeWidth="2.5"
            strokeDasharray="68 250"
            strokeLinecap="round"
          />
        </motion.svg>

        {/* Elevated emblem core */}
        <motion.div
          initial={prefersReduced ? false : { scale: 0.9, opacity: 0.75 }}
          animate={
            prefersReduced
              ? { opacity: 1 }
              : { scale: [0.96, 1.03, 0.98], opacity: 1 }
          }
          transition={
            prefersReduced
              ? { duration: 0.1 }
              : { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
          }
          className={`relative flex h-20 w-20 items-center justify-center rounded-2xl border bg-white p-2.5 ${
            isAurora
              ? 'border-white/50 shadow-[0_0_40px_rgba(42,209,202,0.4)]'
              : 'border-[#E5DFD1] shadow-[0_18px_38px_-14px_rgba(13,73,70,0.28)]'
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="UdyogaMitra logo"
            className="h-full w-full object-contain"
          />
        </motion.div>
      </div>

      {/* Frosted Glass Telemetry Card */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className={`relative z-10 mt-6 w-full max-w-xs rounded-2xl border p-4 backdrop-blur-md sm:max-w-sm ${
          isAurora
            ? 'border-white/20 bg-[#062422]/75 text-white shadow-[0_24px_48px_-18px_rgba(0,0,0,0.55)]'
            : 'border-[#E5DFD1] bg-white/92 text-[#0D4946] shadow-[0_14px_34px_-18px_rgba(13,73,70,0.22)]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-left">
            <span
              aria-hidden="true"
              className={`h-2.5 w-2.5 rounded-full ${
                isAurora ? 'bg-[#2AD1CA]' : 'bg-[#138985]'
              } ${prefersReduced ? '' : 'animate-pulse'}`}
            />
            <span
              className={`font-display text-base font-extrabold tracking-tight ${
                isAurora ? 'text-white' : 'text-[#0D4946]'
              }`}
            >
              UdyogaMitra
            </span>
          </div>
          {showTelemetry && (
            <span
              className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ring-1 ${
                isAurora
                  ? 'bg-[#2AD1CA]/15 text-[#7CF3ED] ring-[#2AD1CA]/35'
                  : 'bg-[#EEF8F7] text-[#0D4946] ring-[#138985]/25'
              }`}
            >
              {effectiveProgress}%
            </span>
          )}
        </div>

        <p
          className={`mt-2 text-left text-[11px] font-bold uppercase tracking-wider ${
            isAurora ? 'text-[#F59E0B]' : 'text-[#138985]'
          }`}
        >
          {label}
        </p>

        {showTelemetry && (
          <>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={effectiveProgress}
              aria-label={`${label} (${effectiveProgress}%)`}
              className={`mt-3 h-2 w-full overflow-hidden rounded-full ${
                isAurora ? 'bg-white/15' : 'bg-[#F3EDE0]'
              }`}
            >
              <div
                className="loading-progress-bar h-full rounded-full transition-[width] duration-200 ease-out"
                style={{ width: `${effectiveProgress}%` }}
              />
            </div>

            {/* 4-Step Live Simulation Milestones */}
            <div className="mt-3 grid grid-cols-4 gap-1.5" aria-hidden="true">
              {TELEMETRY_MILESTONES.map((step) => {
                const reached = effectiveProgress >= step.threshold;
                return (
                  <div
                    key={step.label}
                    className={`rounded-lg px-1.5 py-1 text-[10px] font-bold transition ${
                      reached
                        ? isAurora
                          ? 'bg-[#2AD1CA]/20 text-[#99F6F0] ring-1 ring-[#2AD1CA]/40'
                          : 'bg-[#EEF8F7] text-[#0D4946] ring-1 ring-[#138985]/35'
                        : isAurora
                          ? 'bg-white/5 text-white/45'
                          : 'bg-[#FAF7F0] text-[#526A68]/60'
                    }`}
                  >
                    {step.label}
                  </div>
                );
              })}
            </div>

            <div className="mt-2.5 flex min-h-4 items-center justify-between gap-2 text-left">
              <span
                className={`text-xs font-medium ${
                  isAurora ? 'text-white/85' : 'text-[#526A68]'
                }`}
              >
                {activeStage}
              </span>
              <span
                className={`shrink-0 font-mono text-[10px] font-semibold uppercase tracking-wider ${
                  isAurora ? 'text-[#7CF3ED]' : 'text-[#0D4946]/60'
                }`}
              >
                {effectiveProgress >= 100 ? 'Complete' : 'Live Sync'}
              </span>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}

/**
 * Staged signature boot simulation shown once per session on initial browser load (<= 1.05s)
 * on a deep emerald-aurora backdrop with non-blocking skip controls.
 */
export function SplashLogoScreen() {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [bootProgress, setBootProgress] = useState(24);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('um_splash_shown') === '1') return undefined;
      sessionStorage.setItem('um_splash_shown', '1');

      const showFrame = requestAnimationFrame(() => setVisible(true));
      const t1 = window.setTimeout(() => setBootProgress(58), prefersReduced ? 80 : 210);
      const t2 = window.setTimeout(() => setBootProgress(88), prefersReduced ? 160 : 480);
      const t3 = window.setTimeout(() => setBootProgress(100), prefersReduced ? 260 : 760);
      const hideTimer = window.setTimeout(
        () => setVisible(false),
        prefersReduced ? 440 : 1020
      );

      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setVisible(false);
        }
      };
      window.addEventListener('keydown', handleEscape);

      return () => {
        cancelAnimationFrame(showFrame);
        window.clearTimeout(t1);
        window.clearTimeout(t2);
        window.clearTimeout(t3);
        window.clearTimeout(hideTimer);
        window.removeEventListener('keydown', handleEscape);
      };
    } catch {
      return undefined;
    }
  }, [prefersReduced]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="um-splash"
          initial={{ opacity: 1, scale: 1 }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 1.015 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="fixed inset-0 z-50"
        >
          <LogoLoader
            variant="fullscreen"
            surface="aurora"
            label="Connecting Skills With Opportunities."
            progressOverride={bootProgress}
          />
          <button
            type="button"
            onClick={() => setVisible(false)}
            className="fixed bottom-6 right-6 z-[51] rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm backdrop-blur-md transition hover:bg-white/25"
          >
            Skip Intro
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
