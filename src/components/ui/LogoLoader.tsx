'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

export function LogoLoader({
  variant = 'inline',
  label = 'Loading UdyogaMitra...',
}: {
  variant?: 'fullscreen' | 'route' | 'inline';
  label?: string;
}) {
  const prefersReduced = useReducedMotion();

  if (variant === 'inline') {
    return (
      <div
        role="status"
        aria-label={label}
        className="inline-flex items-center gap-2.5 rounded-xl border border-[#E5DFD1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0D4946] shadow-2xs"
      >
        <span className="relative flex h-6 w-6 items-center justify-center">
          <motion.svg
            viewBox="0 0 36 36"
            className="absolute inset-0 h-full w-full"
            animate={prefersReduced ? undefined : { rotate: 360 }}
            transition={
              prefersReduced ? undefined : { duration: 1.8, repeat: Infinity, ease: 'linear' }
            }
          >
            <circle
              cx="18"
              cy="18"
              r="15"
              fill="none"
              stroke="#138985"
              strokeWidth="2.5"
              strokeDasharray="36 60"
              strokeLinecap="round"
            />
          </motion.svg>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" className="h-4 w-4 object-contain" />
        </span>
        <span>{label}</span>
      </div>
    );
  }

  const isFullscreen = variant === 'fullscreen';

  return (
    <div
      role="status"
      aria-label={label}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FAF7F0] px-6 text-center'
          : 'flex min-h-[55vh] flex-col items-center justify-center bg-[#FAF7F0] px-6 py-16 text-center'
      }
    >
      <div className="relative flex h-32 w-32 items-center justify-center">
        {/* Outer rotating Turquoise & Saffron orbital arcs */}
        <motion.svg
          viewBox="0 0 128 128"
          className="absolute inset-0 h-full w-full"
          animate={prefersReduced ? undefined : { rotate: 360 }}
          transition={
            prefersReduced ? undefined : { duration: 3.4, repeat: Infinity, ease: 'linear' }
          }
        >
          <circle
            cx="64"
            cy="64"
            r="56"
            fill="none"
            stroke="#E5DFD1"
            strokeWidth="2.5"
          />
          <circle
            cx="64"
            cy="64"
            r="56"
            fill="none"
            stroke="#138985"
            strokeWidth="3.5"
            strokeDasharray="110 250"
            strokeLinecap="round"
          />
          <circle
            cx="64"
            cy="64"
            r="48"
            fill="none"
            stroke="#E47B00"
            strokeWidth="2.5"
            strokeDasharray="70 240"
            strokeDashoffset="120"
            strokeLinecap="round"
          />
        </motion.svg>

        {/* Official UdyogaMitra emblem */}
        <motion.div
          initial={prefersReduced ? false : { scale: 0.88, opacity: 0.6 }}
          animate={
            prefersReduced
              ? { opacity: 1 }
              : { scale: [0.95, 1.03, 0.98], opacity: 1 }
          }
          transition={
            prefersReduced
              ? { duration: 0.1 }
              : { duration: 1.6, repeat: Infinity, ease: 'easeInOut' }
          }
          className="relative flex h-20 w-20 items-center justify-center rounded-2xl border border-[#E5DFD1] bg-white p-2.5 shadow-[0_14px_32px_-12px_rgba(13,73,70,0.22)]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.png"
            alt="UdyogaMitra logo"
            className="h-full w-full object-contain"
          />
        </motion.div>
      </div>

      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="mt-5"
      >
        <p className="font-display text-xl font-extrabold tracking-tight text-[#0D4946]">
          UdyogaMitra
        </p>
        <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-[#138985]">
          {label}
        </p>
      </motion.div>
    </div>
  );
}

/**
 * Brief signature splash loader shown once per session on initial browser load (<= 650ms)
 * so transitions remain responsive while reinforcing the UdyogaMitra brand identity.
 */
export function SplashLogoScreen() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('um_splash_shown') === '1') return;
      sessionStorage.setItem('um_splash_shown', '1');
      const showFrame = requestAnimationFrame(() => setVisible(true));
      const hideTimer = setTimeout(() => setVisible(false), 620);
      return () => {
        cancelAnimationFrame(showFrame);
        clearTimeout(hideTimer);
      };
    } catch {
      return undefined;
    }
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="um-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="fixed inset-0 z-50"
        >
          <LogoLoader variant="fullscreen" label="Connecting Skills With Opportunities." />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
