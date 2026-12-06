import React from 'react';
import Link from 'next/link';
import { ArrowRight, Briefcase, HardHat, ShieldCheck } from 'lucide-react';
import { Card } from '@/components/ui/Primitives';

export default function RegisterRoleSelectPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">
          Join UdyogaMitra Free
        </h1>
        <p className="mt-2 text-base text-slate-600">
          Select how you want to use UdyogaMitra. Simple registration in under 2 minutes.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <Card className="flex flex-col justify-between border-2 border-emerald-200 p-7 hover:border-[#15803D]">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-[#15803D]">
              <HardHat className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-2xl font-extrabold text-slate-900">
              I am Looking for Work
            </h2>
            <p className="mt-1 text-sm font-semibold text-[#15803D]">Worker Account</p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Find nearby daily-wage work in construction, masonry, farming, factories, driving,
              shops, and more with transparent pay and AI skill matching.
            </p>
          </div>
          <Link
            href="/register/worker"
            className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#15803D] px-5 py-3 text-sm font-bold text-white hover:bg-[#166534]"
          >
            Register as Worker <ArrowRight className="h-4 w-4" />
          </Link>
        </Card>

        <Card className="flex flex-col justify-between border-2 border-blue-200 p-7 hover:border-[#0F3D7A]">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-[#0F3D7A]">
              <Briefcase className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-2xl font-extrabold text-slate-900">
              I Want to Hire Workers
            </h2>
            <p className="mt-1 text-sm font-semibold text-[#0F3D7A]">Employer Account</p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Post daily-wage or contract jobs, find verified local workers by skill and expected
              wage, shortlist applicants, and manage hiring cleanly.
            </p>
          </div>
          <Link
            href="/register/employer"
            className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0F3D7A] px-5 py-3 text-sm font-bold text-white hover:bg-[#0A2D5C]"
          >
            Register as Employer <ArrowRight className="h-4 w-4" />
          </Link>
        </Card>
      </div>

      <div className="mt-8 flex items-center justify-center gap-2 text-sm text-slate-600">
        <ShieldCheck className="h-4 w-4 text-[#15803D]" />
        <span>Already have an account?</span>
        <Link href="/login" className="font-bold text-[#0F3D7A] hover:underline">
          Sign In Here
        </Link>
      </div>
    </div>
  );
}
