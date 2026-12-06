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
    <Card className="group flex flex-col justify-between p-5 hover:-translate-y-0.5">
      <div>
        {/* Status Badges */}
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          {job.is_emergency && (
            <Badge variant="saffron">
              <AlertCircle className="h-3.5 w-3.5 text-[#E47B00]" />
              {t.common.emergencyBadge}
            </Badge>
          )}
          {job.employer?.verification_badge ? (
            <Badge variant="teal">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#138985]" />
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
              <Sparkles className="h-3.5 w-3.5 text-[#E47B00]" />
              {job.match.compatibilityScore}% {t.common.compatibility}
            </Badge>
          )}
        </div>

        <Link href={`/jobs/${job.id}`} className="block">
          <h3 className="font-display text-base font-bold leading-snug text-[#0D4946] transition-colors group-hover:text-[#138985] sm:text-lg">
            {job.title}
          </h3>
        </Link>
        <p className="mt-1 text-xs font-semibold text-[#526A68]">
          {job.employer?.business_name ?? 'Local Employer'}
        </p>

        {/* Wage Highlight */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#138985]/25 bg-gradient-to-r from-[#FAF7F0] to-[#EEF8F7] px-3.5 py-2.5">
          <div className="flex items-center gap-1 text-[#0D4946]">
            <IndianRupee className="h-4 w-4 text-[#E47B00]" />
            <span className="font-display text-base font-extrabold tabular-nums">
              ₹{job.daily_wage_min} – ₹{job.daily_wage_max}
            </span>
            <span className="text-xs font-medium text-[#526A68]">{t.common.perDay}</span>
          </div>
          <span className="rounded-md border border-[#E5DFD1] bg-white px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#138985]">
            {wageBench.status === 'above_market'
              ? 'Above Avg'
              : wageBench.status === 'fair'
              ? 'Fair Rate'
              : 'Listed Rate'}
          </span>
        </div>

        {/* Location & Duration Metadata */}
        <div className="mt-3.5 space-y-2 text-xs text-[#526A68] sm:text-sm">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#138985]" />
            <span className="truncate font-medium text-[#0F2928]">
              {job.work_location}
              {job.pin_code ? ` (${job.pin_code})` : ''}
              {job.distance_km != null ? ` • ${job.distance_km} km` : ''}
            </span>
          </p>
          <p className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0 text-[#526A68]" />
            <span>
              {job.working_hours} • <strong className="font-semibold text-[#0F2928]">{job.duration_text}</strong>
            </span>
          </p>
          <p className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-[#526A68]" />
            <span>
              {Math.max(0, job.workers_needed - job.workers_filled)} {t.common.workersNeeded}
            </span>
          </p>
        </div>

        {/* Required Skills */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {job.required_skills.slice(0, 3).map((skill) => (
            <span
              key={skill}
              className="rounded-lg border border-[#E5DFD1] bg-[#FAF7F0] px-2.5 py-1 text-xs font-semibold text-[#0F2928]"
            >
              {skill}
            </span>
          ))}
          {job.food_provided && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#FFF5E8] px-2.5 py-1 text-xs font-semibold text-[#B85F00]">
              <Utensils className="h-3 w-3" /> Food
            </span>
          )}
          {job.accommodation_provided && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#138985]/12 px-2.5 py-1 text-xs font-semibold text-[#0D4946]">
              <Home className="h-3 w-3" /> Stay
            </span>
          )}
        </div>

        {/* Explainable AI reason */}
        {job.match && (
          <div className="mt-3 rounded-xl border border-[#138985]/20 bg-[#F3FAF9] p-3 text-xs text-[#0D4946]">
            <p className="font-bold">Why this matches your skills:</p>
            <p className="mt-0.5 text-[#526A68]">{job.match.explanation}</p>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="mt-4 flex items-center gap-2 border-t border-[#F0EAE0] pt-3.5">
        <Link
          href={`/jobs/${job.id}`}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0D4946] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#093533]"
        >
          <span>{t.common.applyNow}</span>
          <ArrowRight className="h-4 w-4 text-[#E47B00] transition-transform group-hover:translate-x-0.5" />
        </Link>
        {onToggleSave && (
          <button
            type="button"
            onClick={() => onToggleSave(job.id)}
            aria-label={isSaved ? 'Remove from saved jobs' : 'Save job'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5DFD1] bg-white text-[#526A68] transition hover:border-[#E47B00] hover:bg-[#FAF7F0] hover:text-[#E47B00]"
          >
            {isSaved ? (
              <BookmarkCheck className="h-5 w-5 text-[#E47B00]" />
            ) : (
              <Bookmark className="h-5 w-5" />
            )}
          </button>
        )}
      </div>
    </Card>
  );
}
