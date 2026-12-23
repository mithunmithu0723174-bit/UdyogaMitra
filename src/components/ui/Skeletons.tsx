import React from 'react';

export function StatCardSkeleton({ variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const cardSurface =
    variant === 'dark'
      ? 'border-[var(--ad-border)] bg-[var(--ad-card)]'
      : 'border-[#E5DFD1] bg-white shadow-2xs';
  return (
    <div className={`rounded-2xl border p-5 ${cardSurface}`}>
      <div className="flex items-center justify-between">
        <div className="skeleton-shimmer h-3 w-24 rounded-full" />
        <div className="skeleton-shimmer h-9 w-9 rounded-xl" />
      </div>
      <div className="skeleton-shimmer mt-4 h-8 w-20 rounded-lg" />
      <div className="skeleton-shimmer mt-2.5 h-2.5 w-28 rounded-full" />
    </div>
  );
}

export function JobCardSkeleton({ variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const cardSurface =
    variant === 'dark'
      ? 'border-[var(--ad-border)] bg-[var(--ad-card)]'
      : 'border-[#E5DFD1] bg-white shadow-2xs';
  return (
    <div className={`rounded-2xl border p-5 ${cardSurface}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-2">
          <div className="skeleton-shimmer h-5 w-24 rounded-full" />
          <div className="skeleton-shimmer h-5 w-20 rounded-full" />
        </div>
        <div className="skeleton-shimmer h-5 w-12 rounded-md" />
      </div>
      <div className="skeleton-shimmer mt-4 h-5 w-3/4 rounded-md" />
      <div className="skeleton-shimmer mt-2 h-3.5 w-1/2 rounded-md" />
      <div className="skeleton-shimmer mt-4 h-12 w-full rounded-xl" />
      <div className="mt-4 space-y-2">
        <div className="skeleton-shimmer h-3.5 w-4/5 rounded-md" />
        <div className="skeleton-shimmer h-3.5 w-2/3 rounded-md" />
      </div>
      <div className="skeleton-shimmer mt-5 h-11 w-full rounded-xl" />
    </div>
  );
}

export function DashboardSkeleton({
  statusLabel = 'Syncing live workspace metrics & regional feeds...',
  variant = 'light',
}: {
  statusLabel?: string;
  variant?: 'light' | 'dark';
}) {
  const cardSurface =
    variant === 'dark'
      ? 'border-[var(--ad-border)] bg-[var(--ad-card)]'
      : 'border-[#E5DFD1] bg-white shadow-2xs';
  const stripSurface =
    variant === 'dark'
      ? 'border-[var(--ad-border)] bg-[var(--ad-card)] text-[var(--ad-text)]'
      : 'border-[#138985]/35 bg-gradient-to-r from-[#062624] via-[#0D4946] to-[#138985] text-white shadow-sm';
  return (
    <div
      className={variant === 'dark' ? 'w-full py-2' : 'mx-auto max-w-7xl px-4 py-8 sm:px-6'}
      aria-busy="true"
      aria-label="Loading dashboard"
    >
      {/* Live workspace loading status strip */}
      <div className={`mb-6 overflow-hidden rounded-2xl border ${stripSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full bg-[#2AD1CA] animate-pulse"
            />
            <span className="text-xs font-bold uppercase tracking-wider">
              {statusLabel}
            </span>
          </div>
          <span
            className={
              variant === 'dark'
                ? 'rounded-full border border-[var(--ad-primary)]/30 bg-[var(--ad-primary)]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--ad-primary)]'
                : 'rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#99F6F0]'
            }
          >
            Loading Stream
          </span>
        </div>
        <div className={variant === 'dark' ? 'h-1 w-full bg-[var(--ad-card-alt)]' : 'h-1 w-full bg-white/15'}>
          <div className="loading-progress-bar h-full w-2/3 rounded-r-full" />
        </div>
      </div>

      {/* Hero workspace header placeholder */}
      <div className={`rounded-2xl border p-6 ${cardSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2.5">
            <div className="skeleton-shimmer h-5 w-44 rounded-full" />
            <div className="skeleton-shimmer h-8 w-72 rounded-lg" />
            <div className="skeleton-shimmer h-3.5 w-56 rounded-md" />
          </div>
          <div className="flex gap-2">
            <div className="skeleton-shimmer h-10 w-28 rounded-xl" />
            <div className="skeleton-shimmer h-10 w-36 rounded-xl" />
          </div>
        </div>
      </div>

      {/* KPI Metrics Grid */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCardSkeleton variant={variant} />
        <StatCardSkeleton variant={variant} />
        <StatCardSkeleton variant={variant} />
        <StatCardSkeleton variant={variant} />
      </div>

      {/* Analytics Panel Placeholders */}
      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        {[0, 1].map((panel) => (
          <div key={panel} className={`rounded-2xl border p-5 ${cardSurface}`}>
            <div className="skeleton-shimmer h-5 w-48 rounded-md" />
            <div className="mt-4 space-y-3">
              <div className="skeleton-shimmer h-3.5 w-full rounded-full" />
              <div className="skeleton-shimmer h-3.5 w-5/6 rounded-full" />
              <div className="skeleton-shimmer h-3.5 w-3/4 rounded-full" />
              <div className="skeleton-shimmer h-3.5 w-2/3 rounded-full" />
            </div>
          </div>
        ))}
      </div>

      {/* Card Feed Grid */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <JobCardSkeleton variant={variant} />
        <JobCardSkeleton variant={variant} />
        <JobCardSkeleton variant={variant} />
      </div>
    </div>
  );
}

export function ListRowsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="mt-6 space-y-3" aria-busy="true" aria-label="Loading items">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="rounded-2xl border border-[#E5DFD1] bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 space-y-2.5">
              <div className="flex gap-2">
                <div className="skeleton-shimmer h-5 w-24 rounded-full" />
                <div className="skeleton-shimmer h-5 w-16 rounded-full" />
              </div>
              <div className="skeleton-shimmer h-5 w-1/2 rounded-md" />
              <div className="skeleton-shimmer h-3.5 w-1/3 rounded-md" />
            </div>
            <div className="skeleton-shimmer h-10 w-24 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}
