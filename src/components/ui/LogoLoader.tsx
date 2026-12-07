'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

const DEFAULT_SIMULATION_STAGES = [
  'Initializing secure workspace...',
  'Verifying regional skill & job index...',
  'Syncing verified workers & employers...',
  'Ready — Connecting Skills With Opportunities.',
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
}: {
  variant?: 'fullscreen' | 'route' | 'inline';
  label?: string;
  stages?: string[];
  progressOverride?: number;
  showTelemetry?: boolean;
}) {
  const prefersReduced = useReducedMotion();
  const [simulatedProgress, setSimulatedProgress] = useState(18);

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
        className="inline-flex items-center gap-2.5 rounded-xl border border-[#E5DFD1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0D4946] shadow-2xs"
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
              stroke="#E5DFD1"
              strokeWidth="2"
            />
            <circle
              cx="18"
              cy="18"
              r="15"
              fill="none"
              stroke="#138985"
              strokeWidth="2.5"
              strokeDasharray="34 62"
              strokeLinecap="round"
            />
            <circle
              cx="18"
              cy="18"
              r="11"
              fill="none"
              stroke="#E47B00"
              strokeWidth="1.75"
              strokeDasharray="18 52"
              strokeDashoffset="28"
              strokeLinecap="round"
            />
          </motion.svg>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" className="h-3.5 w-3.5 object-contain" />
        </span>
        <span>{label}</span>
        {!prefersReduced && (
          <span className="flex items-center gap-0.5 pl-0.5" aria-hidden="true">
            {[0, 1, 2].map((dot) => (
              <motion.span
                key={dot}
                className="h-1 w-1 rounded-full bg-[#138985]"
                animate={{ opacity: [0.25, 1, 0.25] }}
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
  const effectiveProgress = prefersReduced
    ? typeof progressOverride === 'number'
      ? Math.max(0, Math.min(100, Math.round(progressOverride)))
      : 100
    : typeof progressOverride === 'number'
      ? Math.max(0, Math.min(100, Math.round(progressOverride)))
      : simulatedProgress;
  const activeStage = resolveStageLabel(stages, effectiveProgress);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FAF7F0] bg-saas-grid px-6 text-center'
          : 'flex min-h-[58vh] flex-col items-center justify-center rounded-2xl bg-[#FAF7F0] bg-saas-grid px-6 py-16 text-center'
      }
    >
      {/* Ambient aura + Triple Orbital Medallion */}
      <div className="relative flex h-36 w-36 items-center justify-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3 rounded-full bg-[#138985]/14 blur-xl"
        />

        {/* Subtle outer dial ticks */}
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
            stroke="#0D4946"
            strokeOpacity="0.16"
            strokeWidth="1.5"
            strokeDasharray="3 8"
          />
        </motion.svg>

        {/* Primary Turquoise orbital arc */}
        <motion.svg
          viewBox="0 0 144 144"
          className="absolute inset-0 h-full w-full"
          animate={prefersReduced ? undefined : { rotate: 360 }}
          transition={
            prefersReduced ? undefined : { duration: 2.6, repeat: Infinity, ease: 'linear' }
          }
        >
          <circle
            cx="72"
            cy="72"
            r="58"
            fill="none"
            stroke="#E5DFD1"
            strokeWidth="2.5"
          />
          <circle
            cx="72"
            cy="72"
            r="58"
            fill="none"
            stroke="#138985"
            strokeWidth="3.5"
            strokeDasharray="115 260"
            strokeLinecap="round"
          />
        </motion.svg>

        {/* Counter-rotating Saffron inner precision arc */}
        <motion.svg
          viewBox="0 0 144 144"
          className="absolute inset-0 h-full w-full"
          animate={prefersReduced ? undefined : { rotate: -360 }}
          transition={
            prefersReduced ? undefined : { duration: 4.1, repeat: Infinity, ease: 'linear' }
          }
        >
          <circle
            cx="72"
            cy="72"
            r="50"
            fill="none"
            stroke="#E47B00"
            strokeWidth="2.5"
            strokeDasharray="68 250"
            strokeLinecap="round"
          />
        </motion.svg>

        {/* Official UdyogaMitra emblem medallion */}
        <motion.div
          initial={prefersReduced ? false : { scale: 0.9, opacity: 0.7 }}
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
          className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-[#E5DFD1] bg-white p-2.5 shadow-[0_18px_38px_-14px_rgba(13,73,70,0.28)]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="UdyogaMitra logo"
            className="h-full w-full object-contain"
          />
        </motion.div>
      </div>

      {/* Telemetry & Staged Progress Panel */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mt-6 w-full max-w-xs sm:max-w-sm rounded-2xl border border-[#E5DFD1] bg-white/92 p-4 shadow-[0_14px_34px_-18px_rgba(13,73,70,0.22)] backdrop-blur-sm"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-left">
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full bg-[#138985] ${
                prefersReduced ? '' : 'animate-pulse'
              }`}
            />
            <span className="font-display text-base font-extrabold tracking-tight text-[#0D4946]">
              UdyogaMitra
            </span>
          </div>
          {showTelemetry && (
            <span className="rounded-full bg-[#EEF8F7] px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#0D4946] ring-1 ring-[#138985]/25">
              {effectiveProgress}%
            </span>
          )}
        </div>

        <p className="mt-2 text-left text-[11px] font-bold uppercase tracking-wider text-[#138985]">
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
              className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#F3EDE0]"
            >
              <div
                className="loading-progress-bar h-full rounded-full transition-[width] duration-200 ease-out"
                style={{ width: `${effectiveProgress}%` }}
              />
            </div>

            <div className="mt-2.5 flex min-h-4 items-center justify-between gap-2 text-left">
              <span className="text-xs font-medium text-[#526A68]">{activeStage}</span>
              <span className="shrink-0 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0D4946]/60">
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
 * with non-blocking skip controls and automatic handoff into the live workspace.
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
            label="Connecting Skills With Opportunities."
            progressOverride={bootProgress}
          />
          <button
            type="button"
            onClick={() => setVisible(false)}
            className="fixed bottom-6 right-6 z-[51] rounded-full border border-[#E5DFD1] bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-[#0D4946] shadow-sm backdrop-blur-sm transition hover:border-[#138985] hover:bg-white"
          >
            Skip Intro
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
