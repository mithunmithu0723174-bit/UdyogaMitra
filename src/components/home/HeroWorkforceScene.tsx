'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, MapPin, ShieldCheck, Sparkles, Zap } from 'lucide-react';

export function HeroWorkforceScene() {
  const prefersReduced = useReducedMotion();

  return (
    <div className="relative mx-auto w-full max-w-xl">
      {/* Main Framed Editorial Illustration Canvas */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-4 shadow-[0_20px_50px_-20px_rgba(16,36,58,0.16)] sm:p-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#10B981]" />
            <span className="text-xs font-semibold text-[#172B3A]">
              Skilled Workforce • Local Verification
            </span>
          </div>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-[#059669]">
            Live Skill Network
          </span>
        </div>

        {/* Crisp Custom Vector Scene Depicting Skilled Tradespeople & Site Supervisor */}
        <div className="relative mt-4 overflow-hidden rounded-2xl border border-slate-100 bg-[#F8FAFC]">
          <svg
            viewBox="0 0 640 390"
            className="h-auto w-full select-none"
            role="img"
            aria-label="Illustration of local skilled tradespeople including a civil technician, electrician, and employer collaborating with verified work profiles"
          >
            <defs>
              <pattern id="um-hero-dots" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill="#CBD5E1" opacity="0.65" />
              </pattern>
            </defs>

            {/* Subtle architectural backdrop */}
            <rect width="640" height="390" fill="#F8FAFC" />
            <rect width="640" height="390" fill="url(#um-hero-dots)" />

            {/* Clean minimalist skyline & construction scaffolding silhouette */}
            <rect x="44" y="96" width="118" height="218" rx="8" fill="#E2E8F0" opacity="0.7" />
            <rect x="64" y="122" width="32" height="24" rx="3" fill="#FFFFFF" opacity="0.85" />
            <rect x="110" y="122" width="32" height="24" rx="3" fill="#FFFFFF" opacity="0.85" />
            <rect x="64" y="164" width="32" height="24" rx="3" fill="#FFFFFF" opacity="0.85" />
            <rect x="110" y="164" width="32" height="24" rx="3" fill="#FFFFFF" opacity="0.85" />

            <rect x="478" y="76" width="124" height="238" rx="8" fill="#E2E8F0" opacity="0.6" />
            <rect x="498" y="102" width="36" height="26" rx="3" fill="#FFFFFF" opacity="0.9" />
            <rect x="546" y="102" width="36" height="26" rx="3" fill="#FFFFFF" opacity="0.9" />
            <rect x="498" y="144" width="36" height="26" rx="3" fill="#FFFFFF" opacity="0.9" />
            <rect x="546" y="144" width="36" height="26" rx="3" fill="#FFFFFF" opacity="0.9" />

            {/* Ground platform */}
            <rect x="28" y="312" width="584" height="12" rx="6" fill="#10243A" opacity="0.12" />

            {/* Worker 1 (Left): Civil Mason / Technician */}
            <g transform="translate(110, 128)">
              {/* Body / Reflective Work Jacket */}
              <path
                d="M28 112 C28 84 92 84 92 112 L98 184 L22 184 Z"
                fill="#10243A"
              />
              {/* Reflective Safety Vest Bands */}
              <rect x="34" y="116" width="52" height="10" rx="2" fill="#10B981" />
              <rect x="42" y="96" width="10" height="88" rx="2" fill="#10B981" opacity="0.9" />
              <rect x="68" y="96" width="10" height="88" rx="2" fill="#10B981" opacity="0.9" />
              {/* Neck & Head */}
              <rect x="52" y="70" width="16" height="20" rx="6" fill="#B97B48" />
              <circle cx="60" cy="54" r="24" fill="#C68642" />
              {/* Safety Helmet */}
              <path d="M33 48 C34 24 86 24 87 48 Z" fill="#F59E0B" />
              <rect x="29" y="45" width="62" height="7" rx="3.5" fill="#D97706" />
              {/* Subtle smiling expression */}
              <circle cx="52" cy="54" r="2" fill="#10243A" />
              <circle cx="68" cy="54" r="2" fill="#10243A" />
              <path d="M53 63 Q60 68 67 63" fill="none" stroke="#10243A" strokeWidth="2.2" strokeLinecap="round" />
              {/* Clipboard / Blueprint */}
              <rect x="78" y="120" width="44" height="32" rx="5" fill="#FFFFFF" stroke="#10243A" strokeWidth="2" />
              <line x1="86" y1="130" x2="112" y2="130" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="86" y1="139" x2="106" y2="139" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
            </g>

            {/* Center Connector Ring (Connecting Skills With Opportunities) */}
            <g transform="translate(268, 165)">
              <rect x="0" y="0" width="104" height="58" rx="14" fill="#FFFFFF" stroke="#10B981" strokeWidth="2" />
              <circle cx="24" cy="29" r="13" fill="#ECFDF5" />
              <path
                d="M19 29 L23 33 L30 25"
                fill="none"
                stroke="#059669"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <text x="44" y="25" fontSize="11" fontWeight="700" fill="#10243A">
                Matched
              </text>
              <text x="44" y="40" fontSize="12" fontWeight="800" fill="#059669">
                Direct Pay
              </text>
            </g>

            {/* Connecting Dashed Arc */}
            <path
              d="M214 210 Q320 140 426 210"
              fill="none"
              stroke="#10B981"
              strokeWidth="2"
              strokeDasharray="6 6"
              opacity="0.7"
            />

            {/* Worker 2 / Employer (Right): Electrical Specialist & Contractor */}
            <g transform="translate(408, 128)">
              {/* Clean Navy Polo / Collar Shirt */}
              <path
                d="M28 112 C28 84 92 84 92 112 L98 184 L22 184 Z"
                fill="#059669"
              />
              <path d="M46 92 L60 112 L74 92 Z" fill="#FFFFFF" />
              {/* Neck & Head */}
              <rect x="52" y="70" width="16" height="20" rx="6" fill="#9E6234" />
              <circle cx="60" cy="54" r="24" fill="#AC6D3B" />
              {/* Hair */}
              <path d="M36 48 C37 28 83 28 84 48 C78 36 42 36 36 48 Z" fill="#10243A" />
              {/* Face */}
              <circle cx="52" cy="54" r="2" fill="#10243A" />
              <circle cx="68" cy="54" r="2" fill="#10243A" />
              <path d="M53 63 Q60 68 67 63" fill="none" stroke="#10243A" strokeWidth="2.2" strokeLinecap="round" />
              {/* Mobile Device Showing Verified Card */}
              <rect x="-6" y="114" width="32" height="50" rx="6" fill="#10243A" />
              <rect x="-2" y="120" width="24" height="36" rx="3" fill="#FFFFFF" />
              <circle cx="10" cy="134" r="6" fill="#10B981" opacity="0.2" />
              <path d="M7 134 L9 136 L13 132" fill="none" stroke="#059669" strokeWidth="1.8" strokeLinecap="round" />
            </g>
          </svg>
        </div>

        {/* Clean Key Trust Footer Inside Showcase */}
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-[#F8FAFC] px-2 py-2.5">
            <p className="text-xs font-bold text-[#10243A]">₹0 Fee</p>
            <p className="text-[11px] text-[#64748B]">Free for Workers</p>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] px-2 py-2.5">
            <p className="text-xs font-bold text-[#059669]">3 Languages</p>
            <p className="text-[11px] text-[#64748B]">EN • ಕನ್ನಡ • हिन्दी</p>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] px-2 py-2.5">
            <p className="text-xs font-bold text-[#10243A]">Consent First</p>
            <p className="text-[11px] text-[#64748B]">Protected Privacy</p>
          </div>
        </div>
      </div>

      {/* Animated Floating Job Opportunity Card 1 (Top Left) */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 12 }}
        animate={
          prefersReduced
            ? { opacity: 1 }
            : { opacity: 1, y: [0, -6, 0] }
        }
        transition={
          prefersReduced
            ? { duration: 0 }
            : {
                opacity: { duration: 0.4, delay: 0.15 },
                y: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' },
              }
        }
        className="mt-3 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-lg sm:absolute sm:-left-6 sm:top-16 sm:mt-0 sm:max-w-[240px]"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
          <Zap className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-xs font-bold text-[#172B3A]">
              Electrician & Wiring
            </span>
          </div>
          <p className="text-[11px] font-semibold text-[#059669]">₹850 – ₹1,050 / day</p>
          <p className="flex items-center gap-1 truncate text-[10px] text-[#64748B]">
            <MapPin className="h-3 w-3" /> Yelahanka • 14 days
          </p>
        </div>
      </motion.div>

      {/* Animated Floating AI Match & Verification Card 2 (Bottom Right) */}
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: -12 }}
        animate={
          prefersReduced
            ? { opacity: 1 }
            : { opacity: 1, y: [0, 6, 0] }
        }
        transition={
          prefersReduced
            ? { duration: 0 }
            : {
                opacity: { duration: 0.4, delay: 0.28 },
                y: { duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay: 0.4 },
              }
        }
        className="mt-2.5 flex items-center gap-3 rounded-2xl border border-emerald-200/80 bg-[#10243A] px-4 py-3 text-white shadow-xl sm:absolute sm:-right-4 sm:bottom-20 sm:mt-0 sm:max-w-[250px]"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#10B981]/20 text-[#10B981]">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-[#10B981]">92% Skill Match</span>
            <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
          </div>
          <p className="truncate text-[11px] text-slate-200">
            Masonry • Distance 4 km • Fair Rate
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-[10px] text-slate-400">
            <ShieldCheck className="h-3 w-3 text-[#10B981]" /> Admin Document Check
          </p>
        </div>
      </motion.div>
    </div>
  );
}
