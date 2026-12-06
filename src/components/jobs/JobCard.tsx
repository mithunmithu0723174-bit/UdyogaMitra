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
    <Card className="flex flex-col justify-between p-5">
      <div>
        {/* Status Badges */}
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          {job.is_emergency && (
            <Badge variant="red">
              <AlertCircle className="h-3.5 w-3.5" />
              {t.common.emergencyBadge}
            </Badge>
          )}
          {job.employer?.verification_badge ? (
            <Badge variant="green">
              <CheckCircle2 className="h-3.5 w-3.5" />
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
              <Sparkles className="h-3.5 w-3.5 text-[#10B981]" />
              {job.match.compatibilityScore}% {t.common.compatibility}
            </Badge>
          )}
        </div>

        <Link href={`/jobs/${job.id}`} className="group block">
          <h3 className="font-display text-base font-bold leading-snug text-[#172B3A] transition-colors group-hover:text-[#059669] sm:text-lg">
            {job.title}
          </h3>
        </Link>
        <p className="mt-1 text-xs font-semibold text-[#64748B]">
          {job.employer?.business_name ?? 'Local Employer'}
        </p>

        {/* Wage Highlight */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/70 bg-emerald-50/70 px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-[#10243A]">
            <IndianRupee className="h-4 w-4 text-[#059669]" />
            <span className="text-base font-extrabold tabular-nums">
              ₹{job.daily_wage_min} – ₹{job.daily_wage_max}
            </span>
            <span className="text-xs font-medium text-[#64748B]">{t.common.perDay}</span>
          </div>
          <span className="rounded-md bg-white/80 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#059669]">
            {wageBench.status === 'above_market'
              ? 'Above Avg'
              : wageBench.status === 'fair'
              ? 'Fair Rate'
              : 'Listed Rate'}
          </span>
        </div>

        {/* Location & Duration Metadata */}
        <div className="mt-3.5 space-y-2 text-xs text-[#64748B] sm:text-sm">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#059669]" />
            <span className="truncate font-medium text-[#172B3A]">
              {job.work_location}
              {job.pin_code ? ` (${job.pin_code})` : ''}
              {job.distance_km != null ? ` • ${job.distance_km} km` : ''}
            </span>
          </p>
          <p className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0 text-[#64748B]" />
            <span>
              {job.working_hours} • <strong className="font-semibold text-[#172B3A]">{job.duration_text}</strong>
            </span>
          </p>
          <p className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-[#64748B]" />
            <span>
              {Math.max(0, job.workers_needed - job.workers_filled)} {t.common.workersNeeded}
            </span>
          </p>
        </div>

        {/* Required Skills & Facilities */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {job.required_skills.slice(0, 3).map((skill) => (
            <span
              key={skill}
              className="rounded-lg border border-slate-200/80 bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#172B3A]"
            >
              {skill}
            </span>
          ))}
          {job.food_provided && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800">
              <Utensils className="h-3 w-3 text-[#F59E0B]" /> {t.common.foodProvided}
            </span>
          )}
          {job.accommodation_provided && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-[#10243A]">
              <Home className="h-3 w-3 text-[#10243A]" /> {t.common.stayProvided}
            </span>
          )}
        </div>

        {job.match?.explanation && (
          <div className="mt-3.5 rounded-xl border border-emerald-200/60 bg-emerald-50/40 p-2.5 text-xs leading-relaxed text-[#172B3A]">
            {job.match.explanation}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3.5">
        <Link
          href={`/jobs/${job.id}`}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-sm font-semibold text-white shadow-2xs transition hover:bg-[#047857]"
        >
          {t.common.applyNow}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        {onToggleSave && (
          <button
            type="button"
            onClick={() => onToggleSave(job.id)}
            aria-label={isSaved ? t.common.saved : t.common.saveJob}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
              isSaved
                ? 'border-emerald-300 bg-emerald-50 text-[#059669]'
                : 'border-slate-200 bg-white text-[#64748B] hover:border-slate-300 hover:bg-[#F8FAFC] hover:text-[#10243A]'
            }`}
          >
            {isSaved ? (
              <BookmarkCheck className="h-4 w-4 text-[#059669]" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
          </button>
        )}
      </div>
    </Card>
  );
}
