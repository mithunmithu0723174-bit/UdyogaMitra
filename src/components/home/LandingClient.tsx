'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  Car,
  CheckCircle2,
  ChevronDown,
  Database,
  Globe,
  Hammer,
  HardHat,
  HelpCircle,
  Languages,
  Lock,
  MapPin,
  Mic,
  PackageCheck,
  Paintbrush,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sprout,
  Star,
  TrendingUp,
  UserCheck,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  AccentButton,
  Badge,
  Card,
  PrimaryButton,
  SecondaryButton,
} from '@/components/ui/Primitives';
import {
  FeedbackBanner,
  HorizontalCardCarousel,
  PullToRefresh,
} from '@/components/ui/AppShellPrimitives';
import {
  AnimatedCounter,
  RevealSection,
  StaggerGrid,
  StaggerItem,
} from '@/components/ui/MotionPrimitives';
import { RadialProgressRing } from '@/components/charts/AnalyticsCharts';
import { JobCard } from '@/components/jobs/JobCard';
import { HeroSlider } from '@/components/home/HeroSlider';
import { WelcomeSlides } from '@/components/home/WelcomeSlides';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { getCategoryLabel } from '@/lib/data/seed-taxonomy';
import type { HomepageReviewItem } from '@/lib/data/jobs-repository';
import type { PublicWorkerCardItem } from '@/components/workers/FindWorkersClient';
import type { Job, JobCategory, PlatformStats } from '@/types/domain';

function resolveCategoryIcon(slug: string) {
  switch (slug) {
    case 'construction':
      return HardHat;
    case 'plumbing':
      return Wrench;
    case 'electrical-work':
      return Zap;
    case 'painting':
      return Paintbrush;
    case 'driving':
      return Car;
    case 'agriculture':
      return Sprout;
    case 'masonry':
      return Hammer;
    case 'delivery':
      return PackageCheck;
    case 'cleaning':
      return Sparkles;
    default:
      return Briefcase;
  }
}

function resolveCategoryImage(slug: string): string {
  switch (slug) {
    case 'construction':
      return '/images/cat-construction.jpg';
    case 'masonry':
      return '/images/hero-slide-2.jpg';
    case 'painting':
      return '/images/cat-painting.jpg';
    case 'plumbing':
      return '/images/cat-plumbing.jpg';
    case 'electrical-work':
      return '/images/cat-electrical.jpg';
    case 'agriculture':
    case 'gardening':
      return '/images/cat-agriculture.jpg';
    case 'cleaning':
    case 'housekeeping':
    case 'restaurant-work':
      return '/images/cat-cleaning.jpg';
    case 'driving':
    case 'loading-unloading':
      return '/images/cat-driving.jpg';
    case 'delivery':
      return '/images/cat-delivery.jpg';
    case 'security':
      return '/images/cat-security.jpg';
    case 'carpenter':
    case 'welding':
    case 'factory-work':
      return '/images/hero-slide-3.jpg';
    case 'mechanic':
      return '/images/hero-slide-1.jpg';
    default:
      return '/images/hero-workforce.jpg';
  }
}

const SAMPLE_PREVIEW_STORIES = [
  {
    id: 'sample-story-1',
    rating: 5,
    quote:
      'Finding masonry and helper shifts within 5 km saved daily bus fare and connected directly with verified builders — zero commission deducted.',
    author: 'Raghavendra M.',
    role: 'Mason • Bengaluru North (Sample Preview)',
    initials: 'RM',
  },
  {
    id: 'sample-story-2',
    rating: 5,
    quote:
      'Hiring verified electricians and painters in Mysuru became effortless with AI skill scores, transparent wage bands, and direct messaging.',
    author: 'Cauvery Civil Works',
    role: 'Contractor • Mysuru (Sample Preview)',
    initials: 'CC',
  },
  {
    id: 'sample-story-3',
    rating: 5,
    quote:
      'Switching cleanly between Kannada, Hindi, and English with voice search made daily shift discovery simple for our whole site team.',
    author: 'Sunita Patil',
    role: 'Site Supervisor • Hubballi (Sample Preview)',
    initials: 'SP',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Is UdyogaMitra completely free for daily-wage workers?',
    a: 'Yes. Workers register free using mobile OTP or email, build a verified QR skill profile, receive AI job match scores, and apply to nearby jobs with zero commission or hidden fees.',
  },
  {
    q: 'How do I sign in using my Indian mobile number (+91)?',
    a: 'Open Login or Register, choose the Mobile OTP tab, enter your 10-digit +91 mobile number, complete the anti-spam verification check, and enter the 6-digit SMS code sent via Supabase Auth.',
  },
  {
    q: 'How are employers and worker profiles verified?',
    a: 'Employers submit GST, Udyam MSME, or Shop License documents through the Verification tab, and UdyogaMitra administrators review submissions before issuing the Verified Employer badge.',
  },
  {
    q: 'Are worker contact numbers protected from public scraping?',
    a: 'Yes. Phone numbers stay masked for unauthenticated visitors and are protected by PostgreSQL Row Level Security (RLS). Direct contact is revealed only within authorized application workflows.',
  },
  {
    q: 'Can I browse jobs in Kannada, Hindi, or English?',
    a: 'Yes. Use the language switcher in the top navigation bar at any time to switch interface copy and job category names across English, Kannada (ಕನ್ನಡ), and Hindi (हिन्दी).',
  },
];

