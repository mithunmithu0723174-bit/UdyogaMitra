'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronDown,
  HardHat,
  HelpCircle,
  IndianRupee,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import HeroSlider from '@/components/home/HeroSlider';
import Services3DSection from '@/components/home/Services3DSection';
import HowItWorks3DSection from '@/components/home/HowItWorks3DSection';
import Impact3DSection from '@/components/home/Impact3DSection';
import Stories3DSection from '@/components/home/Stories3DSection';
import Contact3DSection from '@/components/home/Contact3DSection';
import { JobCard } from '@/components/jobs/JobCard';
import { VoiceSearchButton } from '@/components/jobs/VoiceSearchButton';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { RevealSection } from '@/components/ui/MotionPrimitives';
import type { Job, JobCategory, PlatformStats } from '@/types/domain';
import type { PublicWorkerCardItem } from '@/lib/data/workers-repository';
import type { HomepageReviewItem } from '@/lib/data/jobs-repository';

interface LandingClientProps {
  stats: PlatformStats;
  categories: JobCategory[];
  jobs: Job[];
  jobsSource: 'supabase' | 'sample_preview';
  workers: PublicWorkerCardItem[];
  workersSource: 'supabase' | 'sample_preview';
  reviews: HomepageReviewItem[];
  reviewsSource: 'supabase' | 'sample_preview';
}

const TRENDING_SEARCHES = [
  'Electrician',
  'Masonry',
  'Plumber',
  'Welding',
  'Warehouse',
  'Solar Technician',
];

const FAQ_ITEMS = [
  {
    q: 'Is UdyogaMitra free for job seekers and small entrepreneurs?',
    a: 'Yes. Searching for jobs, creating a verified skill profile, exploring government scheme checklists, and contacting verified employers carry zero registration or placement fees.',
  },
  {
    q: 'How are employers and jobs verified on UdyogaMitra?',
    a: 'Employers verify via mobile OTP and business identity details. Verified badges indicate completed checks by the UdyogaMitra administration portal before listings go live.',
  },
  {
    q: 'Can I use UdyogaMitra in Kannada or voice search?',
    a: 'Yes! Switch between English (EN), ಕನ್ನಡ (KN), and हिन्दी (HI) from the top bar anytime, and tap the microphone button to speak your trade or district.',
  },
  {
    q: 'How do training & government schemes connect with starting a business?',
    a: 'Our Services and Journey sections highlight Kaushalya Karnataka training paths, PM Vishwakarma toolkit support, Mudra Yojana checklists, and MSME hiring onboarding.',
  },
];

