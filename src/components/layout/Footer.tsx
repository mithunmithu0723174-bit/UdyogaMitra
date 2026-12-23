'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { BrandMark } from '@/components/ui/Primitives';
import { useLanguage } from '@/components/providers/LanguageProvider';

export function Footer() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const extraMobilePad = pathname === '/' ? 'pb-24 lg:pb-12' : 'py-12';

  return (
    <footer className="border-t border-[#138985]/25 bg-[#0D4946] text-slate-200">
      <div className={`mx-auto max-w-7xl px-4 sm:px-6 ${pathname === '/' ? `pt-12 ${extraMobilePad}` : extraMobilePad}`}>
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-1">
            <div className="flex items-center gap-2.5">
              <BrandMark size="md" surface="dark" />
              <div>
                <p className="font-display text-lg font-extrabold text-white">{t.brandName}</p>
                <p className="text-xs font-semibold text-[#F4A64A]">{t.tagline}</p>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-teal-100/80">
              Connecting daily-wage workers with trusted local employment across India through
              transparent daily pay, Google Maps proximity, and privacy-first verification.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#138985]/50 bg-[#138985]/20 px-3 py-1 text-xs font-semibold text-teal-100">
              <ShieldCheck className="h-4 w-4 text-[#E47B00]" />
              Zero Fees for Workers
            </div>
          </div>

          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-white">Marketplace</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-teal-100/85">
              <li><Link href="/find-jobs" className="transition hover:text-white">Find Jobs</Link></li>
              <li><Link href="/find-workers" className="transition hover:text-white">Find Workers</Link></li>
              <li><Link href="/register/worker" className="transition hover:text-white">Worker Registration</Link></li>
              <li><Link href="/register/employer" className="transition hover:text-white">Employer Registration</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-white">Platform</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-teal-100/85">
              <li><Link href="/how-it-works" className="transition hover:text-white">How It Works</Link></li>
              <li><Link href="/about" className="transition hover:text-white">About Us</Link></li>
              <li><Link href="/assistant" className="transition hover:text-white">UdyogaMitra AI Assistant</Link></li>
              <li><Link href="/help" className="transition hover:text-white">Help &amp; Safety Guide</Link></li>
              <li><Link href="/setup" className="transition hover:text-white">System Setup Status</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-white">Trust &amp; Legal</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-teal-100/85">
              <li><Link href="/privacy" className="transition hover:text-white">Privacy Policy</Link></li>
              <li><Link href="/terms" className="transition hover:text-white">Terms &amp; Conditions</Link></li>
              <li><Link href="/contact" className="transition hover:text-white">Contact &amp; Grievance Support</Link></li>
              <li><Link href="/login" className="transition hover:text-white">Sign In</Link></li>
              <li><Link href="/admin/login" className="transition hover:text-white">Admin Portal</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/15 pt-6 text-xs text-teal-100/70 sm:flex-row">
          <p>© {new Date().getFullYear()} UdyogaMitra. Connecting Skills With Opportunities.</p>
          <p>English • ಕನ್ನಡ • हिन्दी | Privacy-First Local Employment Portal</p>
        </div>
      </div>
    </footer>
  );
}
