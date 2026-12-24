'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Filter,
  List,
  Map as MapIcon,
  MapPin,
  Search,
} from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { getCategoryLabel } from '@/lib/data/seed-taxonomy';
import { JobCard } from '@/components/jobs/JobCard';
import { JobMap } from '@/components/maps/JobMap';
import { VoiceSearchButton } from '@/components/jobs/VoiceSearchButton';
import { Badge, Card } from '@/components/ui/Primitives';
import { StaggerGrid, StaggerItem } from '@/components/ui/MotionPrimitives';
import { calculateDistanceKm } from '@/lib/utils/sanitize';
import type { Job, JobCategory } from '@/types/domain';

export function FindJobsClient({
  initialJobs,
  categories,
  dataSource,
  initialQuery = '',
  initialCategory = '',
  initialLocation = '',
}: {
  initialJobs: Job[];
  categories: JobCategory[];
  dataSource: 'supabase' | 'sample_preview';
  initialQuery?: string;
  initialCategory?: string;
  initialLocation?: string;
}) {
  const { language, t } = useLanguage();
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [location, setLocation] = useState(initialLocation);
  const [pinCode, setPinCode] = useState('');
  const [minWage, setMinWage] = useState('');
  const [experience, setExperience] = useState('any');
  const [emergencyOnly, setEmergencyOnly] = useState(false);
  const [radiusKm, setRadiusKm] = useState('50');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setStatusMsg('Geolocation is not supported by your browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setStatusMsg('Using your GPS coordinates for nearby Google Maps & radius filtering.');
      },
      () => {
        setStatusMsg('Location permission denied. Filter by district or PIN code instead.');
      }
    );
  };

  const filteredJobs = useMemo(() => {
    const minWageNum = minWage ? Number(minWage) : null;
    const radNum = radiusKm ? Number(radiusKm) : null;

    return initialJobs
      .map((job) => {
        const distanceKm = userCoords
          ? calculateDistanceKm(userCoords.lat, userCoords.lng, job.latitude, job.longitude)
          : job.distance_km ?? null;
        return { ...job, distance_km: distanceKm };
      })
      .filter((job) => {
        if (query.trim()) {
          const q = query.trim().toLowerCase();
          const hay = `${job.title} ${job.description} ${job.required_skills.join(' ')} ${
            job.category_name ?? ''
          }`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (category && job.category_slug !== category && job.category_id !== category) {
          return false;
        }
        if (location.trim()) {
          const loc = location.trim().toLowerCase();
          const hay = `${job.work_location} ${job.district} ${job.city_or_village} ${job.state}`.toLowerCase();
          if (!hay.includes(loc)) return false;
        }
        if (pinCode.trim() && job.pin_code !== pinCode.trim()) {
          return false;
        }
        if (minWageNum != null && !Number.isNaN(minWageNum) && job.daily_wage_max < minWageNum) {
          return false;
        }
        if (experience !== 'any' && job.experience_required !== experience) {
          return false;
        }
        if (emergencyOnly && !job.is_emergency) {
          return false;
        }
        if (radNum && job.distance_km != null && job.distance_km > radNum) {
          return false;
        }
        return true;
      });
  }, [initialJobs, query, category, location, pinCode, minWage, experience, emergencyOnly, radiusKm, userCoords]);

  const handleToggleSave = async (jobId: string) => {
    const currentlySaved = savedIds.has(jobId);
    const res = await fetch(
      currentlySaved ? `/api/saved-jobs?jobId=${encodeURIComponent(jobId)}` : '/api/saved-jobs',
      {
        method: currentlySaved ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: currentlySaved ? undefined : JSON.stringify({ jobId }),
      }
    );

    if (res.status === 401 || res.status === 403) {
      setStatusMsg('Please sign in as a Worker to save favourite jobs.');
      return;
    }

    if (res.ok) {
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (currentlySaved) next.delete(jobId);
        else next.add(jobId);
        return next;
      });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="bg-hero-mesh relative overflow-hidden rounded-[2rem] p-6 text-white shadow-[0_24px_60px_-24px_rgba(3,31,28,0.5)] sm:p-8">
        <div className="bg-aurora-grid pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge variant="glass" className="mb-3">
              {dataSource === 'supabase' ? 'Live Database Listings' : 'Sample Preview Data'}
            </Badge>
            <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
              {t.nav.findJobs}
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-emerald-100/80">
              Search daily-wage opportunities by skill, district, PIN code, Google Maps proximity, or voice.
            </p>
          </div>

          <div className="inline-flex rounded-2xl border border-white/20 bg-white/10 p-1 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                viewMode === 'list' ? 'bg-white text-[#064E46] shadow-sm' : 'text-emerald-100 hover:text-white'
              }`}
            >
              <List className="h-4 w-4" /> List ({filteredJobs.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                viewMode === 'map' ? 'bg-white text-[#064E46] shadow-sm' : 'text-emerald-100 hover:text-white'
              }`}
            >
              <MapIcon className="h-4 w-4" /> Map View
            </button>
          </div>
        </div>
      </div>

      {/* Filters Card */}
      <Card className="mt-6 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0D4946]">
            <Filter className="h-4 w-4 text-[#E47B00]" />
            <span>Search &amp; Filters</span>
          </div>
          <div className="flex items-center gap-2">
            <VoiceSearchButton onTranscript={(text) => setQuery(text)} />
            <button
              type="button"
              onClick={detectLocation}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#138985]/35 bg-[#138985]/10 px-3.5 py-2 text-xs font-bold text-[#0D4946] transition hover:bg-[#138985]/18"
            >
              <MapPin className="h-4 w-4 text-[#E47B00]" /> Use My Location
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-3.5 h-4 w-4 text-[#526A68]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Skill or job title..."
              className="min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] pl-9 pr-3 text-sm text-[#0F2928] placeholder:text-[#526A68] focus:border-[#138985] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            aria-label="Job Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="min-h-11 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {getCategoryLabel(cat, language)}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="District, city or village..."
            className="min-h-11 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm text-[#0F2928] placeholder:text-[#526A68] focus:border-[#138985] focus:bg-white focus:outline-none"
          />

          <input
            type="text"
            value={pinCode}
            onChange={(e) => setPinCode(e.target.value)}
            placeholder="PIN Code (e.g. 560064)"
            maxLength={6}
            className="min-h-11 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm text-[#0F2928] placeholder:text-[#526A68] focus:border-[#138985] focus:bg-white focus:outline-none"
          />

          <input
            type="number"
            value={minWage}
            onChange={(e) => setMinWage(e.target.value)}
            placeholder="Min daily wage (₹)"
            className="min-h-11 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm text-[#0F2928] placeholder:text-[#526A68] focus:border-[#138985] focus:bg-white focus:outline-none"
          />

          <select
            aria-label="Experience Requirement"
            value={experience}
            onChange={(e) => setExperience(e.target.value)}
            className="min-h-11 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
          >
            <option value="any">Any Experience</option>
            <option value="none">No Prior Experience</option>
            <option value="1_plus_years">1+ Years</option>
            <option value="3_plus_years">3+ Years</option>
            <option value="5_plus_years">5+ Years</option>
          </select>

          <select
            aria-label="Distance Radius"
            value={radiusKm}
            onChange={(e) => setRadiusKm(e.target.value)}
            className="min-h-11 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
          >
            <option value="10">Within 10 km</option>
            <option value="25">Within 25 km</option>
            <option value="50">Within 50 km</option>
            <option value="150">Within 150 km</option>
          </select>

          <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-[#E47B00]/35 bg-[#FFF5E8] px-3 text-sm font-semibold text-[#B85F00]">
            <input
              type="checkbox"
              checked={emergencyOnly}
              onChange={(e) => setEmergencyOnly(e.target.checked)}
              className="h-4 w-4 accent-[#E47B00]"
            />
            <AlertCircle className="h-4 w-4 text-[#E47B00]" />
            <span>Urgent / Today Only</span>
          </label>
        </div>

        {statusMsg && (
          <p className="mt-3 text-xs font-semibold text-[#0D4946]">{statusMsg}</p>
        )}
      </Card>

      {/* Results */}
      <div className="mt-8">
        {viewMode === 'map' ? (
          <JobMap
            jobs={filteredJobs}
            centerLat={userCoords?.lat ?? 12.9716}
            centerLng={userCoords?.lng ?? 77.5946}
            radiusKm={userCoords ? Number(radiusKm) : undefined}
            heightClass="h-[520px]"
          />
        ) : filteredJobs.length === 0 ? (
          <Card className="p-10 text-center">
            <p className="font-display text-lg font-bold text-[#0D4946]">No matching jobs found</p>
            <p className="mt-1 text-sm text-[#526A68]">
              Try clearing your PIN code or lowering the minimum daily wage filter.
            </p>
          </Card>
        ) : (
          <StaggerGrid className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredJobs.map((job) => (
              <StaggerItem key={job.id}>
                <JobCard
                  job={job}
                  isSaved={savedIds.has(job.id)}
                  onToggleSave={handleToggleSave}
                />
              </StaggerItem>
            ))}
          </StaggerGrid>
        )}
      </div>
    </div>
  );
}
