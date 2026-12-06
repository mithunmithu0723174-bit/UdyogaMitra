'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, MapPin, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { BrandMark } from '@/components/ui/Primitives';

export function HeroWorkforceScene() {
  const prefersReduced = useReducedMotion();

  return (
    <div className="relative mx-auto w-full max-w-xl">
      {/* Warm ambient glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-8 -top-8 h-48 w-48 rounded-full bg-[#138985]/18 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-6 -right-6 h-48 w-48 rounded-full bg-[#E47B00]/16 blur-3xl"
      />

      {/* Main Framed Editorial Showcase Canvas */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-3xl border border-[#E5DFD1] bg-white p-4 shadow-[0_24px_54px_-22px_rgba(13,73,70,0.22)] sm:p-6"
      >
        <div className="flex items-center justify-between border-b border-[#EFE9DC] pb-3">
          <div className="flex items-center gap-2.5">
            <BrandMark size="sm" />
            <span className="text-xs font-bold text-[#0D4946]">
              UdyogaMitra • Google Maps &amp; Skill Network
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#138985]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#0D4946]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#E47B00]" />
            Verified Matching
          </span>
        </div>

        {/* Crisp Custom Vector Scene Depicting Skilled Tradespeople & Site Supervisor in Brand Palette */}
        <div className="relative mt-4 overflow-hidden rounded-2xl border border-[#EFE9DC] bg-[#FAF7F0]">
          <svg
            viewBox="0 0 640 390"
            className="h-auto w-full select-none"
            role="img"
            aria-label="Illustration of local skilled tradespeople collaborating with verified employers on UdyogaMitra"
          >
            <defs>
              <pattern id="um-hero-dots" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1.1" fill="#0D4946" opacity="0.14" />
              </pattern>
            </defs>

            <rect width="640" height="390" fill="#FAF7F0" />
            <rect width="640" height="390" fill="url(#um-hero-dots)" />

            {/* Clean minimalist skyline & construction silhouettes */}
            <rect x="44" y="96" width="118" height="218" rx="10" fill="#EAE2D1" opacity="0.85" />
            <rect x="64" y="122" width="32" height="24" rx="4" fill="#FFFFFF" opacity="0.92" />
            <rect x="110" y="122" width="32" height="24" rx="4" fill="#FFFFFF" opacity="0.92" />
            <rect x="64" y="164" width="32" height="24" rx="4" fill="#FFFFFF" opacity="0.92" />
            <rect x="110" y="164" width="32" height="24" rx="4" fill="#FFFFFF" opacity="0.92" />

            <rect x="478" y="76" width="124" height="238" rx="10" fill="#EAE2D1" opacity="0.78" />
            <rect x="498" y="102" width="36" height="26" rx="4" fill="#FFFFFF" opacity="0.92" />
            <rect x="546" y="102" width="36" height="26" rx="4" fill="#FFFFFF" opacity="0.92" />
            <rect x="498" y="144" width="36" height="26" rx="4" fill="#FFFFFF" opacity="0.92" />
            <rect x="546" y="144" width="36" height="26" rx="4" fill="#FFFFFF" opacity="0.92" />

            <rect x="28" y="312" width="584" height="12" rx="6" fill="#0D4946" opacity="0.16" />

            {/* Worker 1 (Left): Civil Mason / Technician in Deep Teal & Saffron Helmet */}
            <g transform="translate(110, 128)">
              <path
                d="M28 112 C28 84 92 84 92 112 L98 184 L22 184 Z"
                fill="#0D4946"
              />
              <rect x="34" y="116" width="52" height="10" rx="2" fill="#138985" />
              <rect x="42" y="96" width="10" height="88" rx="2" fill="#E47B00" opacity="0.95" />
              <rect x="68" y="96" width="10" height="88" rx="2" fill="#E47B00" opacity="0.95" />
              <rect x="52" y="70" width="16" height="20" rx="6" fill="#B97B48" />
              <circle cx="60" cy="54" r="24" fill="#C68642" />
              <path d="M33 48 C34 24 86 24 87 48 Z" fill="#E47B00" />
              <rect x="29" y="45" width="62" height="7" rx="3.5" fill="#C96A00" />
              <circle cx="52" cy="54" r="2" fill="#0D4946" />
              <circle cx="68" cy="54" r="2" fill="#0D4946" />
              <path d="M53 63 Q60 68 67 63" fill="none" stroke="#0D4946" strokeWidth="2.2" strokeLinecap="round" />
              <rect x="78" y="120" width="44" height="32" rx="5" fill="#FFFFFF" stroke="#0D4946" strokeWidth="2" />
              <line x1="86" y1="130" x2="112" y2="130" stroke="#138985" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="86" y1="139" x2="106" y2="139" stroke="#E47B00" strokeWidth="2" strokeLinecap="round" />
            </g>

            {/* Center Connector Pill */}
            <g transform="translate(268, 165)">
              <rect x="0" y="0" width="104" height="58" rx="14" fill="#FFFFFF" stroke="#138985" strokeWidth="2" />
              <circle cx="24" cy="29" r="13" fill="#FFF5E8" />
              <path
                d="M19 29 L23 33 L30 25"
                fill="none"
                stroke="#E47B00"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <text x="44" y="25" fontSize="11" fontWeight="700" fill="#0D4946">
                Matched
              </text>
              <text x="44" y="40" fontSize="12" fontWeight="800" fill="#138985">
                Direct Pay
              </text>
            </g>

            {/* Connecting Orbital Arc (inspired by official logo swoop) */}
            <path
              d="M214 210 Q320 135 426 210"
              fill="none"
              stroke="#E47B00"
              strokeWidth="2.2"
              strokeDasharray="6 6"
              opacity="0.8"
            />

            {/* Worker 2 / Employer (Right): Turquoise Specialist & Verified Contractor */}
            <g transform="translate(408, 128)">
              <path
                d="M28 112 C28 84 92 84 92 112 L98 184 L22 184 Z"
                fill="#138985"
              />
              <path d="M46 92 L60 112 L74 92 Z" fill="#FFFFFF" />
              <rect x="52" y="70" width="16" height="20" rx="6" fill="#9E6234" />
              <circle cx="60" cy="54" r="24" fill="#AC6D3B" />
              <path d="M36 48 C37 28 83 28 84 48 C78 36 42 36 36 48 Z" fill="#0D4946" />
              <circle cx="52" cy="54" r="2" fill="#0D4946" />
              <circle cx="68" cy="54" r="2" fill="#0D4946" />
              <path d="M53 63 Q60 68 67 63" fill="none" stroke="#0D4946" strokeWidth="2.2" strokeLinecap="round" />
              <rect x="-6" y="114" width="32" height="50" rx="6" fill="#0D4946" />
              <rect x="-2" y="120" width="24" height="36" rx="3" fill="#FFFFFF" />
              <circle cx="10" cy="134" r="6" fill="#138985" opacity="0.2" />
              <path d="M7 134 L9 136 L13 132" fill="none" stroke="#138985" strokeWidth="1.8" strokeLinecap="round" />
            </g>
          </svg>
        </div>

        {/* Clean Key Trust Footer Inside Showcase */}
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-[#EFE9DC] bg-[#FAF7F0] px-2 py-2.5">
            <p className="font-display text-xs font-extrabold text-[#0D4946]">₹0 Fee</p>
            <p className="text-[11px] text-[#526A68]">Free for Workers</p>
          </div>
          <div className="rounded-xl border border-[#EFE9DC] bg-[#FAF7F0] px-2 py-2.5">
            <p className="font-display text-xs font-extrabold text-[#138985]">3 Languages</p>
            <p className="text-[11px] text-[#526A68]">EN • ಕನ್ನಡ • हिन्दी</p>
          </div>
          <div className="rounded-xl border border-[#EFE9DC] bg-[#FAF7F0] px-2 py-2.5">
            <p className="font-display text-xs font-extrabold text-[#E47B00]">Google Maps</p>
            <p className="text-[11px] text-[#526A68]">Local Radius Search</p>
          </div>
        </div>
      </motion.div>

      {/* Animated Floating Job Opportunity Card 1 */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, x: -12, y: 12 }}
        animate={
          prefersReduced
            ? { opacity: 1 }
            : { opacity: 1, x: 0, y: [0, -7, 0] }
        }
        transition={
          prefersReduced
            ? { duration: 0 }
            : {
                opacity: { duration: 0.45, delay: 0.18 },
                x: { duration: 0.45, delay: 0.18 },
                y: { duration: 4.4, repeat: Infinity, ease: 'easeInOut' },
              }
        }
        className="mt-3 flex items-center gap-3 rounded-2xl border border-[#E5DFD1] bg-white px-4 py-3 shadow-lg sm:absolute sm:-left-6 sm:top-16 sm:mt-0 sm:max-w-[245px]"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF5E8] text-[#E47B00]">
          <Zap className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <span className="block truncate font-display text-xs font-bold text-[#0D4946]">
            Electrician &amp; Wiring
          </span>
          <p className="text-[11px] font-extrabold text-[#E47B00]">₹850 – ₹1,050 / day</p>
          <p className="flex items-center gap-1 truncate text-[10px] text-[#526A68]">
            <MapPin className="h-3 w-3 text-[#138985]" /> Yelahanka • 14 days
          </p>
        </div>
      </motion.div>

      {/* Animated Floating AI Match & Verification Card 2 */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, x: 12, y: -12 }}
        animate={
          prefersReduced
            ? { opacity: 1 }
            : { opacity: 1, x: 0, y: [0, 7, 0] }
        }
        transition={
          prefersReduced
            ? { duration: 0 }
            : {
                opacity: { duration: 0.45, delay: 0.3 },
                x: { duration: 0.45, delay: 0.3 },
                y: { duration: 5.0, repeat: Infinity, ease: 'easeInOut', delay: 0.35 },
              }
        }
        className="mt-2.5 flex items-center gap-3 rounded-2xl border border-[#138985]/40 bg-[#0D4946] px-4 py-3 text-white shadow-xl sm:absolute sm:-right-4 sm:bottom-20 sm:mt-0 sm:max-w-[255px]"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#138985]/25 text-[#E47B00]">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-display text-xs font-bold text-[#F6B25E]">92% Skill Match</span>
            <CheckCircle2 className="h-3.5 w-3.5 text-[#138985]" />
          </div>
          <p className="truncate text-[11px] text-teal-100">
            Masonry • Distance 4 km • Fair Rate
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-[10px] text-teal-200/80">
            <ShieldCheck className="h-3 w-3 text-[#138985]" /> Admin Document Check
          </p>
        </div>
      </motion.div>
    </div>
  );
}
