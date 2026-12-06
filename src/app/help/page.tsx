import React from 'react';
import Link from 'next/link';
import { HelpCircle, Mic, PhoneCall, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Card } from '@/components/ui/Primitives';

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0D4946]/10 text-[#0D4946]">
          <HelpCircle className="h-7 w-7" />
        </div>
        <div>
          <h1 className="font-heading text-3xl font-extrabold text-[#0F2928]">
            Help, Safety &amp; Support
          </h1>
          <p className="text-sm text-[#526A68]">
            Easy step-by-step guidance and employment safety rules for every user.
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Card className="border-[#138985]/30 bg-[#138985]/8 p-6">
          <h2 className="font-heading flex items-center gap-2 text-lg font-extrabold text-[#0D4946]">
            <ShieldCheck className="h-5 w-5 text-[#138985]" /> Worker Safety Rules
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm text-[#0F2928]">
            <li>• Never pay money, security deposit, or commission to get a job.</li>
            <li>
              • Look for the <strong className="text-[#138985]">Verified Employer</strong> badge
              whenever possible.
            </li>
            <li>• Confirm daily wage, shift timings, and food/stay terms before traveling.</li>
            <li>• Never share Aadhaar OTPs, UPI PINs, or bank passwords with anyone.</li>
          </ul>
        </Card>

        <Card className="border-[#D9383A]/30 bg-[#D9383A]/8 p-6">
          <h2 className="font-heading flex items-center gap-2 text-lg font-extrabold text-[#D9383A]">
            <ShieldAlert className="h-5 w-5 text-[#D9383A]" /> Report Suspicious Activity
          </h2>
          <p className="mt-2 text-sm text-[#0F2928]">
            If an employer asks for upfront money, posts fake wages, or behaves unsafely, open the
            job or profile and click <strong>Report</strong>. Administrators review safety reports
            and remove fraudulent listings.
          </p>
          <Link
            href="/contact"
            className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#D9383A] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#B82C2E]"
          >
            <PhoneCall className="h-4 w-4" /> Contact Support Team
          </Link>
        </Card>
      </div>

      <Card className="mt-6 p-6">
        <h2 className="font-heading flex items-center gap-2 text-lg font-extrabold text-[#0F2928]">
          <Mic className="h-5 w-5 text-[#E47B00]" /> Using Voice Search &amp; Multilingual Controls
        </h2>
        <p className="mt-2 text-sm text-[#526A68]">
          Switch the top language selector to <strong className="text-[#0F2928]">English</strong>,{' '}
          <strong className="text-[#0F2928]">ಕನ್ನಡ</strong>, or{' '}
          <strong className="text-[#0F2928]">हिन्दी</strong>. On the Home or Find Jobs page, tap{' '}
          <strong className="text-[#0D4946]">Speak to Search</strong> and speak your trade or town
          name (for example, &ldquo;Masonry Mysuru&rdquo; or &ldquo;ಪೇಂಟಿಂಗ್ ಬೆಂಗಳೂರು&rdquo;).
        </p>
      </Card>
    </div>
  );
}
