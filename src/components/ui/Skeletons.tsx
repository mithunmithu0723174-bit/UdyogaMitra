import React from 'react';

export function StatCardSkeleton() {
  return (
    <div className="rounded-2xl border border-[#E5DFD1] bg-white p-5">
      <div className="flex items-center justify-between">
        <div className="skeleton-shimmer h-3 w-24 rounded-full" />
        <div className="skeleton-shimmer h-9 w-9 rounded-xl" />
      </div>
      <div className="skeleton-shimmer mt-4 h-8 w-20 rounded-lg" />
    </div>
  );
}

export function JobCardSkeleton() {
  return (
    <div className="rounded-2xl border border-[#E5DFD1] bg-white p-5">
      <div className="flex gap-2">
        <div className="skeleton-shimmer h-5 w-24 rounded-full" />
        <div className="skeleton-shimmer h-5 w-20 rounded-full" />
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

export function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="skeleton-shimmer h-6 w-48 rounded-full" />
          <div className="skeleton-shimmer h-8 w-72 rounded-lg" />
        </div>
        <div className="skeleton-shimmer h-11 w-40 rounded-xl" />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
        <StatCardSkeleton />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <JobCardSkeleton />
        <JobCardSkeleton />
        <JobCardSkeleton />
      </div>
    </div>
  );
}

export function ListRowsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="mt-6 space-y-3" aria-busy="true" aria-label="Loading items">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="rounded-2xl border border-[#E5DFD1] bg-white p-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 space-y-2">
              <div className="skeleton-shimmer h-5 w-24 rounded-full" />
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
