'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  HardHat,
  IndianRupee,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { getCategoryLabel } from '@/lib/data/seed-taxonomy';
import { Badge, Card, SetupRequiredBanner } from '@/components/ui/Primitives';
import { VoiceSearchButton } from '@/components/jobs/VoiceSearchButton';
import { JobCard } from '@/components/jobs/JobCard';
import type { Job, JobCategory, PlatformStats } from '@/types/domain';

const SAMPLE_STORIES = [
  {
    name: 'Manjunath K. (Sample Story)',
    role: 'Masonry Worker • Mysuru',
    quote:
      'I used voice search in Kannada and found steady brick-masonry work 4 km from home with transparent ₹950/day pay.',
  },
  {
    name: 'Lakshmi Devi (Sample Story)',
    role: 'Housekeeping & Kitchen Helper • Bengaluru',
    quote:
      'Because the platform showed verified employer details and exact shift timings, my family felt safe when I accepted the job.',
  },
  {
    name: 'Sri Ganesh Civil Works (Sample Story)',
    role: 'Local Contractor • Tumakuru',
    quote:
      'Posting urgent helper requirements took 2 minutes, and AI skill matching ranked nearby experienced masons right at the top.',
  },
];

const FAQS = [
  {
    q: 'Is UdyogaMitra free for daily-wage workers?',
    a: 'Yes. Searching for jobs, applying, creating a QR worker profile, and using the AI assistant are 100% free for workers. Never pay any fee to anyone claiming to represent UdyogaMitra.',
  },
  {
    q: 'How does AI job matching calculate the percentage score?',
    a: 'Our hybrid matching engine combines skill overlap (40%), local distance & district match (25%), daily wage alignment (20%), and availability/experience (15%) — and explains every score clearly in Kannada, English, or Hindi.',
  },
  {
    q: 'Are worker home addresses or bank/UPI details shown publicly?',
    a: 'Never. Only approximate working area (district/town) is shown publicly. Payment preferences are isolated in a private database table accessible only to the worker, and contact sharing requires explicit consent.',
  },
  {
    q: 'How can employers earn a Verified Employer badge?',
    a: 'Registered employers can upload GST, Udyam MSME, Shop & Establishment, or Trade License documents from their Employer Dashboard. An administrator reviews and approves the badge.',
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
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (location.trim()) params.set('location', location.trim());
    router.push(`/find-jobs?${params.toString()}`);
  };

  return (
    <div className="bg-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-[#0F3D7A] via-[#134991] to-[#0B2E5C] text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7"
            >
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold tracking-wide text-emerald-300 ring-1 ring-white/20">
                <Sparkles className="h-4 w-4" />
                {t.hero.badge}
              </span>

              <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
                {t.hero.title}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-blue-100 sm:text-lg">
                {t.hero.subtitle}
              </p>

              {/* Quick Search Bar + Voice Input */}
              <form
                onSubmit={handleSearch}
                className="mt-8 rounded-2xl bg-white p-2.5 text-slate-900 shadow-2xl"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="flex flex-1 items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
                    <Search className="h-5 w-5 shrink-0 text-[#0F3D7A]" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t.hero.searchPlaceholder}
                      aria-label={t.hero.searchPlaceholder}
                      className="w-full bg-transparent text-sm font-medium focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-1 items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
                    <MapPin className="h-5 w-5 shrink-0 text-[#15803D]" />
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder={t.hero.locationPlaceholder}
                      aria-label={t.hero.locationPlaceholder}
                      className="w-full bg-transparent text-sm font-medium focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <VoiceSearchButton onTranscript={(text) => setQuery(text)} />
                    <button
                      type="submit"
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#15803D] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#166534] sm:flex-initial"
                    >
                      {t.hero.searchBtn}
                    </button>
                  </div>
                </div>
              </form>

              {/* Primary Role CTAs */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  href="/register/worker"
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg transition hover:bg-emerald-400"
                >
                  <HardHat className="h-5 w-5" />
                  {t.hero.workerCta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/register/employer"
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-bold text-white transition hover:bg-white/20"
                >
                  <Briefcase className="h-5 w-5" />
                  {t.hero.employerCta}
                </Link>
              </div>
            </motion.div>

            {/* Right: Transparent AI Match Example Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-5"
            >
              <div className="rounded-3xl border border-white/20 bg-white p-6 text-slate-900 shadow-2xl">
                <div className="flex items-center justify-between">
                  <Badge variant="blue">
                    <Sparkles className="h-3.5 w-3.5" />
                    AI Match Example
                  </Badge>
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-extrabold text-[#15803D]">
                    92% Compatibility
                  </span>
                </div>

                <div className="mt-4 rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Worker Skills Profile
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    Masonry • Painting • Construction
                  </p>
                  <div className="my-3 border-t border-slate-200" />
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Recommended Job
                  </p>
                  <p className="mt-1 text-base font-extrabold text-[#0F3D7A]">
                    Construction Helper — ₹750–₹900 / day
                  </p>
                </div>

                <div className="mt-4 space-y-2 text-xs text-slate-700">
                  <div className="flex items-center justify-between">
                    <span>Skill Overlap (Construction & Masonry)</span>
                    <span className="font-bold text-[#15803D]">38 / 40 pts</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Local Distance (&lt; 6 km)</span>
                    <span className="font-bold text-[#15803D]">24 / 25 pts</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Daily Wage Alignment</span>
                    <span className="font-bold text-[#15803D]">18 / 20 pts</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Availability Match</span>
                    <span className="font-bold text-[#15803D]">12 / 15 pts</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Setup Banner if DB unconfigured */}
      {!stats.isLiveDatabase && (
        <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
          <SetupRequiredBanner
            title="Live Database Not Connected Yet — Showing Sample Preview Mode"
            message={t.sections.sampleNotice}
          />
        </section>
      )}

      {/* Real Platform Statistics */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
            {t.sections.liveStatsTitle}
          </h2>
          <Badge variant={stats.isLiveDatabase ? 'green' : 'amber'}>
            {stats.isLiveDatabase
              ? 'Live Supabase PostgreSQL Metrics'
              : 'Preview Mode (Connect Supabase for Live Counts)'}
          </Badge>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
          {[
            { label: 'Registered Workers', value: stats.total_workers, icon: Users },
            { label: 'Registered Employers', value: stats.total_employers, icon: Briefcase },
            { label: 'Live Active Jobs', value: stats.active_jobs, icon: HardHat },
            { label: 'Applications Sent', value: stats.total_applications, icon: CheckCircle2 },
            { label: 'Successful Matches', value: stats.successful_matches, icon: Award },
          ].map((stat) => (
            <Card key={stat.label} className="p-4">
              <div className="flex items-center gap-2 text-[#0F3D7A]">
                <stat.icon className="h-5 w-5 text-[#15803D]" />
                <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  {stat.label}
                </span>
              </div>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">{stat.value}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Featured Open / Preview Jobs */}
      <section className="border-y border-slate-200 bg-slate-50 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">
                Latest Local Job Opportunities
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {dataSource === 'sample_preview'
                  ? 'Showing clearly labelled sample preview listings until employers publish live jobs.'
                  : 'Live open listings from registered local employers.'}
              </p>
            </div>
            <Link
              href="/find-jobs"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0F3D7A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A2D5C]"
            >
              Browse All Jobs & Map <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {featuredJobs.slice(0, 4).map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        </div>
      </section>

      {/* Popular Job Categories (All 20 Categories) */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
          {t.sections.popularCategories}
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Tap any category below to view nearby jobs in your trade.
        </p>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/find-jobs?category=${encodeURIComponent(cat.slug)}`}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-[#0F3D7A] hover:bg-blue-50/40 hover:shadow-sm"
            >
              <span className="text-sm font-bold text-slate-900 group-hover:text-[#0F3D7A]">
                {getCategoryLabel(cat, language)}
              </span>
              <span className="mt-1 line-clamp-2 text-xs text-slate-500">
                {cat.description ?? cat.name_en}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-y border-slate-200 bg-slate-50 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {t.sections.howItWorks}
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Create Profile in 2 Minutes',
                desc: 'Register with your mobile number or email in English, Kannada, or Hindi. Select your skills, district, and expected daily wage.',
              },
              {
                step: '02',
                title: 'AI Matches Nearby Fair-Pay Jobs',
                desc: 'See clear match percentages with human-readable reasons, daily wage comparisons, and interactive map locations.',
              },
              {
                step: '03',
                title: 'Apply, Work & Confirm Completion',
                desc: 'Track applications in real time, communicate with contact privacy protection, and build verified work history.',
              },
            ].map((item) => (
              <Card key={item.step} className="p-6">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F3D7A] text-sm font-extrabold text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits for Workers & Employers + AI Explanation */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-2">
          <Card className="border-emerald-200 bg-emerald-50/40 p-7">
            <Badge variant="green">{t.sections.workerBenefits}</Badge>
            <h3 className="mt-3 text-2xl font-extrabold text-slate-900">
              Simple, Safe & Fair for Every Worker
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <IndianRupee className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                <span>Clear daily wage range & comparison with local category benchmarks.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                <span>Private address & payment details stay strictly hidden; verified employer badges.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                <span>Voice search & AI chatbot available in Kannada, English, and Hindi.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                <span>QR profile sharing card and verified digital work completion records.</span>
              </li>
            </ul>
          </Card>

          <Card className="border-blue-200 bg-blue-50/40 p-7">
            <Badge variant="blue">{t.sections.employerBenefits}</Badge>
            <h3 className="mt-3 text-2xl font-extrabold text-slate-900">
              Hire Dependable Local Skilled Workers Faster
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#0F3D7A]" />
                <span>Search available workers by trade skill, district, and expected daily wage.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#0F3D7A]" />
                <span>AI job description generator & applicant compatibility scoring.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F3D7A]" />
                <span>Shortlist, accept, or reject applicants with automatic notifications.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0F3D7A]" />
                <span>Submit GST/MSME/Trade documents to earn an official Verified Badge.</span>
              </li>
            </ul>
          </Card>
        </div>
      </section>

      {/* Clearly Labelled Sample Stories */}
      <section className="border-y border-slate-200 bg-slate-50 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-extrabold text-slate-900">
              {t.sections.testimonialsTitle}
            </h2>
            <Badge variant="amber">{t.sections.testimonialsNotice}</Badge>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {SAMPLE_STORIES.map((story) => (
              <Card key={story.name} className="p-6">
                <p className="text-sm italic leading-relaxed text-slate-700">
                  &ldquo;{story.quote}&rdquo;
                </p>
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <p className="text-sm font-bold text-[#0F3D7A]">{story.name}</p>
                  <p className="text-xs text-slate-500">{story.role}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <h2 className="text-center text-2xl font-extrabold text-slate-900 sm:text-3xl">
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
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-bold text-slate-900"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-slate-500 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600">
                    {faq.a}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
