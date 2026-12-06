import React from 'react';
import { Card } from '@/components/ui/Primitives';

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Card className="space-y-4 p-6 sm:p-8">
        <h1 className="font-heading text-3xl font-extrabold text-[#0F2928]">Privacy Policy</h1>
        <p className="text-sm text-[#526A68]">Last updated: December 2026</p>
        <p className="text-sm leading-relaxed text-[#0F2928]">
          UdyogaMitra respects the privacy and financial safety of India&apos;s daily-wage workers
          and employers. We apply PostgreSQL Row Level Security (RLS) so unauthorized users cannot
          read your personal details.
        </p>
        <h2 className="font-heading text-lg font-bold text-[#0D4946]">
          1. Location &amp; Address Privacy
        </h2>
        <p className="text-sm text-[#526A68]">
          Exact worker street addresses are never displayed publicly. Only approximate work areas
          (district, city/village) are shown for matching and discovery until consent is provided.
        </p>
        <h2 className="font-heading text-lg font-bold text-[#0D4946]">
          2. Financial &amp; Payment Preferences
        </h2>
        <p className="text-sm text-[#526A68]">
          Optional UPI or bank preferences are isolated in a private table accessible strictly to the
          owning worker and masked before display. Employers and public visitors cannot access them.
        </p>
        <h2 className="font-heading text-lg font-bold text-[#0D4946]">3. Account Deletion</h2>
        <p className="text-sm text-[#526A68]">
          You can permanently delete your account and associated profile records anytime from the
          Settings page.
        </p>
      </Card>
    </div>
  );
}
