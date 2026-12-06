'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  BarChart3,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  MessageSquare,
  PlusCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { AccentButton, Badge, Card, PrimaryButton, SecondaryButton } from '@/components/ui/Primitives';
import { useLanguage } from '@/components/providers/LanguageProvider';
import type {
  EmployerProfile,
  Job,
  JobCategory,
  Profile,
  WorkerPublicSummary,
} from '@/types/domain';

type EmployerTab =
  | 'jobs'
  | 'applications'
  | 'workers'
  | 'history'
  | 'messages'
  | 'verification';

export function EmployerDashboardClient({
  initialProfile,
  initialEmployer,
  categories,
}: {
  initialProfile: Profile;
  initialEmployer: EmployerProfile;
  categories: JobCategory[];
}) {
  const { language } = useLanguage();
  const [tab, setTab] = useState<EmployerTab>('jobs');
  const [employer, setEmployer] = useState(initialEmployer);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<
    Array<{
      id: string;
      status: string;
      compatibility_score: number | null;
      proposed_daily_wage: number | null;
      cover_note: string | null;
      applied_at: string;
      jobs?: { id: string; title: string } | null;
      worker_profiles?: {
        id: string;
        user_id: string;
        district: string;
        current_location_approx: string;
        experience_years: number;
        expected_daily_wage: number | null;
        verified_completions_count: number;
        share_token: string;
        profiles?: { full_name: string } | null;
      } | null;
    }>
  >([]);
  const [workHistory, setWorkHistory] = useState<
    Array<{
      id: string;
      job_title: string;
      agreed_daily_wage: number;
      days_worked: number;
      total_earned: number;
      worker_confirmed: boolean;
      employer_confirmed: boolean;
      status: string;
      worker_profiles?: { profiles?: { full_name: string } | null } | null;
    }>
  >([]);
  const [verifications, setVerifications] = useState<
    Array<{
      id: string;
      document_type: string;
      document_number_masked: string;
      status: string;
      reviewer_notes: string | null;
      submitted_at: string;
    }>
  >([]);
  const [analytics, setAnalytics] = useState({
    totalJobs: 0,
    openJobsCount: 0,
    filledJobsCount: 0,
    totalApplications: 0,
    totalViews: 0,
    totalHires: initialEmployer.total_hires,
  });

  // Job posting / editing state
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [jobForm, setJobForm] = useState({
    title: '',
    description: '',
    categoryId: categories[0]?.id ?? '',
    requiredSkillsText: 'Concrete Mixing, Heavy Goods Loading',
    workersNeeded: '3',
    dailyWageMin: '700',
    dailyWageMax: '850',
    workLocation: initialEmployer.business_location || 'Bengaluru',
    state: initialEmployer.state || 'Karnataka',
    district: initialEmployer.district || 'Bengaluru Urban',
    cityOrVillage: '',
    pinCode: '',
    jobType: 'daily_wage',
    workingHours: '9:00 AM - 6:00 PM',
    startDate: '',
    durationText: '7 days',
    foodProvided: false,
    accommodationProvided: false,
    experienceRequired: 'none',
    contactPhone: initialEmployer.mobile_number || '',
    isEmergency: false,
  });

  // Worker search
  const [workerFilters, setWorkerFilters] = useState({
    skill: '',
    location: '',
    maxWage: '',
  });
  const [workerResults, setWorkerResults] = useState<WorkerPublicSummary[]>([]);

  // Verification upload
  const [verDocType, setVerDocType] = useState('gst_certificate');
  const [verDocNum, setVerDocNum] = useState('');
  const [verFile, setVerFile] = useState<File | null>(null);

  // Conversations
  const [conversations, setConversations] = useState<
    Array<{
      id: string;
      worker_consent_contact: boolean;
      employer_consent_contact: boolean;
      jobs?: { title: string } | null;
      worker_profiles?: {
        profiles?: { full_name: string; mobile_number: string | null } | null;
      } | null;
    }>
  >([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<
    Array<{ id: string; sender_id: string; body: string }>
  >([]);
  const [newMsgText, setNewMsgText] = useState('');
  const [daysWorkedMap, setDaysWorkedMap] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [aiGenLoading, setAiGenLoading] = useState(false);

  const loadEmployerData = useCallback(async () => {
    try {
      const [ovRes, convRes] = await Promise.all([
        fetch('/api/employer/overview'),
        fetch('/api/conversations'),
      ]);
      if (ovRes.ok) {
        const data = await ovRes.json();
        setJobs(data.jobs ?? []);
        setApplications(data.applications ?? []);
        setWorkHistory(data.workHistory ?? []);
        setVerifications(data.verifications ?? []);
        if (data.employerProfile) setEmployer(data.employerProfile);
        if (data.analytics) setAnalytics(data.analytics);
      }
      if (convRes.ok) {
        const c = await convRes.json();
        setConversations(c.conversations ?? []);
      }
    } catch {
      // Ignore error
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/employer/overview').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/conversations').then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([data, c]) => {
        if (!active) return;
        if (data) {
          setJobs(data.jobs ?? []);
          setApplications(data.applications ?? []);
          setWorkHistory(data.workHistory ?? []);
          setVerifications(data.verifications ?? []);
          if (data.employerProfile) setEmployer(data.employerProfile);
          if (data.analytics) setAnalytics(data.analytics);
        }
        if (c) {
          setConversations(c.conversations ?? []);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const searchWorkers = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const params = new URLSearchParams();
    if (workerFilters.skill) params.set('skill', workerFilters.skill);
    if (workerFilters.location) params.set('location', workerFilters.location);
    if (workerFilters.maxWage) params.set('maxWage', workerFilters.maxWage);

    const res = await fetch(`/api/employer/workers?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setWorkerResults(data.workers ?? []);
    }
  };

  const handleTabSwitch = (nextTab: EmployerTab) => {
    setTab(nextTab);
    if (nextTab === 'workers' && workerResults.length === 0) {
      void searchWorkers();
    }
  };

  const handleGenerateJobDesc = async () => {
    setAiGenLoading(true);
    try {
      const skills = jobForm.requiredSkillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch('/api/ai/profile-enhance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'job_description',
          language,
          jobTitle: jobForm.title || 'Site Helper',
          skills,
          district: jobForm.district,
          wageRange: `₹${jobForm.dailyWageMin}-₹${jobForm.dailyWageMax}/day`,
        }),
      });
      const data = await res.json();
      if (data.generatedText) {
        setJobForm((prev) => ({ ...prev, description: data.generatedText }));
        setBanner('AI job description drafted!');
      }
    } finally {
      setAiGenLoading(false);
    }
  };

  const handleSaveJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setBanner(null);

    const skills = jobForm.requiredSkillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      title: jobForm.title,
      description: jobForm.description,
      categoryId: jobForm.categoryId || null,
      requiredSkills: skills,
      workersNeeded: Number(jobForm.workersNeeded || 1),
      dailyWageMin: Number(jobForm.dailyWageMin || 500),
      dailyWageMax: Number(jobForm.dailyWageMax || 700),
      workLocation: jobForm.workLocation,
      state: jobForm.state,
      district: jobForm.district,
      cityOrVillage: jobForm.cityOrVillage || jobForm.district,
      pinCode: jobForm.pinCode,
      jobType: jobForm.jobType,
      workingHours: jobForm.workingHours,
      startDate: jobForm.startDate || null,
      durationText: jobForm.durationText,
      foodProvided: jobForm.foodProvided,
      accommodationProvided: jobForm.accommodationProvided,
      experienceRequired: jobForm.experienceRequired,
      contactPhone: jobForm.contactPhone,
      isEmergency: jobForm.isEmergency,
    };

    try {
      const res = await fetch(editingJobId ? `/api/jobs/${editingJobId}` : '/api/jobs', {
        method: editingJobId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner(data.error || 'Could not save job posting.');
      } else {
        setBanner(editingJobId ? 'Job posting updated!' : 'Job posted live!');
        setEditingJobId(null);
        setJobForm((prev) => ({ ...prev, title: '', description: '' }));
        void loadEmployerData();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleJobStatus = async (jobId: string, status: 'filled' | 'paused' | 'open') => {
    const res = await fetch(`/api/jobs/${jobId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setBanner(`Job marked as ${status}.`);
      void loadEmployerData();
    }
  };

  const handleDeleteJob = async (jobId: string) => {
    const res = await fetch(`/api/jobs/${jobId}`, { method: 'DELETE' });
    if (res.ok) {
      setBanner('Job deleted.');
      void loadEmployerData();
    }
  };

  const handleAppAction = async (
    appId: string,
    status: 'viewed' | 'shortlisted' | 'accepted' | 'rejected'
  ) => {
    const res = await fetch(`/api/applications/${appId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setBanner(`Application marked as ${status}. Notification sent to worker.`);
      void loadEmployerData();
    }
  };

  const handleStartChatWithWorker = async (workerId: string) => {
    const res = await fetch('/api/conversations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ workerId }),
    });
    if (res.ok) {
      setBanner('Chat started! Switch to Messages tab.');
      void loadEmployerData();
      setTab('messages');
    }
  };

  const handleConfirmWork = async (workId: string) => {
    const daysWorked = Number(daysWorkedMap[workId] || 1);
    const res = await fetch(`/api/work-history/${workId}/confirm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ daysWorked }),
    });
    if (res.ok) {
      setBanner('Employer work completion confirmed!');
      void loadEmployerData();
    }
  };

  const handleUploadVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verFile) {
      setBanner('Please attach a PDF or image of your business registration document.');
      return;
    }
    const fd = new FormData();
    fd.append('documentType', verDocType);
    fd.append('documentNumber', verDocNum);
    fd.append('file', verFile);

    const res = await fetch('/api/employer/verification', {
      method: 'POST',
      body: fd,
    });
    const data = await res.json();
    if (res.ok) {
      setBanner('Verification document submitted for Admin review.');
      setVerDocNum('');
      setVerFile(null);
      void loadEmployerData();
    } else {
      setBanner(data.error || 'Upload failed.');
    }
  };

  const handleReportWorker = async (workerUserId: string) => {
    const res = await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetType: 'worker',
        targetId: workerUserId,
        reason: 'other',
        description: 'Reported from Employer Dashboard for admin review.',
      }),
    });
    if (res.ok) setBanner('Profile flagged for admin moderation.');
  };

  const openChat = async (convId: string) => {
    setActiveConvId(convId);
    const res = await fetch(`/api/conversations/${convId}/messages`);
    if (res.ok) {
      const data = await res.json();
      setChatMessages(data.messages ?? []);
    }
  };

  const sendMsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConvId || !newMsgText.trim()) return;
    const res = await fetch(`/api/conversations/${activeConvId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: newMsgText }),
    });
    if (res.ok) {
      const data = await res.json();
      setChatMessages((prev) => [...prev, data.message]);
      setNewMsgText('');
    }
  };

  const toggleContactConsent = async (convId: string, nextConsent: boolean) => {
    const res = await fetch('/api/conversations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversationId: convId, consentShareContact: nextConsent }),
    });
    if (res.ok) void loadEmployerData();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900">
              {employer.business_name}
            </h1>
            {employer.verification_badge ? (
              <Badge variant="green">
                <CheckCircle2 className="h-3.5 w-3.5" /> Verified Employer
              </Badge>
            ) : (
              <Badge variant="amber">
                Status: {employer.verification_status.toUpperCase()}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Owner: {employer.owner_name} • {employer.business_category} • {employer.business_location}
          </p>
        </div>

        <Link
          href="/profile/employer"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Edit3 className="h-4 w-4" /> Edit Business Profile
        </Link>
      </div>

      {banner && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-[#10243A]">
          {banner}
        </div>
      )}

      {/* Analytics Row */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Card className="p-4">
          <p className="text-xs font-bold uppercase text-slate-500">Active Jobs</p>
          <p className="mt-1 text-2xl font-extrabold text-[#10243A]">
            {analytics.openJobsCount}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-bold uppercase text-slate-500">Filled Jobs</p>
          <p className="mt-1 text-2xl font-extrabold text-[#059669]">
            {analytics.filledJobsCount}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-bold uppercase text-slate-500">Applications</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {analytics.totalApplications}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-bold uppercase text-slate-500">Job Views</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{analytics.totalViews}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-bold uppercase text-slate-500">Completed Hires</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-700">
            {analytics.totalHires}
          </p>
        </Card>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'jobs', label: `Post & Manage Jobs (${jobs.length})`, icon: Briefcase },
          { id: 'applications', label: `Applications (${applications.length})`, icon: ClipboardCheck },
          { id: 'workers', label: 'Find Workers', icon: Users },
          { id: 'history', label: 'Hiring History', icon: BarChart3 },
          { id: 'messages', label: `Messages (${conversations.length})`, icon: MessageSquare },
          { id: 'verification', label: 'Verification Docs', icon: ShieldCheck },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleTabSwitch(item.id as EmployerTab)}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
              tab === item.id
                ? 'bg-[#10243A] text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'jobs' && (
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Post/Edit Job Form */}
            <form onSubmit={handleSaveJob} className="lg:col-span-5">
              <Card className="space-y-3 p-6">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                    <PlusCircle className="h-5 w-5 text-[#059669]" />
                    {editingJobId ? 'Edit Job Posting' : 'Post a New Job'}
                  </h2>
                  {editingJobId && (
                    <button
                      type="button"
                      onClick={() => setEditingJobId(null)}
                      className="text-xs font-bold text-slate-500 hover:underline"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <input
                  required
                  type="text"
                  value={jobForm.title}
                  onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                  placeholder="Job Title (e.g. Construction Helper)"
                  className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={jobForm.categoryId}
                    onChange={(e) => setJobForm({ ...jobForm, categoryId: e.target.value })}
                    className="min-h-11 rounded-xl border border-slate-300 px-2.5 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name_en}
                      </option>
                    ))}
                  </select>
                  <select
                    value={jobForm.jobType}
                    onChange={(e) => setJobForm({ ...jobForm, jobType: e.target.value })}
                    className="min-h-11 rounded-xl border border-slate-300 px-2.5 text-sm"
                  >
                    <option value="daily_wage">Daily Wage</option>
                    <option value="short_term">Short Term</option>
                    <option value="contract">Contract</option>
                    <option value="seasonal">Seasonal</option>
                    <option value="full_time_local">Full-Time Local</option>
                  </select>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">Job Description *</label>
                    <button
                      type="button"
                      onClick={handleGenerateJobDesc}
                      disabled={aiGenLoading}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2.5 py-1 text-xs font-bold text-[#10243A]"
                    >
                      <Sparkles className="h-3 w-3" />
                      {aiGenLoading ? 'Drafting...' : 'Draft with AI'}
                    </button>
                  </div>
                  <textarea
                    required
                    rows={3}
                    value={jobForm.description}
                    onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                    placeholder="Clear details on tasks, site rules, and pay frequency..."
                    className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                  />
                </div>

                <input
                  required
                  type="text"
                  value={jobForm.requiredSkillsText}
                  onChange={(e) =>
                    setJobForm({ ...jobForm, requiredSkillsText: e.target.value })
                  }
                  placeholder="Required skills (comma-separated)"
                  className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Workers Needed</label>
                    <input
                      required
                      type="number"
                      min={1}
                      value={jobForm.workersNeeded}
                      onChange={(e) => setJobForm({ ...jobForm, workersNeeded: e.target.value })}
                      className="min-h-10 w-full rounded-xl border border-slate-300 px-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Min Wage (₹)</label>
                    <input
                      required
                      type="number"
                      value={jobForm.dailyWageMin}
                      onChange={(e) => setJobForm({ ...jobForm, dailyWageMin: e.target.value })}
                      className="min-h-10 w-full rounded-xl border border-slate-300 px-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600">Max Wage (₹)</label>
                    <input
                      required
                      type="number"
                      value={jobForm.dailyWageMax}
                      onChange={(e) => setJobForm({ ...jobForm, dailyWageMax: e.target.value })}
                      className="min-h-10 w-full rounded-xl border border-slate-300 px-2.5 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    type="text"
                    value={jobForm.workLocation}
                    onChange={(e) => setJobForm({ ...jobForm, workLocation: e.target.value })}
                    placeholder="Site Work Location"
                    className="min-h-10 rounded-xl border border-slate-300 px-3 text-sm"
                  />
                  <input
                    required
                    type="text"
                    value={jobForm.district}
                    onChange={(e) => setJobForm({ ...jobForm, district: e.target.value })}
                    placeholder="District"
                    className="min-h-10 rounded-xl border border-slate-300 px-3 text-sm"
                  />
                  <input
                    required
                    type="text"
                    value={jobForm.cityOrVillage}
                    onChange={(e) => setJobForm({ ...jobForm, cityOrVillage: e.target.value })}
                    placeholder="City or Village"
                    className="min-h-10 rounded-xl border border-slate-300 px-3 text-sm"
                  />
                  <input
                    type="text"
                    maxLength={6}
                    value={jobForm.pinCode}
                    onChange={(e) => setJobForm({ ...jobForm, pinCode: e.target.value })}
                    placeholder="PIN Code (6 digits)"
                    className="min-h-10 rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    type="text"
                    value={jobForm.workingHours}
                    onChange={(e) => setJobForm({ ...jobForm, workingHours: e.target.value })}
                    placeholder="Hours (9 AM - 6 PM)"
                    className="min-h-10 rounded-xl border border-slate-300 px-3 text-sm"
                  />
                  <input
                    required
                    type="text"
                    value={jobForm.durationText}
                    onChange={(e) => setJobForm({ ...jobForm, durationText: e.target.value })}
                    placeholder="Duration (e.g. 14 days)"
                    className="min-h-10 rounded-xl border border-slate-300 px-3 text-sm"
                  />
                  <input
                    type="date"
                    value={jobForm.startDate}
                    onChange={(e) => setJobForm({ ...jobForm, startDate: e.target.value })}
                    className="min-h-10 rounded-xl border border-slate-300 px-3 text-sm"
                  />
                  <select
                    value={jobForm.experienceRequired}
                    onChange={(e) =>
                      setJobForm({ ...jobForm, experienceRequired: e.target.value })
                    }
                    className="min-h-10 rounded-xl border border-slate-300 px-2.5 text-sm"
                  >
                    <option value="none">No Prior Experience</option>
                    <option value="1_plus_years">1+ Years</option>
                    <option value="3_plus_years">3+ Years</option>
                    <option value="5_plus_years">5+ Years</option>
                  </select>
                </div>

                <input
                  required
                  type="tel"
                  value={jobForm.contactPhone}
                  onChange={(e) => setJobForm({ ...jobForm, contactPhone: e.target.value })}
                  placeholder="Contact Mobile Number"
                  className="min-h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />

                <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={jobForm.foodProvided}
                      onChange={(e) => setJobForm({ ...jobForm, foodProvided: e.target.checked })}
                    />
                    Food Provided
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={jobForm.accommodationProvided}
                      onChange={(e) =>
                        setJobForm({ ...jobForm, accommodationProvided: e.target.checked })
                      }
                    />
                    Accommodation
                  </label>
                  <label className="flex items-center gap-1.5 text-rose-700">
                    <input
                      type="checkbox"
                      checked={jobForm.isEmergency}
                      onChange={(e) => setJobForm({ ...jobForm, isEmergency: e.target.checked })}
                    />
                    Urgent / Today
                  </label>
                </div>

                <AccentButton type="submit" disabled={submitting} className="w-full">
                  {submitting
                    ? 'Saving...'
                    : editingJobId
                    ? 'Update Job Listing'
                    : 'Publish Job Listing'}
                </AccentButton>
              </Card>
            </form>

            {/* Posted Jobs List */}
            <div className="space-y-4 lg:col-span-7">
              <h2 className="text-lg font-extrabold text-slate-900">Your Job Postings</h2>
              {jobs.length === 0 ? (
                <Card className="p-8 text-center text-sm text-slate-600">
                  No jobs posted yet. Use the form on the left to publish your first job.
                </Card>
              ) : (
                jobs.map((job) => (
                  <Card key={job.id} className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={
                              job.status === 'open'
                                ? 'green'
                                : job.status === 'filled'
                                ? 'blue'
                                : 'neutral'
                            }
                          >
                            {job.status.toUpperCase()}
                          </Badge>
                          {job.is_emergency && <Badge variant="red">Urgent</Badge>}
                        </div>
                        <h3 className="mt-2 text-lg font-bold text-slate-900">{job.title}</h3>
                        <p className="text-xs text-slate-600">
                          {job.work_location} • ₹{job.daily_wage_min}–₹{job.daily_wage_max}/day •{' '}
                          {job.workers_filled}/{job.workers_needed} filled
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <SecondaryButton
                          type="button"
                          onClick={() => {
                            setEditingJobId(job.id);
                            setJobForm((prev) => ({
                              ...prev,
                              title: job.title,
                              description: job.description,
                              requiredSkillsText: job.required_skills.join(', '),
                              workersNeeded: String(job.workers_needed),
                              dailyWageMin: String(job.daily_wage_min),
                              dailyWageMax: String(job.daily_wage_max),
                              workLocation: job.work_location,
                              district: job.district,
                              cityOrVillage: job.city_or_village,
                              isEmergency: job.is_emergency,
                            }));
                          }}
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </SecondaryButton>
                        {job.status === 'open' && (
                          <SecondaryButton
                            type="button"
                            onClick={() => void handleJobStatus(job.id, 'filled')}
                          >
                            Mark Filled
                          </SecondaryButton>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDeleteJob(job.id)}
                          className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'applications' && (
          <div className="space-y-4">
            {applications.length === 0 ? (
              <Card className="p-8 text-center text-sm text-slate-600">
                No incoming worker applications yet.
              </Card>
            ) : (
              applications.map((app) => (
                <Card key={app.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="blue">{app.status.toUpperCase()}</Badge>
                      {app.compatibility_score != null && (
                        <Badge variant="green">{app.compatibility_score}% AI Match</Badge>
                      )}
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-slate-900">
                      {app.worker_profiles?.profiles?.full_name ?? 'Worker Applicant'} →{' '}
                      {app.jobs?.title}
                    </h3>
                    <p className="text-sm text-slate-600">
                      {app.worker_profiles?.current_location_approx || app.worker_profiles?.district} •{' '}
                      {app.worker_profiles?.experience_years ?? 0} yrs exp • Proposed Wage:{' '}
                      {app.proposed_daily_wage ? `₹${app.proposed_daily_wage}/day` : 'Standard'}
                    </p>
                    {app.cover_note && (
                      <p className="mt-1 text-xs italic text-slate-600">&ldquo;{app.cover_note}&rdquo;</p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {app.worker_profiles?.share_token && (
                      <Link
                        href={`/profile/worker/${app.worker_profiles.share_token}`}
                        className="inline-flex min-h-10 items-center rounded-xl border border-slate-300 px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
                      >
                        View Profile
                      </Link>
                    )}
                    <SecondaryButton
                      type="button"
                      onClick={() => void handleAppAction(app.id, 'shortlisted')}
                    >
                      Shortlist
                    </SecondaryButton>
                    <AccentButton
                      type="button"
                      onClick={() => void handleAppAction(app.id, 'accepted')}
                    >
                      Accept
                    </AccentButton>
                    <button
                      type="button"
                      onClick={() => void handleAppAction(app.id, 'rejected')}
                      className="min-h-10 rounded-xl border border-rose-200 px-3 text-xs font-bold text-rose-700 hover:bg-rose-50"
                    >
                      Reject
                    </button>
                    {app.worker_profiles?.user_id && (
                      <button
                        type="button"
                        onClick={() => void handleReportWorker(app.worker_profiles!.user_id)}
                        className="min-h-10 rounded-xl px-2 text-xs font-semibold text-slate-500 hover:text-rose-700"
                        title="Report suspicious profile"
                      >
                        <AlertCircle className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </Card>
              ))
            )}
          </div>
        )}

        {tab === 'workers' && (
          <div className="space-y-6">
            <Card className="p-5">
              <form onSubmit={searchWorkers} className="grid gap-3 sm:grid-cols-4">
                <input
                  type="text"
                  value={workerFilters.skill}
                  onChange={(e) => setWorkerFilters({ ...workerFilters, skill: e.target.value })}
                  placeholder="Filter by skill (e.g. Masonry)"
                  className="min-h-11 rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="text"
                  value={workerFilters.location}
                  onChange={(e) =>
                    setWorkerFilters({ ...workerFilters, location: e.target.value })
                  }
                  placeholder="Filter by district / town"
                  className="min-h-11 rounded-xl border border-slate-300 px-3 text-sm"
                />
                <input
                  type="number"
                  value={workerFilters.maxWage}
                  onChange={(e) => setWorkerFilters({ ...workerFilters, maxWage: e.target.value })}
                  placeholder="Max expected daily wage (₹)"
                  className="min-h-11 rounded-xl border border-slate-300 px-3 text-sm"
                />
                <PrimaryButton type="submit">
                  <Search className="h-4 w-4" /> Search Workers
                </PrimaryButton>
              </form>
            </Card>

            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {workerResults.map((w) => (
                <Card key={w.id} className="flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between">
                      <Badge variant={w.is_available ? 'green' : 'neutral'}>
                        {w.is_available ? 'Available' : 'Busy'}
                      </Badge>
                      <span className="text-xs font-bold text-slate-500">
                        {w.verified_completions_count} Verified Jobs
                      </span>
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-slate-900">{w.full_name}</h3>
                    <p className="text-xs text-slate-600">
                      {w.current_location_approx || w.district} • {w.experience_years} yrs exp
                    </p>
                    <p className="mt-2 text-sm font-extrabold text-[#059669]">
                      Expected: {w.expected_daily_wage ? `₹${w.expected_daily_wage}/day` : 'Negotiable'}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {w.skills.map((s) => (
                        <span
                          key={s}
                          className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2 border-t pt-3">
                    <Link
                      href={`/profile/worker/${w.share_token}`}
                      className="inline-flex min-h-10 flex-1 items-center justify-center rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      View Profile
                    </Link>
                    <PrimaryButton
                      type="button"
                      onClick={() => void handleStartChatWithWorker(w.id)}
                      className="flex-1"
                    >
                      Contact
                    </PrimaryButton>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {tab === 'history' && (
          <div className="space-y-4">
            {workHistory.length === 0 ? (
              <Card className="p-8 text-center text-sm text-slate-600">
                Accepted hires will appear here for digital completion confirmation.
              </Card>
            ) : (
              workHistory.map((wh) => (
                <Card key={wh.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <Badge variant={wh.status === 'completed' ? 'green' : 'amber'}>
                      {wh.status.replace('_', ' ').toUpperCase()}
                    </Badge>
                    <h3 className="mt-2 text-lg font-bold text-slate-900">
                      {wh.job_title} — {wh.worker_profiles?.profiles?.full_name ?? 'Worker'}
                    </h3>
                    <p className="text-sm text-slate-600">
                      Wage: ₹{wh.agreed_daily_wage}/day • Total: ₹{wh.total_earned}
                    </p>
                  </div>

                  {!wh.employer_confirmed && wh.status !== 'completed' && (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        value={daysWorkedMap[wh.id] ?? String(wh.days_worked)}
                        onChange={(e) =>
                          setDaysWorkedMap((prev) => ({ ...prev, [wh.id]: e.target.value }))
                        }
                        aria-label="Days worked"
                        className="min-h-10 w-20 rounded-xl border border-slate-300 px-2 text-sm"
                      />
                      <AccentButton type="button" onClick={() => void handleConfirmWork(wh.id)}>
                        Confirm Completed
                      </AccentButton>
                    </div>
                  )}
                </Card>
              ))
            )}
          </div>
        )}

        {tab === 'messages' && (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="space-y-2 p-4 lg:col-span-4">
              <h3 className="text-sm font-bold text-slate-800">Worker Threads</h3>
              {conversations.map((conv) => (
                <div
                  key={conv.id}
                  className={`rounded-xl border p-3 ${
                    activeConvId === conv.id ? 'border-[#10243A] bg-slate-50/50' : 'border-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void openChat(conv.id)}
                    className="w-full text-left"
                  >
                    <p className="text-sm font-bold text-slate-900">
                      {conv.worker_profiles?.profiles?.full_name ?? 'Worker'}
                    </p>
                    <p className="text-xs text-slate-500">{conv.jobs?.title ?? 'Direct Inquiry'}</p>
                    {conv.worker_consent_contact && conv.worker_profiles?.profiles?.mobile_number && (
                      <p className="mt-1 text-xs font-bold text-emerald-700">
                        Worker Phone: {conv.worker_profiles.profiles.mobile_number}
                      </p>
                    )}
                  </button>
                  <label className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                    <input
                      type="checkbox"
                      checked={conv.employer_consent_contact}
                      onChange={(e) => void toggleContactConsent(conv.id, e.target.checked)}
                    />
                    Share my business phone in chat
                  </label>
                </div>
              ))}
            </Card>
            <Card className="flex h-[400px] flex-col p-4 lg:col-span-8">
              <div className="flex-1 space-y-2 overflow-y-auto">
                {chatMessages.map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${
                      m.sender_id === initialProfile.id
                        ? 'ml-auto bg-[#10243A] text-white'
                        : 'bg-slate-100 text-slate-900'
                    }`}
                  >
                    {m.body}
                  </div>
                ))}
              </div>
              {activeConvId && (
                <form onSubmit={sendMsg} className="mt-3 flex gap-2 border-t pt-3">
                  <input
                    type="text"
                    value={newMsgText}
                    onChange={(e) => setNewMsgText(e.target.value)}
                    placeholder="Type message to worker..."
                    className="min-h-11 flex-1 rounded-xl border border-slate-300 px-3 text-sm"
                  />
                  <PrimaryButton type="submit">Send</PrimaryButton>
                </form>
              )}
            </Card>
          </div>
        )}

        {tab === 'verification' && (
          <div className="grid gap-8 lg:grid-cols-12">
            <form onSubmit={handleUploadVerification} className="lg:col-span-5">
              <Card className="space-y-4 p-6">
                <h2 className="text-lg font-extrabold text-slate-900">
                  Submit Business Verification Document
                </h2>
                <p className="text-xs text-slate-600">
                  Admin-verified employers receive a green Verified Badge on all job listings.
                </p>
                <select
                  value={verDocType}
                  onChange={(e) => setVerDocType(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
                >
                  <option value="gst_certificate">GST Registration Certificate</option>
                  <option value="udyam_msme">Udyam MSME Certificate</option>
                  <option value="shop_establishment">Shop & Establishment License</option>
                  <option value="trade_license">Municipal Trade License</option>
                  <option value="contractor_license">Contractor License</option>
                  <option value="pan_business">Business PAN</option>
                </select>
                <input
                  required
                  type="text"
                  value={verDocNum}
                  onChange={(e) => setVerDocNum(e.target.value)}
                  placeholder="Document Number (stored masked)"
                  className="min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 p-4 text-xs font-bold text-slate-700 hover:bg-slate-50">
                  <Upload className="h-4 w-4 text-[#10243A]" />
                  {verFile ? verFile.name : 'Choose PDF, JPEG, PNG or WebP (≤ 5MB)'}
                  <input
                    type="file"
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) => setVerFile(e.target.files?.[0] ?? null)}
                    className="hidden"
                  />
                </label>
                <PrimaryButton type="submit" className="w-full">
                  Submit for Verification
                </PrimaryButton>
              </Card>
            </form>

            <div className="space-y-3 lg:col-span-7">
              <h2 className="text-lg font-extrabold text-slate-900">Verification Submissions</h2>
              {verifications.length === 0 ? (
                <Card className="p-6 text-sm text-slate-600">No verification submissions yet.</Card>
              ) : (
                verifications.map((v) => (
                  <Card key={v.id} className="flex items-center justify-between p-4">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {v.document_type.replace('_', ' ').toUpperCase()} ({v.document_number_masked})
                      </p>
                      <p className="text-xs text-slate-500">
                        Submitted {new Date(v.submitted_at).toLocaleDateString('en-IN')}
                      </p>
                      {v.reviewer_notes && (
                        <p className="mt-1 text-xs text-slate-700">Note: {v.reviewer_notes}</p>
                      )}
                    </div>
                    <Badge
                      variant={
                        v.status === 'approved'
                          ? 'green'
                          : v.status === 'rejected'
                          ? 'red'
                          : 'amber'
                      }
                    >
                      {v.status.toUpperCase()}
                    </Badge>
                  </Card>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
