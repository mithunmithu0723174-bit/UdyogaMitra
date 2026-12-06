import React from 'react';
import Link from 'next/link';
import { HelpCircle, Mic, PhoneCall, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Card } from '@/components/ui/Primitives';

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="flex items-center gap-3">
        <HelpCircle className="h-8 w-8 text-[#0F3D7A]" />
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Help, Safety & Support</h1>
          <p className="text-sm text-slate-600">
            Easy step-by-step guidance and employment safety rules for every user.
          </p>
        </div>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Card className="border-emerald-200 bg-emerald-50/50 p-6">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-emerald-950">
            <ShieldCheck className="h-5 w-5 text-[#15803D]" /> Worker Safety Rules
          </h2>
          <ul className="mt-3 space-y-2.5 text-sm text-slate-800">
            <li>• Never pay money, security deposit, or commission to get a job.</li>
            <li>• Look for the green <strong>Verified Employer</strong> badge whenever possible.</li>
            <li>• Confirm daily wage, shift timings, and food/stay terms before traveling.</li>
            <li>• Never share Aadhaar OTPs, UPI PINs, or bank passwords with anyone.</li>
          </ul>
        </Card>

        <Card className="border-rose-200 bg-rose-50/50 p-6">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-rose-950">
            <ShieldAlert className="h-5 w-5 text-rose-700" /> Report Suspicious Activity
          </h2>
          <p className="mt-2 text-sm text-slate-700">
            If an employer asks for upfront money, posts fake wages, or behaves unsafely, open the
            job or profile and click <strong>Report</strong>. Administrators review safety reports
            and remove fraudulent listings.
          </p>
          <Link
            href="/contact"
            className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-rose-700 px-4 py-2 text-xs font-bold text-white"
          >
            <PhoneCall className="h-4 w-4" /> Contact Support Team
          </Link>
        </Card>
      </div>

      <Card className="mt-6 p-6">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <Mic className="h-5 w-5 text-[#0F3D7A]" /> Using Voice Search & Multilingual Controls
        </h2>
        <p className="mt-2 text-sm text-slate-700">
          Switch the top language selector to <strong>English</strong>, <strong>ಕನ್ನಡ</strong>, or{' '}
          <strong>हिन्दी</strong>. On the Home or Find Jobs page, tap <strong>Speak to Search</strong>{' '}
          and speak your trade or town name (for example, &ldquo;Masonry Mysuru&rdquo; or
          &ldquo;ಪೇಂಟಿಂಗ್ ಬೆಂಗಳೂರು&rdquo;).
        </p>
      </Card>
    </div>
  );
}
