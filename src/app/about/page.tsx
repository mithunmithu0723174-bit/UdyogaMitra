import React from 'react';
import Link from 'next/link';
import { Award, Briefcase, HeartHandshake, ShieldCheck } from 'lucide-react';
import { Card } from '@/components/ui/Primitives';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
        About UdyogaMitra
      </h1>
      <p className="mt-2 text-lg font-semibold text-[#15803D]">
        Connecting Skills. Creating Opportunities.
      </p>
      <p className="mt-4 text-base leading-relaxed text-slate-700">
        UdyogaMitra is an AI-powered local employment portal built specifically for daily-wage
        workers, skilled tradespeople, contractors, farms, factories, shops, and small businesses
        across India. Our mission is to replace middlemen and confusing job boards with
        transparent daily wages, verified employers, and simple voice-enabled search in Kannada,
        English, and Hindi.
      </p>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        <Card className="p-6">
          <HeartHandshake className="h-7 w-7 text-[#0F3D7A]" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">Built for Dignity</h2>
          <p className="mt-2 text-sm text-slate-600">
            Zero registration fees for workers. Clear working hours, meal/stay transparency, and
            fair regional wage comparisons.
          </p>
        </Card>
        <Card className="p-6">
          <ShieldCheck className="h-7 w-7 text-[#15803D]" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">Privacy & Safety First</h2>
          <p className="mt-2 text-sm text-slate-600">
            Private home addresses and financial details are strictly protected. Employer badges are
            issued only after administrator document review.
          </p>
        </Card>
        <Card className="p-6">
          <Award className="h-7 w-7 text-[#0F3D7A]" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">Explainable AI</h2>
          <p className="mt-2 text-sm text-slate-600">
            Every recommendation shows why a job fits — skills, distance, wage alignment, and
            missing skills — never opaque black-box scoring.
          </p>
        </Card>
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/find-jobs"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0F3D7A] px-5 py-2.5 text-sm font-bold text-white"
        >
          <Briefcase className="h-4 w-4" /> Explore Open Jobs
        </Link>
        <Link
          href="/register"
          className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-bold text-slate-800"
        >
          Join UdyogaMitra
        </Link>
      </div>
    </div>
  );
}
