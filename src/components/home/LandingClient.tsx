'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Briefcase,
  Car,
  CheckCircle2,
  ChevronDown,
  HardHat,
  IndianRupee,
  Lock,
  MapPin,
  PackageCheck,
  Paintbrush,
  Ruler,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sprout,
  UserCheck,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { getCategoryLabel } from '@/lib/data/seed-taxonomy';
import { Badge, Card, SetupRequiredBanner } from '@/components/ui/Primitives';
import {
  AnimatedCounter,
  RevealSection,
  StaggerGrid,
  StaggerItem,
} from '@/components/ui/MotionPrimitives';
import { VoiceSearchButton } from '@/components/jobs/VoiceSearchButton';
import { JobCard } from '@/components/jobs/JobCard';
import { HeroWorkforceScene } from '@/components/home/HeroWorkforceScene';
import type { Job, JobCategory, PlatformStats } from '@/types/domain';

const FEATURED_CATEGORY_META: Array<{
  slug: string;
  labelEn: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { slug: 'construction', labelEn: 'Construction', desc: 'Civil helpers, concrete & site work', icon: HardHat },
  { slug: 'plumbing', labelEn: 'Plumbing', desc: 'Pipe fitting, drainage & repairs', icon: Wrench },
  { slug: 'electrical-work', labelEn: 'Electrician', desc: 'House wiring, motors & switchboards', icon: Zap },
  { slug: 'painting', labelEn: 'Painting', desc: 'Interior, exterior & waterproofing', icon: Paintbrush },
  { slug: 'driving', labelEn: 'Driving', desc: 'LMV, commercial vans & auto drivers', icon: Car },
  { slug: 'cleaning', labelEn: 'Cleaning', desc: 'Commercial & residential deep cleaning', icon: Sparkles },
  { slug: 'agriculture', labelEn: 'Agriculture', desc: 'Harvesting, irrigation & estate support', icon: Sprout },
  { slug: 'carpenter', labelEn: 'Carpentry', desc: 'Woodwork, shuttering & fittings', icon: Ruler },
  { slug: 'delivery', labelEn: 'Delivery', desc: 'Parcel, store & warehouse dispatch', icon: PackageCheck },
  { slug: 'general-labour', labelEn: 'General Labour', desc: 'Event setup, shifting & daily help', icon: Users },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Register on UdyogaMitra',
    desc: 'Join free with your mobile number or email as a Worker or Employer in English, ಕನ್ನಡ, or हिन्दी.',
  },
  {
    step: '02',
    title: 'Create your profile',
    desc: 'List your practical trade skills, expected daily wage, and local district—or publish business verification.',
  },
  {
    step: '03',
    title: 'Discover nearby jobs',
    desc: 'Filter open work by category, PIN code, Google Maps radius, or voice search with AI match percentages.',
  },
  {
    step: '04',
    title: 'Connect with employers',
    desc: 'Apply in one tap, share your QR worker profile card, and message safely without exposing private info.',
  },
  {
    step: '05',
    title: 'Get hired and start working',
    desc: 'Receive acceptance alerts, track daily shifts transparently, and build verified work history.',
  },
];

const TRUST_PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Verified Employer Badges',
    desc: 'Employers submit GST, Udyam MSME, or Trade License documents for admin verification before earning a Verified badge.',
  },
  {
    icon: Lock,
    title: 'Strict Address & Bank Privacy',
    desc: 'Worker home addresses and UPI/bank preferences are isolated by PostgreSQL Row Level Security and never exposed publicly.',
  },
  {
    icon: IndianRupee,
    title: 'Transparent Daily Wage Benchmarks',
    desc: 'Every listing displays clear daily wage ranges and compares pay against local trade averages upfront.',
  },
  {
    icon: ShieldAlert,
    title: 'Zero Worker Fees & Rapid Moderation',
    desc: 'UdyogaMitra is 100% free for workers. Suspicious accounts or advance-fee scams can be reported in one tap.',
  },
];

const SAMPLE_STORIES = [
  {
    name: 'Manjunath K. (Sample Story)',
    role: 'Masonry Worker • Mysuru',
    quote:
      'Voice search in Kannada helped me find brickwork 4 km from home with ₹950/day transparent pay and clear shift timings.',
  },
  {
    name: 'Lakshmi Devi (Sample Story)',
    role: 'Cleaning & Facility Helper • Bengaluru',
    quote:
      'Knowing my home address stays private until I consent made it safe for me and my family to choose reliable local work.',
  },
  {
    name: 'Sri Ganesh Civil Works (Sample Story)',
    role: 'Local Contractor • Tumakuru',
    quote:
      'Posting urgent helper requirements took two minutes, and AI matching ranked skilled local tradespeople right at the top.',
  },
];

