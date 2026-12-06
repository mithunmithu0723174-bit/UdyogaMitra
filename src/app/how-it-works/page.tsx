import React from 'react';
import Link from 'next/link';
import { CheckCircle2, HardHat, MapPin, QrCode, Sparkles } from 'lucide-react';
import { Badge, Card } from '@/components/ui/Primitives';
import { RevealSection } from '@/components/ui/MotionPrimitives';

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <RevealSection>
        <Badge variant="teal">Step-by-Step Guide</Badge>
        <h1 className="mt-3 font-heading text-3xl font-extrabold text-[#0F2928] sm:text-4xl">
          How UdyogaMitra Works
        </h1>
        <p className="mt-2 text-base text-[#526A68]">
          Designed for ease of use on mobile phones with clear buttons, icons, and multilingual voice search.
        </p>
      </RevealSection>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-heading flex items-center gap-2 text-xl font-extrabold text-[#E47B00]">
            <HardHat className="h-5 w-5" /> For Workers
          </h2>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm text-[#0F2928]">
            <li>Register on UdyogaMitra free using your mobile number or email and choose your preferred language.</li>
            <li>Create your profile with practical skills (e.g., Masonry, Painting, Delivery, Agriculture) and expected daily wage.</li>
            <li>Discover nearby jobs by voice, PIN code, or interactive Google Maps &amp; OpenStreetMap view.</li>
            <li>Connect with employers in one tap and track live status updates (Applied → Shortlisted → Accepted → Completed).</li>
            <li>Get hired and start working while sharing your QR Worker Profile Card and confirming completed days safely.</li>
          </ol>
        </Card>

        <Card className="p-6">
          <h2 className="font-heading flex items-center gap-2 text-xl font-extrabold text-[#0D4946]">
            <Sparkles className="h-5 w-5 text-[#138985]" /> For Employers &amp; Contractors
          </h2>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm text-[#0F2928]">
            <li>Create an employer account with your business name, category, and site location.</li>
            <li>Upload GST, Udyam MSME, or Trade License documents to earn a Verified Employer Badge.</li>
            <li>Post daily-wage or short-term openings using the AI job description assistant and interactive map pin picker.</li>
            <li>Review ranked applicants with AI compatibility percentages and search available local workers.</li>
            <li>Shortlist, accept, message securely, and confirm completed work days.</li>
          </ol>
        </Card>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Card className="p-5 text-sm">
          <MapPin className="h-5 w-5 text-[#138985]" />
          <p className="mt-2 font-bold text-[#0F2928]">Approximate Location Privacy</p>
          <p className="mt-1 text-xs text-[#526A68]">
            Worker street addresses remain private; only district/area and consent-shared contact are visible.
          </p>
        </Card>
        <Card className="p-5 text-sm">
          <QrCode className="h-5 w-5 text-[#E47B00]" />
          <p className="mt-2 font-bold text-[#0F2928]">QR Profile Sharing</p>
          <p className="mt-1 text-xs text-[#526A68]">
            Show or download your QR worker card at work sites without sharing financial details.
          </p>
        </Card>
        <Card className="p-5 text-sm">
          <CheckCircle2 className="h-5 w-5 text-[#0D4946]" />
          <p className="mt-2 font-bold text-[#0F2928]">Digital Completion Proof</p>
          <p className="mt-1 text-xs text-[#526A68]">
            Both worker and employer confirm completed work before reliability scores update.
          </p>
        </Card>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/register"
          className="inline-flex min-h-11 items-center rounded-xl bg-[#E47B00] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#C96A00]"
        >
          Get Started Free
        </Link>
        <Link
          href="/find-jobs"
          className="inline-flex min-h-11 items-center rounded-xl border border-[#E5DFD1] bg-white px-6 py-3 text-sm font-bold text-[#0D4946] transition hover:border-[#138985] hover:bg-[#FAF7F0]"
        >
          Browse Open Jobs
        </Link>
      </div>
    </div>
  );
}
