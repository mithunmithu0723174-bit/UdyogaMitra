import React from 'react';
import { Card } from '@/components/ui/Primitives';

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Card className="space-y-4 p-6 sm:p-8">
        <h1 className="font-heading text-3xl font-extrabold text-[#0F2928]">
          Terms &amp; Conditions
        </h1>
        <p className="text-sm text-[#526A68]">Last updated: December 2026</p>
        <h2 className="font-heading text-lg font-bold text-[#0D4946]">
          1. Legal Work Eligibility
        </h2>
        <p className="text-sm text-[#526A68]">
          Workers registering on UdyogaMitra must be 18 years of age or older, complying with Indian
          labour standards and child-labour prohibitions.
        </p>
        <h2 className="font-heading text-lg font-bold text-[#0D4946]">
          2. Honest Wages &amp; Zero Worker Fees
        </h2>
        <p className="text-sm text-[#526A68]">
          Employers must state accurate daily-wage ranges, hours, and site locations. Charging
          workers placement fees or posting fraudulent listings results in immediate suspension.
        </p>
        <h2 className="font-heading text-lg font-bold text-[#0D4946]">
          3. Employer Verification
        </h2>
        <p className="text-sm text-[#526A68]">
          Verified Employer Badges reflect administrator review of submitted business registration
          documents and are never granted automatically.
        </p>
      </Card>
    </div>
  );
}
