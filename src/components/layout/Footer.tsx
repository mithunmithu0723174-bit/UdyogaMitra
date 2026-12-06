'use client';

import React from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { BrandMark } from '@/components/ui/Primitives';
import { useLanguage } from '@/components/providers/LanguageProvider';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-slate-200 bg-[#10243A] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-1">
            <div className="flex items-center gap-2.5">
              <BrandMark size="md" surface="dark" />
              <div>
                <p className="font-display text-lg font-extrabold text-white">{t.brandName}</p>
                <p className="text-xs font-medium text-[#10B981]">{t.tagline}</p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-300/80">
              Connecting daily-wage workers with trusted local employment across India through
              transparent daily pay, AI skill matching, and privacy-first verification.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-1 text-xs font-semibold text-[#10B981]">
              <ShieldCheck className="h-4 w-4" />
              Zero Fees for Workers
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Marketplace</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-300/85">
              <li><Link href="/find-jobs" className="transition hover:text-white">Find Jobs</Link></li>
              <li><Link href="/find-workers" className="transition hover:text-white">Find Workers</Link></li>
              <li><Link href="/register/worker" className="transition hover:text-white">Worker Registration</Link></li>
              <li><Link href="/register/employer" className="transition hover:text-white">Employer Registration</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Platform</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-300/85">
              <li><Link href="/how-it-works" className="transition hover:text-white">How It Works</Link></li>
              <li><Link href="/about" className="transition hover:text-white">About Us</Link></li>
              <li><Link href="/assistant" className="transition hover:text-white">UdyogaMitra AI Assistant</Link></li>
              <li><Link href="/help" className="transition hover:text-white">Help & Safety Guide</Link></li>
              <li><Link href="/setup" className="transition hover:text-white">System Setup Status</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Trust & Legal</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-300/85">
              <li><Link href="/privacy" className="transition hover:text-white">Privacy Policy</Link></li>
              <li><Link href="/terms" className="transition hover:text-white">Terms & Conditions</Link></li>
              <li><Link href="/contact" className="transition hover:text-white">Contact & Grievance Support</Link></li>
              <li><Link href="/login" className="transition hover:text-white">Sign In</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} UdyogaMitra. Connecting Skills With Opportunities.</p>
          <p>English • ಕನ್ನಡ • हिन्दी | Privacy-First Local Employment Portal</p>
        </div>
      </div>
    </footer>
  );
}