const WORKER_AVATAR_GRADIENTS = [
  'from-[#064E46] to-[#0D9488]',
  'from-[#0F766E] to-[#10B981]',
  'from-[#EA580C] to-[#F97316]',
  'from-[#042B27] to-[#059669]',
];

export function LandingClient({
  stats,
  categories,
  jobs,
  jobsSource,
  workers = [],
  workersSource = 'sample_preview',
  reviews = [],
  reviewsSource = 'sample_preview',
}: {
  stats: PlatformStats;
  categories: JobCategory[];
  jobs: Job[];
  jobsSource: 'supabase' | 'sample_preview';
  workers?: PublicWorkerCardItem[];
  workersSource?: 'supabase' | 'sample_preview';
  reviews?: HomepageReviewItem[];
  reviewsSource?: 'supabase' | 'sample_preview';
}) {
  const { language, t } = useLanguage();
  const router = useRouter();
  const prefersReduced = useReducedMotion();

  const [query, setQuery] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState('');
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [tourOpen, setTourOpen] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  const handleToggleSave = async (jobId: string) => {
    const currentlySaved = savedIds.has(jobId);
    try {
      const res = await fetch(
        currentlySaved ? `/api/saved-jobs?jobId=${encodeURIComponent(jobId)}` : '/api/saved-jobs',
        {
          method: currentlySaved ? 'DELETE' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: currentlySaved ? undefined : JSON.stringify({ jobId }),
        }
      );
      if (res.status === 401 || res.status === 403) {
        setFeedback({
          tone: 'info',
          message: 'Sign in as a Worker to save jobs to your Saved Jobs list.',
        });
        return;
      }
      if (!res.ok) {
        setFeedback({
          tone: 'error',
          message: 'Could not update saved job. Please try again.',
        });
        return;
      }
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (currentlySaved) next.delete(jobId);
        else next.add(jobId);
        return next;
      });
      setFeedback({
        tone: 'success',
        message: currentlySaved
          ? 'Removed from Saved Jobs.'
          : 'Job saved to your Saved Jobs list.',
      });
    } catch {
      setFeedback({ tone: 'error', message: 'Network error while saving job.' });
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (location.trim()) params.set('location', location.trim());
    if (category) params.set('category', category);
    router.push(`/find-jobs${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const handleVoiceSearch = () => {
    if (typeof window === 'undefined') return;
    type SpeechCtor = new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onerror: (() => void) | null;
      onend: (() => void) | null;
      start: () => void;
    };
    const w = window as unknown as {
      SpeechRecognition?: SpeechCtor;
      webkitSpeechRecognition?: SpeechCtor;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceNote(
        'Voice typing is unavailable in this browser. Type your skill or location instead.'
      );
      return;
    }
    setVoiceNote(null);
    setListening(true);
    const recognition = new Ctor();
    recognition.lang = language === 'kn' ? 'kn-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript?.trim();
      if (spoken) {
        setQuery(spoken);
        setVoiceNote(`Heard: "${spoken}"`);
      }
    };
    recognition.onerror = () => {
      setVoiceNote('Could not capture audio. Please type your job skill directly.');
    };
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const featuredJobs = jobs.slice(0, 6);
  const topMatchPreview = featuredJobs[0];
  const communityItems =
    reviewsSource === 'supabase' && reviews.length > 0
      ? reviews.map((rev, i) => ({
          id: rev.id,
          rating: rev.rating,
          text: rev.comment,
          author: `Verified Member #${i + 1}`,
          footerLabel: `Verified Completion Review • ${new Date(rev.created_at).toLocaleDateString()}`,
          initials: 'VM',
          isSample: false,
        }))
      : SAMPLE_PREVIEW_STORIES.map((story) => ({
          id: story.id,
          rating: story.rating,
          text: story.quote,
          author: story.author,
          footerLabel: story.role,
          initials: story.initials,
          isSample: true,
        }));

  return (
    <PullToRefresh onRefresh={() => router.refresh()}>
      <div className="bg-[#F4F8F7] text-[#0B2421]">
        {/* 0. First-Time Welcome Tour */}
        <WelcomeSlides manualOpen={tourOpen} onDismiss={() => setTourOpen(false)} />

        {/* 1. Split-Screen Animated Hero Section */}
        <HeroSlider stats={stats} onOpenTour={() => setTourOpen(true)} />

        {/* 2. Floating Command Search Deck & Live Job Matching Preview */}
        <section className="relative z-20 mx-auto -mt-12 max-w-6xl px-4 sm:px-6">
          <div className="rounded-[2rem] border border-white bg-white/95 p-5 shadow-[0_28px_70px_-24px_rgba(6,78,70,0.28)] backdrop-blur-xl sm:p-6">
            <form onSubmit={handleSearch} className="grid gap-3 lg:grid-cols-12">
              <div className="relative lg:col-span-4">
                <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#0D9488]" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Skill or trade (e.g. electrician, masonry)"
                  aria-label="Job keyword or skill search"
                  className="h-12 w-full rounded-2xl border border-[#D8E5E2] bg-[#F4F8F7] pl-10 pr-11 text-sm font-medium text-[#0B2421] outline-none transition focus:border-[#0D9488] focus:bg-white focus:ring-2 focus:ring-[#10B981]/15"
                />
                <button
                  type="button"
                  onClick={handleVoiceSearch}
                  aria-label="Voice skill search"
                  title="Speak skill keyword"
                  className={`absolute right-2 top-2 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl transition ${
                    listening
                      ? 'bg-[#F97316] text-white'
                      : 'text-[#46635F] hover:bg-[#10B981]/15 hover:text-[#064E46]'
                  }`}
                >
                  <Mic className="h-4 w-4" />
                </button>
              </div>

              <div className="relative lg:col-span-3">
                <MapPin className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#F97316]" />
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City, town, district, or PIN"
                  aria-label="Location search"
                  className="h-12 w-full rounded-2xl border border-[#D8E5E2] bg-[#F4F8F7] pl-10 pr-3 text-sm font-medium text-[#0B2421] outline-none transition focus:border-[#0D9488] focus:bg-white focus:ring-2 focus:ring-[#10B981]/15"
                />
              </div>

              <div className="lg:col-span-3">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  aria-label="Job category search"
                  className="h-12 w-full rounded-2xl border border-[#D8E5E2] bg-[#F4F8F7] px-3.5 text-sm font-semibold text-[#0B2421] outline-none transition focus:border-[#0D9488] focus:bg-white"
                >
                  <option value="">All Job Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>
                      {getCategoryLabel(cat, language)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <AccentButton type="submit" className="h-12 w-full rounded-2xl">
                  {t.hero.searchBtn}
                </AccentButton>
              </div>
            </form>

            {voiceNote && (
              <p className="mt-2.5 text-xs font-semibold text-[#0D9488]">{voiceNote}</p>
            )}

            {/* Quick Live Job Matching Preview Strip */}
            {topMatchPreview && (
              <div className="mt-5 grid items-center gap-4 rounded-2xl border border-[#D8E5E2] bg-gradient-to-r from-[#ECFDF5] via-[#F4FBF9] to-[#FFF7ED] p-4 md:grid-cols-12">
                <div className="flex items-center gap-3 md:col-span-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#064E46] to-[#0D9488] text-white shadow-sm">
                    <Sparkles className="h-5 w-5 text-[#FDBA74]" />
                  </div>
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#059669]">
                      Live Job Match Preview
                    </p>
                    <p className="font-display text-sm font-extrabold text-[#064E46]">
                      {topMatchPreview.title}
                    </p>
                    <p className="text-xs text-[#46635F]">{topMatchPreview.work_location}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 md:col-span-5">
                  <Badge variant="green">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#059669]" />
                    ₹{topMatchPreview.daily_wage_min}–₹{topMatchPreview.daily_wage_max}/day
                  </Badge>
                  <Badge variant={jobsSource === 'supabase' ? 'teal' : 'amber'}>
                    {jobsSource === 'supabase' ? 'Live Database' : 'Sample Preview'}
                  </Badge>
                  {topMatchPreview.required_skills.slice(0, 2).map((sk) => (
                    <span
                      key={sk}
                      className="rounded-full border border-[#CBDAD6] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#064E46]"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-3 md:col-span-3 md:justify-end">
                  <div className="scale-90">
                    <RadialProgressRing
                      percentage={92}
                      label="Skill Fit"
                      accentColor="#059669"
                    />
                  </div>
                  <Link
                    href={`/jobs/${topMatchPreview.id}`}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#064E46] text-white transition hover:bg-[#0D9488]"
                    aria-label={`Inspect ${topMatchPreview.title}`}
                  >
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3. Animated Real Database Statistics Section */}
        <RevealSection className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6">
          <div className="relative overflow-hidden rounded-[2.25rem] bg-hero-mesh p-7 text-white shadow-[0_28px_70px_-24px_rgba(3,31,28,0.55)] sm:p-10">
            <div className="bg-aurora-grid pointer-events-none absolute inset-0 opacity-35" />
            <div className="relative">
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <Badge variant="glass">
                    <Database className="h-3.5 w-3.5 text-[#34D399]" />
                    {stats.isLiveDatabase
                      ? 'Live Supabase Database Statistics'
                      : 'Database Metrics Ready'}
                  </Badge>
                  <h2 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-4xl">
                    Platform Activity Across Districts
                  </h2>
                </div>
                <Link
                  href="/find-jobs"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white hover:text-[#064E46]"
                >
                  Explore active openings
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: 'Registered Workers',
                    value: stats.total_workers,
                    icon: Users,
                    chip: 'bg-emerald-400/15 text-[#34D399] ring-emerald-400/25',
                    hint: 'Verified profiles & skills',
                  },
                  {
                    label: 'Available Jobs',
                    value: stats.active_jobs,
                    icon: Briefcase,
                    chip: 'bg-teal-400/15 text-[#2DD4BF] ring-teal-400/25',
                    hint: 'Open daily & contract shifts',
                  },
                  {
                    label: 'Successful Connections',
                    value: stats.successful_matches,
                    icon: TrendingUp,
                    chip: 'bg-orange-400/15 text-[#FB923C] ring-orange-400/25',
                    hint: 'Direct worker–employer hires',
                  },
                  {
                    label: 'Registered Employers',
                    value: stats.total_employers,
                    icon: Building2,
                    chip: 'bg-emerald-400/15 text-[#6EE7B7] ring-emerald-400/25',
                    hint: 'Contractors, sites & shops',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <StaggerItem key={item.label}>
                      <div className="glass-dark group rounded-3xl p-5 transition duration-250 hover:-translate-y-1 hover:border-emerald-300/35">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold uppercase tracking-wider text-emerald-100/75">
                            {item.label}
                          </p>
                          <span
                            className={`flex h-11 w-11 items-center justify-center rounded-2xl ring-1 ${item.chip}`}
                          >
                            <Icon className="h-5 w-5" />
                          </span>
                        </div>
                        <p className="mt-3 font-display text-4xl font-extrabold tabular-nums text-white">
                          <AnimatedCounter value={item.value} />
                        </p>
                        <p className="mt-1.5 text-xs font-medium text-emerald-100/65">
                          {item.hint}
                        </p>
                      </div>
                    </StaggerItem>
                  );
                })}
              </StaggerGrid>
            </div>
          </div>
        </RevealSection>

        {/* 4. Popular Job Categories with High-Res Editorial Photography */}
        <RevealSection className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge variant="teal">
                <Sparkles className="h-3.5 w-3.5 text-[#F97316]" />
                {t.sections.popularCategories}
              </Badge>
              <h2 className="mt-2 font-display text-3xl font-extrabold text-[#064E46] sm:text-4xl">
                Explore Skilled &amp; Daily-Wage Trades
              </h2>
            </div>
            <Link
              href="/find-jobs"
              className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#0D9488] hover:text-[#064E46]"
            >
              Browse all {categories.length} trades <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <StaggerGrid className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {categories.slice(0, 10).map((cat) => {
              const Icon = resolveCategoryIcon(cat.slug);
              const imgSrc = resolveCategoryImage(cat.slug);
              return (
                <StaggerItem key={cat.id}>
                  <Link
                    href={`/find-jobs?category=${encodeURIComponent(cat.slug)}`}
                    className="group relative block aspect-[4/3] overflow-hidden rounded-3xl border border-[#D8E5E2] bg-[#064E46] shadow-[0_14px_34px_-18px_rgba(6,78,70,0.35)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_48px_-18px_rgba(6,78,70,0.45)]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imgSrc}
                      alt={getCategoryLabel(cat, language)}
                      loading="lazy"
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-110"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#031F1C]/92 via-[#064E46]/35 to-transparent"
                    />
                    <span className="absolute left-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-xl border border-white/25 bg-white/15 text-white backdrop-blur-md transition group-hover:bg-[#F97316] group-hover:border-[#F97316]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="absolute inset-x-3.5 bottom-3.5 text-white">
                      <p className="font-display text-base font-extrabold leading-tight">
                        {getCategoryLabel(cat, language)}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-emerald-100/80">
                        {cat.description}
                      </p>
                    </div>
                  </Link>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </RevealSection>

        {/* 5. Featured & Recently Posted Jobs */}
        <RevealSection className="border-y border-[#D8E5E2] bg-white py-16">
          <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6">
            {feedback && (
              <FeedbackBanner
                tone={feedback.tone}
                message={feedback.message}
                onDismiss={() => setFeedback(null)}
              />
            )}

            <HorizontalCardCarousel
              items={featuredJobs}
              keyExtractor={(job) => job.id}
              badge={
                <Badge variant={jobsSource === 'supabase' ? 'green' : 'amber'}>
                  {jobsSource === 'supabase'
                    ? 'Live Database Listings'
                    : 'Sample Preview Listings'}
                </Badge>
              }
              title="Featured & Recently Posted Jobs"
              actionSlot={
                <Link href="/find-jobs">
                  <PrimaryButton>
                    View All Open Jobs <ArrowRight className="h-4 w-4" />
                  </PrimaryButton>
                </Link>
              }
              slidesPerViewMobile={1.12}
              slidesPerViewTablet={2}
              slidesPerViewDesktop={3}
              showDots
              ariaLabel="Featured Jobs"
              renderItem={(job) => (
                <JobCard
                  job={job}
                  isSaved={savedIds.has(job.id)}
                  onToggleSave={handleToggleSave}
                />
              )}
            />
          </div>
        </RevealSection>

        {/* 6. Visual Step-by-Step How UdyogaMitra Works */}
        <RevealSection className="bg-dot-matrix py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <Badge variant="saffron">Simple 3-Step Hiring &amp; Job Workflow</Badge>
                <h2 className="mt-2 font-display text-3xl font-extrabold text-[#064E46] sm:text-4xl">
                  How UdyogaMitra Works
                </h2>
              </div>
              <Link href="/how-it-works">
                <SecondaryButton>
                  View Detailed Walkthrough <ArrowRight className="h-4 w-4" />
                </SecondaryButton>
              </Link>
            </div>

            <div className="relative grid gap-6 md:grid-cols-3">
              {/* Connecting Horizontal Gradient Line (Desktop) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-16 right-16 top-12 hidden h-0.5 bg-gradient-to-r from-[#064E46] via-[#10B981] to-[#F97316] opacity-35 md:block"
              />
              {[
                {
                  step: '01',
                  title: 'Register via Mobile OTP or Email',
                  desc: 'Verify your +91 mobile number or email, choose Worker or Employer role, and build your skill profile in under 3 minutes.',
                  icon: UserCheck,
                  chip: 'OTP • Password • EN/KN/HI',
                  accent: 'from-[#064E46] to-[#0D9488]',
                },
                {
                  step: '02',
                  title: 'Discover & Match Nearby Shifts',
                  desc: 'Filter openings by daily wage, skill, or Google Maps travel radius with instant AI compatibility percentages.',
                  icon: Sparkles,
                  chip: 'AI Score • Map Pin Radius',
                  accent: 'from-[#0D9488] to-[#10B981]',
                },
                {
                  step: '03',
                  title: 'Connect Safely & Confirm Payouts',
                  desc: 'Apply or invite workers directly inside UdyogaMitra, share QR resumes, and confirm completed shifts with zero fees.',
                  icon: ShieldCheck,
                  chip: 'QR Card • Verified Proof',
                  accent: 'from-[#F97316] to-[#EA580C]',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.step} className="relative overflow-hidden bg-white p-7">
                    <div className="flex items-center justify-between">
                      <span
                        className={`relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${item.accent} text-white shadow-lg`}
                      >
                        <Icon className="h-6 w-6" />
                      </span>
                      <span className="font-display text-5xl font-extrabold text-[#064E46]/10">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="mt-5 font-display text-xl font-extrabold text-[#064E46]">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#46635F]">{item.desc}</p>
                    <div className="mt-5 inline-flex items-center rounded-xl border border-[#D8E5E2] bg-[#F4F8F7] px-3 py-1.5 text-xs font-bold text-[#064E46]">
                      {item.chip}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </RevealSection>

        {/* 7. Find Skilled Workers Showcase */}
        <RevealSection className="border-y border-[#D8E5E2] bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <HorizontalCardCarousel
              items={workers.slice(0, 6)}
              keyExtractor={(w) => w.id}
              badge={
                <Badge variant={workersSource === 'supabase' ? 'green' : 'amber'}>
                  {workersSource === 'supabase'
                    ? 'Verified Local Talent'
                    : 'Sample Skilled Worker Previews'}
                </Badge>
              }
              title="Recommended Skilled Tradespeople"
              subtitle="Electricians, plumbers, masons, painters, and carpenters ready for verified hiring."
              actionSlot={
                <Link href="/find-workers">
                  <AccentButton>
                    Browse All Workers <ArrowRight className="h-4 w-4" />
                  </AccentButton>
                </Link>
              }
              slidesPerViewMobile={1.12}
              slidesPerViewTablet={2}
              slidesPerViewDesktop={3}
              showDots
              ariaLabel="Recommended Skilled Workers"
              renderItem={(w, idx) => {
                const initials = w.full_name
                  .split(' ')
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join('')
                  .toUpperCase();
                const grad = WORKER_AVATAR_GRADIENTS[idx % WORKER_AVATAR_GRADIENTS.length];
                return (
                  <Card className="flex h-full flex-col justify-between bg-[#F9FCFB] p-6">
                    <div>
                      <div className="mb-4 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${grad} font-display text-sm font-extrabold text-white shadow-md`}
                          >
                            {initials}
                          </span>
                          <div>
                            <h3 className="font-display text-base font-extrabold text-[#064E46]">
                              {w.full_name}
                            </h3>
                            <p className="flex items-center gap-1 text-xs font-medium text-[#46635F]">
                              <MapPin className="h-3.5 w-3.5 text-[#F97316]" />
                              {w.current_location_approx || `${w.city_or_village}, ${w.district}`}
                            </p>
                          </div>
                        </div>
                        <Badge variant={w.is_available ? 'green' : 'neutral'}>
                          {w.is_available ? 'Open' : 'Busy'}
                        </Badge>
                      </div>

                      <div className="mb-3 flex flex-wrap gap-1.5">
                        <Badge variant={w.isDemo ? 'amber' : 'teal'}>
                          {w.isDemo ? 'Sample Preview' : 'Registered Worker'}
                        </Badge>
                        {w.reliability_score > 0 && (
                          <Badge variant="neutral">
                            <Star className="h-3 w-3 fill-[#F97316] text-[#F97316]" />
                            {w.reliability_score}
                          </Badge>
                        )}
                      </div>

                      <p className="line-clamp-2 text-sm leading-relaxed text-[#46635F]">
                        {w.bio_ai_enhanced || w.previous_experience}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {w.skills.slice(0, 4).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-lg border border-[#10B981]/25 bg-white px-2.5 py-1 text-xs font-bold text-[#064E46]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[#D8E5E2] pt-3.5 text-xs font-bold">
                      <span className="text-[#064E46]">
                        {w.expected_daily_wage ? `₹${w.expected_daily_wage}/day` : 'Negotiable'} •{' '}
                        {w.experience_years} yrs exp
                      </span>
                      <Link
                        href="/find-workers"
                        className="inline-flex items-center gap-1 text-[#0D9488] hover:text-[#064E46]"
                      >
                        Hire <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </Card>
                );
              }}
            />
          </div>
        </RevealSection>

        {/* 8. Why Choose UdyogaMitra — Asymmetric SaaS Bento Grid */}
        <RevealSection className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="mb-10 text-center">
            <Badge variant="teal">Why Choose UdyogaMitra</Badge>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-[#064E46] sm:text-4xl">
              Built Like a Modern Marketplace. Designed for Real Work.
            </h2>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* For Workers — Deep Emerald Feature Card */}
            <div className="relative overflow-hidden rounded-[2rem] bg-hero-mesh p-8 text-white shadow-[0_24px_60px_-22px_rgba(3,31,28,0.5)] lg:col-span-6">
              <div className="bg-aurora-grid pointer-events-none absolute inset-0 opacity-30" />
              <div className="relative">
                <Badge variant="glass">For Workers</Badge>
                <h3 className="mt-4 font-display text-2xl font-extrabold sm:text-3xl">
                  Dignified Daily Work With Transparent Pay
                </h3>
                <ul className="mt-5 space-y-3 text-sm text-emerald-100/85">
                  {[
                    'One-tap apply using your saved trade skills and expected wage.',
                    'Food, stay, and emergency shift badges displayed clearly upfront.',
                    'Shareable QR work resume showing verified completions.',
                    'Zero middleman deductions — direct agreement with employers.',
                  ].map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#34D399]" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/register/worker" className="mt-7 inline-block">
                  <AccentButton>
                    Create Worker Profile <ArrowRight className="h-4 w-4" />
                  </AccentButton>
                </Link>
              </div>
            </div>

            {/* For Employers — Orange Accent Card */}
            <div className="relative overflow-hidden rounded-[2rem] border border-[#F97316]/25 bg-gradient-to-br from-[#FFF7ED] via-white to-[#FFEDD5] p-8 text-[#0B2421] shadow-[0_20px_50px_-22px_rgba(249,115,22,0.22)] lg:col-span-6">
              <div className="relative">
                <Badge variant="saffron">For Employers</Badge>
                <h3 className="mt-4 font-display text-2xl font-extrabold text-[#064E46] sm:text-3xl">
                  Hire Dependable Local Trades Faster
                </h3>
                <ul className="mt-5 space-y-3 text-sm text-[#46635F]">
                  {[
                    'Post site, factory, or home requirements with exact GPS map pin.',
                    'Ranked applicant lists sorted by AI skill compatibility percentage.',
                    'Submit GST or ID documents once to earn a Verified Employer badge.',
                    'Track attendance confirmations and completed hires cleanly.',
                  ].map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5">
                      <Award className="mt-0.5 h-5 w-5 shrink-0 text-[#EA580C]" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/register/employer" className="mt-7 inline-block">
                  <PrimaryButton>
                    Start Hiring Free <ArrowRight className="h-4 w-4" />
                  </PrimaryButton>
                </Link>
              </div>
            </div>

            {/* Trust Pillars Mini Bento Row */}
            {[
              {
                title: 'RLS Database Security',
                desc: 'Strict Supabase Row Level Security guards personal phone numbers & KYC files.',
                icon: Lock,
                tone: 'bg-[#ECFDF5] text-[#059669]',
              },
              {
                title: 'Admin Moderation',
                desc: 'Dedicated RBAC console filters spam, fake wages, and unverified posts.',
                icon: ShieldCheck,
                tone: 'bg-[#E6F7F5] text-[#0D9488]',
              },
              {
                title: 'Multilingual + Voice',
                desc: 'Full English, Kannada (ಕನ್ನಡ), and Hindi (हिन्दी) with voice skill search.',
                icon: Languages,
                tone: 'bg-[#FFF7ED] text-[#EA580C]',
              },
              {
                title: 'Android & Maps Ready',
                desc: 'Capacitor mobile app experience with GPS radius pins and offline support.',
                icon: Smartphone,
                tone: 'bg-[#ECFDF5] text-[#064E46]',
              },
            ].map((pillar) => {
              const Icon = pillar.icon;
              return (
                <Card key={pillar.title} className="p-5 lg:col-span-3">
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl ${pillar.tone}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <h4 className="mt-4 font-display text-base font-extrabold text-[#064E46]">
                    {pillar.title}
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-[#46635F]">{pillar.desc}</p>
                </Card>
              );
            })}
          </div>
        </RevealSection>

        {/* 9. Testimonials & Community Stories */}
        <RevealSection className="border-y border-[#D8E5E2] bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <HorizontalCardCarousel
              items={communityItems}
              keyExtractor={(item) => item.id}
              badge={
                <Badge
                  variant={
                    reviewsSource === 'supabase' && reviews.length > 0 ? 'green' : 'amber'
                  }
                >
                  {reviewsSource === 'supabase' && reviews.length > 0
                    ? 'Verified Work Completion Reviews'
                    : 'Sample Experience Previews'}
                </Badge>
              }
              title="Trusted Across Local Communities"
              slidesPerViewMobile={1.1}
              slidesPerViewTablet={2}
              slidesPerViewDesktop={3}
              ariaLabel="Community Stories"
              renderItem={(item) => (
                <Card className="relative flex h-full flex-col justify-between bg-[#F9FCFB] p-6">
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex items-center gap-1 text-[#F97316]">
                        {Array.from({ length: Math.max(1, Math.min(5, item.rating)) }).map(
                          (_, i) => (
                            <Star key={i} className="h-4 w-4 fill-current" />
                          )
                        )}
                      </div>
                      {item.isSample && <Badge variant="amber">Sample Preview</Badge>}
                    </div>
                    <p className="text-sm font-medium leading-relaxed text-[#0B2421]">
                      &ldquo;{item.text}&rdquo;
                    </p>
                  </div>
                  <div className="mt-5 flex items-center gap-3 border-t border-[#E7EFED] pt-4">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#064E46] to-[#0D9488] font-display text-xs font-extrabold text-white">
                      {item.initials}
                    </span>
                    <div>
                      <p className="font-display text-sm font-extrabold text-[#064E46]">
                        {item.author}
                      </p>
                      <p className="text-xs text-[#647E7A]">{item.footerLabel}</p>
                    </div>
                  </div>
                </Card>
              )}
            />
          </div>
        </RevealSection>

        {/* 10. Frequently Asked Questions (Modern Split Layout) */}
        <RevealSection className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <Badge variant="teal">
                <HelpCircle className="h-3.5 w-3.5" />
                Frequently Asked Questions
              </Badge>
              <h2 className="mt-3 font-display text-3xl font-extrabold text-[#064E46]">
                Quick Answers for Workers &amp; Employers
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#46635F]">
                Need help registering with +91 OTP, verifying your GST license, or using voice search?
              </p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link href="/assistant">
                  <PrimaryButton>
                    <Sparkles className="h-4 w-4 text-[#FDBA74]" />
                    Ask AI Assistant
                  </PrimaryButton>
                </Link>
                <Link href="/contact">
                  <SecondaryButton>Contact Support</SecondaryButton>
                </Link>
              </div>
            </div>

            <div className="space-y-3 lg:col-span-8">
              {FAQ_ITEMS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <Card key={faq.q} className="overflow-hidden bg-white">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left font-display text-base font-extrabold text-[#064E46] transition hover:bg-[#F4F8F7]/70"
                    >
                      <span>{faq.q}</span>
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition ${
                          isOpen
                            ? 'bg-[#064E46] text-white'
                            : 'bg-[#F2F7F6] text-[#064E46]'
                        }`}
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                        />
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={prefersReduced ? false : { opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={prefersReduced ? { opacity: 1 } : { opacity: 0, height: 0 }}
                          transition={{ duration: 0.22 }}
                          className="border-t border-[#E7EFED] bg-[#F9FCFB] px-6 py-4 text-sm leading-relaxed text-[#46635F]"
                        >
                          {faq.a}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </Card>
                );
              })}
            </div>
          </div>
        </RevealSection>

        {/* 11. Premium Full-Width Gradient CTA Banner */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
          <div className="bg-hero-mesh relative overflow-hidden rounded-[2.5rem] p-8 text-white shadow-[0_32px_80px_-24px_rgba(3,31,28,0.6)] sm:p-12 lg:p-16">
            <div className="bg-aurora-grid pointer-events-none absolute inset-0 opacity-35" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-[#F97316]/30 blur-[90px]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 left-12 h-72 w-72 rounded-full bg-[#10B981]/30 blur-[90px]"
            />

            <div className="relative flex flex-col items-center justify-between gap-8 text-center lg:flex-row lg:text-left">
              <div className="max-w-2xl">
                <div className="mb-4 inline-flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                  <Badge variant="glass">
                    <Globe className="h-3.5 w-3.5 text-[#34D399]" />
                    Ready In Minutes
                  </Badge>
                  <Badge variant="glass">
                    <Smartphone className="h-3.5 w-3.5 text-[#FDBA74]" />
                    Web &amp; Android Ready
                  </Badge>
                </div>
                <h2 className="font-display text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
                  Start Discovering Nearby Work or{' '}
                  <span className="text-gradient-emerald">Skilled Trades</span> Today.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-emerald-100/80 sm:text-lg">
                  Join daily-wage workers and verified local employers on UdyogaMitra with protected
                  mobile OTP login, transparent pay, and direct AI matching.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3.5 lg:justify-end">
                <Link href="/find-jobs">
                  <AccentButton className="px-7 py-3.5 text-sm sm:text-base">
                    Find Work Now <ArrowRight className="h-4 w-4" />
                  </AccentButton>
                </Link>
                <Link href="/register">
                  <SecondaryButton className="border-white/30 bg-white/10 px-7 py-3.5 text-sm text-white backdrop-blur-md hover:bg-white hover:text-[#064E46] sm:text-base">
                    Get Started Free
                  </SecondaryButton>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PullToRefresh>
  );
}