export function LandingClient({
  stats,
  categories,
  jobs,
  jobsSource,
  workers,
  workersSource,
  reviews,
  reviewsSource,
}: LandingClientProps) {
  const router = useRouter();
  const { language } = useLanguage();
  const isKn = language === 'kn';

  const [query, setQuery] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (districtFilter.trim()) params.set('district', districtFilter.trim());
    const qs = params.toString();
    router.push(qs ? `/find-jobs?${qs}` : '/find-jobs');
  };

  const featuredJobs = jobs.slice(0, 6);
  const featuredWorkers = workers.slice(0, 6);
  const topCategories = categories.slice(0, 12);

  return (
    <div className="bg-[#0B1026] text-white">
      {/* 1. HERO: 3D Floating City of Opportunity */}
      <HeroSlider stats={stats} />

      {/* QUICK VOICE & TRADE SEARCH BAR */}
      <section
        aria-label="Search local jobs, trades, and districts"
        className="relative z-10 border-b border-white/10 bg-[#0D1533] py-6"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <form
            onSubmit={handleQuickSearch}
            className="glass-indigo flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:items-center sm:p-4"
          >
            <div className="relative flex flex-1 items-center gap-2 rounded-xl border border-white/15 bg-[#090E23]/85 px-3.5 py-1.5">
              <Search className="h-4.5 w-4.5 shrink-0 text-[#2AD1CA]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isKn
                    ? 'ಕೌಶಲ್ಯ ಅಥವಾ ಕೆಲಸ ಹುಡುಕಿ (ಉದಾ: ಎಲೆಕ್ಟ್ರಿಷಿಯನ್, ಪ್ಲಂಬರ್)...'
                    : 'Search job title, skill, or trade (e.g., Electrician, Welder)...'
                }
                className="min-h-10 w-full bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none"
              />
              <VoiceSearchButton
                onTranscript={(text) => setQuery(text)}
                className="shrink-0"
              />
            </div>

            <div className="relative flex items-center gap-2 rounded-xl border border-white/15 bg-[#090E23]/85 px-3.5 py-1.5 sm:w-64">
              <MapPin className="h-4.5 w-4.5 shrink-0 text-[#F59E0B]" />
              <input
                type="text"
                value={districtFilter}
                onChange={(e) => setDistrictFilter(e.target.value)}
                placeholder={isKn ? 'ಜಿಲ್ಲೆ (ಉದಾ: ಬೆಂಗಳೂರು)' : 'District / Town'}
                className="min-h-10 w-full bg-transparent text-sm text-white placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#138985] to-[#2AD1CA] px-6 py-2.5 text-sm font-extrabold text-[#081224] transition hover:brightness-105"
            >
              <span>
                {isKn ? 'ಉದ್ಯೋಗ ಹುಡುಕಿ' : language === 'hi' ? 'नौकरी खोजें' : 'Search Jobs'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-400">Popular searches:</span>
            {TRENDING_SEARCHES.map((item) => (
              <Link
                key={item}
                href={`/find-jobs?q=${encodeURIComponent(item)}`}
                className="rounded-full border border-white/12 bg-white/6 px-3 py-1 text-slate-200 transition hover:border-[#2AD1CA]/60 hover:bg-[#138985]/25 hover:text-white"
              >
                {item}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 2. SERVICES: Interactive 3D Hover / Tap Glass Cards */}
      <Services3DSection />

      {/* 3. HOW IT WORKS: GSAP ScrollTrigger Camera Journey */}
      <HowItWorks3DSection />

      {/* POPULAR SKILL CATEGORIES */}
      <section
        aria-labelledby="categories-heading"
        className="border-t border-white/10 bg-[#0B1026] py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#2AD1CA]/35 bg-[#138985]/20 px-3 py-1 text-xs font-bold text-[#5EEAD4]">
                <Wrench className="h-3.5 w-3.5" />
                {isKn ? 'ವಿಭಾಗಗಳು' : '20+ Trade Verticals'}
              </span>
              <h2
                id="categories-heading"
                className="mt-3 font-display text-2xl font-extrabold text-white sm:text-3xl"
              >
                {isKn ? 'ಜನಪ್ರಿಯ ಉದ್ಯೋಗ ವಿಭಾಗಗಳು' : 'Explore High-Demand Skill Categories'}
              </h2>
            </div>
            <Link
              href="/find-jobs"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#5EEAD4] hover:text-white"
            >
              <span>Browse all openings</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
            {topCategories.map((cat) => {
              const title =
                language === 'kn'
                  ? cat.name_kn
                  : language === 'hi'
                    ? cat.name_hi
                    : cat.name_en;
              return (
                <Link
                  key={cat.id}
                  href={`/find-jobs?category=${encodeURIComponent(cat.slug)}`}
                  className="glass-indigo group rounded-2xl p-4 transition duration-200 hover:-translate-y-1 hover:border-[#2AD1CA]/60 hover:bg-[#152252]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#138985]/25 text-[#5EEAD4]">
                      <HardHat className="h-4.5 w-4.5" />
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#F59E0B]" />
                  </div>
                  <p className="mt-3 font-display text-sm font-bold text-white">
                    {title}
                  </p>
                  {language !== 'kn' && (
                    <p className="mt-0.5 text-[11px] text-slate-400">{cat.name_kn}</p>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. IMPACT: Rising 3D Bar Towers + Count-Up Placeholder & Live Telemetry */}
      <Impact3DSection stats={stats} />

      {/* FEATURED & RECENTLY POSTED JOBS (Preserved JobCard Integration) */}
      <section
        aria-labelledby="featured-jobs-heading"
        className="border-t border-white/10 bg-[#0D1430] py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#F59E0B]/35 bg-[#E47B00]/15 px-3 py-1 text-xs font-bold text-[#FCD34D]">
                <Briefcase className="h-3.5 w-3.5" />
                {jobsSource === 'supabase' ? 'Live Job Feed' : 'Sample Preview Feed'}
              </span>
              <h2
                id="featured-jobs-heading"
                className="mt-3 font-display text-2xl font-extrabold text-white sm:text-3xl"
              >
                Featured &amp; Recently Posted Jobs
              </h2>
            </div>

            <Link
              href="/find-jobs"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/8 px-4 py-2 text-xs font-bold text-white transition hover:border-[#2AD1CA] hover:bg-[#138985]/35"
            >
              <span>View All Open Jobs</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <RevealSection className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredJobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </RevealSection>
        </div>
      </section>

      {/* RECOMMENDED SKILLED TRADESPEOPLE */}
      <section
        aria-labelledby="workers-heading"
        className="border-t border-white/10 bg-[#0B1026] py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#2AD1CA]/35 bg-[#138985]/20 px-3 py-1 text-xs font-bold text-[#5EEAD4]">
                <Users className="h-3.5 w-3.5" />
                {workersSource === 'supabase' ? 'Verified Directory' : 'Sample Worker Cards'}
              </span>
              <h2
                id="workers-heading"
                className="mt-3 font-display text-2xl font-extrabold text-white sm:text-3xl"
              >
                Recommended Skilled Tradespeople
              </h2>
            </div>

            <Link
              href="/find-workers"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/8 px-4 py-2 text-xs font-bold text-white transition hover:border-[#F59E0B] hover:bg-[#E47B00]"
            >
              <span>Explore Worker Directory</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredWorkers.map((worker) => (
              <article
                key={worker.id}
                className="glass-indigo flex flex-col justify-between rounded-3xl p-5 transition hover:-translate-y-1 hover:border-[#2AD1CA]/55"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-bold text-white">
                        {worker.full_name}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-300">
                        <MapPin className="h-3.5 w-3.5 text-[#F59E0B]" />
                        {worker.district}, {worker.city_or_village}
                      </p>
                    </div>
                    <span className="rounded-full border border-[#2AD1CA]/35 bg-[#138985]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#5EEAD4]">
                      {worker.experience_years} yrs exp
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {worker.skills.slice(0, 3).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-white/12 bg-white/8 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                  <span className="inline-flex items-center gap-1 font-bold text-[#FCD34D]">
                    <IndianRupee className="h-3.5 w-3.5" />
                    {worker.expected_daily_wage
                      ? `${worker.expected_daily_wage}/day`
                      : 'Negotiable'}
                  </span>
                  <Link
                    href={`/profile/worker/${encodeURIComponent(worker.share_token)}`}
                    className="inline-flex items-center gap-1 font-bold text-[#5EEAD4] hover:text-white"
                  >
                    <span>View Profile</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* WHY CHOOSE UDYOGAMITRA: WORKERS & ENTREPRENEURS PILLARS */}
      <section className="border-t border-white/10 bg-[#0A1026] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="glass-indigo rounded-3xl p-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#138985]/25 px-3 py-1 text-xs font-bold text-[#5EEAD4]">
                <UserCheck className="h-3.5 w-3.5" />
                For Skilled Workers &amp; Trainees
              </div>
              <h3 className="mt-4 font-display text-2xl font-bold text-white">
                Fair Pay, Direct Connections &amp; Training Growth
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#2AD1CA]" />
                  <span>Direct employer contact numbers with zero middlemen cut</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#2AD1CA]" />
                  <span>Verified work completion history &amp; portable QR ID card</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#2AD1CA]" />
                  <span>Kannada, English, and Hindi AI &amp; voice assistance</span>
                </li>
              </ul>
            </div>

            <div className="glass-indigo rounded-3xl p-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#E47B00]/20 px-3 py-1 text-xs font-bold text-[#FCD34D]">
                <TrendingUp className="h-3.5 w-3.5" />
                For Local Employers &amp; New Entrepreneurs
              </div>
              <h3 className="mt-4 font-display text-2xl font-bold text-white">
                Hire Trusted Local Talent &amp; Scale Your Enterprise
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-300">
                <li className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#F59E0B]" />
                  <span>Post jobs fast and match tradespeople near your project site</span>
                </li>
                <li className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-[#F59E0B]" />
                  <span>Guided Mudra &amp; PM Vishwakarma government scheme support</span>
                </li>
                <li className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-[#F59E0B]" />
                  <span>Verified company trust badge across district searches</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 5. SUCCESS STORIES: Rotating 3D Carousel */}
      <Stories3DSection reviews={reviews} reviewsSource={reviewsSource} />

      {/* FREQUENTLY ASKED QUESTIONS */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="border-t border-white/10 bg-[#0B1026] py-16 sm:py-20"
      >
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#2AD1CA]/35 bg-[#138985]/20 px-3.5 py-1 text-xs font-bold text-[#5EEAD4]">
              <HelpCircle className="h-3.5 w-3.5" />
              Questions &amp; Answers
            </span>
            <h2
              id="faq-heading"
              className="mt-3 font-display text-3xl font-extrabold text-white"
            >
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-8 space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="glass-indigo overflow-hidden rounded-2xl border border-white/15"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-white sm:text-base"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4.5 w-4.5 shrink-0 text-[#2AD1CA] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-white/10 px-5 pb-4 pt-3 text-sm leading-relaxed text-slate-300">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. CONTACT: Glass Form over Calm 3D Animated Background */}
      <Contact3DSection />

      {/* FINAL CONVERSION BANNER */}
      <section className="border-t border-white/10 bg-gradient-to-r from-[#0E183C] via-[#13265A] to-[#0E183C] py-14 text-center">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#F59E0B]/35 bg-[#E47B00]/15 px-3.5 py-1 text-xs font-bold text-[#FCD34D]">
            <Sparkles className="h-3.5 w-3.5" />
            Ready to Take the Next Step?
          </span>
          <h2 className="mt-3 font-display text-3xl font-extrabold text-white sm:text-4xl">
            Build Your Career or Local Enterprise with UdyogaMitra
          </h2>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/find-jobs"
              className="inline-flex min-h-12 items-center gap-2 rounded-2xl bg-gradient-to-r from-[#E47B00] to-[#F59E0B] px-7 py-3 text-sm font-extrabold text-[#0B1026] shadow-lg transition hover:brightness-105"
            >
              <Briefcase className="h-4 w-4" />
              <span>Find a Job</span>
            </Link>
            <Link
              href="/register/employer?intent=business"
              className="inline-flex min-h-12 items-center gap-2 rounded-2xl border border-[#2AD1CA]/60 bg-[#138985]/25 px-7 py-3 text-sm font-extrabold text-white transition hover:bg-[#138985]/45"
            >
              <Store className="h-4 w-4 text-[#2AD1CA]" />
              <span>Start a Business</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export default LandingClient;
