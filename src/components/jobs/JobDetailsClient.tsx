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
  Navigation,
  Phone,
  Users,
  Utensils,
} from 'lucide-react';
import { AccentButton, Badge, Card, PrimaryButton, SecondaryButton } from '@/components/ui/Primitives';
import { buildGoogleMapsDirectionsUrl, JobMap } from '@/components/maps/JobMap';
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
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#0D4946] hover:text-[#138985] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Find Jobs
      </Link>

      <div className="mt-5 grid gap-8 lg:grid-cols-12">
        {/* Main Job Details */}
        <div className="space-y-6 lg:col-span-8">
          <Card className="p-6">
            <div className="flex flex-wrap items-center gap-2">
              {job.is_emergency && <Badge variant="saffron">Urgent / Today</Badge>}
              {job.employer?.verification_badge ? (
                <Badge variant="teal">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#138985]" /> Verified Employer
                </Badge>
              ) : (
                <Badge variant="neutral">Verification Pending</Badge>
              )}
              {job.is_demo && <Badge variant="amber">Sample Preview Listing</Badge>}
            </div>

            <h1 className="mt-4 font-display text-2xl font-extrabold text-[#0D4946] sm:text-3xl">
              {job.title}
            </h1>
            <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-[#526A68]">
              <Building2 className="h-4 w-4 text-[#138985]" />
              {job.employer?.business_name ?? 'Local Employer'} • {job.employer?.business_location}
            </p>

            {/* Wage Banner */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#10B981]/25 bg-gradient-to-r from-[#ECFDF5] via-[#F2FBF8] to-[#FFF7ED] p-5">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#059669]">Offered Daily Wage</p>
                <p className="mt-1 flex items-center gap-1 font-display text-2xl font-extrabold tabular-nums text-[#064E46]">
                  <IndianRupee className="h-5 w-5 text-[#F97316]" />
                  ₹{job.daily_wage_min} – ₹{job.daily_wage_max} / day
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold text-[#0D4946]">
                  Local Category Benchmark: ₹{wageBench.benchmark}/day
                </p>
                <Badge variant={wageBench.status === 'below_market' ? 'amber' : 'teal'} className="mt-1">
                  {wageBench.status === 'above_market'
                    ? 'Above Average Pay'
                    : wageBench.status === 'fair'
                    ? 'Fair Market Rate'
                    : 'Below Category Average'}
                </Badge>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-3.5 text-sm">
                <p className="text-xs font-bold text-[#526A68]">Work Location</p>
                <p className="mt-1 flex items-center gap-1.5 font-semibold text-[#0F2928]">
                  <MapPin className="h-4 w-4 text-[#138985]" />
                  {job.work_location} ({job.district}) {job.pin_code ? `• ${job.pin_code}` : ''}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-3.5 text-sm">
                <p className="text-xs font-bold text-[#526A68]">Timing &amp; Duration</p>
                <p className="mt-1 flex items-center gap-1.5 font-semibold text-[#0F2928]">
                  <Clock className="h-4 w-4 text-[#0D4946]" />
                  {job.working_hours} • {job.duration_text}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-3.5 text-sm">
                <p className="text-xs font-bold text-[#526A68]">Openings</p>
                <p className="mt-1 flex items-center gap-1.5 font-semibold text-[#0F2928]">
                  <Users className="h-4 w-4 text-[#0D4946]" />
                  {job.workers_needed - job.workers_filled} of {job.workers_needed} workers needed
                </p>
              </div>
              <div className="rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-3.5 text-sm">
                <p className="text-xs font-bold text-[#526A68]">Contact (Privacy Protected)</p>
                <p className="mt-1 flex items-center gap-1.5 font-semibold text-[#0F2928]">
                  <Phone className="h-4 w-4 text-[#138985]" />
                  {authenticated
                    ? job.contact_phone || job.contact_phone_masked || 'Use Secure Chat'
                    : `${job.contact_phone_masked ?? 'Sign in to view'}`}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <h2 className="font-display text-base font-bold text-[#0D4946]">Job Description</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#526A68]">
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
                <Badge variant="teal">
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
            <h2 className="font-display text-lg font-extrabold text-[#0D4946]">Apply for This Job</h2>
            {!authenticated ? (
              <div className="mt-3 space-y-3">
                <p className="text-sm text-[#526A68]">
                  Sign in or register as a Worker to submit your application and track status in real time.
                </p>
                <Link
                  href={`/login?next=/jobs/${job.id}`}
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#0D4946] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#093533]"
                >
                  Sign In to Apply
                </Link>
                <Link
                  href="/register/worker"
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[#138985] px-4 py-2.5 text-sm font-bold text-[#0D4946] transition hover:bg-[#138985]/10"
                >
                  New Worker? Register Free
                </Link>
              </div>
            ) : userRole === 'employer' ? (
              <p className="mt-3 text-sm text-[#526A68]">
                You are signed in with an Employer account. Switch to a Worker account to apply for jobs.
              </p>
            ) : (
              <form onSubmit={handleApply} className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-bold text-[#0F2928]">
                    Expected Daily Wage (₹)
                  </label>
                  <input
                    type="number"
                    value={proposedWage}
                    onChange={(e) => setProposedWage(e.target.value)}
                    className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0F2928]">
                    Short Note / Experience (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                    placeholder="e.g., 4 years experience in plastering and tile work..."
                    className="mt-1 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
                  />
                </div>
                <AccentButton type="submit" disabled={submitting} className="w-full">
                  {submitting ? 'Submitting...' : 'Submit Job Application'}
                </AccentButton>
              </form>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#E5DFD1] pt-4">
              <SecondaryButton type="button" onClick={handleSave}>
                <Bookmark className="h-4 w-4 text-[#E47B00]" /> Save Job
              </SecondaryButton>
              <SecondaryButton type="button" onClick={handleStartChat}>
                <MessageSquare className="h-4 w-4 text-[#138985]" /> Message
              </SecondaryButton>
            </div>

            <a
              href={buildGoogleMapsDirectionsUrl(job.latitude, job.longitude, job.work_location)}
              target="_blank"
              rel="noreferrer"
              className="mt-2.5 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#138985]/30 bg-[#FAF7F0] px-4 py-2 text-xs font-bold text-[#0D4946] transition hover:border-[#138985] hover:bg-[#138985]/10"
            >
              <Navigation className="h-3.5 w-3.5 text-[#E47B00]" />
              Get Directions on Google Maps
            </a>

            <button
              type="button"
              onClick={() => setReportOpen((prev) => !prev)}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50"
            >
              <Flag className="h-3.5 w-3.5" /> Report Suspicious Job
            </button>

            {feedback && (
              <div className="mt-3 rounded-xl border border-[#138985]/30 bg-[#138985]/10 p-3 text-xs font-semibold text-[#0D4946]">
                {feedback}
              </div>
            )}

            {reportOpen && (
              <form onSubmit={handleReport} className="mt-3 space-y-2 rounded-xl border border-red-200 bg-red-50/70 p-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#D9383A]">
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
                <PrimaryButton type="submit" className="w-full bg-[#D9383A] hover:bg-red-700">
                  Submit Report
                </PrimaryButton>
              </form>
            )}
          </Card>

          <Card className="border-[#E47B00]/30 bg-[#FFF6EA] p-4 text-xs leading-relaxed text-[#0D4946]">
            <strong>Safety Tip:</strong> Never pay registration fees or share OTP/bank PIN with any employer.
          </Card>
        </div>
      </div>
    </div>
  );
}
