import React from 'react';
import Link from 'next/link';
import { Award, Briefcase, HeartHandshake, ShieldCheck } from 'lucide-react';
import { Badge, BrandMark, Card } from '@/components/ui/Primitives';
import { RevealSection } from '@/components/ui/MotionPrimitives';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <RevealSection>
        <div className="flex items-center gap-3">
          <BrandMark size="lg" />
          <div>
            <Badge variant="teal">Our Mission</Badge>
            <h1 className="mt-2 font-heading text-3xl font-extrabold text-[#0F2928] sm:text-4xl">
              About UdyogaMitra
            </h1>
          </div>
        </div>
        <p className="mt-3 text-lg font-semibold text-[#138985]">
          Connecting Skills With Opportunities.
        </p>
        <p className="mt-4 text-base leading-relaxed text-[#526A68]">
          UdyogaMitra is an AI-powered local employment portal built specifically for daily-wage
          workers, skilled tradespeople, contractors, farms, factories, shops, and small businesses
          across India. Our mission is to replace middlemen and confusing job boards with
          transparent daily wages, verified employers, and simple voice-enabled search in Kannada,
          English, and Hindi.
        </p>
      </RevealSection>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        <Card className="p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#E47B00]/12 text-[#E47B00]">
            <HeartHandshake className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-heading text-lg font-bold text-[#0F2928]">Built for Dignity</h2>
          <p className="mt-2 text-sm text-[#526A68]">
            Zero registration fees for workers. Clear working hours, meal/stay transparency, and
            fair regional wage comparisons.
          </p>
        </Card>
        <Card className="p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#138985]/12 text-[#138985]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-heading text-lg font-bold text-[#0F2928]">
            Privacy &amp; Safety First
          </h2>
          <p className="mt-2 text-sm text-[#526A68]">
            Private home addresses and financial details are strictly protected. Employer badges are
            issued only after administrator document review.
          </p>
        </Card>
        <Card className="p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0D4946]/10 text-[#0D4946]">
            <Award className="h-5 w-5 text-[#138985]" />
          </div>
          <h2 className="mt-4 font-heading text-lg font-bold text-[#0F2928]">Explainable AI</h2>
          <p className="mt-2 text-sm text-[#526A68]">
            Every recommendation shows why a job fits — skills, distance, wage alignment, and
            missing skills — never opaque black-box scoring.
          </p>
        </Card>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/find-jobs"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0D4946] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#093533]"
        >
          <Briefcase className="h-4 w-4 text-[#E47B00]" /> Explore Open Jobs
        </Link>
        <Link
          href="/register"
          className="inline-flex min-h-11 items-center rounded-xl border border-[#E5DFD1] bg-white px-5 py-2.5 text-sm font-bold text-[#0D4946] transition hover:border-[#138985] hover:bg-[#FAF7F0]"
        >
          Join UdyogaMitra
        </Link>
      </div>
    </div>
  );
}
