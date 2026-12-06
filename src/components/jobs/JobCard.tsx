'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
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
        {/* Badges row */}
        <div className="mb-3 flex flex-wrap items-center gap-2">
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
              <Sparkles className="h-3.5 w-3.5" />
              {job.match.compatibilityScore}% {t.common.compatibility}
            </Badge>
          )}
        </div>

        <Link href={`/jobs/${job.id}`} className="group block">
          <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#0F3D7A]">
            {job.title}
          </h3>
        </Link>
        <p className="mt-1 text-sm font-medium text-slate-600">
          {job.employer?.business_name ?? 'Local Employer'}
        </p>

        {/* Wage Highlight */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50/80 px-3.5 py-2.5">
          <div className="flex items-center gap-1.5 text-emerald-900">
            <IndianRupee className="h-4 w-4 text-[#15803D]" />
            <span className="text-base font-extrabold">
              ₹{job.daily_wage_min} – ₹{job.daily_wage_max}
            </span>
            <span className="text-xs font-medium text-emerald-800">{t.common.perDay}</span>
          </div>
          <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-800">
            {wageBench.status === 'above_market'
              ? 'Above Avg Pay'
              : wageBench.status === 'fair'
              ? 'Fair Local Rate'
              : 'Below Avg'}
          </span>
        </div>

        {/* Meta grid */}
        <div className="mt-3 space-y-1.5 text-sm text-slate-600">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-[#0F3D7A]" />
            <span>
              {job.work_location}
              {job.pin_code ? ` (${job.pin_code})` : ''}
              {job.distance_km != null ? ` • ${job.distance_km} km away` : ''}
            </span>
          </p>
          <p className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0 text-slate-500" />
            <span>
              {job.working_hours} • {job.duration_text}
            </span>
          </p>
          <p className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-slate-500" />
            <span>
              {job.workers_needed - job.workers_filled} {t.common.workersNeeded}
            </span>
          </p>
        </div>

        {/* Skills & Perks */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {job.required_skills.slice(0, 4).map((skill) => (
            <span
              key={skill}
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
            >
              {skill}
            </span>
          ))}
          {job.food_provided && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800">
              <Utensils className="h-3 w-3" /> {t.common.foodProvided}
            </span>
          )}
          {job.accommodation_provided && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-800">
              <Home className="h-3 w-3" /> {t.common.stayProvided}
            </span>
          )}
        </div>

        {job.match?.explanation && (
          <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50/70 p-2.5 text-xs leading-relaxed text-blue-950">
            {job.match.explanation}
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
        <Link
          href={`/jobs/${job.id}`}
          className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-[#0F3D7A] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0A2D5C]"
        >
          {t.common.viewDetails}
        </Link>
        {onToggleSave && (
          <button
            type="button"
            onClick={() => onToggleSave(job.id)}
            aria-label={isSaved ? t.common.saved : t.common.saveJob}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
              isSaved
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {isSaved ? (
              <BookmarkCheck className="h-4 w-4 text-[#15803D]" />
            ) : (
              <Bookmark className="h-4 w-4" />
            )}
          </button>
        )}
      </div>
    </Card>
  );
}
