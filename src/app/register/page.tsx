import React from 'react';
import Link from 'next/link';
import { ArrowRight, Briefcase, HardHat, ShieldCheck } from 'lucide-react';
import { BrandMark, Card } from '@/components/ui/Primitives';
import { RevealSection } from '@/components/ui/MotionPrimitives';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';

export default function RegisterRoleSelectPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <RevealSection className="text-center">
        <div className="mb-4 flex justify-center">
          <BrandMark size="lg" />
        </div>
        <h1 className="font-heading text-3xl font-extrabold text-[#0F2928] sm:text-4xl">
          Join UdyogaMitra Free
        </h1>
        <p className="mt-2 text-base text-[#526A68]">
          Select how you want to use UdyogaMitra. Simple registration in under 2 minutes.
        </p>
      </RevealSection>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <Card className="flex flex-col justify-between border-2 border-[#E47B00]/30 p-7 transition hover:border-[#E47B00]">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E47B00]/12 text-[#E47B00]">
              <HardHat className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-heading text-2xl font-extrabold text-[#0F2928]">
              I am Looking for Work
            </h2>
            <p className="mt-1 text-sm font-semibold text-[#E47B00]">Worker Account</p>
            <p className="mt-3 text-sm leading-relaxed text-[#526A68]">
              Find nearby daily-wage work in construction, masonry, farming, factories, driving,
              shops, and more with transparent pay and AI skill matching.
            </p>
          </div>
          <Link
            href="/register/worker"
            className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#E47B00] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#C96A00]"
          >
            Register as Worker <ArrowRight className="h-4 w-4" />
          </Link>
        </Card>

        <Card className="flex flex-col justify-between border-2 border-[#0D4946]/25 p-7 transition hover:border-[#0D4946]">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0D4946]/10 text-[#0D4946]">
              <Briefcase className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-heading text-2xl font-extrabold text-[#0F2928]">
              I Want to Hire Workers
            </h2>
            <p className="mt-1 text-sm font-semibold text-[#138985]">Employer Account</p>
            <p className="mt-3 text-sm leading-relaxed text-[#526A68]">
              Post daily-wage or contract jobs, find verified local workers by skill and expected
              wage, shortlist applicants, and manage hiring cleanly.
            </p>
          </div>
          <Link
            href="/register/employer"
            className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D4946] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#093533]"
          >
            Register as Employer <ArrowRight className="h-4 w-4 text-[#E47B00]" />
          </Link>
        </Card>
      </div>

      <div className="mx-auto mt-6 max-w-md">
        <GoogleSignInButton redirectPath="/" label="Quick Continue with Google" />
      </div>

      <div className="mt-8 flex items-center justify-center gap-2 text-sm text-[#526A68]">
        <ShieldCheck className="h-4 w-4 text-[#138985]" />
        <span>Already have an account?</span>
        <Link href="/login" className="font-bold text-[#0D4946] hover:text-[#138985] hover:underline">
          Sign In Here
        </Link>
      </div>
    </div>
  );
}
