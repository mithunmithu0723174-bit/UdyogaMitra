import React from 'react';
import Link from 'next/link';
import { ArrowRight, Briefcase, CheckCircle2, HardHat, ShieldCheck } from 'lucide-react';
import { Badge, BrandMark, Card } from '@/components/ui/Primitives';
import { RevealSection } from '@/components/ui/MotionPrimitives';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';

export default function RegisterRoleSelectPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <RevealSection>
        <div className="bg-hero-mesh relative overflow-hidden rounded-[2rem] px-6 py-10 text-center text-white shadow-[0_24px_60px_-24px_rgba(3,31,28,0.5)]">
          <div className="bg-aurora-grid pointer-events-none absolute inset-0 opacity-30" />
          <div className="relative flex flex-col items-center">
            <BrandMark size="lg" surface="dark" />
            <Badge variant="glass" className="mt-4">
              Free • Under 2 Minutes
            </Badge>
            <h1 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-5xl">
              Join UdyogaMitra Free
            </h1>
            <p className="mt-2 max-w-xl text-sm text-emerald-100/80 sm:text-base">
              Choose how you want to use India&apos;s trusted daily-wage &amp; skilled trade employment marketplace.
            </p>
          </div>
        </div>
      </RevealSection>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <Card className="flex flex-col justify-between border-2 border-[#F97316]/30 bg-gradient-to-br from-[#FFF7ED] via-white to-white p-8 transition hover:border-[#F97316]">
          <div>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F97316] to-[#EA580C] text-white shadow-md">
              <HardHat className="h-7 w-7" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-extrabold text-[#064E46]">
              I am Looking for Work
            </h2>
            <p className="mt-1 text-sm font-extrabold text-[#EA580C]">Worker Account • Zero Fees</p>
            <ul className="mt-4 space-y-2 text-sm text-[#46635F]">
              {[
                'Find daily-wage shifts in construction, electrical, painting & more',
                'Transparent pay ranges, meal & stay perks upfront',
                'Shareable QR work card with verified completions',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
          <Link
            href="/register/worker"
            className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] px-6 py-3 text-sm font-extrabold text-white shadow-md transition hover:-translate-y-0.5 hover:brightness-105"
          >
            Register as Worker <ArrowRight className="h-4 w-4" />
          </Link>
        </Card>

        <Card className="flex flex-col justify-between border-2 border-[#0D9488]/25 bg-gradient-to-br from-[#ECFDF5] via-white to-white p-8 transition hover:border-[#064E46]">
          <div>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#064E46] to-[#0D9488] text-white shadow-md">
              <Briefcase className="h-7 w-7 text-[#FDBA74]" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-extrabold text-[#064E46]">
              I Want to Hire Workers
            </h2>
            <p className="mt-1 text-sm font-extrabold text-[#0D9488]">
              Employer Account • Verified Hiring
            </p>
            <ul className="mt-4 space-y-2 text-sm text-[#46635F]">
              {[
                'Post daily-wage or contract jobs with Google Maps pins',
                'Search verified local workers by skill & expected wage',
                'Earn the Verified Employer badge with GST/ID review',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
          <Link
            href="/register/employer"
            className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#064E46] to-[#0F766E] px-6 py-3 text-sm font-extrabold text-white shadow-md transition hover:-translate-y-0.5 hover:brightness-105"
          >
            Register as Employer <ArrowRight className="h-4 w-4 text-[#FDBA74]" />
          </Link>
        </Card>
      </div>

      <div className="mx-auto mt-6 max-w-md">
        <GoogleSignInButton redirectPath="/" label="Quick Continue with Google" />
      </div>

      <div className="mt-8 flex items-center justify-center gap-2 text-sm text-[#46635F]">
        <ShieldCheck className="h-4 w-4 text-[#059669]" />
        <span>Already have an account?</span>
        <Link href="/login" className="font-extrabold text-[#064E46] hover:text-[#0D9488] hover:underline">
          Sign In Here
        </Link>
      </div>
    </div>
  );
}
