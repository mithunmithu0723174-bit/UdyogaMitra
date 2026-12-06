import React from 'react';
import Link from 'next/link';
import { CheckCircle2, HardHat, MapPin, QrCode, Sparkles } from 'lucide-react';
import { Badge, Card } from '@/components/ui/Primitives';

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <Badge variant="green">Step-by-Step Guide</Badge>
      <h1 className="mt-3 font-display text-3xl font-extrabold text-[#10243A] sm:text-4xl">
        How UdyogaMitra Works
      </h1>
      <p className="mt-2 text-base text-[#64748B]">
        Designed for ease of use on mobile phones with clear buttons, icons, and multilingual voice search.
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-[#059669]">
            <HardHat className="h-5 w-5" /> For Workers
          </h2>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm text-[#172B3A]">
            <li>Register on UdyogaMitra free using your mobile number or email and choose your preferred language.</li>
            <li>Create your profile with practical skills (e.g., Masonry, Painting, Delivery, Agriculture) and expected daily wage.</li>
            <li>Discover nearby jobs by voice, PIN code, or interactive OpenStreetMap view.</li>
            <li>Connect with employers in one tap and track live status updates (Applied → Shortlisted → Accepted → Completed).</li>
            <li>Get hired and start working while sharing your QR Worker Profile Card and confirming completed days safely.</li>
          </ol>
        </Card>

        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-[#10243A]">
            <Sparkles className="h-5 w-5 text-[#10B981]" /> For Employers &amp; Contractors
          </h2>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm text-[#172B3A]">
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
          <MapPin className="h-5 w-5 text-[#059669]" />
          <p className="mt-2 font-bold text-[#10243A]">Approximate Location Privacy</p>
          <p className="mt-1 text-xs text-[#64748B]">
            Worker street addresses remain private; only district/area and consent-shared contact are visible.
          </p>
        </Card>
        <Card className="p-5 text-sm">
          <QrCode className="h-5 w-5 text-[#059669]" />
          <p className="mt-2 font-bold text-[#10243A]">QR Profile Sharing</p>
          <p className="mt-1 text-xs text-[#64748B]">
            Show or download your QR worker card at work sites without sharing financial details.
          </p>
        </Card>
        <Card className="p-5 text-sm">
          <CheckCircle2 className="h-5 w-5 text-[#10243A]" />
          <p className="mt-2 font-bold text-[#10243A]">Digital Completion Proof</p>
          <p className="mt-1 text-xs text-[#64748B]">
            Both worker and employer confirm completed work before reliability scores update.
          </p>
        </Card>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/register"
          className="inline-flex min-h-11 items-center rounded-xl bg-[#059669] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#047857]"
        >
          Get Started Free
        </Link>
        <Link
          href="/find-jobs"
          className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-[#10243A] transition hover:bg-[#F8FAFC]"
        >
          Browse Open Jobs
        </Link>
      </div>
    </div>
  );
}
