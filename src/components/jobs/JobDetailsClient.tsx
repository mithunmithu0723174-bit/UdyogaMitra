'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Building2,
  CheckCircle2,
  Clock,
  Flag,
  Home,
  IndianRupee,
  MapPin,
  MessageSquare,
  Phone,
  Users,
  Utensils,
} from 'lucide-react';
import { AccentButton, Badge, Card, PrimaryButton, SecondaryButton } from '@/components/ui/Primitives';
import { JobMap } from '@/components/maps/JobMap';
import { compareWageWithMarket } from '@/lib/utils/completion';
import type { Job } from '@/types/domain';

export function JobDetailsClient({
  job,
  authenticated,
  userRole,
}: {
  job: Job;
  authenticated: boolean;
  userRole: string | null;
}) {
  const [coverNote, setCoverNote] = useState('');
  const [proposedWage, setProposedWage] = useState(String(job.daily_wage_min));
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('fake_wage');
  const [reportDesc, setReportDesc] = useState('');

  const wageBench = compareWageWithMarket(
    job.daily_wage_min,
    job.daily_wage_max,
    job.category_slug
  );

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (job.is_demo) {
      setFeedback(
        'This is a clearly labelled sample preview listing. Connect Supabase and sign in to apply for live employer jobs.'
      );
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: job.id,
          coverNote,
          proposedDailyWage: proposedWage ? Number(proposedWage) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback(data.error || 'Could not submit application.');
      } else {
        setFeedback(
          `Application submitted! Match score recorded: ${data.evaluation?.compatibilityScore ?? '--'}%. Track status in Application Tracking.`
        );
      }
    } catch {
      setFeedback('Network error submitting application.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSave = async () => {
    if (job.is_demo) {
      setFeedback('Sample preview jobs cannot be saved to live database.');
      return;
    }
    const res = await fetch('/api/saved-jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId: job.id }),
    });
    const data = await res.json();
    setFeedback(res.ok ? 'Job saved to your Saved Jobs list!' : data.error || 'Sign in as a Worker to save jobs.');
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (job.is_demo) {
      setFeedback('Sample preview listings are internal demonstration entries.');
      setReportOpen(false);
      return;
    }
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetType: 'job',
        targetId: job.id,
        reason: reportReason,
        description: reportDesc,
      }),
    });
    const data = await res.json();
    setFeedback(res.ok ? 'Report submitted to administrators for review.' : data.error || 'Report failed.');
    if (res.ok) setReportOpen(false);
  };

  const handleStartChat = async () => {
    if (job.is_demo || !job.employer?.id) {
      setFeedback('Messaging is active for live employer jobs once signed in.');
      return;
    }
    const res = await fetch('/api/conversations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId: job.id, employerId: job.employer.id }),
    });
    if (res.ok) {
      setFeedback('Conversation started! Open your Worker Dashboard → Messages tab to chat securely.');
    } else {
      const data = await res.json();
      setFeedback(data.error || 'Sign in as a Worker to message this employer.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link
        href="/find-jobs"
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#10243A] hover:text-[#059669] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Find Jobs
      </Link>

      <div className="mt-5 grid gap-8 lg:grid-cols-12">
        {/* Main Job Details */}
        <div className="space-y-6 lg:col-span-8">
          <Card className="p-6">
            <div className="flex flex-wrap items-center gap-2">
              {job.is_emergency && <Badge variant="red">Urgent / Today</Badge>}
              {job.employer?.verification_badge ? (
                <Badge variant="green">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Verified Employer
                </Badge>
              ) : (
                <Badge variant="neutral">Verification Pending</Badge>
              )}
              {job.is_demo && <Badge variant="amber">Sample Preview Listing</Badge>}
            </div>

            <h1 className="mt-4 font-display text-2xl font-extrabold text-[#10243A] sm:text-3xl">
              {job.title}
            </h1>
            <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-[#64748B]">
              <Building2 className="h-4 w-4 text-[#059669]" />
              {job.employer?.business_name ?? 'Local Employer'} • {job.employer?.business_location}
            </p>

            {/* Wage Banner */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#059669]">Offered Daily Wage</p>
                <p className="mt-0.5 flex items-center gap-1 text-2xl font-extrabold tabular-nums text-[#10243A]">
                  <IndianRupee className="h-5 w-5 text-[#059669]" />
                  ₹{job.daily_wage_min} – ₹{job.daily_wage_max} / day
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold text-[#059669]">
                  Local Category Benchmark: ₹{wageBench.benchmark}/day
                </p>
                <Badge variant={wageBench.status === 'below_market' ? 'amber' : 'green'} className="mt-1">
                  {wageBench.status === 'above_market'
                    ? 'Above Average Pay'
                    : wageBench.status === 'fair'
                    ? 'Fair Market Rate'
                    : 'Below Category Average'}
                </Badge>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200/70 bg-[#F8FAFC] p-3.5 text-sm">
                <p className="text-xs font-bold text-[#64748B]">Work Location</p>
                <p className="mt-1 flex items-center gap-1.5 font-semibold text-[#172B3A]">
                  <MapPin className="h-4 w-4 text-[#059669]" />
                  {job.work_location} ({job.district}) {job.pin_code ? `• ${job.pin_code}` : ''}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/70 bg-[#F8FAFC] p-3.5 text-sm">
                <p className="text-xs font-bold text-[#64748B]">Timing &amp; Duration</p>
                <p className="mt-1 flex items-center gap-1.5 font-semibold text-[#172B3A]">
                  <Clock className="h-4 w-4 text-[#10243A]" />
                  {job.working_hours} • {job.duration_text}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/70 bg-[#F8FAFC] p-3.5 text-sm">
                <p className="text-xs font-bold text-[#64748B]">Openings</p>
                <p className="mt-1 flex items-center gap-1.5 font-semibold text-[#172B3A]">
                  <Users className="h-4 w-4 text-[#10243A]" />
                  {job.workers_needed - job.workers_filled} of {job.workers_needed} workers needed
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/70 bg-[#F8FAFC] p-3.5 text-sm">
                <p className="text-xs font-bold text-[#64748B]">Contact (Privacy Protected)</p>
                <p className="mt-1 flex items-center gap-1.5 font-semibold text-[#172B3A]">
                  <Phone className="h-4 w-4 text-[#059669]" />
                  {authenticated
                    ? job.contact_phone || job.contact_phone_masked || 'Use Secure Chat'
                    : `${job.contact_phone_masked ?? 'Sign in to view'}`}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <h2 className="text-base font-bold text-slate-900">Job Description</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {job.description}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {job.required_skills.map((sk) => (
                <Badge key={sk} variant="blue">{sk}</Badge>
              ))}
              {job.food_provided && (
                <Badge variant="amber">
                  <Utensils className="h-3.5 w-3.5" /> Food Provided
                </Badge>
              )}
              {job.accommodation_provided && (
                <Badge variant="green">
                  <Home className="h-3.5 w-3.5" /> Accommodation Provided
                </Badge>
              )}
            </div>
          </Card>

          <JobMap
            jobs={[job]}
            centerLat={job.latitude ?? 12.9716}
            centerLng={job.longitude ?? 77.5946}
            heightClass="h-[320px]"
          />
        </div>

        {/* Apply & Actions Sidebar */}
        <div className="space-y-4 lg:col-span-4">
          <Card className="p-6">
            <h2 className="text-lg font-extrabold text-slate-900">Apply for This Job</h2>
            {!authenticated ? (
              <div className="mt-3 space-y-3">
                <p className="text-sm text-slate-600">
                  Sign in or register as a Worker to submit your application and track status in real time.
                </p>
                <Link
                  href={`/login?next=/jobs/${job.id}`}
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#10243A] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#0B1B2C]"
                >
                  Sign In to Apply
                </Link>
                <Link
                  href="/register/worker"
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[#059669] px-4 py-2.5 text-sm font-bold text-[#059669] transition hover:bg-emerald-50"
                >
                  New Worker? Register Free
                </Link>
              </div>
            ) : userRole === 'employer' ? (
              <p className="mt-3 text-sm text-slate-600">
                You are signed in with an Employer account. Switch to a Worker account to apply for jobs.
              </p>
            ) : (
              <form onSubmit={handleApply} className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Expected Daily Wage (₹)
                  </label>
                  <input
                    type="number"
                    value={proposedWage}
                    onChange={(e) => setProposedWage(e.target.value)}
                    className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Short Note / Experience (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                    placeholder="e.g., 4 years experience in plastering and tile work..."
                    className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm"
                  />
                </div>
                <AccentButton type="submit" disabled={submitting} className="w-full">
                  {submitting ? 'Submitting...' : 'Submit Job Application'}
                </AccentButton>
              </form>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4">
              <SecondaryButton type="button" onClick={handleSave}>
                <Bookmark className="h-4 w-4" /> Save Job
              </SecondaryButton>
              <SecondaryButton type="button" onClick={handleStartChat}>
                <MessageSquare className="h-4 w-4" /> Message
              </SecondaryButton>
            </div>

            <button
              type="button"
              onClick={() => setReportOpen((prev) => !prev)}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
            >
              <Flag className="h-3.5 w-3.5" /> Report Suspicious Job
            </button>

            {feedback && (
              <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs font-semibold text-[#10243A]">
                {feedback}
              </div>
            )}

            {reportOpen && (
              <form onSubmit={handleReport} className="mt-3 space-y-2 rounded-xl border border-red-200 bg-red-50/70 p-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#EF4444]">
                  <AlertTriangle className="h-4 w-4" /> Report Listing
                </p>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="min-h-10 w-full rounded-lg border border-red-200 bg-white px-2 text-xs"
                >
                  <option value="fraud_or_scam">Fraud / Asking Upfront Money</option>
                  <option value="fake_wage">Misleading Wage</option>
                  <option value="unsafe_workplace">Unsafe Workplace</option>
                  <option value="impersonation">Fake Employer</option>
                </select>
                <textarea
                  required
                  rows={2}
                  value={reportDesc}
                  onChange={(e) => setReportDesc(e.target.value)}
                  placeholder="Describe why this looks suspicious..."
                  className="w-full rounded-lg border border-red-200 bg-white p-2 text-xs"
                />
                <PrimaryButton type="submit" className="w-full bg-[#EF4444] hover:bg-red-600">
                  Submit Report
                </PrimaryButton>
              </form>
            )}
          </Card>

          <Card className="border-amber-200 bg-amber-50/60 p-4 text-xs leading-relaxed text-amber-950">
            <strong>Safety Tip:</strong> Never pay registration fees or share OTP/bank PIN with any employer.
          </Card>
        </div>
      </div>
    </div>
  );
}
