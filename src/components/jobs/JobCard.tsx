'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Building2,
  CheckCircle2,
  Clock,
  Home,
  IndianRupee,
  MapPin,
  Sparkles,
  Users,
  Utensils,
} from 'lucide-react';
import { Badge, Card } from '@/components/ui/Primitives';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { compareWageWithMarket } from '@/lib/utils/completion';
import type { Job } from '@/types/domain';

export function JobCard({
  job,
  isSaved = false,
  onToggleSave,
}: {
  job: Job;
  isSaved?: boolean;
  onToggleSave?: (jobId: string) => void;
}) {
  const { t } = useLanguage();
  const wageBench = compareWageWithMarket(
    job.daily_wage_min,
    job.daily_wage_max,
    job.category_slug
  );

  return (
    <Card className="group relative flex h-full flex-col justify-between overflow-hidden p-5 hover:-translate-y-1">
      {/* Subtle Top Gradient Accent Ribbon */}
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-1 ${
          job.is_emergency
            ? 'bg-gradient-to-r from-[#F97316] via-[#FB923C] to-[#FBBF24]'
            : 'bg-gradient-to-r from-[#064E46] via-[#0D9488] to-[#10B981]'
        }`}
      />

      <div>
        {/* Status Badges */}
        <div className="mb-3 flex flex-wrap items-center gap-1.5 pt-1">
          {job.is_emergency && (
            <Badge variant="saffron">
              <AlertCircle className="h-3.5 w-3.5 text-[#EA580C]" />
              {t.common.emergencyBadge}
            </Badge>
          )}
          {job.employer?.verification_badge ? (
            <Badge variant="green">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
              {t.common.verifiedEmployer}
            </Badge>
          ) : (
            <Badge variant="neutral">
              <Building2 className="h-3.5 w-3.5" />
              {t.common.unverifiedEmployer}
            </Badge>
          )}
          {job.is_demo && (
            <Badge variant="amber">{t.common.samplePreviewBadge}</Badge>
          )}
          {job.match && (
            <Badge variant="blue">
              <Sparkles className="h-3.5 w-3.5 text-[#F97316]" />
              {job.match.compatibilityScore}% {t.common.compatibility}
            </Badge>
          )}
        </div>

        <Link href={`/jobs/${job.id}`} className="block">
          <h3 className="font-display text-lg font-extrabold leading-snug text-[#064E46] transition-colors group-hover:text-[#0D9488]">
            {job.title}
          </h3>
        </Link>
        <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#46635F]">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-[#064E46]/8 text-[10px] font-extrabold text-[#064E46]">
            {(job.employer?.business_name ?? 'L').slice(0, 1).toUpperCase()}
          </span>
          {job.employer?.business_name ?? 'Local Employer'}
        </p>

        {/* Elevated Daily Wage Capsule */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#10B981]/25 bg-gradient-to-r from-[#ECFDF5] via-[#F2FBF8] to-[#FFF7ED] px-3.5 py-2.5">
          <div className="flex items-center gap-1 text-[#064E46]">
            <IndianRupee className="h-4 w-4 text-[#EA580C]" />
            <span className="font-display text-base font-extrabold tabular-nums">
              ₹{job.daily_wage_min} – ₹{job.daily_wage_max}
            </span>
            <span className="text-xs font-semibold text-[#46635F]">{t.common.perDay}</span>
          </div>
          <span className="rounded-lg border border-[#10B981]/25 bg-white px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#059669] shadow-2xs">
            {wageBench.status === 'above_market'
              ? 'Above Avg'
              : wageBench.status === 'fair'
              ? 'Fair Rate'
              : 'Listed Rate'}
          </span>
        </div>

        {/* Location & Shift Metadata */}
        <div className="mt-3.5 space-y-2 text-xs text-[#46635F] sm:text-sm">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#0D9488]" />
            <span className="truncate font-semibold text-[#0B2421]">
              {job.work_location}
              {job.pin_code ? ` (${job.pin_code})` : ''}
              {job.distance_km != null ? ` • ${job.distance_km} km` : ''}
            </span>
          </p>
          <p className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0 text-[#647E7A]" />
            <span>
              {job.working_hours} •{' '}
              <strong className="font-bold text-[#0B2421]">{job.duration_text}</strong>
            </span>
          </p>
          <p className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-[#647E7A]" />
            <span>
              {Math.max(0, job.workers_needed - job.workers_filled)} {t.common.workersNeeded}
            </span>
          </p>
        </div>

        {/* Required Skills & Perks */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {job.required_skills.slice(0, 3).map((skill) => (
            <span
              key={skill}
              className="rounded-lg border border-[#D8E5E2] bg-[#F4F8F7] px-2.5 py-1 text-xs font-bold text-[#064E46]"
            >
              {skill}
            </span>
          ))}
          {job.food_provided && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#FFF7ED] px-2.5 py-1 text-xs font-bold text-[#C2410C]">
              <Utensils className="h-3 w-3" /> Food
            </span>
          )}
          {job.accommodation_provided && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#ECFDF5] px-2.5 py-1 text-xs font-bold text-[#065F46]">
              <Home className="h-3 w-3" /> Stay
            </span>
          )}
        </div>

        {/* AI Compatibility Progress */}
        {job.match && (
          <div className="mt-3.5 rounded-2xl border border-[#10B981]/25 bg-[#ECFDF5]/65 p-3 text-xs text-[#064E46]">
            <div className="flex items-center justify-between font-bold">
              <span>AI Match Fit</span>
              <span className="tabular-nums text-[#059669]">{job.match.compatibilityScore}%</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#059669] to-[#F97316]"
                style={{ width: `${Math.min(100, Math.max(8, job.match.compatibilityScore))}%` }}
              />
            </div>
            <p className="mt-1.5 line-clamp-2 text-[#46635F]">{job.match.explanation}</p>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="mt-5 flex items-center gap-2 border-t border-[#E7EFED] pt-4">
        <Link
          href={`/jobs/${job.id}`}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#064E46] to-[#0F766E] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:brightness-110"
        >
          Apply Now
          <ArrowRight className="h-4 w-4" />
        </Link>
        {onToggleSave && (
          <button
            type="button"
            onClick={() => onToggleSave(job.id)}
            aria-label={isSaved ? 'Remove saved job' : 'Save job'}
            className={`inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border transition ${
              isSaved
                ? 'border-[#F97316] bg-[#FFF7ED] text-[#EA580C]'
                : 'border-[#D8E5E2] bg-[#F4F8F7] text-[#46635F] hover:border-[#0D9488] hover:text-[#064E46]'
            }`}
          >
            {isSaved ? <BookmarkCheck className="h-5 w-5" /> : <Bookmark className="h-5 w-5" />}
          </button>
        )}
      </div>
    </Card>
  );
}
