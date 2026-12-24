import React from 'react';
import Link from 'next/link';
import { HelpCircle, Mic, PhoneCall, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Badge, Card } from '@/components/ui/Primitives';

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="bg-hero-mesh relative overflow-hidden rounded-[2rem] p-8 text-white shadow-[0_24px_60px_-24px_rgba(3,31,28,0.5)] sm:p-10">
        <div className="bg-aurora-grid pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative flex flex-wrap items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/12 text-[#FDBA74] ring-1 ring-white/20 backdrop-blur-md">
            <HelpCircle className="h-7 w-7" />
          </div>
          <div>
            <Badge variant="glass">Worker &amp; Employer Protection</Badge>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-white">
              Help, Safety &amp; Support
            </h1>
            <p className="mt-1 text-sm text-emerald-100/80">
              Clear step-by-step guidance and employment safety rules for every user.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Card className="border-[#10B981]/30 bg-gradient-to-br from-[#ECFDF5] to-white p-7">
          <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#064E46]">
            <ShieldCheck className="h-6 w-6 text-[#059669]" /> Worker Safety Rules
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-[#0B2421]">
            <li>• Never pay money, security deposit, or commission to get a job.</li>
            <li>
              • Look for the <strong className="text-[#059669]">Verified Employer</strong> badge
              whenever possible.
            </li>
            <li>• Confirm daily wage, shift timings, and food/stay terms before traveling.</li>
            <li>• Never share Aadhaar OTPs, UPI PINs, or bank passwords with anyone.</li>
          </ul>
        </Card>

        <Card className="border-red-200 bg-gradient-to-br from-red-50 to-white p-7">
          <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#DC2626]">
            <ShieldAlert className="h-6 w-6 text-[#DC2626]" /> Report Suspicious Activity
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#0B2421]">
            If an employer asks for upfront money, posts fake wages, or behaves unsafely, open the
            job or profile and click <strong>Report</strong>. Administrators review safety reports
            and remove fraudulent listings.
          </p>
          <Link
            href="/contact"
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#DC2626] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#B91C1C]"
          >
            <PhoneCall className="h-4 w-4" /> Contact Support Team
          </Link>
        </Card>
      </div>

      <Card className="mt-6 p-7">
        <h2 className="font-display flex items-center gap-2 text-xl font-extrabold text-[#064E46]">
          <Mic className="h-5 w-5 text-[#F97316]" /> Using Voice Search &amp; Multilingual Controls
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#46635F]">
          Switch the top language selector to <strong className="text-[#064E46]">English</strong>,{' '}
          <strong className="text-[#064E46]">ಕನ್ನಡ</strong>, or{' '}
          <strong className="text-[#064E46]">हिन्दी</strong>. On the Home or Find Jobs page, tap{' '}
          <strong className="text-[#0D9488]">Speak to Search</strong> and speak your trade or town
          name (for example, &ldquo;Masonry Mysuru&rdquo; or &ldquo;ಪೇಂಟಿಂಗ್ ಬೆಂಗಳೂರು&rdquo;).
        </p>
      </Card>
    </div>
  );
}
