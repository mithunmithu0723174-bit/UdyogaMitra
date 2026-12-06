import React from 'react';
import Link from 'next/link';
import { Award, Briefcase, HeartHandshake, ShieldCheck } from 'lucide-react';
import { Badge, BrandMark, Card } from '@/components/ui/Primitives';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="flex items-center gap-3">
        <BrandMark size="lg" />
        <div>
          <Badge variant="green">Our Mission</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-[#10243A] sm:text-4xl">
            About UdyogaMitra
          </h1>
        </div>
      </div>
      <p className="mt-2 text-lg font-semibold text-[#059669]">
        Connecting Skills With Opportunities.
      </p>
      <p className="mt-4 text-base leading-relaxed text-[#64748B]">
        UdyogaMitra is an AI-powered local employment portal built specifically for daily-wage
        workers, skilled tradespeople, contractors, farms, factories, shops, and small businesses
        across India. Our mission is to replace middlemen and confusing job boards with
        transparent daily wages, verified employers, and simple voice-enabled search in Kannada,
        English, and Hindi.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        <Card className="p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
            <HeartHandshake className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-[#10243A]">Built for Dignity</h2>
          <p className="mt-2 text-sm text-[#64748B]">
            Zero registration fees for workers. Clear working hours, meal/stay transparency, and
            fair regional wage comparisons.
          </p>
        </Card>
        <Card className="p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-[#059669]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-[#10243A]">Privacy &amp; Safety First</h2>
          <p className="mt-2 text-sm text-[#64748B]">
            Private home addresses and financial details are strictly protected. Employer badges are
            issued only after administrator document review.
          </p>
        </Card>
        <Card className="p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-[#10243A]">
            <Award className="h-5 w-5 text-[#10B981]" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-[#10243A]">Explainable AI</h2>
          <p className="mt-2 text-sm text-[#64748B]">
            Every recommendation shows why a job fits — skills, distance, wage alignment, and
            missing skills — never opaque black-box scoring.
          </p>
        </Card>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/find-jobs"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#059669] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#047857]"
        >
          <Briefcase className="h-4 w-4" /> Explore Open Jobs
        </Link>
        <Link
          href="/register"
          className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-[#10243A] transition hover:bg-[#F8FAFC]"
        >
          Join UdyogaMitra
        </Link>
      </div>
    </div>
  );
}
