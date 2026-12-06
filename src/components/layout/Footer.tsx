'use client';

import React from 'react';
import Link from 'next/link';
import { Briefcase, ShieldCheck } from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';

export function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-1">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F3D7A]">
                <Briefcase className="h-5 w-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-lg font-extrabold text-white">{t.brandName}</p>
                <p className="text-xs text-emerald-400">{t.tagline}</p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              Empowering daily-wage workers and local employers across India with transparent pay,
              AI matching, and multilingual accessibility.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-800 bg-emerald-950/60 px-3 py-1 text-xs font-semibold text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              Zero Fees for Workers
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Explore</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/find-jobs" className="hover:text-white">Find Local Jobs</Link></li>
              <li><Link href="/register/worker" className="hover:text-white">Worker Registration</Link></li>
              <li><Link href="/register/employer" className="hover:text-white">Employer Registration</Link></li>
              <li><Link href="/assistant" className="hover:text-white">UdyogaMitra AI Assistant</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/about" className="hover:text-white">About Us</Link></li>
              <li><Link href="/how-it-works" className="hover:text-white">How It Works</Link></li>
              <li><Link href="/help" className="hover:text-white">Help & Safety Guide</Link></li>
              <li><Link href="/setup" className="hover:text-white">System Setup Diagnostics</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Trust & Legal</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white">Terms & Conditions</Link></li>
              <li><Link href="/contact" className="hover:text-white">Contact & Grievance Support</Link></li>
              <li><Link href="/login" className="hover:text-white">Sign In</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} UdyogaMitra. Connecting Skills. Creating Opportunities.</p>
          <p>Supports English • ಕನ್ನಡ • हिन्दी | Built for India&apos;s Workforce</p>
        </div>
      </div>
    </footer>
  );
}
