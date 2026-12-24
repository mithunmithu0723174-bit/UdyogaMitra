import React from 'react';
import Link from 'next/link';
import { ArrowRight, Award, Briefcase, HeartHandshake, ShieldCheck } from 'lucide-react';
import { Badge, BrandMark, Card } from '@/components/ui/Primitives';
import { RevealSection } from '@/components/ui/MotionPrimitives';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <RevealSection>
        <div className="bg-hero-mesh relative overflow-hidden rounded-[2rem] p-8 text-white shadow-[0_24px_60px_-24px_rgba(3,31,28,0.55)] sm:p-12">
          <div className="bg-aurora-grid pointer-events-none absolute inset-0 opacity-35" />
          <div className="relative grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mb-4 flex items-center gap-3">
                <BrandMark size="lg" surface="dark" />
                <Badge variant="glass">Our Mission</Badge>
              </div>
              <h1 className="font-display text-3xl font-extrabold text-white sm:text-5xl">
                About UdyogaMitra
              </h1>
              <p className="mt-2 text-lg font-bold text-[#FDBA74]">
                Connecting Skills With Opportunities.
              </p>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-emerald-100/80">
                UdyogaMitra is an AI-powered local employment marketplace built for daily-wage workers,
                skilled tradespeople, contractors, farms, factories, shops, and small businesses across India.
                We replace middlemen with transparent daily wages, verified employers, and simple voice-enabled
                search in Kannada, English, and Hindi.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/find-jobs"
                  className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] px-6 py-3 text-sm font-extrabold text-white shadow-md transition hover:-translate-y-0.5 hover:brightness-105"
                >
                  <Briefcase className="h-4 w-4" /> Explore Open Jobs
                </Link>
                <Link
                  href="/register"
                  className="inline-flex min-h-11 items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white hover:text-[#064E46]"
                >
                  Join UdyogaMitra <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-3xl border border-white/20 bg-white/10 p-2 backdrop-blur-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/hero-workforce.jpg"
                  alt="UdyogaMitra workforce across construction, electrical, and carpentry trades"
                  className="aspect-[4/3] w-full rounded-2xl object-cover object-top"
                />
              </div>
            </div>
          </div>
        </div>
      </RevealSection>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {[
          {
            title: 'Built for Dignity',
            desc: 'Zero registration fees for workers. Clear working hours, meal/stay transparency, and fair regional wage comparisons.',
            icon: HeartHandshake,
            tone: 'bg-[#FFF7ED] text-[#EA580C]',
          },
          {
            title: 'Privacy & Safety First',
            desc: 'Private home addresses and financial details are strictly protected by RLS. Employer badges require admin document review.',
            icon: ShieldCheck,
            tone: 'bg-[#ECFDF5] text-[#059669]',
          },
          {
            title: 'Explainable AI',
            desc: 'Every recommendation clearly explains why a shift fits — skills, distance, wage alignment, and missing skills.',
            icon: Award,
            tone: 'bg-[#E6F7F5] text-[#064E46]',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.title} className="p-7">
              <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${item.tone}`}>
                <Icon className="h-6 w-6" />
              </span>
              <h2 className="mt-5 font-display text-xl font-extrabold text-[#064E46]">
                {item.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#46635F]">{item.desc}</p>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
