'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export function RadialProgressRing({
  percentage,
  label,
  sublabel,
  accentColor = '#138985',
}: {
  percentage: number;
  label: string;
  sublabel?: string;
  accentColor?: string;
}) {
  const prefersReduced = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex items-center gap-4">
      <div className="relative h-24 w-24 shrink-0">
        <svg viewBox="0 0 92 92" className="h-full w-full -rotate-90">
          <circle
            cx="46"
            cy="46"
            r={radius}
            fill="none"
            stroke="#EFE9DA"
            strokeWidth="8"
          />
          <motion.circle
            cx="46"
            cy="46"
            r={radius}
            fill="none"
            stroke={accentColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={prefersReduced ? { strokeDashoffset: offset } : { strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: prefersReduced ? 0 : 0.85, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-display text-lg font-extrabold tabular-nums text-[#0D4946]">
            {clamped}%
          </span>
        </div>
      </div>
      <div>
        <p className="font-display text-sm font-bold text-[#0F2928]">{label}</p>
        {sublabel && <p className="mt-0.5 text-xs text-[#526A68]">{sublabel}</p>}
      </div>
    </div>
  );
}

export interface HorizontalBarDatum {
  label: string;
  value: number;
  suffix?: string;
  tone?: 'teal' | 'turquoise' | 'saffron';
}

export function HorizontalBarChart({
  title,
  subtitle,
  data,
  emptyText = 'No metrics recorded yet.',
  variant = 'light',
}: {
  title: string;
  subtitle?: string;
  data: HorizontalBarDatum[];
  emptyText?: string;
  variant?: 'light' | 'dark';
}) {
  const prefersReduced = useReducedMotion();
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const isDark = variant === 'dark';

  const toneClass: Record<NonNullable<HorizontalBarDatum['tone']>, string> = isDark
    ? {
        teal: 'bg-[var(--ad-primary,#68DBA9)]',
        turquoise: 'bg-[#25A475]',
        saffron: 'bg-[var(--ad-secondary,#FFB95F)]',
      }
    : {
        teal: 'bg-[#0D4946]',
        turquoise: 'bg-[#138985]',
        saffron: 'bg-[#E47B00]',
      };

  return (
    <div
      className={
        isDark
          ? 'admin-card p-5'
          : 'rounded-2xl border border-[#E5DFD1] bg-white p-5 shadow-2xs'
      }
    >
      <div className="mb-4">
        <h3
          className={`font-display text-base font-extrabold ${
            isDark ? 'text-[var(--ad-text,#EBF2EE)]' : 'text-[#0D4946]'
          }`}
        >
          {title}
        </h3>
        {subtitle && (
          <p
            className={`mt-0.5 text-xs ${
              isDark ? 'text-[var(--ad-muted,#A5ADA9)]' : 'text-[#526A68]'
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>

      {data.length === 0 ? (
        <p
          className={`rounded-xl p-4 text-center text-xs ${
            isDark
              ? 'admin-subcard text-[var(--ad-muted,#A5ADA9)]'
              : 'bg-[#FAF7F0] text-[#526A68]'
          }`}
        >
          {emptyText}
        </p>
      ) : (
        <div className="space-y-3.5">
          {data.map((item, idx) => {
            const pct = Math.max(4, Math.round((item.value / maxVal) * 100));
            return (
              <div key={item.label}>
                <div
                  className={`flex items-center justify-between text-xs font-semibold ${
                    isDark ? 'text-[var(--ad-text,#EBF2EE)]' : 'text-[#0F2928]'
                  }`}
                >
                  <span className="truncate pr-3">{item.label}</span>
                  <span
                    className={`shrink-0 font-bold tabular-nums ${
                      isDark ? 'text-[var(--ad-primary,#68DBA9)]' : 'text-[#0D4946]'
                    }`}
                  >
                    {item.value.toLocaleString('en-IN')}
                    {item.suffix ? ` ${item.suffix}` : ''}
                  </span>
                </div>
                <div
                  className={`mt-1.5 h-2.5 overflow-hidden rounded-full ${
                    isDark ? 'bg-[var(--ad-card-high,#273630)]' : 'bg-[#F2ECE0]'
                  }`}
                >
                  <motion.div
                    initial={prefersReduced ? { width: `${pct}%` } : { width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{
                      duration: prefersReduced ? 0 : 0.6,
                      delay: prefersReduced ? 0 : idx * 0.05,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className={`h-full rounded-full ${toneClass[item.tone ?? 'turquoise']}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function VerticalColumnChart({
  title,
  subtitle,
  bars,
  emptyText = 'No chart activity available yet.',
  variant = 'light',
}: {
  title: string;
  subtitle?: string;
  bars: Array<{ label: string; value: number; tone?: 'teal' | 'turquoise' | 'saffron' }>;
  emptyText?: string;
  variant?: 'light' | 'dark';
}) {
  const prefersReduced = useReducedMotion();
  const maxVal = Math.max(1, ...bars.map((b) => b.value));
  const isDark = variant === 'dark';

  const toneBg: Record<'teal' | 'turquoise' | 'saffron', string> = isDark
    ? {
        teal: 'from-[#25A475] to-[#68DBA9]',
        turquoise: 'from-[#1B7F62] to-[#57F1DB]',
        saffron: 'from-[#EE9800] to-[#FFB95F]',
      }
    : {
        teal: 'from-[#0D4946] to-[#138985]',
        turquoise: 'from-[#138985] to-[#2BB0AB]',
        saffron: 'from-[#E47B00] to-[#F59B23]',
      };

  return (
    <div
      className={
        isDark
          ? 'admin-card p-5'
          : 'rounded-2xl border border-[#E5DFD1] bg-white p-5 shadow-2xs'
      }
    >
      <div className="mb-4">
        <h3
          className={`font-display text-base font-extrabold ${
            isDark ? 'text-[var(--ad-text,#EBF2EE)]' : 'text-[#0D4946]'
          }`}
        >
          {title}
        </h3>
        {subtitle && (
          <p
            className={`mt-0.5 text-xs ${
              isDark ? 'text-[var(--ad-muted,#A5ADA9)]' : 'text-[#526A68]'
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>

      {bars.length === 0 ? (
        <p
          className={`rounded-xl p-4 text-center text-xs ${
            isDark
              ? 'admin-subcard text-[var(--ad-muted,#A5ADA9)]'
              : 'bg-[#FAF7F0] text-[#526A68]'
          }`}
        >
          {emptyText}
        </p>
      ) : (
        <div
          className={`flex h-44 items-end gap-3 border-b px-2 pt-6 pb-2 ${
            isDark ? 'border-[var(--ad-border,#263B32)]' : 'border-[#E5DFD1]'
          }`}
        >
          {bars.map((bar, idx) => {
            const heightPct = bar.value <= 0 ? 6 : Math.max(12, Math.round((bar.value / maxVal) * 100));
            return (
              <div key={bar.label} className="flex flex-1 flex-col items-center gap-2">
                <span
                  className={`text-[11px] font-bold tabular-nums ${
                    isDark ? 'text-[var(--ad-text,#EBF2EE)]' : 'text-[#0D4946]'
                  }`}
                >
                  {bar.value.toLocaleString('en-IN')}
                </span>
                <div
                  className={`flex h-28 w-full max-w-[44px] items-end rounded-t-xl p-1 ${
                    isDark ? 'bg-[var(--ad-card-alt,#121B18)]' : 'bg-[#FAF7F0]'
                  }`}
                >
                  <motion.div
                    initial={prefersReduced ? { height: `${heightPct}%` } : { height: '8%' }}
                    animate={{ height: `${heightPct}%` }}
                    transition={{
                      duration: prefersReduced ? 0 : 0.65,
                      delay: prefersReduced ? 0 : idx * 0.06,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className={`w-full rounded-t-lg bg-gradient-to-t ${toneBg[bar.tone ?? 'teal']}`}
                  />
                </div>
                <span
                  className={`line-clamp-1 text-center text-[11px] font-semibold ${
                    isDark ? 'text-[var(--ad-muted,#A5ADA9)]' : 'text-[#526A68]'
                  }`}
                >
                  {bar.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
