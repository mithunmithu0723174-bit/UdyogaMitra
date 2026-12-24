import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, HardHat, MapPin, QrCode, Sparkles } from 'lucide-react';
import { Badge, Card } from '@/components/ui/Primitives';
import { RevealSection } from '@/components/ui/MotionPrimitives';

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <RevealSection>
        <div className="bg-hero-mesh relative overflow-hidden rounded-[2rem] p-8 text-white shadow-[0_24px_60px_-24px_rgba(3,31,28,0.55)] sm:p-12">
          <div className="bg-aurora-grid pointer-events-none absolute inset-0 opacity-35" />
          <div className="relative grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Badge variant="glass">Step-by-Step Guide</Badge>
              <h1 className="mt-4 font-display text-3xl font-extrabold text-white sm:text-5xl">
                How UdyogaMitra Works
              </h1>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-emerald-100/80">
                Designed for effortless use on mobile phones with clear actions, icons, Google Maps pins, and multilingual voice search in English, Kannada &amp; Hindi.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/register"
                  className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] px-6 py-3 text-sm font-extrabold text-white shadow-md transition hover:-translate-y-0.5 hover:brightness-105"
                >
                  Get Started Free <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/find-jobs"
                  className="inline-flex min-h-11 items-center rounded-2xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white hover:text-[#064E46]"
                >
                  Browse Open Jobs
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-3xl border border-white/20 bg-white/10 p-2 backdrop-blur-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/hero-slide-2.jpg"
                  alt="Indian construction team verifying site alignment"
                  className="aspect-[4/3] w-full rounded-2xl object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </RevealSection>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <Card className="border-[#F97316]/25 bg-gradient-to-br from-[#FFF7ED] via-white to-white p-7">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F97316] to-[#EA580C] text-white shadow-md">
              <HardHat className="h-6 w-6" />
            </span>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#EA580C]">
                Job Seekers
              </p>
              <h2 className="font-display text-2xl font-extrabold text-[#064E46]">For Workers</h2>
            </div>
          </div>
          <ol className="mt-6 space-y-3.5 text-sm text-[#0B2421]">
            {[
              'Register free using your +91 mobile number or email and select EN / ಕನ್ನಡ / हिन्दी.',
              'Build your profile with practical skills (Masonry, Electrical, Painting, Delivery) and expected daily pay.',
              'Discover nearby shifts by voice, PIN code, or interactive Google Maps & OpenStreetMap pins.',
              'Apply in one tap and track live status (Applied → Shortlisted → Accepted → Completed).',
              'Show your QR Worker Profile Card at sites and confirm completed workdays securely.',
            ].map((step, i) => (
              <li key={step} className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F97316]/15 text-xs font-extrabold text-[#EA580C]">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </Card>

        <Card className="border-[#0D9488]/25 bg-gradient-to-br from-[#ECFDF5] via-white to-white p-7">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#064E46] to-[#0D9488] text-white shadow-md">
              <Sparkles className="h-6 w-6 text-[#FDBA74]" />
            </span>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0D9488]">
                Businesses
              </p>
              <h2 className="font-display text-2xl font-extrabold text-[#064E46]">
                For Employers &amp; Contractors
              </h2>
            </div>
          </div>
          <ol className="mt-6 space-y-3.5 text-sm text-[#0B2421]">
            {[
              'Create an employer account with your business name, category, and site location.',
              'Upload GST, Udyam MSME, or Trade License documents to earn a Verified Employer badge.',
              'Post daily-wage or contract shifts with AI description help and exact map pin placement.',
              'Review ranked applicants with AI compatibility scores and search verified local workers.',
              'Shortlist, accept, message safely, and confirm completed payouts.',
            ].map((step, i) => (
              <li key={step} className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0D9488]/15 text-xs font-extrabold text-[#064E46]">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-3">
        {[
          {
            title: 'Approximate Location Privacy',
            desc: 'Worker street addresses remain private; only district/area and consent-shared contact are visible.',
            icon: MapPin,
            tone: 'bg-[#ECFDF5] text-[#059669]',
          },
          {
            title: 'QR Profile Sharing',
            desc: 'Show or download your QR worker card at work sites without sharing financial details.',
            icon: QrCode,
            tone: 'bg-[#FFF7ED] text-[#EA580C]',
          },
          {
            title: 'Digital Completion Proof',
            desc: 'Both worker and employer confirm completed work before reliability scores update.',
            icon: CheckCircle2,
            tone: 'bg-[#E6F7F5] text-[#064E46]',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} className="p-6">
              <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${item.tone}`}>
                <Icon className="h-5 w-5" />
              </span>
              <p className="mt-4 font-display text-base font-extrabold text-[#064E46]">
                {item.title}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#46635F]">{item.desc}</p>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
