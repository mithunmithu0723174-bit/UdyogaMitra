import React from 'react';
import Link from 'next/link';
import { CheckCircle2, HardHat, MapPin, QrCode, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/Primitives';

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
        How UdyogaMitra Works
      </h1>
      <p className="mt-2 text-base text-slate-600">
        Designed for ease of use on mobile phones with large readable buttons, icons, and voice search.
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-[#15803D]">
            <HardHat className="h-5 w-5" /> For Workers
          </h2>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm text-slate-700">
            <li>Register free using your mobile number or email and choose your preferred language.</li>
            <li>Pick your skills (e.g., Masonry, Painting, Delivery, Agriculture) and expected daily wage.</li>
            <li>Search nearby jobs by voice, PIN code, or interactive OpenStreetMap view.</li>
            <li>Apply in one tap and track live status updates (Applied → Shortlisted → Accepted → Completed).</li>
            <li>Share your QR Worker Profile Card and confirm completed days digitally to build verified work history.</li>
          </ol>
        </Card>

        <Card className="p-6">
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-[#0F3D7A]">
            <Sparkles className="h-5 w-5" /> For Employers & Contractors
          </h2>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm text-slate-700">
            <li>Create an employer account with your business name, category, and site location.</li>
            <li>Upload GST, Udyam MSME, or Trade License documents to earn a Verified Employer Badge.</li>
            <li>Post daily-wage or short-term openings using the AI job description assistant.</li>
            <li>Review ranked applicants with AI compatibility percentages and search available local workers.</li>
            <li>Shortlist, accept, message securely, and confirm completed work days.</li>
          </ol>
        </Card>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Card className="p-5 text-sm">
          <MapPin className="h-5 w-5 text-[#0F3D7A]" />
          <p className="mt-2 font-bold">Approximate Location Privacy</p>
          <p className="mt-1 text-xs text-slate-600">
            Worker street addresses remain private; only district/area and consent-shared contact are visible.
          </p>
        </Card>
        <Card className="p-5 text-sm">
          <QrCode className="h-5 w-5 text-[#15803D]" />
          <p className="mt-2 font-bold">QR Profile Sharing</p>
          <p className="mt-1 text-xs text-slate-600">
            Show or download your QR worker card at work sites without sharing financial details.
          </p>
        </Card>
        <Card className="p-5 text-sm">
          <CheckCircle2 className="h-5 w-5 text-[#0F3D7A]" />
          <p className="mt-2 font-bold">Digital Completion Proof</p>
          <p className="mt-1 text-xs text-slate-600">
            Both worker and employer confirm completed work before reliability scores update.
          </p>
        </Card>
      </div>

      <div className="mt-8">
        <Link
          href="/register"
          className="inline-flex min-h-11 items-center rounded-xl bg-[#15803D] px-6 py-3 text-sm font-bold text-white"
        >
          Get Started Free
        </Link>
      </div>
    </div>
  );
}
