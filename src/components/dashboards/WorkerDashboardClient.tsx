'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Award,
  Briefcase,
  Camera,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Upload,
  UserCheck,
} from 'lucide-react';
import { AccentButton, Badge, Card, PrimaryButton, SecondaryButton } from '@/components/ui/Primitives';
import { AnimatedCounter } from '@/components/ui/MotionPrimitives';
import { LogoLoader } from '@/components/ui/LogoLoader';
import { DashboardSkeleton } from '@/components/ui/Skeletons';
import {
  HorizontalBarChart,
  RadialProgressRing,
  VerticalColumnChart,
} from '@/components/charts/AnalyticsCharts';
import { JobCard } from '@/components/jobs/JobCard';
import { WorkerQrCard } from '@/components/worker/WorkerQrCard';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { capturePhotoAsFile } from '@/lib/capacitor/native-bridge';
import type {
  Job,
  JobApplication,
  JobCategory,
  MatchEvaluation,
  Profile,
  Skill,
  WorkHistoryItem,
  WorkerPrivateDetails,
  WorkerProfile,
} from '@/types/domain';

type WorkerTab = 'matches' | 'applications' | 'history' | 'messages' | 'profile';

interface RecommendationItem {
  job: Job;
  match: MatchEvaluation;
}

export function WorkerDashboardClient({
  initialProfile,
  initialWorker,
  initialPrivate,
  initialSkillIds,
  allSkills,
  allCategories,
}: {
  initialProfile: Profile;
  initialWorker: WorkerProfile;
  initialPrivate: WorkerPrivateDetails | null;
  initialSkillIds: string[];
  allSkills: Skill[];
  allCategories: JobCategory[];
}) {
  const { language } = useLanguage();
  const shouldReduceMotion = useReducedMotion();
  const [tab, setTab] = useState<WorkerTab>('matches');
  const [initialLoading, setInitialLoading] = useState(true);
  const [profile, setProfile] = useState(initialProfile);
  const [worker, setWorker] = useState(initialWorker);
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>(initialSkillIds);
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [workHistory, setWorkHistory] = useState<WorkHistoryItem[]>([]);
  const [totalEarnings, setTotalEarnings] = useState(0);
  const [conversations, setConversations] = useState<
    Array<{
      id: string;
      worker_consent_contact: boolean;
      employer_consent_contact: boolean;
      jobs?: { title: string } | null;
      employer_profiles?: { business_name: string; mobile_number: string | null } | null;
    }>
  >([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<
    Array<{ id: string; sender_id: string; body: string; created_at: string }>
  >([]);
  const [newChatText, setNewChatText] = useState('');
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [aiBioLoading, setAiBioLoading] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const [editForm, setEditForm] = useState({
    fullName: initialProfile.full_name,
    mobileNumber: initialProfile.mobile_number ?? '',
    age: initialWorker.age ? String(initialWorker.age) : '',
    gender: initialWorker.gender ?? 'prefer_not_to_say',
    state: initialWorker.state || 'Karnataka',
    district: initialWorker.district || '',
    cityOrVillage: initialWorker.city_or_village || '',
    currentLocationApprox: initialWorker.current_location_approx || '',
    preferredWorkLocation: initialWorker.preferred_work_location || '',
    preferredRadiusKm: String(initialWorker.preferred_radius_km ?? 15),
    experienceYears: String(initialWorker.experience_years ?? 0),
    previousExperience: initialWorker.previous_experience || '',
    expectedDailyWage: initialWorker.expected_daily_wage
      ? String(initialWorker.expected_daily_wage)
      : '750',
    preferredJobCategoryId: initialWorker.preferred_job_category_id ?? '',
    availableDays: initialWorker.available_days ?? ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
    isAvailable: initialWorker.is_available,
    languagesKnown: initialWorker.languages_known ?? ['kn', 'en'],
    bioAiEnhanced: initialWorker.bio_ai_enhanced ?? '',
    paymentMethod: initialPrivate?.payment_method ?? 'cash',
    upiId: initialPrivate?.upi_id_masked ?? '',
    bankAccountLast4: initialPrivate?.bank_account_last4 ?? '',
    ifscCode: initialPrivate?.ifsc_code ?? '',
  });

  const loadDashboardData = useCallback(async () => {
    try {
      const [overviewRes, matchRes, convRes] = await Promise.all([
        fetch('/api/worker/overview'),
        fetch('/api/ai/match', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ language }),
        }),
        fetch('/api/conversations'),
      ]);

      if (overviewRes.ok) {
        const ov = await overviewRes.json();
        setApplications(ov.applications ?? []);
        setSavedIds(new Set(ov.savedJobIds ?? []));
        setWorkHistory(ov.workHistory ?? []);
        setTotalEarnings(ov.totalEarningsInr ?? 0);
        if (ov.workerProfile) setWorker(ov.workerProfile);
        if (ov.profile) setProfile(ov.profile);
      }

      if (matchRes.ok) {
        const m = await matchRes.json();
        setRecommendations(m.recommendations ?? []);
      }

      if (convRes.ok) {
        const c = await convRes.json();
        setConversations(c.conversations ?? []);
      }
    } catch {
      // Ignore transient error
    }
  }, [language]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/worker/overview').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/ai/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language }),
      }).then((r) => (r.ok ? r.json() : null)),
      fetch('/api/conversations').then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([ov, m, c]) => {
        if (!active) return;
        if (ov) {
          setApplications(ov.applications ?? []);
          setSavedIds(new Set(ov.savedJobIds ?? []));
          setWorkHistory(ov.workHistory ?? []);
          setTotalEarnings(ov.totalEarningsInr ?? 0);
          if (ov.workerProfile) setWorker(ov.workerProfile);
          if (ov.profile) setProfile(ov.profile);
        }
        if (m) setRecommendations(m.recommendations ?? []);
        if (c) setConversations(c.conversations ?? []);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setInitialLoading(false);
      });
    return () => {
      active = false;
    };
  }, [language]);

  const refreshMatches = async () => {
    setLoadingMatches(true);
    try {
      const res = await fetch('/api/ai/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language }),
      });
      if (res.ok) {
        const data = await res.json();
        setRecommendations(data.recommendations ?? []);
      }
    } finally {
      setLoadingMatches(false);
    }
  };

  const handleToggleAvailability = async () => {
    const nextAvail = !worker.is_available;
    const res = await fetch('/api/account/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isAvailable: nextAvail }),
    });
    if (res.ok) {
      setWorker((prev) => ({ ...prev, is_available: nextAvail }));
      setEditForm((prev) => ({ ...prev, isAvailable: nextAvail }));
      setBannerMsg(
        nextAvail
          ? 'Status updated: Available for daily jobs.'
          : 'Status updated: Currently Unavailable.'
      );
    }
  };

  const handleToggleSave = async (jobId: string) => {
    if (jobId.startsWith('demo-job-')) {
      setBannerMsg('Sample preview jobs cannot be saved to your database favourites.');
      return;
    }
    const isSaved = savedIds.has(jobId);
    const res = await fetch(
      isSaved ? `/api/saved-jobs?jobId=${encodeURIComponent(jobId)}` : '/api/saved-jobs',
      {
        method: isSaved ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: isSaved ? undefined : JSON.stringify({ jobId }),
      }
    );
    if (res.ok) {
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (isSaved) next.delete(jobId);
        else next.add(jobId);
        return next;
      });
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setBannerMsg(null);
    try {
      const res = await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: editForm.fullName,
          mobileNumber: editForm.mobileNumber,
          age: editForm.age ? Number(editForm.age) : null,
          gender: editForm.gender,
          state: editForm.state,
          district: editForm.district,
          cityOrVillage: editForm.cityOrVillage,
          currentLocationApprox: editForm.currentLocationApprox,
          preferredWorkLocation: editForm.preferredWorkLocation,
          preferredRadiusKm: Number(editForm.preferredRadiusKm || 15),
          experienceYears: Number(editForm.experienceYears || 0),
          previousExperience: editForm.previousExperience,
          expectedDailyWage: editForm.expectedDailyWage
            ? Number(editForm.expectedDailyWage)
            : null,
          preferredJobCategoryId: editForm.preferredJobCategoryId || null,
          availableDays: editForm.availableDays,
          isAvailable: editForm.isAvailable,
          languagesKnown: editForm.languagesKnown,
          bioAiEnhanced: editForm.bioAiEnhanced || null,
          skillIds: selectedSkillIds,
          paymentMethod: editForm.paymentMethod,
          upiId: editForm.upiId,
          bankAccountLast4: editForm.bankAccountLast4,
          ifscCode: editForm.ifscCode,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setWorker((prev) => ({
          ...prev,
          profile_completion_pct: data.profileCompletionPct ?? prev.profile_completion_pct,
        }));
        setBannerMsg(
          `Profile saved! Profile completion is now ${data.profileCompletionPct ?? worker.profile_completion_pct}%.`
        );
        void refreshMatches();
      } else {
        setBannerMsg(data.error || 'Could not update profile.');
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleGenerateAiBio = async () => {
    setAiBioLoading(true);
    try {
      const skillNames = allSkills
        .filter((s) => selectedSkillIds.includes(s.id))
        .map((s) => s.name_en);
      const res = await fetch('/api/ai/profile-enhance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'worker_bio',
          language,
          skills: skillNames,
          experienceYears: Number(editForm.experienceYears || 0),
          district: editForm.district || 'Karnataka',
          notes: editForm.previousExperience,
        }),
      });
      const data = await res.json();
      if (data.generatedText) {
        setEditForm((prev) => ({ ...prev, bioAiEnhanced: data.generatedText }));
        setBannerMsg('AI-enhanced worker summary generated! Remember to click Save Profile.');
      }
    } finally {
      setAiBioLoading(false);
    }
  };

  const uploadAvatarFile = async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/account/upload-photo', { method: 'POST', body: fd });
    const data = await res.json();
    if (res.ok && data.avatarUrl) {
      setProfile((prev) => ({ ...prev, avatar_url: data.avatarUrl }));
      setBannerMsg('Profile photo uploaded!');
    } else {
      setBannerMsg(data.error || 'Photo upload failed.');
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadAvatarFile(file);
  };

  const handleNativeCameraUpload = async () => {
    try {
      const file = await capturePhotoAsFile('worker-avatar.jpg');
      if (file) await uploadAvatarFile(file);
    } catch {
      setBannerMsg('Could not capture photo. Please use Upload Photo instead.');
    }
  };

  const handleApplicationDecision = async (
    appId: string,
    status: 'withdrawn' | 'accepted' | 'rejected'
  ) => {
    const res = await fetch(`/api/applications/${appId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setBannerMsg(`Application marked as ${status}.`);
      void loadDashboardData();
    }
  };

  const handleConfirmWork = async (workId: string) => {
    const res = await fetch(`/api/work-history/${workId}/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    if (res.ok) {
      setBannerMsg('Digital work completion confirmed! Reliability updates once both sides confirm.');
      void loadDashboardData();
    }
  };

  const openConversation = async (convId: string) => {
    setActiveConvId(convId);
    const res = await fetch(`/api/conversations/${convId}/messages`);
    if (res.ok) {
      const data = await res.json();
      setChatMessages(data.messages ?? []);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConvId || !newChatText.trim()) return;
    const res = await fetch(`/api/conversations/${activeConvId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: newChatText }),
    });
    if (res.ok) {
      const data = await res.json();
      setChatMessages((prev) => [...prev, data.message]);
      setNewChatText('');
    }
  };

  const toggleContactConsent = async (convId: string, nextConsent: boolean) => {
    const res = await fetch('/api/conversations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversationId: convId, consentShareContact: nextConsent }),
    });
    if (res.ok) void loadDashboardData();
  };

  const selectedSkillNames = allSkills
    .filter((s) => selectedSkillIds.includes(s.id))
    .map((s) => s.name_en);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Premium Emerald Hero Workspace Header */}
      <div className="bg-hero-mesh relative overflow-hidden rounded-[2rem] p-6 text-white shadow-[0_24px_60px_-22px_rgba(3,31,28,0.5)] sm:p-8">
        <div className="bg-aurora-grid pointer-events-none absolute inset-0 opacity-30" />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            {profile.avatar_url ? (
              <Image
                src={profile.avatar_url}
                alt={profile.full_name}
                width={68}
                height={68}
                className="h-17 w-17 rounded-2xl border-2 border-white/25 object-cover shadow-lg"
              />
            ) : (
              <div className="flex h-17 w-17 items-center justify-center rounded-2xl bg-gradient-to-br from-[#10B981] to-[#F97316] text-2xl font-extrabold text-white shadow-lg ring-2 ring-white/20">
                {profile.full_name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
                  Namaskara, {profile.full_name}
                </h1>
                <Badge variant="glass">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      worker.is_available ? 'bg-[#34D399]' : 'bg-slate-400'
                    }`}
                  />
                  {worker.is_available ? 'Available for Work' : 'Unavailable'}
                </Badge>
              </div>
              <p className="mt-1 text-sm text-emerald-100/80">
                {worker.current_location_approx || worker.district || 'Update your work location'} •
                Expected Wage:{' '}
                <span className="font-bold text-[#FDBA74]">
                  {worker.expected_daily_wage ? `₹${worker.expected_daily_wage}/day` : 'Not set'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <SecondaryButton
              type="button"
              onClick={handleToggleAvailability}
              className="border-white/25 bg-white/10 text-white backdrop-blur-md hover:bg-white hover:text-[#064E46]"
            >
              {worker.is_available ? 'Mark Unavailable' : 'Mark Available Today'}
            </SecondaryButton>
            <Link
              href="/find-jobs"
              className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-gradient-to-r from-[#F97316] to-[#EA580C] px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:brightness-105"
            >
              <Briefcase className="h-4 w-4" /> Browse Open Jobs
            </Link>
          </div>
        </div>
      </div>

      {bannerMsg && (
        <div className="mt-4 rounded-2xl border border-[#10B981]/30 bg-[#ECFDF5] px-4 py-3 text-sm font-bold text-[#065F46]">
          {bannerMsg}
        </div>
      )}

      {initialLoading ? (
        <div className="mt-6">
          <DashboardSkeleton />
        </div>
      ) : (
        <>
          {/* Top Metrics */}
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <RadialProgressRing
                percentage={worker.profile_completion_pct}
                label="Profile Completion"
                sublabel={
                  worker.profile_completion_pct >= 80
                    ? 'High employer visibility'
                    : 'Add skills to boost score'
                }
                accentColor={worker.profile_completion_pct >= 75 ? '#138985' : '#E47B00'}
              />
            </Card>
            <Card className="p-4">
              <div className="flex items-start justify-between">
                <p className="text-xs font-bold uppercase tracking-wide text-[#526A68]">
                  Applications
                </p>
                <span className="rounded-lg bg-[#0D4946]/10 p-1.5 text-[#0D4946]">
                  <ClipboardList className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 font-heading text-3xl font-extrabold text-[#0F2928]">
                <AnimatedCounter value={applications.length} />
              </p>
              <p className="mt-1 text-xs text-[#526A68]">
                {applications.filter((a) => ['shortlisted', 'accepted'].includes(a.status)).length}{' '}
                shortlisted / active
              </p>
            </Card>
            <Card className="p-4">
              <div className="flex items-start justify-between">
                <p className="text-xs font-bold uppercase tracking-wide text-[#526A68]">
                  Verified Completions
                </p>
                <span className="rounded-lg bg-[#138985]/12 p-1.5 text-[#138985]">
                  <Award className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 font-heading text-3xl font-extrabold text-[#138985]">
                <AnimatedCounter value={worker.verified_completions_count} />
              </p>
              <p className="mt-1 text-xs text-[#526A68]">
                Reliability:{' '}
                {worker.reliability_score > 0
                  ? `${worker.reliability_score} / 5`
                  : 'No completed jobs yet'}
              </p>
            </Card>
            <Card className="p-4">
              <div className="flex items-start justify-between">
                <p className="text-xs font-bold uppercase tracking-wide text-[#526A68]">
                  Recorded Earnings
                </p>
                <span className="rounded-lg bg-[#E47B00]/12 p-1.5 text-[#E47B00]">
                  <TrendingUp className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 flex items-center gap-1 font-heading text-3xl font-extrabold text-[#0F2928]">
                <IndianRupee className="h-5 w-5 text-[#E47B00]" />
                <AnimatedCounter value={totalEarnings} />
              </p>
              <p className="mt-1 text-xs text-[#526A68]">Confirmed work records</p>
            </Card>
          </div>

          {/* Modern SaaS Sidebar + Workspace Content */}
          <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr] lg:items-start">
            <aside className="rounded-3xl border border-[#D8E5E2] bg-white p-3 shadow-sm lg:sticky lg:top-24">
              <p className="mb-2 hidden px-3 pt-1 text-[11px] font-extrabold uppercase tracking-widest text-[#647E7A] lg:block">
                Worker Workspace
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
                {[
                  { id: 'matches', label: 'AI Job Matches & Skill Gaps', icon: Sparkles },
                  {
                    id: 'applications',
                    label: `Applications (${applications.length})`,
                    icon: ClipboardList,
                  },
                  { id: 'history', label: 'Work History & Earnings', icon: Award },
                  { id: 'messages', label: `Messages (${conversations.length})`, icon: MessageSquare },
                  { id: 'profile', label: 'Edit Profile, Skills & QR', icon: UserCheck },
                ].map((item) => {
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id as WorkerTab)}
                      className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left text-xs font-bold transition lg:w-full lg:text-sm ${
                        active
                          ? 'bg-gradient-to-r from-[#064E46] to-[#0F766E] text-white shadow-sm'
                          : 'text-[#46635F] hover:bg-[#F2F7F6] hover:text-[#064E46]'
                      }`}
                    >
                      <item.icon
                        className={`h-4 w-4 shrink-0 ${active ? 'text-[#FDBA74]' : 'text-[#0D9488]'}`}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Tab Content */}
            <div className="min-w-0">
              <AnimatePresence mode="wait">
                <motion.div
                  key={tab}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                  animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                >
              {tab === 'matches' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-heading text-xl font-extrabold text-[#0F2928]">
                        AI-Recommended Jobs For Your Skills
                      </h2>
                      <p className="text-sm text-[#526A68]">
                        Ranked by skill overlap, distance, daily wage alignment, and availability.
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {loadingMatches && (
                        <LogoLoader variant="inline" label="Scoring nearby jobs..." />
                      )}
                      <SecondaryButton type="button" onClick={refreshMatches} disabled={loadingMatches}>
                        {loadingMatches ? 'Refreshing...' : 'Recompute AI Matches'}
                      </SecondaryButton>
                    </div>
                  </div>

                  {recommendations.length > 0 && (
                    <HorizontalBarChart
                      title="Top AI Match Compatibility Scores"
                      subtitle="Calculated from your selected skills, wage expectations, and verified availability"
                      data={recommendations.slice(0, 5).map(({ job, match }, idx) => ({
                        label: job.title,
                        value: match.compatibilityScore,
                        suffix: '%',
                        tone:
                          idx === 0 ? 'teal' : idx % 2 === 1 ? 'turquoise' : 'saffron',
                      }))}
                    />
                  )}

                  {recommendations.length > 0 &&
                    recommendations[0].match.missingSkills.length > 0 && (
                      <Card className="border-[#E47B00]/30 bg-[#E47B00]/8 p-4">
                        <p className="text-sm font-bold text-[#0F2928]">
                          Skill Gap Analysis Insight
                        </p>
                        <p className="mt-1 text-xs text-[#526A68]">
                          Adding skills like{' '}
                          <strong className="text-[#0D4946]">
                            {Array.from(
                              new Set(recommendations.flatMap((r) => r.match.missingSkills))
                            )
                              .slice(0, 5)
                              .join(', ')}
                          </strong>{' '}
                          can unlock higher compatibility scores across nearby jobs.
                        </p>
                      </Card>
                    )}

                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {recommendations.map(({ job, match }) => (
                      <JobCard
                        key={job.id}
                        job={{ ...job, match }}
                        isSaved={savedIds.has(job.id)}
                        onToggleSave={handleToggleSave}
                      />
                    ))}
                  </div>
                </div>
              )}

              {tab === 'applications' && (
                <div className="space-y-4">
                  {applications.length === 0 ? (
                    <Card className="p-8 text-center">
                      <p className="font-bold text-[#0F2928]">No applications yet.</p>
                      <p className="mt-1 text-sm text-[#526A68]">
                        Explore nearby jobs and submit your first application.
                      </p>
                    </Card>
                  ) : (
                    applications.map((app) => (
                      <Card
                        key={app.id}
                        className="flex flex-wrap items-center justify-between gap-4 p-5"
                      >
                        <div>
                          <Badge
                            variant={
                              app.status === 'accepted' || app.status === 'completed'
                                ? 'teal'
                                : app.status === 'rejected' || app.status === 'withdrawn'
                                ? 'red'
                                : app.status === 'shortlisted'
                                ? 'saffron'
                                : 'blue'
                            }
                          >
                            Status: {app.status.toUpperCase()}
                          </Badge>
                          <h3 className="mt-2 font-heading text-lg font-bold text-[#0F2928]">
                            {app.job?.title ?? 'Job Application'}
                          </h3>
                          <p className="text-sm text-[#526A68]">
                            Applied on {new Date(app.applied_at).toLocaleDateString('en-IN')} •
                            Match:{' '}
                            <span className="font-semibold text-[#0D4946]">
                              {app.compatibility_score ?? '--'}%
                            </span>
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {app.status === 'shortlisted' && (
                            <>
                              <AccentButton
                                type="button"
                                onClick={() => void handleApplicationDecision(app.id, 'accepted')}
                              >
                                Accept Offer
                              </AccentButton>
                              <SecondaryButton
                                type="button"
                                onClick={() => void handleApplicationDecision(app.id, 'rejected')}
                              >
                                Decline Offer
                              </SecondaryButton>
                            </>
                          )}
                          {['applied', 'viewed'].includes(app.status) && (
                            <SecondaryButton
                              type="button"
                              onClick={() => void handleApplicationDecision(app.id, 'withdrawn')}
                            >
                              Withdraw
                            </SecondaryButton>
                          )}
                        </div>
                      </Card>
                    ))
                  )}
                </div>
              )}

              {tab === 'history' && (
                <div className="space-y-6">
                  {workHistory.length > 0 && (
                    <VerticalColumnChart
                      title="Recent Verified Work Earnings"
                      subtitle="Total recorded earnings across recent completed or active engagements (INR)"
                      bars={workHistory.slice(0, 6).map((wh, idx) => ({
                        label: wh.job_title.split(' ').slice(0, 2).join(' '),
                        value: wh.total_earned,
                        tone: idx % 2 === 0 ? 'teal' : 'turquoise',
                      }))}
                    />
                  )}
                  <div className="space-y-4">
                    {workHistory.length === 0 ? (
                      <Card className="p-8 text-center">
                        <p className="font-bold text-[#0F2928]">No work history records yet.</p>
                        <p className="mt-1 text-sm text-[#526A68]">
                          Work history is created automatically when an employer accepts your
                          application.
                        </p>
                      </Card>
                    ) : (
                      workHistory.map((wh) => (
                        <Card
                          key={wh.id}
                          className="flex flex-wrap items-center justify-between gap-4 p-5"
                        >
                          <div>
                            <Badge variant={wh.status === 'completed' ? 'teal' : 'saffron'}>
                              {wh.status.replace('_', ' ').toUpperCase()}
                            </Badge>
                            <h3 className="mt-2 font-heading text-lg font-bold text-[#0F2928]">
                              {wh.job_title}
                            </h3>
                            <p className="text-sm text-[#526A68]">
                              {wh.days_worked} day(s) × ₹{wh.agreed_daily_wage}/day ={' '}
                              <strong className="text-[#0D4946]">
                                ₹{wh.total_earned.toLocaleString('en-IN')}
                              </strong>
                            </p>
                            <p className="mt-1 text-xs text-[#526A68]">
                              Worker Confirmed: {wh.worker_confirmed ? 'Yes' : 'Pending'} • Employer
                              Confirmed: {wh.employer_confirmed ? 'Yes' : 'Pending'}
                            </p>
                          </div>

                          {!wh.worker_confirmed && wh.status !== 'completed' && (
                            <AccentButton
                              type="button"
                              onClick={() => void handleConfirmWork(wh.id)}
                            >
                              <CheckCircle2 className="h-4 w-4" /> Confirm Work Completed
                            </AccentButton>
                          )}
                        </Card>
                      ))
                    )}
                  </div>
                </div>
              )}

              {tab === 'messages' && (
                <div className="grid gap-6 lg:grid-cols-12">
                  <Card className="space-y-2 p-4 lg:col-span-4">
                    <h3 className="font-heading text-sm font-bold text-[#0F2928]">Conversations</h3>
                    {conversations.length === 0 ? (
                      <p className="text-xs text-[#526A68]">
                        No conversations yet. Start a message from any Job Details page.
                      </p>
                    ) : (
                      conversations.map((conv) => (
                        <div
                          key={conv.id}
                          className={`rounded-xl border p-3 transition ${
                            activeConvId === conv.id
                              ? 'border-[#0D4946] bg-[#FAF7F0]'
                              : 'border-[#E5DFD1] hover:border-[#138985]/40'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => void openConversation(conv.id)}
                            className="w-full text-left"
                          >
                            <p className="text-sm font-bold text-[#0F2928]">
                              {conv.employer_profiles?.business_name ?? 'Employer'}
                            </p>
                            <p className="text-xs text-[#526A68]">
                              {conv.jobs?.title ?? 'Direct Inquiry'}
                            </p>
                            {conv.employer_consent_contact &&
                              conv.employer_profiles?.mobile_number && (
                                <p className="mt-1 text-xs font-bold text-[#138985]">
                                  Employer Phone: {conv.employer_profiles.mobile_number}
                                </p>
                              )}
                          </button>
                          <label className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#526A68]">
                            <input
                              type="checkbox"
                              checked={conv.worker_consent_contact}
                              onChange={(e) =>
                                void toggleContactConsent(conv.id, e.target.checked)
                              }
                              className="accent-[#0D4946]"
                            />
                            Share my phone number in this chat
                          </label>
                        </div>
                      ))
                    )}
                  </Card>

                  <Card className="flex h-[420px] flex-col p-4 lg:col-span-8">
                    <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                      {!activeConvId ? (
                        <p className="text-sm text-[#526A68]">
                          Select a conversation to view messages.
                        </p>
                      ) : (
                        chatMessages.map((m) => (
                          <div
                            key={m.id}
                            className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${
                              m.sender_id === profile.id
                                ? 'ml-auto bg-[#0D4946] text-white'
                                : 'border border-[#E5DFD1] bg-[#FAF7F0] text-[#0F2928]'
                            }`}
                          >
                            {m.body}
                          </div>
                        ))
                      )}
                    </div>
                    {activeConvId && (
                      <form onSubmit={sendMessage} className="mt-3 flex gap-2 border-t border-[#E5DFD1] pt-3">
                        <input
                          type="text"
                          value={newChatText}
                          onChange={(e) => setNewChatText(e.target.value)}
                          placeholder="Type a message..."
                          className="min-h-11 flex-1 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none"
                        />
                        <PrimaryButton type="submit">Send</PrimaryButton>
                      </form>
                    )}
                  </Card>
                </div>
              )}

              {tab === 'profile' && (
                <div className="grid gap-8 lg:grid-cols-12">
                  <form onSubmit={handleSaveProfile} className="space-y-5 lg:col-span-8">
                    <Card className="p-6">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <h2 className="font-heading text-lg font-extrabold text-[#0F2928]">
                          Personal & Work Details
                        </h2>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleNativeCameraUpload()}
                            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#138985]/40 bg-white px-3.5 py-2 text-xs font-bold text-[#0D4946] transition hover:border-[#138985] hover:bg-[#EEF8F7]"
                          >
                            <Camera className="h-4 w-4 text-[#138985]" />
                            Take Photo
                          </button>
                          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3.5 py-2 text-xs font-bold text-[#0D4946] transition hover:border-[#138985]">
                            <Upload className="h-4 w-4 text-[#138985]" />
                            Upload Photo (≤ 2MB)
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              onChange={handlePhotoUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-bold text-[#0F2928]">Full Name</label>
                          <input
                            type="text"
                            value={editForm.fullName}
                            onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                            className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/40 px-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#0F2928]">
                            Mobile Number
                          </label>
                          <input
                            type="tel"
                            value={editForm.mobileNumber}
                            onChange={(e) =>
                              setEditForm({ ...editForm, mobileNumber: e.target.value })
                            }
                            className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/40 px-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#0F2928]">Age (18+)</label>
                          <input
                            type="number"
                            min={18}
                            max={85}
                            value={editForm.age}
                            onChange={(e) => setEditForm({ ...editForm, age: e.target.value })}
                            className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/40 px-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#0F2928]">
                            Expected Daily Wage (₹)
                          </label>
                          <input
                            type="number"
                            value={editForm.expectedDailyWage}
                            onChange={(e) =>
                              setEditForm({ ...editForm, expectedDailyWage: e.target.value })
                            }
                            className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/40 px-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#0F2928]">State</label>
                          <input
                            type="text"
                            value={editForm.state}
                            onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}
                            className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/40 px-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#0F2928]">District</label>
                          <input
                            type="text"
                            value={editForm.district}
                            onChange={(e) => setEditForm({ ...editForm, district: e.target.value })}
                            className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/40 px-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#0F2928]">
                            City / Village
                          </label>
                          <input
                            type="text"
                            value={editForm.cityOrVillage}
                            onChange={(e) =>
                              setEditForm({ ...editForm, cityOrVillage: e.target.value })
                            }
                            className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/40 px-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#0F2928]">
                            Approximate Area (Never Private Address)
                          </label>
                          <input
                            type="text"
                            value={editForm.currentLocationApprox}
                            onChange={(e) =>
                              setEditForm({ ...editForm, currentLocationApprox: e.target.value })
                            }
                            placeholder="e.g. Yelahanka North"
                            className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/40 px-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#0F2928]">
                            Preferred Work Location
                          </label>
                          <input
                            type="text"
                            value={editForm.preferredWorkLocation}
                            onChange={(e) =>
                              setEditForm({ ...editForm, preferredWorkLocation: e.target.value })
                            }
                            className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/40 px-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#0F2928]">
                            Preferred Job Category
                          </label>
                          <select
                            value={editForm.preferredJobCategoryId}
                            onChange={(e) =>
                              setEditForm({ ...editForm, preferredJobCategoryId: e.target.value })
                            }
                            className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/40 px-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none"
                          >
                            <option value="">Select Category</option>
                            {allCategories.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name_en}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Skills picker */}
                      <div className="mt-5">
                        <label className="block text-xs font-bold text-[#0F2928]">
                          Select Your Skills
                        </label>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {allSkills.map((skill) => {
                            const active = selectedSkillIds.includes(skill.id);
                            return (
                              <button
                                key={skill.id}
                                type="button"
                                onClick={() =>
                                  setSelectedSkillIds((prev) =>
                                    active
                                      ? prev.filter((id) => id !== skill.id)
                                      : [...prev, skill.id]
                                  )
                                }
                                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                                  active
                                    ? 'border-[#0D4946] bg-[#0D4946] text-white shadow-sm'
                                    : 'border-[#E5DFD1] bg-[#FAF7F0] text-[#526A68] hover:border-[#138985]/50 hover:text-[#0D4946]'
                                }`}
                              >
                                {skill.name_en}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Experience & AI Bio */}
                      <div className="mt-5 space-y-3">
                        <div>
                          <label className="block text-xs font-bold text-[#0F2928]">
                            Experience Years & Previous Work
                          </label>
                          <div className="mt-1 grid gap-3 sm:grid-cols-4">
                            <input
                              type="number"
                              step="0.5"
                              min={0}
                              value={editForm.experienceYears}
                              onChange={(e) =>
                                setEditForm({ ...editForm, experienceYears: e.target.value })
                              }
                              className="min-h-11 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/40 px-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none"
                            />
                            <input
                              type="text"
                              value={editForm.previousExperience}
                              onChange={(e) =>
                                setEditForm({ ...editForm, previousExperience: e.target.value })
                              }
                              placeholder="Describe past construction, shop, farm or factory experience..."
                              className="min-h-11 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/40 px-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none sm:col-span-3"
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="text-xs font-bold text-[#0F2928]">
                              Professional Worker Summary (AI-Assisted)
                            </label>
                            <button
                              type="button"
                              onClick={handleGenerateAiBio}
                              disabled={aiBioLoading}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E47B00]/30 bg-[#E47B00]/10 px-2.5 py-1 text-xs font-bold text-[#C96A00] transition hover:bg-[#E47B00]/20"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              {aiBioLoading ? 'Generating...' : 'Generate with AI'}
                            </button>
                          </div>
                          <textarea
                            rows={3}
                            value={editForm.bioAiEnhanced}
                            onChange={(e) =>
                              setEditForm({ ...editForm, bioAiEnhanced: e.target.value })
                            }
                            className="mt-1 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/40 p-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* Private Payment Preference */}
                      <div className="mt-5 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-4">
                        <div className="flex items-center gap-2 text-xs font-bold text-[#0F2928]">
                          <ShieldCheck className="h-4 w-4 text-[#138985]" />
                          <span>
                            Private Payment Preference (Optional — Never Shown Publicly)
                          </span>
                        </div>
                        <div className="mt-3 grid gap-3 sm:grid-cols-3">
                          <select
                            value={editForm.paymentMethod}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                paymentMethod: e.target.value as 'cash' | 'upi' | 'bank_transfer',
                              })
                            }
                            className="min-h-10 rounded-lg border border-[#E5DFD1] bg-white px-2 text-xs text-[#0F2928]"
                          >
                            <option value="cash">Cash Daily</option>
                            <option value="upi">UPI Transfer</option>
                            <option value="bank_transfer">Bank Transfer</option>
                          </select>
                          <input
                            type="text"
                            value={editForm.upiId}
                            onChange={(e) => setEditForm({ ...editForm, upiId: e.target.value })}
                            placeholder="UPI ID (stored masked)"
                            className="min-h-10 rounded-lg border border-[#E5DFD1] bg-white px-2 text-xs text-[#0F2928]"
                          />
                          <input
                            type="text"
                            maxLength={4}
                            value={editForm.bankAccountLast4}
                            onChange={(e) =>
                              setEditForm({ ...editForm, bankAccountLast4: e.target.value })
                            }
                            placeholder="Bank Last 4 digits"
                            className="min-h-10 rounded-lg border border-[#E5DFD1] bg-white px-2 text-xs text-[#0F2928]"
                          />
                        </div>
                      </div>

                      <div className="mt-6">
                        <AccentButton
                          type="submit"
                          disabled={savingProfile}
                          className="w-full sm:w-auto"
                        >
                          {savingProfile ? 'Saving Profile...' : 'Save Worker Profile'}
                        </AccentButton>
                      </div>
                    </Card>
                  </form>

                  <div className="space-y-4 lg:col-span-4">
                    <WorkerQrCard
                      fullName={profile.full_name}
                      shareToken={worker.share_token}
                      district={worker.district}
                      skills={selectedSkillNames}
                      expectedWage={worker.expected_daily_wage}
                    />
                    <Card className="p-4 text-xs text-[#526A68]">
                      <p className="flex items-center gap-1.5 font-bold text-[#0F2928]">
                        <MapPin className="h-4 w-4 text-[#0D4946]" /> Privacy Guarantee
                      </p>
                      <p className="mt-1">
                        Your exact home address and payment preferences are strictly protected by
                        PostgreSQL Row Level Security.
                      </p>
                    </Card>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
