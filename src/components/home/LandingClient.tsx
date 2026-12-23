'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Award,
  Briefcase,
  Building2,
  Car,
  CheckCircle2,
  ChevronDown,
  Database,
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
  Sparkles,
  Sprout,
  Star,
  UserCheck,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import { AccentButton, Badge, Card, PrimaryButton, SecondaryButton } from '@/components/ui/Primitives';
import {
  FeedbackBanner,
  HorizontalCardCarousel,
  PullToRefresh,
} from '@/components/ui/AppShellPrimitives';
import { AnimatedCounter, RevealSection, StaggerGrid, StaggerItem } from '@/components/ui/MotionPrimitives';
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

const SAMPLE_PREVIEW_STORIES = [
  {
    id: 'sample-story-1',
    rating: 5,
    quote:
      'Sample preview scenario: Finding masonry and helper work within 5 km saved daily bus fare and connected directly with local builders.',
    label: 'Daily-Wage Worker Experience (Sample Preview)',
  },
  {
    id: 'sample-story-2',
    rating: 5,
    quote:
      'Sample preview scenario: Hiring verified electricians and painters in Mysuru became simple with skill matching and transparent wage listings.',
    label: 'Local Contractor Experience (Sample Preview)',
  },
  {
    id: 'sample-story-3',
    rating: 5,
    quote:
      'Sample preview scenario: Switching between Kannada, Hindi, and English made posting site jobs effortless across teams.',
    label: 'Multilingual Portal Preview (Sample Preview)',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Is UdyogaMitra completely free for daily-wage workers?',
    a: 'Yes. Workers can register using their mobile OTP or email, build a verified skill profile, receive AI job match scores, and apply to nearby jobs without any commission or hidden platform fees.',
  },
  {
    q: 'How do I sign in using my Indian mobile number (+91)?',
    a: 'Select Login or Register, switch to the Mobile OTP tab, enter your 10-digit +91 mobile number, complete the verification check, and enter the 6-digit SMS code sent via Supabase Auth.',
  },
  {
    q: 'How are employers and worker profiles verified?',
    a: 'Employers submit GST/Shop License or identity documents through the Verification tab, and UdyogaMitra administrators review submissions alongside worker profiles before granting verified badges.',
  },
  {
    q: 'Are worker contact numbers protected from public scraping?',
    a: 'Yes. Phone numbers stay masked for unauthenticated visitors and are protected by PostgreSQL Row Level Security (RLS). Direct contact is revealed only within authorized application & hiring workflows.',
  },
  {
    q: 'Can I browse jobs in Kannada, Hindi, or English?',
    a: 'Yes. Use the language switcher in the top navigation bar at any time to switch interface copy and job category names across English, Kannada (ಕನ್ನಡ), and Hindi (हिन्दी).',
  },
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
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error' | 'info'; message: string } | null>(null);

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
        setFeedback({ tone: 'info', message: 'Sign in as a Worker to save jobs to your Saved Jobs list.' });
        return;
      }
      if (!res.ok) {
        setFeedback({ tone: 'error', message: 'Could not update saved job. Please try again.' });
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
        message: currentlySaved ? 'Removed from Saved Jobs.' : 'Job saved to your Saved Jobs list.',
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
      setVoiceNote('Voice typing is unavailable in this browser. Type your skill or location instead.');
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
  const communityItems =
    reviewsSource === 'supabase' && reviews.length > 0
      ? reviews.map((rev) => ({
          id: rev.id,
          rating: rev.rating,
          text: rev.comment,
          footerLabel: `Verified Completion Review • ${new Date(rev.created_at).toLocaleDateString()}`,
          isSample: false,
        }))
      : SAMPLE_PREVIEW_STORIES.map((story) => ({
          id: story.id,
          rating: story.rating,
          text: story.quote,
          footerLabel: story.label,
          isSample: true,
        }));

  return (
    <PullToRefresh onRefresh={() => router.refresh()}>
      <div className="bg-[#FAF7F0] text-[#173C3A]">
        {/* 0. First-Time User 3-Slide Welcome Tour */}
        <WelcomeSlides manualOpen={tourOpen} onDismiss={() => setTourOpen(false)} />

        {/* 1. Swiper Image Banner Slider */}
        <HeroSlider stats={stats} onOpenTour={() => setTourOpen(true)} />

      {/* 2. Advanced Search Bar */}
      <section className="relative z-10 mx-auto -mt-8 max-w-6xl px-4 sm:px-6">
        <Card className="border-[#0D4946]/15 bg-white p-4 shadow-xl sm:p-6">
          <form onSubmit={handleSearch} className="grid gap-3 lg:grid-cols-12">
            <div className="relative lg:col-span-4">
              <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#526A68]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Skill or trade (e.g. electrician, masonry)"
                aria-label="Job keyword or skill search"
                className="h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] pl-10 pr-10 text-sm text-[#173C3A] outline-none transition focus:border-[#138985] focus:bg-white"
              />
              <button
                type="button"
                onClick={handleVoiceSearch}
                aria-label="Voice skill search"
                title="Speak skill keyword"
                className={`absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-lg transition ${
                  listening
                    ? 'bg-[#E47B00] text-white'
                    : 'text-[#526A68] hover:bg-[#138985]/15 hover:text-[#0D4946]'
                }`}
              >
                <Mic className="h-4 w-4" />
              </button>
            </div>

            <div className="relative lg:col-span-3">
              <MapPin className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#E47B00]" />
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="City, town, district, or PIN"
                aria-label="Location search"
                className="h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] pl-10 pr-3 text-sm text-[#173C3A] outline-none transition focus:border-[#138985] focus:bg-white"
              />
            </div>

            <div className="lg:col-span-3">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Job category search"
                className="h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3.5 text-sm font-medium text-[#173C3A] outline-none transition focus:border-[#138985] focus:bg-white"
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
              <PrimaryButton type="submit" className="h-11 w-full">
                {t.hero.searchBtn}
              </PrimaryButton>
            </div>
          </form>
          {voiceNote && (
            <p className="mt-2.5 text-xs font-medium text-[#526A68]">{voiceNote}</p>
          )}
        </Card>
      </section>

      {/* 3. Real Database Platform Statistics */}
      <RevealSection className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge variant="teal">
              <Database className="h-3.5 w-3.5 text-[#138985]" />
              {stats.isLiveDatabase
                ? 'Live Supabase Database Statistics'
                : 'Database Metrics Ready'}
            </Badge>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-[#173C3A] sm:text-3xl">
              Platform Activity Across Districts
            </h2>
          </div>
          <Link href="/find-jobs" className="text-sm font-semibold text-[#0D4946] hover:text-[#138985]">
            Explore active openings →
          </Link>
        </div>

        <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: 'Registered Workers',
              value: stats.total_workers,
              icon: Users,
              accent: 'bg-[#0D4946]/10 text-[#0D4946]',
            },
            {
              label: 'Available Jobs',
              value: stats.active_jobs,
              icon: Briefcase,
              accent: 'bg-[#138985]/12 text-[#138985]',
            },
            {
              label: 'Successful Connections',
              value: stats.successful_matches,
              icon: CheckCircle2,
              accent: 'bg-[#FFF5E8] text-[#E47B00]',
            },
            {
              label: 'Registered Employers',
              value: stats.total_employers,
              icon: Building2,
              accent: 'bg-[#0D4946]/10 text-[#0D4946]',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <StaggerItem key={item.label}>
                <Card className="flex items-center justify-between p-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#526A68]">
                      {item.label}
                    </p>
                    <p className="mt-1.5 font-display text-3xl font-extrabold text-[#173C3A]">
                      <AnimatedCounter value={item.value} />
                    </p>
                  </div>
                  <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${item.accent}`}>
                    <Icon className="h-6 w-6" />
                  </span>
                </Card>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      </RevealSection>

      {/* 4. 3-Step How UdyogaMitra Works */}
      <RevealSection className="border-y border-[#E5DFD1] bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge variant="saffron">Simple 3-Step Hiring &amp; Job Workflow</Badge>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-[#173C3A] sm:text-3xl">
                How UdyogaMitra Works
              </h2>
            </div>
            <Link href="/how-it-works">
              <SecondaryButton>View Detailed Walkthrough</SecondaryButton>
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Register via Mobile OTP or Email',
                desc: 'Verify your +91 mobile number or email, choose Worker or Employer role, and build your trade profile in under 3 minutes.',
                icon: UserCheck,
              },
              {
                step: '02',
                title: 'Discover & Match Nearby Opportunities',
                desc: 'Filter openings by daily wage, skill, or Google Maps travel radius, with instant AI compatibility percentages.',
                icon: Sparkles,
              },
              {
                step: '03',
                title: 'Connect Safely & Confirm Completion',
                desc: 'Apply or invite workers directly inside UdyogaMitra, track site schedules, and log verified work completions.',
                icon: ShieldCheck,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.step} className="relative overflow-hidden bg-[#FAF7F0] p-6">
                  <span className="font-display text-4xl font-extrabold text-[#0D4946]/12">
                    {item.step}
                  </span>
                  <div className="mt-2 flex h-11 w-11 items-center justify-center rounded-xl bg-[#0D4946] text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-[#173C3A]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#526A68]">{item.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </RevealSection>

      {/* 5. Popular Job Categories — Sideways-Swiping Carousel */}
      <RevealSection className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <HorizontalCardCarousel
          items={categories.slice(0, 10)}
          keyExtractor={(cat) => cat.id}
          badge={<Badge variant="teal">{t.sections.popularCategories}</Badge>}
          title="Explore Skilled & Daily-Wage Trades"
          actionSlot={
            <Link href="/find-jobs" className="text-sm font-semibold text-[#0D4946] hover:text-[#138985]">
              Browse all {categories.length} →
            </Link>
          }
          slidesPerViewMobile={1.4}
          slidesPerViewTablet={3}
          slidesPerViewDesktop={5}
          ariaLabel="Popular Trade Categories"
          renderItem={(cat) => {
            const Icon = resolveCategoryIcon(cat.slug);
            return (
              <Link href={`/find-jobs?category=${encodeURIComponent(cat.slug)}`} className="block h-full">
                <Card className="group flex h-full flex-col justify-between p-4 transition hover:-translate-y-0.5 hover:border-[#138985]">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF8F7] text-[#0D4946] transition group-hover:bg-[#0D4946] group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="mt-4">
                    <p className="font-display text-sm font-bold text-[#173C3A]">
                      {getCategoryLabel(cat, language)}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-[#526A68]">{cat.description}</p>
                  </div>
                </Card>
              </Link>
            );
          }}
        />
      </RevealSection>

      {/* 6. Featured & Recently Posted Jobs — Sideways-Swiping Carousel */}
      <RevealSection className="border-y border-[#E5DFD1] bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-5">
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
                {jobsSource === 'supabase' ? 'Live Database Listings' : 'Sample Preview Listings'}
              </Badge>
            }
            title="Featured & Recently Posted Jobs"
            actionSlot={
              <Link href="/find-jobs">
                <PrimaryButton>View All Open Jobs</PrimaryButton>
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

      {/* 7. Recommended Skilled Workers Showcase — Sideways-Swiping Carousel */}
      <RevealSection className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <HorizontalCardCarousel
          items={workers.slice(0, 6)}
          keyExtractor={(w) => w.id}
          badge={
            <Badge variant={workersSource === 'supabase' ? 'green' : 'amber'}>
              {workersSource === 'supabase' ? 'Verified Local Talent' : 'Sample Skilled Worker Previews'}
            </Badge>
          }
          title="Recommended Skilled Tradespeople"
          subtitle="Electricians, plumbers, masons, painters, and carpenters ready for verified hiring."
          actionSlot={
            <Link href="/find-workers">
              <AccentButton>Browse All Workers</AccentButton>
            </Link>
          }
          slidesPerViewMobile={1.12}
          slidesPerViewTablet={2}
          slidesPerViewDesktop={3}
          showDots
          ariaLabel="Recommended Skilled Workers"
          renderItem={(w) => (
            <Card className="flex h-full flex-col justify-between p-5">
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <Badge variant={w.isDemo ? 'amber' : 'teal'}>
                    {w.isDemo ? 'Sample Preview' : 'Registered Worker'}
                  </Badge>
                  <Badge variant={w.is_available ? 'green' : 'neutral'}>
                    {w.is_available ? 'Available Today' : 'Currently Busy'}
                  </Badge>
                </div>

                <h3 className="font-display text-lg font-bold text-[#173C3A]">{w.full_name}</h3>
                <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#526A68]">
                  <MapPin className="h-3.5 w-3.5 text-[#E47B00]" />
                  {w.current_location_approx || `${w.city_or_village}, ${w.district}`}
                </p>

                <p className="mt-3 text-sm leading-relaxed text-[#526A68]">
                  {w.bio_ai_enhanced || w.previous_experience}
                </p>

                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {w.skills.slice(0, 4).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-[#138985]/30 bg-[#FAF7F0] px-2.5 py-0.5 text-xs font-semibold text-[#0D4946]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#E5DFD1] pt-3 text-xs font-semibold">
                <span className="text-[#0D4946]">
                  {w.expected_daily_wage ? `₹${w.expected_daily_wage}/day` : 'Negotiable'} • {w.experience_years} yrs exp
                </span>
                <Link href="/find-workers" className="text-[#138985] hover:text-[#0D4946]">
                  Hire / Inspect →
                </Link>
              </div>
            </Card>
          )}
        />
      </RevealSection>

      {/* 8. Benefits & Platform Trust Pillars */}
      <RevealSection className="border-y border-[#E5DFD1] bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-[#0D4946]/15 bg-[#FAF7F0] p-6 sm:p-8">
              <Badge variant="teal">For Workers</Badge>
              <h3 className="mt-3 font-display text-2xl font-extrabold text-[#173C3A]">
                Dignified Daily Work With Transparent Pay
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#526A68]">
                {[
                  'One-tap apply using your saved trade skills and expected wage.',
                  'Food, stay, and emergency shift badges displayed upfront.',
                  'Shareable QR work resume showing verified completions.',
                  'Zero middleman deductions — direct agreement with employers.',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#138985]" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="border-[#E47B00]/20 bg-[#FFFBF4] p-6 sm:p-8">
              <Badge variant="saffron">For Employers</Badge>
              <h3 className="mt-3 font-display text-2xl font-extrabold text-[#173C3A]">
                Hire Dependable Local Trades Faster
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-[#526A68]">
                {[
                  'Post site, factory, or household requirements with exact GPS pin.',
                  'Ranked applicant lists ordered by AI skill compatibility percentage.',
                  'Submit GST or ID documents once to earn an admin Verified Employer badge.',
                  'Track attendance confirmations and completed hires cleanly.',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <Award className="mt-0.5 h-4 w-4 shrink-0 text-[#E47B00]" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { title: 'RLS Database Security', desc: 'Strict Supabase Row Level Security guards user privacy.', icon: Lock },
              { title: 'Admin Moderation', desc: 'Dedicated RBAC review queue filters fraudulent job posts.', icon: ShieldCheck },
              { title: 'Multilingual UI', desc: 'Built cleanly in English, Kannada, and Hindi.', icon: Languages },
              { title: 'Google Maps Ready', desc: 'Pinpoint exact worksites and route directions quickly.', icon: MapPin },
            ].map((pillar) => {
              const Icon = pillar.icon;
              return (
                <Card key={pillar.title} className="p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0D4946]/10 text-[#0D4946]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="font-display text-sm font-bold text-[#173C3A]">{pillar.title}</p>
                      <p className="text-xs text-[#526A68]">{pillar.desc}</p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </RevealSection>

      {/* 9. Community Reviews / Sample Experience Previews */}
      <RevealSection className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <HorizontalCardCarousel
          items={communityItems}
          keyExtractor={(item) => item.id}
          badge={
            <Badge variant={reviewsSource === 'supabase' && reviews.length > 0 ? 'green' : 'amber'}>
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
            <Card className="flex h-full flex-col justify-between p-6">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-1 text-[#E47B00]">
                    {Array.from({ length: Math.max(1, Math.min(5, item.rating)) }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  {item.isSample && <Badge variant="amber">Sample Preview</Badge>}
                </div>
                <p className="text-sm leading-relaxed text-[#173C3A]">{item.text}</p>
              </div>
              <p className="mt-4 text-xs font-semibold text-[#526A68]">{item.footerLabel}</p>
            </Card>
          )}
        />
      </RevealSection>

      {/* 10. FAQ Accordion */}
      <RevealSection className="border-t border-[#E5DFD1] bg-white py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="mb-8 text-center">
            <Badge variant="teal">
              <HelpCircle className="h-3.5 w-3.5" />
              Frequently Asked Questions
            </Badge>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-[#173C3A] sm:text-3xl">
              Quick Answers for Workers &amp; Employers
            </h2>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <Card key={faq.q} className="overflow-hidden bg-[#FAF7F0]">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-base font-bold text-[#173C3A] transition hover:bg-white/70"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#0D4946] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={prefersReduced ? false : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={prefersReduced ? { opacity: 1 } : { opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="border-t border-[#E5DFD1]/80 bg-white px-5 py-4 text-sm leading-relaxed text-[#526A68]"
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

      {/* 11. Final Conversion CTA Section */}
      <section className="bg-gradient-to-br from-[#0D4946] via-[#0B3C3A] to-[#082E2C] py-16 text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-8 px-4 text-center sm:px-6 lg:flex-row lg:text-left">
          <div className="max-w-2xl">
            <Badge variant="saffron" className="bg-[#E47B00] text-white">
              Ready In Minutes
            </Badge>
            <h2 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">
              Start Discovering Nearby Work or Skilled Trades Today.
            </h2>
            <p className="mt-3 text-base text-teal-100/85">
              Join workers and verified local employers on UdyogaMitra with protected mobile OTP login, transparent daily wages, and direct matching.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3.5">
            <Link href="/find-jobs">
              <AccentButton className="px-6 py-3">Find Work Now</AccentButton>
            </Link>
            <Link href="/register">
              <SecondaryButton className="border-white/30 bg-white/10 px-6 py-3 text-white hover:bg-white hover:text-[#0D4946]">
                Get Started Free
              </SecondaryButton>
            </Link>
          </div>
        </div>
      </section>
      </div>
    </PullToRefresh>
  );
}
