'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Filter,
  IndianRupee,
  Lock,
  MapPin,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import { Badge, Card } from '@/components/ui/Primitives';
import { StaggerGrid, StaggerItem } from '@/components/ui/MotionPrimitives';
import type { WorkerPublicSummary } from '@/types/domain';

export interface PublicWorkerCardItem extends WorkerPublicSummary {
  isDemo?: boolean;
}

export function FindWorkersClient({
  workers,
  dataSource,
  canViewLiveWorkers,
}: {
  workers: PublicWorkerCardItem[];
  dataSource: 'supabase' | 'sample_preview';
  canViewLiveWorkers: boolean;
}) {
  const [skillQuery, setSkillQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [maxWage, setMaxWage] = useState('');
  const [availableOnly, setAvailableOnly] = useState(true);

  const filtered = useMemo(() => {
    const maxWageNum = maxWage ? Number(maxWage) : null;
    return workers.filter((worker) => {
      if (availableOnly && !worker.is_available) return false;
      if (skillQuery.trim()) {
        const q = skillQuery.trim().toLowerCase();
        const hay = `${worker.full_name} ${worker.skills.join(' ')} ${worker.previous_experience}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (locationQuery.trim()) {
        const loc = locationQuery.trim().toLowerCase();
        const hay = `${worker.district} ${worker.city_or_village} ${worker.current_location_approx} ${worker.state}`.toLowerCase();
        if (!hay.includes(loc)) return false;
      }
      if (
        maxWageNum != null &&
        !Number.isNaN(maxWageNum) &&
        worker.expected_daily_wage != null &&
        worker.expected_daily_wage > maxWageNum
      ) {
        return false;
      }
      return true;
    });
  }, [workers, skillQuery, locationQuery, maxWage, availableOnly]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="bg-hero-mesh relative overflow-hidden rounded-[2rem] p-6 text-white shadow-[0_24px_60px_-24px_rgba(3,31,28,0.5)] sm:p-8">
        <div className="bg-aurora-grid pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge variant="glass" className="mb-3">
              {dataSource === 'supabase' ? 'Live Employer Directory' : 'Sample Preview Data'}
            </Badge>
            <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
              Find Workers
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-emerald-100/80">
              Search skilled daily-wage workers by trade skill, district, availability, and expected daily pay.
            </p>
          </div>
          <Link
            href="/employer"
            className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:brightness-105"
          >
            Post a Job <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Privacy & Employer Access Notice */}
      {!canViewLiveWorkers && (
        <div className="mt-5 flex flex-col justify-between gap-4 rounded-2xl border border-[#E5DFD1] bg-white p-5 shadow-xs sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0D4946]/10 text-[#0D4946]">
              <Lock className="h-5 w-5 text-[#138985]" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#0F2928]">
                Privacy-Protected Directory — Employer Sign-In Required for Live Profiles
              </p>
              <p className="mt-0.5 text-xs text-[#526A68]">
                Showing clearly labelled sample worker previews below. Worker mobile numbers, exact home addresses, and payment preferences remain strictly private.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/login"
              className="rounded-xl border border-[#E5DFD1] px-3.5 py-2 text-xs font-semibold text-[#0D4946] transition hover:bg-[#FAF7F0]"
            >
              Sign In
            </Link>
            <Link
              href="/register/employer"
              className="rounded-xl bg-[#E47B00] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#C96A00]"
            >
              Hire as Employer
            </Link>
          </div>
        </div>
      )}

      {/* Search & Filter Panel */}
      <Card className="mt-6 p-5">
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#0D4946]">
          <Filter className="h-4 w-4 text-[#138985]" />
          <span>Filter Available Tradespeople</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-3.5 h-4 w-4 text-[#526A68]" />
            <input
              type="text"
              value={skillQuery}
              onChange={(e) => setSkillQuery(e.target.value)}
              placeholder="Skill or trade (e.g. Masonry, Plumbing)"
              className="min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/60 pl-9 pr-3 text-sm text-[#0F2928] placeholder:text-[#526A68] focus:border-[#138985] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="relative">
            <MapPin className="absolute left-3 top-3.5 h-4 w-4 text-[#138985]" />
            <input
              type="text"
              value={locationQuery}
              onChange={(e) => setLocationQuery(e.target.value)}
              placeholder="District, city or area..."
              className="min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/60 pl-9 pr-3 text-sm text-[#0F2928] placeholder:text-[#526A68] focus:border-[#138985] focus:bg-white focus:outline-none"
            />
          </div>
          <input
            type="number"
            value={maxWage}
            onChange={(e) => setMaxWage(e.target.value)}
            placeholder="Max expected wage (₹/day)"
            className="min-h-11 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/60 px-3 text-sm text-[#0F2928] placeholder:text-[#526A68] focus:border-[#138985] focus:bg-white focus:outline-none"
          />
          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-[#138985]/30 bg-[#138985]/10 px-3 text-sm font-semibold text-[#0D4946]">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="h-4 w-4 accent-[#0D4946]"
            />
            <UserCheck className="h-4 w-4 text-[#138985]" />
            <span>Available Now Only</span>
          </label>
        </div>
      </Card>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <Card className="mt-8 p-10 text-center">
          <Users className="mx-auto h-10 w-10 text-[#E5DFD1]" />
          <h3 className="mt-3 font-heading text-lg font-bold text-[#0F2928]">
            No matching worker profiles found
          </h3>
          <p className="mt-1 text-sm text-[#526A68]">
            Try clearing a skill, district, or wage filter to view more workers.
          </p>
        </Card>
      ) : (
        <StaggerGrid className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((worker) => (
            <StaggerItem key={worker.id}>
              <Card className="flex h-full flex-col justify-between p-5">
                <div>
                  <div className="mb-3 flex flex-wrap items-center gap-1.5">
                    {worker.is_available ? (
                      <Badge variant="teal">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Available for Work
                      </Badge>
                    ) : (
                      <Badge variant="neutral">Currently Engaged</Badge>
                    )}
                    {worker.isDemo && <Badge variant="saffron">Sample Preview</Badge>}
                  </div>

                  <h2 className="font-heading text-lg font-bold text-[#0F2928]">
                    {worker.full_name}
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-[#526A68]">
                    {worker.experience_years}+ yrs experience • {worker.verified_completions_count}{' '}
                    verified jobs
                  </p>

                  <div className="mt-3 flex items-center justify-between rounded-xl border border-[#138985]/25 bg-[#138985]/8 px-3.5 py-2.5">
                    <span className="flex items-center gap-1.5 text-sm font-extrabold text-[#0D4946]">
                      <IndianRupee className="h-4 w-4 text-[#138985]" />
                      {worker.expected_daily_wage
                        ? `₹${worker.expected_daily_wage} / day`
                        : 'Negotiable'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#E47B00]">
                      <Award className="h-3.5 w-3.5" /> {worker.reliability_score}% Reliability
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-[#526A68] sm:text-sm">
                    <p className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 shrink-0 text-[#138985]" />
                      <span className="font-medium text-[#0F2928]">
                        {worker.current_location_approx || worker.district}, {worker.state}
                      </span>
                    </p>
                    <p className="text-xs text-[#526A68]">
                      Languages: {worker.languages_known.map((l) => l.toUpperCase()).join(', ')}
                    </p>
                  </div>

                  {worker.bio_ai_enhanced && (
                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#526A68]">
                      {worker.bio_ai_enhanced}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {worker.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg border border-[#E5DFD1] bg-[#FAF7F0] px-2.5 py-1 text-xs font-semibold text-[#0D4946]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 border-t border-[#E5DFD1] pt-3">
                  {worker.isDemo ? (
                    <Link
                      href="/register/employer"
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0D4946] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#093533]"
                    >
                      Sign Up as Employer to Connect{' '}
                      <ArrowRight className="h-4 w-4 text-[#E47B00]" />
                    </Link>
                  ) : (
                    <Link
                      href={`/profile/worker/${worker.share_token}`}
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#E47B00] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#C96A00]"
                    >
                      View Public Worker Card <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                </div>
              </Card>
            </StaggerItem>
          ))}
        </StaggerGrid>
      )}
    </div>
  );
}
