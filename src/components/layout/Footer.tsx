'use client';

import React from 'react';
import Link from 'next/link';
import { Globe, ShieldCheck, Smartphone, Sparkles } from 'lucide-react';
import { BrandMark } from '@/components/ui/Primitives';
import { useLanguage } from '@/components/providers/LanguageProvider';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-[#031F1C] text-slate-200">
      {/* Ambient Footer Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-[#10B981]/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-1/4 h-72 w-72 rounded-full bg-[#F97316]/10 blur-3xl"
      />
      <div className="bg-aurora-grid pointer-events-none absolute inset-0 opacity-30" />

      <div className="relative mx-auto max-w-7xl px-4 pb-32 pt-14 sm:px-6 lg:pb-14">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-4">
            <div className="flex items-center gap-3">
              <BrandMark size="md" surface="dark" />
              <div>
                <p className="font-display text-xl font-extrabold tracking-tight text-white">
                  {t.brandName}
                </p>
                <p className="text-xs font-bold text-[#FDBA74]">{t.tagline}</p>
              </div>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-emerald-100/75">
              India&apos;s modern local employment marketplace connecting skilled daily-wage workers
              with verified employers through transparent pay, map proximity, and explainable AI matching.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5 text-[#34D399]" />
                Zero Fees for Workers
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/25 bg-orange-500/10 px-3 py-1.5 text-xs font-bold text-orange-200">
                <Smartphone className="h-3.5 w-3.5 text-[#FB923C]" />
                Android App Ready
              </span>
            </div>
          </div>

          {/* Link Columns */}
          <div className="md:col-span-2">
            <h4 className="font-display text-xs font-extrabold uppercase tracking-widest text-emerald-300">
              Marketplace
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-emerald-50/75">
              <li><Link href="/find-jobs" className="transition hover:text-white">Find Jobs</Link></li>
              <li><Link href="/find-workers" className="transition hover:text-white">Find Workers</Link></li>
              <li><Link href="/register/worker" className="transition hover:text-white">Worker Signup</Link></li>
              <li><Link href="/register/employer" className="transition hover:text-white">Hire Talent</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h4 className="font-display text-xs font-extrabold uppercase tracking-widest text-emerald-300">
              Platform
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-emerald-50/75">
              <li><Link href="/how-it-works" className="transition hover:text-white">How It Works</Link></li>
              <li><Link href="/about" className="transition hover:text-white">About Us</Link></li>
              <li>
                <Link href="/assistant" className="inline-flex items-center gap-1.5 transition hover:text-white">
                  <Sparkles className="h-3.5 w-3.5 text-[#FB923C]" />
                  UdyogaMitra AI Assistant
                </Link>
              </li>
              <li><Link href="/help" className="transition hover:text-white">Help &amp; Safety Guide</Link></li>
              <li><Link href="/setup" className="transition hover:text-white">System Setup Status</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h4 className="font-display text-xs font-extrabold uppercase tracking-widest text-emerald-300">
              Trust &amp; Governance
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm text-emerald-50/75">
              <li><Link href="/privacy" className="transition hover:text-white">Privacy Policy</Link></li>
              <li><Link href="/terms" className="transition hover:text-white">Terms &amp; Conditions</Link></li>
              <li><Link href="/contact" className="transition hover:text-white">Contact &amp; Grievance</Link></li>
              <li><Link href="/login" className="transition hover:text-white">Sign In</Link></li>
              <li><Link href="/admin/login" className="transition hover:text-white">Admin Console</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-emerald-100/60 sm:flex-row lg:pr-52">
          <p>© {new Date().getFullYear()} UdyogaMitra. Connecting Skills With Opportunities.</p>
          <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 font-semibold text-emerald-100/80">
            <Globe className="h-3.5 w-3.5 text-[#34D399]" />
            English • ಕನ್ನಡ • हिन्दी | Privacy-First RLS Security
          </p>
        </div>
      </div>
    </footer>
  );
}
