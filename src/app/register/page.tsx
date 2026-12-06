import React from 'react';
import Link from 'next/link';
import { ArrowRight, Briefcase, HardHat, ShieldCheck } from 'lucide-react';
import { BrandMark, Card } from '@/components/ui/Primitives';

export default function RegisterRoleSelectPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <div className="text-center">
        <div className="mb-4 flex justify-center">
          <BrandMark size="lg" />
        </div>
        <h1 className="font-display text-3xl font-extrabold text-[#10243A] sm:text-4xl">
          Join UdyogaMitra Free
        </h1>
        <p className="mt-2 text-base text-[#64748B]">
          Select how you want to use UdyogaMitra. Simple registration in under 2 minutes.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <Card className="flex flex-col justify-between border-2 border-emerald-200 p-7 hover:border-[#059669]">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-[#059669]">
              <HardHat className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-2xl font-extrabold text-[#10243A]">
              I am Looking for Work
            </h2>
            <p className="mt-1 text-sm font-semibold text-[#059669]">Worker Account</p>
            <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
              Find nearby daily-wage work in construction, masonry, farming, factories, driving,
              shops, and more with transparent pay and AI skill matching.
            </p>
          </div>
          <Link
            href="/register/worker"
            className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#059669] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#047857]"
          >
            Register as Worker <ArrowRight className="h-4 w-4" />
          </Link>
        </Card>

        <Card className="flex flex-col justify-between border-2 border-slate-200 p-7 hover:border-[#10243A]">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-[#10243A]">
              <Briefcase className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-2xl font-extrabold text-[#10243A]">
              I Want to Hire Workers
            </h2>
            <p className="mt-1 text-sm font-semibold text-[#10243A]">Employer Account</p>
            <p className="mt-3 text-sm leading-relaxed text-[#64748B]">
              Post daily-wage or contract jobs, find verified local workers by skill and expected
              wage, shortlist applicants, and manage hiring cleanly.
            </p>
          </div>
          <Link
            href="/register/employer"
            className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#10243A] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0B1B2C]"
          >
            Register as Employer <ArrowRight className="h-4 w-4 text-[#10B981]" />
          </Link>
        </Card>
      </div>

      <div className="mt-8 flex items-center justify-center gap-2 text-sm text-[#64748B]">
        <ShieldCheck className="h-4 w-4 text-[#059669]" />
        <span>Already have an account?</span>
        <Link href="/login" className="font-bold text-[#10243A] hover:text-[#059669] hover:underline">
          Sign In Here
        </Link>
      </div>
    </div>
  );
}