const FAQS = [
  {
    q: 'Is UdyogaMitra free for daily-wage workers?',
    a: 'Yes. Registering, browsing jobs, applying, using AI skill matching, and sharing a QR worker card are 100% free for workers. Never pay anyone fees to get hired.',
  },
  {
    q: 'How does UdyogaMitra verify employers and keep workers safe?',
    a: 'Employers can submit GST, MSME/Udyam, or Trade License verification documents reviewed by platform administrators. Contact sharing uses mutual consent, and private addresses never appear publicly.',
  },
  {
    q: 'How is the AI match compatibility score calculated?',
    a: 'Our transparent hybrid engine scores skill overlap (40 pts), local distance/district proximity (25 pts), daily wage alignment (20 pts), and availability/experience (15 pts), showing clear reasons on every job card.',
  },
  {
    q: 'Can employers search and hire workers directly?',
    a: 'Yes. Employers can browse the Find Workers directory, filter by trade skills, district, and expected daily wage, and manage shortlists from the Employer Dashboard.',
  },
];

export function LandingClient({
  categories,
  featuredJobs,
  stats,
  dataSource,
}: {
  categories: JobCategory[];
  featuredJobs: Job[];
  stats: PlatformStats;
  dataSource: 'supabase' | 'sample_preview';
}) {
  const { language, t } = useLanguage();
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (location.trim()) params.set('location', location.trim());
    if (selectedCategory) params.set('category', selectedCategory);
    router.push(`/find-jobs?${params.toString()}`);
  };

  const featuredSlugs = new Set(FEATURED_CATEGORY_META.map((c) => c.slug));
  const additionalCategories = categories.filter((c) => !featuredSlugs.has(c.slug));

  return (
    <div className="bg-[#FAF7F0] text-[#0F2928]">
      {/* B. Hero Section */}
      <section className="relative overflow-hidden border-b border-[#E5DFD1] bg-gradient-to-b from-[#FAF7F0] via-[#FCFBF6] to-[#F4EFE3] bg-saas-grid">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#138985]/35 bg-white/90 px-3.5 py-1.5 text-xs font-bold text-[#0D4946] shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-[#E47B00]" />
                {t.hero.badge}
              </div>

              <h1 className="mt-5 font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-[#0D4946] sm:text-5xl">
                {t.hero.title}
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#526A68] sm:text-lg">
                {t.hero.subtitle}
              </p>

              {/* Hero CTAs */}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/find-jobs"
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0D4946] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#093533] hover:shadow-md"
                >
                  <HardHat className="h-4 w-4 text-[#E47B00]" />
                  {t.hero.workerCta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/find-workers"
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#138985]/45 bg-white px-6 py-3 text-sm font-bold text-[#0D4946] shadow-2xs transition hover:-translate-y-0.5 hover:border-[#0D4946] hover:bg-[#FAF7F0]"
                >
                  <Briefcase className="h-4 w-4 text-[#138985]" />
                  {t.hero.employerCta}
                </Link>
              </div>

              {/* Clean Location + Category + Skill Search Card */}
              <form
                onSubmit={handleSearch}
                className="mt-8 rounded-2xl border border-[#E5DFD1] bg-white p-3.5 shadow-[0_14px_34px_-16px_rgba(13,73,70,0.2)]"
              >
                <div className="grid gap-2.5 sm:grid-cols-12">
                  <div className="flex items-center gap-2 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 py-2.5 sm:col-span-5">
                    <MapPin className="h-4 w-4 shrink-0 text-[#E47B00]" />
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder={t.hero.locationPlaceholder}
                      aria-label={t.hero.locationPlaceholder}
                      className="w-full bg-transparent text-sm font-medium text-[#0F2928] placeholder:text-[#526A68] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label htmlFor="hero-category-select" className="sr-only">
                      {t.hero.categoryPlaceholder}
                    </label>
                    <select
                      id="hero-category-select"
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="h-full min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm font-medium text-[#0F2928] focus:border-[#138985] focus:outline-none"
                    >
                      <option value="">{t.hero.categoryPlaceholder}</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.slug}>
                          {getCategoryLabel(cat, language)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-[#E47B00] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#C96A00] sm:col-span-3"
                  >
                    <Search className="h-4 w-4" />
                    <span>{t.hero.searchBtn}</span>
                  </button>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFE9DC] pt-2.5">
                  <div className="flex flex-1 items-center gap-2 rounded-xl px-2 py-1">
                    <Search className="h-3.5 w-3.5 shrink-0 text-[#526A68]" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t.hero.searchPlaceholder}
                      aria-label={t.hero.searchPlaceholder}
                      className="w-full bg-transparent text-xs font-medium text-[#0F2928] placeholder:text-[#526A68] focus:outline-none sm:text-sm"
                    />
                  </div>
                  <VoiceSearchButton onTranscript={(text) => setQuery(text)} className="min-h-9 px-3 py-1.5 text-xs" />
                </div>
              </form>
            </motion.div>

            {/* Hero Right Visual + Animated Floating Opportunity Cards */}
            <div className="lg:col-span-6">
              <HeroWorkforceScene />
            </div>
          </div>
        </div>
      </section>

      {/* Setup Banner if Supabase DB unconfigured */}
      {!stats.isLiveDatabase && (
        <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
          <SetupRequiredBanner
            title="Live Database Not Connected — Sample Preview Mode Active"
            message={t.sections.sampleNotice}
          />
        </section>
      )}

      {/* C. Platform Statistics Section (Real DB Values Only + Animated Counters) */}
      <RevealSection className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-extrabold text-[#0D4946] sm:text-2xl">
              {t.sections.liveStatsTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#526A68] sm:text-sm">
              Real platform metrics sourced directly from the Mumbai PostgreSQL database — never invented.
            </p>
          </div>
          <Badge variant={stats.isLiveDatabase ? 'teal' : 'amber'}>
            {stats.isLiveDatabase
              ? 'Live Database Metrics'
              : 'Preview Mode (0 Live Records Until Connected)'}
          </Badge>
        </div>

        <StaggerGrid className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: 'Registered Workers', value: stats.total_workers, icon: Users, tint: 'bg-[#138985]/12 text-[#0D4946]' },
            { label: 'Available Jobs', value: stats.active_jobs, icon: HardHat, tint: 'bg-[#FFF5E8] text-[#E47B00]' },
            { label: 'Successful Connections', value: stats.successful_matches, icon: Award, tint: 'bg-[#138985]/12 text-[#138985]' },
            { label: 'Registered Employers', value: stats.total_employers, icon: Briefcase, tint: 'bg-[#0D4946]/8 text-[#0D4946]' },
          ].map((stat) => (
            <StaggerItem key={stat.label}>
              <Card className="p-5 hover:-translate-y-0.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#526A68]">
                    {stat.label}
                  </span>
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.tint}`}>
                    <stat.icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-3 font-display text-3xl font-extrabold tabular-nums text-[#0D4946]">
                  <AnimatedCounter value={stat.value} />
                </p>
              </Card>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </RevealSection>

      {/* D. How It Works (5 Clear Steps) */}
      <section className="border-y border-[#E5DFD1] bg-white py-16">
        <RevealSection className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="saffron">Simple 5-Step Journey</Badge>
            <h2 className="mt-3 font-display text-2xl font-extrabold text-[#0D4946] sm:text-3xl">
              {t.sections.howItWorks}
            </h2>
            <p className="mt-2 text-sm text-[#526A68] sm:text-base">
              Built for effortless daily use on smartphones — go from sign-up to confirmed local work in minutes.
            </p>
          </div>

          <StaggerGrid className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {HOW_IT_WORKS_STEPS.map((item) => (
              <StaggerItem key={item.step}>
                <Card className="flex h-full flex-col justify-between bg-[#FAF7F0]/45 p-5 hover:-translate-y-0.5 hover:bg-white">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#0D4946] font-display text-xs font-extrabold text-[#F6B25E]">
                        {item.step}
                      </span>
                      <ArrowRight className="hidden h-4 w-4 text-[#138985]/45 lg:block" />
                    </div>
                    <h3 className="mt-4 font-display text-base font-bold text-[#0D4946]">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#526A68]">
                      {item.desc}
                    </p>
                  </div>
                </Card>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </RevealSection>
      </section>

      {/* E. Job Categories */}
      <RevealSection className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge variant="teal">Local Trades &amp; Skills</Badge>
            <h2 className="mt-3 font-display text-2xl font-extrabold text-[#0D4946] sm:text-3xl">
              {t.sections.popularCategories}
            </h2>
            <p className="mt-1.5 text-sm text-[#526A68]">
              Browse verified openings across essential daily-wage and skilled trades.
            </p>
          </div>
          {additionalCategories.length > 0 && (
            <button
              type="button"
              onClick={() => setShowAllCategories((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5DFD1] bg-white px-4 py-2 text-xs font-semibold text-[#0D4946] shadow-2xs transition hover:border-[#138985] hover:bg-[#FAF7F0]"
            >
              {showAllCategories
                ? 'Show Top 10 Categories'
                : `View All ${categories.length} Trades`}
            </button>
          )}
        </div>

        <StaggerGrid className="mt-8 grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-5">
          {FEATURED_CATEGORY_META.map((cat) => {
            const dbCat = categories.find((c) => c.slug === cat.slug);
            const displayLabel =
              language === 'en' || !dbCat ? cat.labelEn : getCategoryLabel(dbCat, language);
            const IconComp = cat.icon;
            return (
              <StaggerItem key={cat.slug}>
                <Link
                  href={`/find-jobs?category=${encodeURIComponent(cat.slug)}`}
                  className="group block h-full rounded-2xl border border-[#E5DFD1] bg-white p-4 shadow-2xs transition-all duration-150 hover:-translate-y-1 hover:border-[#138985] hover:shadow-md"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FAF7F0] text-[#0D4946] transition group-hover:bg-[#138985]/12 group-hover:text-[#138985]">
                    <IconComp className="h-5 w-5" />
                  </div>
                  <p className="mt-3 font-display text-sm font-bold text-[#0D4946] group-hover:text-[#138985]">
                    {displayLabel}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-[#526A68]">
                    {dbCat?.description ?? cat.desc}
                  </p>
                </Link>
              </StaggerItem>
            );
          })}
        </StaggerGrid>

        <AnimatePresence>
          {showAllCategories && additionalCategories.length > 0 && (
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
              className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5"
            >
              {additionalCategories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/find-jobs?category=${encodeURIComponent(cat.slug)}`}
                  className="rounded-xl border border-[#E5DFD1] bg-white px-4 py-3 text-xs font-semibold text-[#0F2928] transition hover:border-[#138985] hover:text-[#138985]"
                >
                  {getCategoryLabel(cat, language)}
                </Link>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </RevealSection>

      {/* F. Featured Jobs */}
      <section className="border-y border-[#E5DFD1] bg-white py-16">
        <RevealSection className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge variant={dataSource === 'sample_preview' ? 'amber' : 'teal'}>
                {dataSource === 'sample_preview'
                  ? 'Sample Preview Listings'
                  : 'Verified Live Openings'}
              </Badge>
              <h2 className="mt-3 font-display text-2xl font-extrabold text-[#0D4946] sm:text-3xl">
                Featured Local Jobs
              </h2>
              <p className="mt-1 text-sm text-[#526A68]">
                {dataSource === 'sample_preview'
                  ? 'Clearly labelled sample opportunities shown until employers publish live listings.'
                  : 'Open daily-wage and short-term work published by local businesses and contractors.'}
              </p>
            </div>
            <Link
              href="/find-jobs"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0D4946] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#093533]"
            >
              View All Jobs &amp; Google Maps <ArrowRight className="h-4 w-4 text-[#E47B00]" />
            </Link>
          </div>

          <StaggerGrid className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {featuredJobs.slice(0, 4).map((job) => (
              <StaggerItem key={job.id}>
                <JobCard job={job} />
              </StaggerItem>
            ))}
          </StaggerGrid>
        </RevealSection>
      </section>

      {/* G. Trust & Safety Section + AI Explanation */}
      <RevealSection className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <Badge variant="teal">
              <ShieldCheck className="h-3.5 w-3.5 text-[#138985]" />
              Safety &amp; Fair Pay Standard
            </Badge>
            <h2 className="mt-3 font-display text-2xl font-extrabold text-[#0D4946] sm:text-3xl">
              {t.sections.trustTitle}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#526A68] sm:text-base">
              Daily-wage hiring works only when workers feel protected and employers can verify
              reliability quickly. Security, privacy isolation, and clear pay sit at the core of
              UdyogaMitra.
            </p>

            {/* Transparent AI Match Summary Card */}
            <div className="mt-6 rounded-2xl border border-[#E5DFD1] bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D4946]">
                  <Sparkles className="h-4 w-4 text-[#E47B00]" />
                  {t.sections.aiMatchingTitle}
                </span>
                <span className="rounded-full bg-[#138985]/12 px-2.5 py-0.5 text-xs font-extrabold text-[#0D4946]">
                  92% Match Score
                </span>
              </div>
              <div className="mt-4 space-y-2.5 text-xs text-[#526A68]">
                {[
                  { label: 'Skills Overlap (Masonry, Painting, Site Prep)', pts: '38 / 40 pts', pct: 95, color: 'bg-[#0D4946]' },
                  { label: 'Work Radius Proximity (< 6 km)', pts: '24 / 25 pts', pct: 96, color: 'bg-[#138985]' },
                  { label: 'Daily Wage Benchmark Alignment', pts: '18 / 20 pts', pct: 90, color: 'bg-[#E47B00]' },
                  { label: 'Availability & Shift Fit', pts: '12 / 15 pts', pct: 80, color: 'bg-[#138985]' },
                ].map((bar) => (
                  <div key={bar.label}>
                    <div className="flex items-center justify-between">
                      <span>{bar.label}</span>
                      <span className="font-bold text-[#0D4946]">{bar.pts}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#FAF7F0]">
                      <div className={`h-full rounded-full ${bar.color}`} style={{ width: `${bar.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {TRUST_PILLARS.map((pillar) => (
              <StaggerItem key={pillar.title}>
                <Card className="h-full p-6 hover:-translate-y-0.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FAF7F0] text-[#0D4946]">
                    <pillar.icon className="h-5 w-5 text-[#138985]" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-[#0D4946]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#526A68]">{pillar.desc}</p>
                </Card>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>

        {/* Dual Audience Callouts */}
        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          <Card className="flex flex-col justify-between border-[#138985]/35 bg-white p-7">
            <div>
              <Badge variant="teal">{t.sections.workerBenefits}</Badge>
              <h3 className="mt-3 font-display text-xl font-extrabold text-[#0D4946]">
                Simple, Safe &amp; Dignified Work Discovery
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#526A68]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#138985]" />
                  <span>Voice search and clear daily pay comparisons in English, Kannada, and Hindi.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#138985]" />
                  <span>Digital QR worker profile card and verified completed-shift history.</span>
                </li>
              </ul>
            </div>
            <div className="mt-6">
              <Link
                href="/register/worker"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#E47B00] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#C96A00]"
              >
                Register as Worker <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Card>

          <Card className="flex flex-col justify-between border-[#E5DFD1] bg-white p-7">
            <div>
              <Badge variant="blue">{t.sections.employerBenefits}</Badge>
              <h3 className="mt-3 font-display text-xl font-extrabold text-[#0D4946]">
                Hire Verified Local Talent Without Friction
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#526A68]">
                <li className="flex items-start gap-2.5">
                  <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0D4946]" />
                  <span>Search available local tradespeople by skill, district, and expected daily wage.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0D4946]" />
                  <span>Review AI-ranked applicants, shortlist fast, and track completed shifts cleanly.</span>
                </li>
              </ul>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/register/employer"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0D4946] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#093533]"
              >
                Register as Employer <ArrowRight className="h-4 w-4 text-[#E47B00]" />
              </Link>
              <Link
                href="/find-workers"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#E5DFD1] px-4 py-2.5 text-sm font-semibold text-[#0F2928] transition hover:bg-[#FAF7F0]"
              >
                Browse Workers
              </Link>
            </div>
          </Card>
        </div>
      </RevealSection>

      {/* Sample Community Stories */}
      <section className="border-y border-[#E5DFD1] bg-white py-14">
        <RevealSection className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-extrabold text-[#0D4946]">
              {t.sections.testimonialsTitle}
            </h2>
            <Badge variant="amber">{t.sections.testimonialsNotice}</Badge>
          </div>
          <StaggerGrid className="mt-8 grid gap-6 md:grid-cols-3">
            {SAMPLE_STORIES.map((story) => (
              <StaggerItem key={story.name}>
                <Card className="h-full bg-[#FAF7F0]/40 p-6">
                  <p className="text-sm leading-relaxed text-[#0F2928]">
                    &ldquo;{story.quote}&rdquo;
                  </p>
                  <div className="mt-4 border-t border-[#E5DFD1] pt-3">
                    <p className="font-display text-sm font-bold text-[#0D4946]">{story.name}</p>
                    <p className="text-xs text-[#526A68]">{story.role}</p>
                  </div>
                </Card>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </RevealSection>
      </section>

      {/* FAQ Section */}
      <RevealSection className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <h2 className="text-center font-display text-2xl font-extrabold text-[#0D4946] sm:text-3xl">
          {t.sections.faqTitle}
        </h2>
        <div className="mt-8 space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <Card key={faq.q} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-sm font-bold text-[#0D4946] sm:text-base"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[#526A68] transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#E47B00]' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={prefersReduced ? false : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={prefersReduced ? undefined : { opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden border-t border-[#EFE9DC]"
                    >
                      <div className="px-5 py-4 text-sm leading-relaxed text-[#526A68]">
                        {faq.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            );
          })}
        </div>
      </RevealSection>
    </div>
  );
}
