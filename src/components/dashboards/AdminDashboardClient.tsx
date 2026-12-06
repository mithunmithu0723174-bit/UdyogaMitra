'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Edit3,
  FileWarning,
  LogOut,
  Megaphone,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Tags,
  Trash2,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { AccentButton, Badge, Card, PrimaryButton, SecondaryButton } from '@/components/ui/Primitives';
import { AnimatedCounter } from '@/components/ui/MotionPrimitives';
import { DashboardSkeleton } from '@/components/ui/Skeletons';
import { HorizontalBarChart, VerticalColumnChart } from '@/components/charts/AnalyticsCharts';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { DEFAULT_PLATFORM_CONFIG, type PlatformConfig } from '@/lib/security/platform-config';
import { navigateHard } from '@/lib/utils/navigation';

type AdminTab =
  | 'overview'
  | 'workers'
  | 'employers'
  | 'jobs'
  | 'applications'
  | 'verifications'
  | 'reports'
  | 'settings';

interface WorkerRecord {
  id: string;
  user_id: string;
  district: string;
  city_or_village: string;
  expected_daily_wage: number | null;
  experience_years: number | null;
  is_available: boolean;
  is_verified: boolean;
  verification_notes: string | null;
  verified_at: string | null;
  profile_completion_pct: number | null;
  reliability_score: number | null;
  verified_completions_count: number | null;
  created_at: string;
  profiles?: {
    full_name?: string;
    mobile_number?: string | null;
    email?: string | null;
    is_active?: boolean;
    is_suspended?: boolean;
    suspension_reason?: string | null;
  } | null;
  worker_skills?: Array<{ skills?: { name_en?: string } | null }> | null;
}

interface EmployerRecord {
  id: string;
  user_id: string;
  business_name: string;
  owner_name: string;
  mobile_number: string | null;
  email: string | null;
  business_category: string | null;
  business_location: string | null;
  business_address: string | null;
  district: string;
  verification_status: string;
  verification_badge: boolean;
  total_hires: number;
  created_at: string;
  profiles?: {
    is_active?: boolean;
    is_suspended?: boolean;
    suspension_reason?: string | null;
  } | null;
}

interface AdminJobRecord {
  id: string;
  employer_id: string;
  title: string;
  description?: string;
  work_location?: string;
  district: string;
  daily_wage_min?: number;
  daily_wage_max?: number;
  job_type?: string;
  status: string;
  is_demo: boolean;
  is_emergency?: boolean;
  moderation_notes?: string | null;
  created_at?: string;
  employer_profiles?: {
    business_name?: string;
    owner_name?: string;
    verification_badge?: boolean;
  } | null;
}

interface AdminApplicationRecord {
  id: string;
  job_id: string;
  worker_id: string;
  status: string;
  compatibility_score: number | null;
  proposed_daily_wage: number | null;
  applied_at: string;
  jobs?: { title?: string; district?: string } | null;
  worker_profiles?: {
    id?: string;
    district?: string;
    profiles?: { full_name?: string; mobile_number?: string | null } | null;
  } | null;
}

interface AdminOverviewData {
  metrics: {
    totalWorkers: number;
    totalEmployers: number;
    activeJobs: number;
    filledJobs: number;
    pendingJobs?: number;
    completedWorkCount?: number;
    totalApplications: number;
    successfulMatches: number;
    pendingVerifications: number;
    openReports: number;
  };
  analytics: {
    popularCategories: Array<{ name: string; count: number }>;
    locationActivity: Array<{ district: string; count: number }>;
    demandedSkills: Array<{ skill: string; count: number }>;
  };
  users: Array<{
    id: string;
    role: string;
    full_name: string;
    mobile_number: string | null;
    email: string | null;
    is_active: boolean;
    is_suspended: boolean;
    created_at: string;
  }>;
  workers?: WorkerRecord[];
  employers?: EmployerRecord[];
  jobs: AdminJobRecord[];
  applications?: AdminApplicationRecord[];
  verifications: Array<{
    id: string;
    document_type: string;
    document_number_masked: string;
    status: string;
    submitted_at: string;
    employer_profiles?: { business_name?: string; owner_name?: string } | null;
  }>;
  reports: Array<{
    id: string;
    target_type: string;
    target_id: string;
    reason: string;
    description: string;
    status: string;
    created_at: string;
  }>;
  auditLogs: Array<{
    id: string;
    actor_role: string | null;
    action: string;
    entity_type: string;
    entity_id: string | null;
    created_at: string;
  }>;
  recentRegistrations?: Array<{
    id: string;
    role: string;
    full_name: string;
    mobile_number: string | null;
    email: string | null;
    is_suspended: boolean;
    created_at: string;
  }>;
  announcement: { enabled?: boolean; title?: string; message?: string; level?: string } | null;
  platformConfig?: PlatformConfig;
}

interface ConfirmDialogState {
  title: string;
  description: string;
  confirmLabel: string;
  tone: 'danger' | 'primary';
  action: () => Promise<void>;
}

const TAB_ITEMS: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'workers', label: 'Workers', icon: Users },
  { id: 'employers', label: 'Employers', icon: Building2 },
  { id: 'jobs', label: 'Jobs', icon: Briefcase },
  { id: 'applications', label: 'Applications', icon: ClipboardCheck },
  { id: 'verifications', label: 'Verifications', icon: ShieldCheck },
  { id: 'reports', label: 'Reports & Analytics', icon: FileWarning },
  { id: 'settings', label: 'Settings & Audit Log', icon: Settings },
];

export function AdminDashboardClient({
  adminEmail,
  adminName,
  initialData = null,
}: {
  adminEmail?: string | null;
  adminName?: string | null;
  initialData?: AdminOverviewData | null;
}) {
  const shouldReduceMotion = useReducedMotion();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminOverviewData | null>(initialData);
  const [banner, setBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  // Filters
  const [workerSearch, setWorkerSearch] = useState('');
  const [workerFilter, setWorkerFilter] = useState<'all' | 'verified' | 'unverified' | 'suspended'>('all');
  const [employerSearch, setEmployerSearch] = useState('');
  const [employerFilter, setEmployerFilter] = useState<'all' | 'verified' | 'pending' | 'suspended'>('all');
  const [jobSearch, setJobSearch] = useState('');
  const [jobStatusFilter, setJobStatusFilter] = useState<string>('all');
  const [appSearch, setAppSearch] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState<string>('all');
  const [auditSearch, setAuditSearch] = useState('');

  // Dialogs
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [editingWorker, setEditingWorker] = useState<WorkerRecord | null>(null);
  const [workerEditForm, setWorkerEditForm] = useState({
    fullName: '',
    mobileNumber: '',
    district: '',
    cityOrVillage: '',
    expectedDailyWage: '',
    isAvailable: true,
    verificationNotes: '',
  });
  const [editingEmployer, setEditingEmployer] = useState<EmployerRecord | null>(null);
  const [employerEditForm, setEmployerEditForm] = useState({
    businessName: '',
    ownerName: '',
    businessCategory: '',
    businessLocation: '',
    businessAddress: '',
    district: '',
  });
  const [editingJob, setEditingJob] = useState<AdminJobRecord | null>(null);
  const [jobEditForm, setJobEditForm] = useState({
    title: '',
    description: '',
    workLocation: '',
    district: '',
    dailyWageMin: '',
    dailyWageMax: '',
    status: 'open',
    moderationNotes: '',
    isEmergency: false,
  });

  // Settings / Announcement / Taxonomy forms
  const [platformConfig, setPlatformConfig] = useState<PlatformConfig>(DEFAULT_PLATFORM_CONFIG);
  const [catForm, setCatForm] = useState({
    type: 'category' as 'category' | 'skill',
    nameEn: '',
    nameKn: '',
    nameHi: '',
  });
  const [announcementForm, setAnnouncementForm] = useState({
    title: 'UdyogaMitra Platform Notice',
    message: '',
    enabled: true,
    broadcastToUsers: false,
  });

  const applyPayload = useCallback((json: AdminOverviewData) => {
    setData(json);
    if (json.announcement) {
      setAnnouncementForm((prev) => ({
        ...prev,
        title: json.announcement?.title ?? prev.title,
        message: json.announcement?.message ?? '',
        enabled: json.announcement?.enabled ?? true,
      }));
    }
    if (json.platformConfig) {
      setPlatformConfig({
        ...DEFAULT_PLATFORM_CONFIG,
        ...json.platformConfig,
      });
    }
  }, []);

  const loadOverview = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/admin/overview', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) {
        setErrorBanner(json.error ?? 'Failed to fetch admin dashboard data.');
        return;
      }
      applyPayload(json as AdminOverviewData);
    } catch {
      setErrorBanner('Network error while refreshing governance data.');
    } finally {
      setRefreshing(false);
    }
  }, [applyPayload]);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/overview', { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!active) return;
        if (!res.ok) {
          setErrorBanner(
            (json as { error?: string } | null)?.error ??
              'Failed to fetch admin dashboard data.'
          );
          return;
        }
        if (json) {
          applyPayload(json as AdminOverviewData);
        }
      })
      .catch(() => {
        if (active) setErrorBanner('Network error while loading governance data.');
      });
    return () => {
      active = false;
    };
  }, [applyPayload]);

  const showSuccess = (msg: string) => {
    setErrorBanner(null);
    setBanner(msg);
  };

  const showError = (msg: string) => {
    setBanner(null);
    setErrorBanner(msg);
  };

  const runApiMutation = async (url: string, method: 'PATCH' | 'POST' | 'DELETE', payload?: unknown, successMsg?: string) => {
    setBusyAction(true);
    try {
      const res = await fetch(url, {
        method,
        headers: payload !== undefined ? { 'Content-Type': 'application/json' } : undefined,
        body: payload !== undefined ? JSON.stringify(payload) : undefined,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        showError(json.error ?? 'Administrative operation failed.');
        return false;
      }
      if (successMsg) showSuccess(successMsg);
      await loadOverview();
      return true;
    } catch {
      showError('Network error while processing administrative action.');
      return false;
    } finally {
      setBusyAction(false);
    }
  };

  const handleLogout = async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    await fetch('/api/auth/logout', { method: 'POST' });
    navigateHard('/admin/login', '/admin/login');
  };

  // Filtered lists
  const filteredWorkers = useMemo(() => {
    const list = data?.workers ?? [];
    const q = workerSearch.trim().toLowerCase();
    return list.filter((w) => {
      const suspended = Boolean(w.profiles?.is_suspended);
      if (workerFilter === 'verified' && !w.is_verified) return false;
      if (workerFilter === 'unverified' && w.is_verified) return false;
      if (workerFilter === 'suspended' && !suspended) return false;
      if (!q) return true;
      const skillsText = (w.worker_skills ?? []).map((s) => s.skills?.name_en ?? '').join(' ');
      const hay = `${w.profiles?.full_name ?? ''} ${w.profiles?.mobile_number ?? ''} ${w.district} ${w.city_or_village} ${skillsText}`.toLowerCase();
      return hay.includes(q);
    });
  }, [data?.workers, workerFilter, workerSearch]);

  const filteredEmployers = useMemo(() => {
    const list = data?.employers ?? [];
    const q = employerSearch.trim().toLowerCase();
    return list.filter((e) => {
      const suspended = Boolean(e.profiles?.is_suspended);
      if (employerFilter === 'verified' && !e.verification_badge) return false;
      if (employerFilter === 'pending' && e.verification_badge) return false;
      if (employerFilter === 'suspended' && !suspended) return false;
      if (!q) return true;
      const hay = `${e.business_name} ${e.owner_name} ${e.district} ${e.business_category ?? ''} ${e.mobile_number ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [data?.employers, employerFilter, employerSearch]);

  const filteredJobs = useMemo(() => {
    const list = data?.jobs ?? [];
    const q = jobSearch.trim().toLowerCase();
    return list.filter((j) => {
      if (jobStatusFilter !== 'all' && j.status !== jobStatusFilter) return false;
      if (!q) return true;
      const hay = `${j.title} ${j.district} ${j.work_location ?? ''} ${j.employer_profiles?.business_name ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [data?.jobs, jobSearch, jobStatusFilter]);

  const filteredApplications = useMemo(() => {
    const list = data?.applications ?? [];
    const q = appSearch.trim().toLowerCase();
    return list.filter((a) => {
      if (appStatusFilter !== 'all' && a.status !== appStatusFilter) return false;
      if (!q) return true;
      const hay = `${a.jobs?.title ?? ''} ${a.worker_profiles?.profiles?.full_name ?? ''} ${a.jobs?.district ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [data?.applications, appSearch, appStatusFilter]);

  const filteredAuditLogs = useMemo(() => {
    const list = data?.auditLogs ?? [];
    const q = auditSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((log) =>
      `${log.action} ${log.entity_type} ${log.actor_role ?? ''} ${log.entity_id ?? ''}`.toLowerCase().includes(q)
    );
  }, [data?.auditLogs, auditSearch]);

  const openEditWorker = (w: WorkerRecord) => {
    setEditingWorker(w);
    setWorkerEditForm({
      fullName: w.profiles?.full_name ?? '',
      mobileNumber: w.profiles?.mobile_number ?? '',
      district: w.district ?? '',
      cityOrVillage: w.city_or_village ?? '',
      expectedDailyWage: w.expected_daily_wage != null ? String(w.expected_daily_wage) : '',
      isAvailable: w.is_available,
      verificationNotes: w.verification_notes ?? '',
    });
  };

  const openEditEmployer = (e: EmployerRecord) => {
    setEditingEmployer(e);
    setEmployerEditForm({
      businessName: e.business_name ?? '',
      ownerName: e.owner_name ?? '',
      businessCategory: e.business_category ?? '',
      businessLocation: e.business_location ?? '',
      businessAddress: e.business_address ?? '',
      district: e.district ?? '',
    });
  };

  const openEditJob = (j: AdminJobRecord) => {
    setEditingJob(j);
    setJobEditForm({
      title: j.title ?? '',
      description: j.description ?? '',
      workLocation: j.work_location ?? '',
      district: j.district ?? '',
      dailyWageMin: j.daily_wage_min != null ? String(j.daily_wage_min) : '500',
      dailyWageMax: j.daily_wage_max != null ? String(j.daily_wage_max) : '800',
      status: j.status,
      moderationNotes: j.moderation_notes ?? '',
      isEmergency: Boolean(j.is_emergency),
    });
  };

  const handleSaveWorkerEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWorker) return;
    const ok = await runApiMutation(
      `/api/admin/workers/${editingWorker.id}`,
      'PATCH',
      {
        fullName: workerEditForm.fullName,
        mobileNumber: workerEditForm.mobileNumber || null,
        district: workerEditForm.district,
        cityOrVillage: workerEditForm.cityOrVillage,
        expectedDailyWage: workerEditForm.expectedDailyWage
          ? Number(workerEditForm.expectedDailyWage)
          : null,
        isAvailable: workerEditForm.isAvailable,
        verificationNotes: workerEditForm.verificationNotes || null,
      },
      'Worker account updated successfully.'
    );
    if (ok) setEditingWorker(null);
  };

  const handleSaveEmployerEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployer) return;
    const ok = await runApiMutation(
      `/api/admin/employers/${editingEmployer.id}`,
      'PATCH',
      employerEditForm,
      'Employer business profile updated.'
    );
    if (ok) setEditingEmployer(null);
  };

  const handleSaveJobEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingJob) return;
    const ok = await runApiMutation(
      `/api/admin/jobs/${editingJob.id}`,
      'PATCH',
      {
        title: jobEditForm.title,
        description: jobEditForm.description || undefined,
        workLocation: jobEditForm.workLocation,
        district: jobEditForm.district,
        dailyWageMin: Number(jobEditForm.dailyWageMin),
        dailyWageMax: Number(jobEditForm.dailyWageMax),
        status: jobEditForm.status,
        moderationNotes: jobEditForm.moderationNotes || null,
        isEmergency: jobEditForm.isEmergency,
      },
      'Job posting updated cleanly.'
    );
    if (ok) setEditingJob(null);
  };

  const handleCreateTaxonomy = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await runApiMutation(
      '/api/admin/categories',
      'POST',
      catForm,
      `${catForm.type} added cleanly.`
    );
    if (ok) setCatForm({ ...catForm, nameEn: '', nameKn: '', nameHi: '' });
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    await runApiMutation(
      '/api/admin/announcements',
      'POST',
      announcementForm,
      'Platform announcement published.'
    );
  };

  const handleSavePlatformSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await runApiMutation(
      '/api/admin/settings',
      'POST',
      platformConfig,
      'Platform governance settings saved.'
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Admin Header */}
      <Card className="mb-6 overflow-hidden border-[#0D4946]/15 bg-gradient-to-br from-[#0D4946] via-[#0B3C3A] to-[#082E2C] p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="saffron" className="border-amber-300/40 bg-[#E47B00] text-white">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified RBAC Admin Console
              </Badge>
              {adminEmail && (
                <span className="rounded-full bg-white/10 px-3 py-0.5 text-xs font-medium text-teal-100">
                  {adminName ? `${adminName} • ` : ''}{adminEmail}
                </span>
              )}
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              UdyogaMitra Platform Governance
            </h1>
            <p className="text-sm text-teal-100/85">
              Real-time moderation, worker &amp; employer verification, analytics, and auditable platform controls.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadOverview()}
              disabled={refreshing}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <a
              href="/api/admin/export?type=jobs"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <Download className="h-3.5 w-3.5" />
              Jobs CSV
            </a>
            <a
              href="/api/admin/export?type=users"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <Download className="h-3.5 w-3.5" />
              Users CSV
            </a>
            <a
              href="/api/admin/export?type=applications"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <Download className="h-3.5 w-3.5" />
              Applications CSV
            </a>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#E47B00] px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#C96C00]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Secure Sign Out
            </button>
          </div>
        </div>
      </Card>

      {/* Banners */}
      {banner && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#138985]/35 bg-[#138985]/10 px-4 py-3 text-sm font-medium text-[#0D4946]">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#138985]" />
            {banner}
          </span>
          <button type="button" onClick={() => setBanner(null)} aria-label="Dismiss message">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {errorBanner && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          <span className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            {errorBanner}
          </span>
          <div className="flex items-center gap-2">
            {!data && (
              <Link
                href="/admin/login"
                className="rounded-lg border border-red-300 bg-white px-2.5 py-1 text-xs font-bold text-red-700 transition hover:bg-red-100"
              >
                Return to Admin Sign In
              </Link>
            )}
            <button type="button" onClick={() => setErrorBanner(null)} aria-label="Dismiss error">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {!data && !errorBanner && <DashboardSkeleton />}

      {/* KPI Metrics Grid */}
      {data && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Registered Workers', value: data.metrics.totalWorkers, tone: 'text-[#0D4946]' },
            { label: 'Registered Employers', value: data.metrics.totalEmployers, tone: 'text-[#0D4946]' },
            { label: 'Active Jobs', value: data.metrics.activeJobs, tone: 'text-[#138985]' },
            {
              label: 'Completed / Filled Work',
              value: (data.metrics.completedWorkCount ?? 0) + data.metrics.filledJobs,
              tone: 'text-[#138985]',
            },
            { label: 'Pending Job Approvals', value: data.metrics.pendingJobs ?? 0, tone: 'text-[#E47B00]' },
            { label: 'Job Applications', value: data.metrics.totalApplications, tone: 'text-[#0D4946]' },
            { label: 'Pending Verifications', value: data.metrics.pendingVerifications, tone: 'text-[#E47B00]' },
            { label: 'Open Safety Reports', value: data.metrics.openReports, tone: 'text-red-600' },
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: idx * 0.03 }}
            >
              <Card className="p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#526A68]">
                  {stat.label}
                </p>
                <p className={`mt-1.5 font-display text-2xl font-bold ${stat.tone}`}>
                  <AnimatedCounter value={stat.value} />
                </p>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {TAB_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`relative inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition ${
                active
                  ? 'bg-[#0D4946] text-white shadow-sm'
                  : 'border border-[#E5DFD1] bg-white text-[#173C3A] hover:border-[#138985]/40 hover:bg-[#FAF7F0]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {data && (
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
          >
            {/* 1. OVERVIEW */}
            {tab === 'overview' && (
              <div className="space-y-6">
                <div className="grid gap-6 lg:grid-cols-2">
                  <HorizontalBarChart
                    title="Popular Job Categories"
                    data={data.analytics.popularCategories.map((c) => ({
                      label: c.name,
                      value: c.count,
                      tone: 'teal',
                    }))}
                  />

                  <HorizontalBarChart
                    title="Jobs & Hiring Activity by District"
                    data={data.analytics.locationActivity.map((l) => ({
                      label: l.district,
                      value: l.count,
                      tone: 'turquoise',
                    }))}
                  />

                  <VerticalColumnChart
                    title="Platform Supply Pipeline"
                    bars={[
                      { label: 'Workers', value: data.metrics.totalWorkers, tone: 'teal' },
                      { label: 'Employers', value: data.metrics.totalEmployers, tone: 'turquoise' },
                      { label: 'Open Jobs', value: data.metrics.activeJobs, tone: 'saffron' },
                      { label: 'Apps', value: data.metrics.totalApplications, tone: 'teal' },
                    ]}
                  />

                  <Card className="p-6">
                    <h2 className="mb-4 font-display text-lg font-bold text-[#173C3A]">
                      Recent Registrations
                    </h2>
                    <div className="space-y-2.5">
                      {(data.recentRegistrations ?? data.users.slice(0, 6)).map((u) => (
                        <div
                          key={u.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[#173C3A]">{u.full_name}</p>
                            <p className="truncate text-xs text-[#526A68]">
                              {u.mobile_number ?? u.email ?? 'Account'} •{' '}
                              {new Date(u.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={u.role === 'employer' ? 'amber' : u.role === 'admin' ? 'blue' : 'teal'}>
                              {u.role}
                            </Badge>
                            {u.is_suspended && <Badge variant="red">Suspended</Badge>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>

                <Card className="p-6">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-bold text-[#173C3A]">
                      Recent Platform Activity Log
                    </h2>
                    <SecondaryButton onClick={() => setTab('settings')} className="min-h-9 px-3 text-xs">
                      View Full Audit Log
                    </SecondaryButton>
                  </div>
                  <div className="space-y-2">
                    {data.auditLogs.slice(0, 8).map((log) => (
                      <div
                        key={log.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-4 py-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Activity className="h-3.5 w-3.5 text-[#138985]" />
                          <span className="font-bold text-[#173C3A]">{log.action}</span>
                          <Badge variant="neutral">{log.entity_type}</Badge>
                          {log.actor_role && <Badge variant="teal">{log.actor_role}</Badge>}
                        </div>
                        <span className="text-[#526A68]">
                          {new Date(log.created_at).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )}

            {/* 2. WORKER MANAGEMENT */}
            {tab === 'workers' && (
              <Card className="p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#173C3A]">
                      Worker Management ({filteredWorkers.length})
                    </h2>
                    <p className="text-xs text-[#526A68]">
                      Search, edit details, verify identities, or suspend worker accounts.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#526A68]" />
                      <input
                        value={workerSearch}
                        onChange={(e) => setWorkerSearch(e.target.value)}
                        placeholder="Search name, district, skill..."
                        className="h-10 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] pl-9 pr-3 text-sm text-[#173C3A] outline-none focus:border-[#138985]"
                      />
                    </div>
                    <select
                      value={workerFilter}
                      onChange={(e) => setWorkerFilter(e.target.value as typeof workerFilter)}
                      className="h-10 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm text-[#173C3A]"
                    >
                      <option value="all">All Workers</option>
                      <option value="verified">Verified</option>
                      <option value="unverified">Pending Verification</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-3">
                  {filteredWorkers.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[#E5DFD1] p-6 text-center text-sm text-[#526A68]">
                      No workers match the active search/filter criteria.
                    </p>
                  ) : (
                    filteredWorkers.map((w) => {
                      const suspended = Boolean(w.profiles?.is_suspended);
                      return (
                        <div
                          key={w.id}
                          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-4"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-bold text-[#173C3A]">
                                {w.profiles?.full_name ?? 'Worker Account'}
                              </p>
                              {w.is_verified ? (
                                <Badge variant="green">
                                  <ShieldCheck className="h-3 w-3" /> Verified
                                </Badge>
                              ) : (
                                <Badge variant="neutral">Unverified</Badge>
                              )}
                              {w.is_available ? (
                                <Badge variant="teal">Available</Badge>
                              ) : (
                                <Badge variant="amber">Busy</Badge>
                              )}
                              {suspended && <Badge variant="red">Suspended</Badge>}
                            </div>
                            <p className="mt-1 text-xs text-[#526A68]">
                              {w.profiles?.mobile_number ?? w.profiles?.email ?? 'No phone'} • {w.city_or_village}, {w.district}
                              {w.expected_daily_wage ? ` • ₹${w.expected_daily_wage}/day` : ''}
                              {w.profile_completion_pct != null ? ` • ${w.profile_completion_pct}% profile` : ''}
                            </p>
                            {(w.worker_skills ?? []).length > 0 && (
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {(w.worker_skills ?? []).slice(0, 6).map((s, idx) =>
                                  s.skills?.name_en ? (
                                    <span
                                      key={idx}
                                      className="rounded-full border border-[#138985]/25 bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#0D4946]"
                                    >
                                      {s.skills.name_en}
                                    </span>
                                  ) : null
                                )}
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <SecondaryButton
                              onClick={() => openEditWorker(w)}
                              className="min-h-9 px-3 text-xs"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit
                            </SecondaryButton>
                            {w.is_verified ? (
                              <SecondaryButton
                                onClick={() =>
                                  setConfirmDialog({
                                    title: 'Revoke Worker Verification',
                                    description: `Remove verified status from ${w.profiles?.full_name ?? 'this worker'}?`,
                                    confirmLabel: 'Revoke Verification',
                                    tone: 'danger',
                                    action: async () => {
                                      await runApiMutation(
                                        `/api/admin/workers/${w.id}`,
                                        'PATCH',
                                        { isVerified: false },
                                        'Worker verification revoked.'
                                      );
                                    },
                                  })
                                }
                                className="min-h-9 px-3 text-xs text-amber-700"
                              >
                                Unverify
                              </SecondaryButton>
                            ) : (
                              <PrimaryButton
                                onClick={() =>
                                  void runApiMutation(
                                    `/api/admin/workers/${w.id}`,
                                    'PATCH',
                                    { isVerified: true },
                                    'Worker profile verified.'
                                  )
                                }
                                className="min-h-9 px-3 text-xs"
                              >
                                <UserCheck className="h-3.5 w-3.5" />
                                Verify
                              </PrimaryButton>
                            )}

                            <SecondaryButton
                              onClick={() =>
                                setConfirmDialog({
                                  title: suspended ? 'Reactivate Worker Account' : 'Suspend Worker Account',
                                  description: suspended
                                    ? `Restore platform access for ${w.profiles?.full_name ?? 'this worker'}?`
                                    : `Suspend ${w.profiles?.full_name ?? 'this worker'} from applying to jobs?`,
                                  confirmLabel: suspended ? 'Reactivate' : 'Suspend Account',
                                  tone: suspended ? 'primary' : 'danger',
                                  action: async () => {
                                    await runApiMutation(
                                      `/api/admin/workers/${w.id}`,
                                      'PATCH',
                                      { isSuspended: !suspended },
                                      suspended ? 'Worker account reactivated.' : 'Worker account suspended.'
                                    );
                                  },
                                })
                              }
                              className={`min-h-9 px-3 text-xs ${suspended ? 'text-[#0D4946]' : 'text-red-700'}`}
                            >
                              {suspended ? 'Activate' : 'Suspend'}
                            </SecondaryButton>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </Card>
            )}

            {/* 3. EMPLOYER MANAGEMENT */}
            {tab === 'employers' && (
              <Card className="p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#173C3A]">
                      Employer Management ({filteredEmployers.length})
                    </h2>
                    <p className="text-xs text-[#526A68]">
                      Inspect business accounts, grant trusted badges, edit details, or suspend accounts.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#526A68]" />
                      <input
                        value={employerSearch}
                        onChange={(e) => setEmployerSearch(e.target.value)}
                        placeholder="Search business, owner, district..."
                        className="h-10 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] pl-9 pr-3 text-sm text-[#173C3A] outline-none focus:border-[#138985]"
                      />
                    </div>
                    <select
                      value={employerFilter}
                      onChange={(e) => setEmployerFilter(e.target.value as typeof employerFilter)}
                      className="h-10 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm text-[#173C3A]"
                    >
                      <option value="all">All Employers</option>
                      <option value="verified">Verified Badge</option>
                      <option value="pending">Unverified</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-3">
                  {filteredEmployers.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[#E5DFD1] p-6 text-center text-sm text-[#526A68]">
                      No employers match the current search.
                    </p>
                  ) : (
                    filteredEmployers.map((emp) => {
                      const suspended = Boolean(emp.profiles?.is_suspended);
                      return (
                        <div
                          key={emp.id}
                          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-4"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-bold text-[#173C3A]">{emp.business_name}</p>
                              {emp.verification_badge ? (
                                <Badge variant="green">Verified Employer</Badge>
                              ) : (
                                <Badge variant="amber">{emp.verification_status}</Badge>
                              )}
                              {suspended && <Badge variant="red">Suspended</Badge>}
                            </div>
                            <p className="mt-1 text-xs text-[#526A68]">
                              Owner: {emp.owner_name} • {emp.business_category ?? 'General'} • {emp.district}
                              {emp.mobile_number ? ` • ${emp.mobile_number}` : ''} • Total Hires: {emp.total_hires}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <SecondaryButton
                              onClick={() => openEditEmployer(emp)}
                              className="min-h-9 px-3 text-xs"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit
                            </SecondaryButton>
                            {emp.verification_badge ? (
                              <SecondaryButton
                                onClick={() =>
                                  setConfirmDialog({
                                    title: 'Revoke Employer Verification Badge',
                                    description: `Remove the verified badge from ${emp.business_name}?`,
                                    confirmLabel: 'Revoke Badge',
                                    tone: 'danger',
                                    action: async () => {
                                      await runApiMutation(
                                        `/api/admin/employers/${emp.id}`,
                                        'PATCH',
                                        { verificationBadge: false, verificationStatus: 'unverified' },
                                        'Employer badge revoked.'
                                      );
                                    },
                                  })
                                }
                                className="min-h-9 px-3 text-xs text-amber-700"
                              >
                                Revoke Badge
                              </SecondaryButton>
                            ) : (
                              <PrimaryButton
                                onClick={() =>
                                  void runApiMutation(
                                    `/api/admin/employers/${emp.id}`,
                                    'PATCH',
                                    { verificationBadge: true, verificationStatus: 'verified' },
                                    'Employer verified badge granted.'
                                  )
                                }
                                className="min-h-9 px-3 text-xs"
                              >
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Verify
                              </PrimaryButton>
                            )}
                            <SecondaryButton
                              onClick={() =>
                                setConfirmDialog({
                                  title: suspended ? 'Reactivate Employer Account' : 'Suspend Employer Account',
                                  description: suspended
                                    ? `Restore access for ${emp.business_name}?`
                                    : `Suspend ${emp.business_name} from posting jobs or hiring workers?`,
                                  confirmLabel: suspended ? 'Reactivate' : 'Suspend Employer',
                                  tone: suspended ? 'primary' : 'danger',
                                  action: async () => {
                                    await runApiMutation(
                                      `/api/admin/employers/${emp.id}`,
                                      'PATCH',
                                      { isSuspended: !suspended },
                                      suspended ? 'Employer reactivated.' : 'Employer suspended.'
                                    );
                                  },
                                })
                              }
                              className={`min-h-9 px-3 text-xs ${suspended ? 'text-[#0D4946]' : 'text-red-700'}`}
                            >
                              {suspended ? 'Activate' : 'Suspend'}
                            </SecondaryButton>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </Card>
            )}

            {/* 4. JOB MANAGEMENT */}
            {tab === 'jobs' && (
              <Card className="p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#173C3A]">
                      Job Moderation &amp; Listings ({filteredJobs.length})
                    </h2>
                    <p className="text-xs text-[#526A68]">
                      Approve pending jobs, edit wage/location details, reject policy violations, or remove spam listings.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#526A68]" />
                      <input
                        value={jobSearch}
                        onChange={(e) => setJobSearch(e.target.value)}
                        placeholder="Search job title, district..."
                        className="h-10 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] pl-9 pr-3 text-sm text-[#173C3A] outline-none focus:border-[#138985]"
                      />
                    </div>
                    <select
                      value={jobStatusFilter}
                      onChange={(e) => setJobStatusFilter(e.target.value)}
                      className="h-10 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm text-[#173C3A]"
                    >
                      <option value="all">All Statuses</option>
                      <option value="open">Open</option>
                      <option value="pending_review">Pending Approval</option>
                      <option value="rejected">Rejected</option>
                      <option value="filled">Filled</option>
                      <option value="paused">Paused</option>
                      <option value="removed">Removed</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-3">
                  {filteredJobs.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[#E5DFD1] p-6 text-center text-sm text-[#526A68]">
                      No job postings match your filter.
                    </p>
                  ) : (
                    filteredJobs.map((job) => (
                      <div
                        key={job.id}
                        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-4"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-bold text-[#173C3A]">{job.title}</p>
                            <Badge
                              variant={
                                job.status === 'open'
                                  ? 'green'
                                  : job.status === 'pending_review'
                                    ? 'amber'
                                    : job.status === 'rejected' || job.status === 'removed'
                                      ? 'red'
                                      : 'neutral'
                              }
                            >
                              {job.status.replace('_', ' ')}
                            </Badge>
                            {job.is_emergency && <Badge variant="saffron">Urgent</Badge>}
                            {job.is_demo && <Badge variant="neutral">Sample</Badge>}
                          </div>
                          <p className="mt-1 text-xs text-[#526A68]">
                            {job.employer_profiles?.business_name ?? 'Employer'} • {job.district}
                            {job.daily_wage_min != null && job.daily_wage_max != null
                              ? ` • ₹${job.daily_wage_min}–₹${job.daily_wage_max}/day`
                              : ''}
                          </p>
                          {job.moderation_notes && (
                            <p className="mt-1 text-xs text-amber-800">Note: {job.moderation_notes}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {job.status !== 'open' && (
                            <PrimaryButton
                              onClick={() =>
                                void runApiMutation(
                                  `/api/admin/jobs/${job.id}`,
                                  'PATCH',
                                  { status: 'open', moderationNotes: 'Approved by admin review' },
                                  'Job posting approved & live.'
                                )
                              }
                              className="min-h-9 px-3 text-xs"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Approve
                            </PrimaryButton>
                          )}
                          <SecondaryButton
                            onClick={() => openEditJob(job)}
                            className="min-h-9 px-3 text-xs"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </SecondaryButton>
                          {job.status !== 'rejected' && (
                            <SecondaryButton
                              onClick={() =>
                                setConfirmDialog({
                                  title: 'Reject Job Posting',
                                  description: `Mark "${job.title}" as rejected so workers do not see it?`,
                                  confirmLabel: 'Reject Job',
                                  tone: 'danger',
                                  action: async () => {
                                    await runApiMutation(
                                      `/api/admin/jobs/${job.id}`,
                                      'PATCH',
                                      { status: 'rejected', moderationNotes: 'Rejected during admin moderation' },
                                      'Job posting rejected.'
                                    );
                                  },
                                })
                              }
                              className="min-h-9 px-3 text-xs text-amber-700"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </SecondaryButton>
                          )}
                          {job.status !== 'removed' && (
                            <SecondaryButton
                              onClick={() =>
                                setConfirmDialog({
                                  title: 'Remove Inappropriate Job',
                                  description: `Remove "${job.title}" from public listings immediately?`,
                                  confirmLabel: 'Remove Listing',
                                  tone: 'danger',
                                  action: async () => {
                                    await runApiMutation(
                                      `/api/admin/jobs/${job.id}`,
                                      'PATCH',
                                      { status: 'removed', moderationNotes: 'Removed by platform moderation' },
                                      'Job listing removed.'
                                    );
                                  },
                                })
                              }
                              className="min-h-9 px-3 text-xs text-red-700"
                            >
                              Remove
                            </SecondaryButton>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDialog({
                                title: 'Permanently Delete Job',
                                description: `Delete "${job.title}" permanently from PostgreSQL? This cannot be undone.`,
                                confirmLabel: 'Delete Permanently',
                                tone: 'danger',
                                action: async () => {
                                  await runApiMutation(
                                    `/api/admin/jobs/${job.id}`,
                                    'DELETE',
                                    undefined,
                                    'Job permanently deleted.'
                                  );
                                },
                              })
                            }
                            aria-label={`Delete ${job.title}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-red-200 bg-white text-red-600 transition hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            )}

            {/* 5. APPLICATION MANAGEMENT */}
            {tab === 'applications' && (
              <Card className="p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#173C3A]">
                      Application Monitoring ({filteredApplications.length})
                    </h2>
                    <p className="text-xs text-[#526A68]">
                      Real-time overview of worker job applications, AI match scores, and hiring progression.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#526A68]" />
                      <input
                        value={appSearch}
                        onChange={(e) => setAppSearch(e.target.value)}
                        placeholder="Search worker, job title..."
                        className="h-10 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] pl-9 pr-3 text-sm text-[#173C3A] outline-none focus:border-[#138985]"
                      />
                    </div>
                    <select
                      value={appStatusFilter}
                      onChange={(e) => setAppStatusFilter(e.target.value)}
                      className="h-10 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm text-[#173C3A]"
                    >
                      <option value="all">All Statuses</option>
                      <option value="applied">Applied</option>
                      <option value="shortlisted">Shortlisted</option>
                      <option value="hired">Hired</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E5DFD1] text-xs uppercase tracking-wider text-[#526A68]">
                        <th className="py-3 pr-4">Worker</th>
                        <th className="py-3 pr-4">Job Posting</th>
                        <th className="py-3 pr-4">Proposed Wage</th>
                        <th className="py-3 pr-4">AI Match</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3">Applied At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5DFD1]/70">
                      {filteredApplications.map((app) => (
                        <tr key={app.id} className="hover:bg-[#FAF7F0]">
                          <td className="py-3 pr-4 font-semibold text-[#173C3A]">
                            {app.worker_profiles?.profiles?.full_name ?? 'Worker'}
                            {app.worker_profiles?.profiles?.mobile_number && (
                              <span className="block text-xs font-normal text-[#526A68]">
                                {app.worker_profiles.profiles.mobile_number}
                              </span>
                            )}
                          </td>
                          <td className="py-3 pr-4">
                            <span className="font-medium text-[#173C3A]">{app.jobs?.title ?? app.job_id}</span>
                            {app.jobs?.district && (
                              <span className="block text-xs text-[#526A68]">{app.jobs.district}</span>
                            )}
                          </td>
                          <td className="py-3 pr-4 text-[#173C3A]">
                            {app.proposed_daily_wage ? `₹${app.proposed_daily_wage}/day` : 'As listed'}
                          </td>
                          <td className="py-3 pr-4 font-semibold text-[#138985]">
                            {app.compatibility_score != null ? `${app.compatibility_score}%` : '—'}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge
                              variant={
                                app.status === 'hired'
                                  ? 'green'
                                  : app.status === 'shortlisted'
                                    ? 'amber'
                                    : app.status === 'rejected'
                                      ? 'red'
                                      : 'teal'
                              }
                            >
                              {app.status}
                            </Badge>
                          </td>
                          <td className="py-3 text-xs text-[#526A68]">
                            {new Date(app.applied_at).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}

            {/* 6. VERIFICATION MANAGEMENT */}
            {tab === 'verifications' && (
              <div className="space-y-6">
                <Card className="p-6">
                  <h2 className="mb-4 font-display text-lg font-bold text-[#173C3A]">
                    Employer Document Verification Requests
                  </h2>
                  <div className="space-y-3">
                    {data.verifications.length === 0 ? (
                      <p className="text-sm text-[#526A68]">No employer verification submissions yet.</p>
                    ) : (
                      data.verifications.map((ver) => (
                        <div
                          key={ver.id}
                          className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-4"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-[#173C3A]">
                                {ver.employer_profiles?.business_name ?? 'Employer Account'}
                              </p>
                              <Badge
                                variant={
                                  ver.status === 'approved'
                                    ? 'green'
                                    : ver.status === 'rejected'
                                      ? 'red'
                                      : 'amber'
                                }
                              >
                                {ver.status}
                              </Badge>
                            </div>
                            <p className="mt-1 text-xs text-[#526A68]">
                              {ver.document_type.replace('_', ' ')} • {ver.document_number_masked} •{' '}
                              {new Date(ver.submitted_at).toLocaleDateString()}
                            </p>
                          </div>
                          {ver.status === 'pending' && (
                            <div className="flex gap-2">
                              <PrimaryButton
                                onClick={() =>
                                  void runApiMutation(
                                    `/api/admin/verifications/${ver.id}`,
                                    'PATCH',
                                    { decision: 'approved' },
                                    'Employer verification approved and verified badge granted.'
                                  )
                                }
                                className="min-h-9 px-3 text-xs"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Approve &amp; Badge
                              </PrimaryButton>
                              <SecondaryButton
                                onClick={() =>
                                  setConfirmDialog({
                                    title: 'Reject Employer Verification',
                                    description: `Reject verification submission for ${ver.employer_profiles?.business_name ?? 'this employer'}?`,
                                    confirmLabel: 'Reject Request',
                                    tone: 'danger',
                                    action: async () => {
                                      await runApiMutation(
                                        `/api/admin/verifications/${ver.id}`,
                                        'PATCH',
                                        { decision: 'rejected' },
                                        'Employer verification rejected.'
                                      );
                                    },
                                  })
                                }
                                className="min-h-9 px-3 text-xs text-red-700"
                              >
                                Reject
                              </SecondaryButton>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </Card>

                <Card className="p-6">
                  <h2 className="mb-4 font-display text-lg font-bold text-[#173C3A]">
                    Worker Identity Verification Queue
                  </h2>
                  <div className="space-y-3">
                    {(data.workers ?? []).filter((w) => !w.is_verified).length === 0 ? (
                      <p className="text-sm text-[#526A68]">All registered workers are currently verified.</p>
                    ) : (
                      (data.workers ?? [])
                        .filter((w) => !w.is_verified)
                        .map((w) => (
                          <div
                            key={w.id}
                            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-4"
                          >
                            <div>
                              <p className="font-bold text-[#173C3A]">
                                {w.profiles?.full_name ?? 'Worker'}
                              </p>
                              <p className="text-xs text-[#526A68]">
                                {w.city_or_village}, {w.district} • Profile Completion: {w.profile_completion_pct ?? 0}%
                              </p>
                            </div>
                            <PrimaryButton
                              onClick={() =>
                                void runApiMutation(
                                  `/api/admin/workers/${w.id}`,
                                  'PATCH',
                                  { isVerified: true },
                                  'Worker verified cleanly.'
                                )
                              }
                              className="min-h-9 px-3 text-xs"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                              Verify Worker
                            </PrimaryButton>
                          </div>
                        ))
                    )}
                  </div>
                </Card>
              </div>
            )}

            {/* 7. REPORTS & ANALYTICS */}
            {tab === 'reports' && (
              <div className="space-y-6">
                <HorizontalBarChart
                  title="Most Demanded Trade Skills Across Jobs"
                  data={data.analytics.demandedSkills.map((s) => ({
                    label: s.skill,
                    value: s.count,
                    tone: 'saffron',
                  }))}
                />

                <Card className="p-6">
                  <h2 className="mb-4 font-display text-lg font-bold text-[#173C3A]">
                    Safety Reports &amp; Abuse Queue
                  </h2>
                  <div className="space-y-3">
                    {data.reports.length === 0 ? (
                      <p className="text-sm text-[#526A68]">No safety or abuse reports submitted yet.</p>
                    ) : (
                      data.reports.map((rep) => (
                        <div
                          key={rep.id}
                          className="rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant={rep.status === 'open' ? 'red' : rep.status === 'resolved' ? 'green' : 'neutral'}>
                                {rep.status}
                              </Badge>
                              <Badge variant="neutral">{rep.target_type}</Badge>
                              <span className="font-bold text-[#173C3A]">{rep.reason}</span>
                            </div>
                            <span className="text-xs text-[#526A68]">
                              {new Date(rep.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          <p className="mt-2 text-sm text-[#173C3A]/85">{rep.description}</p>
                          {(rep.status === 'open' || rep.status === 'investigating') && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {rep.target_type === 'job' && (
                                <SecondaryButton
                                  onClick={() =>
                                    setConfirmDialog({
                                      title: 'Remove Job & Resolve Report',
                                      description: 'Remove the reported job posting from listings and close this safety report?',
                                      confirmLabel: 'Remove Job & Resolve',
                                      tone: 'danger',
                                      action: async () => {
                                        await runApiMutation(
                                          `/api/admin/reports/${rep.id}`,
                                          'PATCH',
                                          { status: 'resolved', removeTargetJob: true },
                                          'Reported job removed and report resolved.'
                                        );
                                      },
                                    })
                                  }
                                  className="min-h-9 px-3 text-xs text-red-700"
                                >
                                  Remove Job &amp; Resolve
                                </SecondaryButton>
                              )}
                              <PrimaryButton
                                onClick={() =>
                                  void runApiMutation(
                                    `/api/admin/reports/${rep.id}`,
                                    'PATCH',
                                    { status: 'resolved', removeTargetJob: false },
                                    'Report marked resolved.'
                                  )
                                }
                                className="min-h-9 px-3 text-xs"
                              >
                                Resolve
                              </PrimaryButton>
                              <SecondaryButton
                                onClick={() =>
                                  void runApiMutation(
                                    `/api/admin/reports/${rep.id}`,
                                    'PATCH',
                                    { status: 'dismissed', removeTargetJob: false },
                                    'Report dismissed.'
                                  )
                                }
                                className="min-h-9 px-3 text-xs"
                              >
                                Dismiss
                              </SecondaryButton>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </Card>
              </div>
            )}

            {/* 8. SETTINGS & AUDIT LOG */}
            {tab === 'settings' && (
              <div className="space-y-6">
                <div className="grid gap-6 lg:grid-cols-2">
                  {/* Platform Config */}
                  <Card className="p-6">
                    <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-[#173C3A]">
                      <Settings className="h-5 w-5 text-[#0D4946]" />
                      Platform Governance Settings
                    </h2>
                    <form onSubmit={handleSavePlatformSettings} className="space-y-4">
                      {[
                        {
                          key: 'requireJobApproval',
                          label: 'Require Admin Approval Before Publishing Jobs',
                          hint: 'New job postings enter Pending Review instead of going live immediately.',
                        },
                        {
                          key: 'requireEmployerVerificationToPost',
                          label: 'Require Verified Employer Badge Before Job Posting',
                          hint: 'Only employers with an admin-granted badge can publish jobs.',
                        },
                        {
                          key: 'allowWorkerRegistration',
                          label: 'Allow New Worker Registration',
                          hint: 'Enable public worker onboarding across signup & OTP flows.',
                        },
                        {
                          key: 'allowEmployerRegistration',
                          label: 'Allow New Employer Registration',
                          hint: 'Enable public employer account creation.',
                        },
                        {
                          key: 'maintenanceBannerEnabled',
                          label: 'Display Scheduled Maintenance Notice',
                          hint: 'Flags upcoming maintenance mode in platform config.',
                        },
                      ].map((item) => {
                        const fieldKey = item.key as keyof Pick<
                          PlatformConfig,
                          | 'requireJobApproval'
                          | 'requireEmployerVerificationToPost'
                          | 'allowWorkerRegistration'
                          | 'allowEmployerRegistration'
                          | 'maintenanceBannerEnabled'
                        >;
                        return (
                          <label
                            key={item.key}
                            className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-3"
                          >
                            <input
                              type="checkbox"
                              checked={platformConfig[fieldKey]}
                              onChange={(e) =>
                                setPlatformConfig({ ...platformConfig, [fieldKey]: e.target.checked })
                              }
                              className="mt-1 h-4 w-4 accent-[#0D4946]"
                            />
                            <div>
                              <span className="block text-sm font-semibold text-[#173C3A]">
                                {item.label}
                              </span>
                              <span className="text-xs text-[#526A68]">{item.hint}</span>
                            </div>
                          </label>
                        );
                      })}

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-[#173C3A]">
                            Support Email
                          </label>
                          <input
                            type="email"
                            value={platformConfig.supportEmail}
                            onChange={(e) =>
                              setPlatformConfig({ ...platformConfig, supportEmail: e.target.value })
                            }
                            className="h-10 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm text-[#173C3A]"
                            required
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold text-[#173C3A]">
                            Support Phone
                          </label>
                          <input
                            value={platformConfig.supportPhone}
                            onChange={(e) =>
                              setPlatformConfig({ ...platformConfig, supportPhone: e.target.value })
                            }
                            className="h-10 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm text-[#173C3A]"
                            required
                          />
                        </div>
                      </div>

                      <PrimaryButton type="submit" disabled={busyAction}>
                        Save Platform Configuration
                      </PrimaryButton>
                    </form>
                  </Card>

                  {/* Announcements & Taxonomy */}
                  <div className="space-y-6">
                    <Card className="p-6">
                      <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-[#173C3A]">
                        <Megaphone className="h-5 w-5 text-[#E47B00]" />
                        Global Platform Announcement
                      </h2>
                      <form onSubmit={handlePublishAnnouncement} className="space-y-3">
                        <input
                          value={announcementForm.title}
                          onChange={(e) =>
                            setAnnouncementForm({ ...announcementForm, title: e.target.value })
                          }
                          placeholder="Announcement Title"
                          className="h-10 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm text-[#173C3A]"
                          required
                        />
                        <textarea
                          rows={2}
                          value={announcementForm.message}
                          onChange={(e) =>
                            setAnnouncementForm({ ...announcementForm, message: e.target.value })
                          }
                          placeholder="Enter platform notice or urgent guidance..."
                          className="w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-3 text-sm text-[#173C3A]"
                          required
                        />
                        <div className="flex flex-wrap gap-4 text-xs font-medium text-[#173C3A]">
                          <label className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={announcementForm.enabled}
                              onChange={(e) =>
                                setAnnouncementForm({ ...announcementForm, enabled: e.target.checked })
                              }
                            />
                            Show Announcement Banner
                          </label>
                          <label className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={announcementForm.broadcastToUsers}
                              onChange={(e) =>
                                setAnnouncementForm({
                                  ...announcementForm,
                                  broadcastToUsers: e.target.checked,
                                })
                              }
                            />
                            Notify Active Users In-App
                          </label>
                        </div>
                        <AccentButton type="submit" disabled={busyAction}>
                          Publish Announcement
                        </AccentButton>
                      </form>
                    </Card>

                    <Card className="p-6">
                      <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-[#173C3A]">
                        <Tags className="h-5 w-5 text-[#138985]" />
                        Add Category or Trade Skill
                      </h2>
                      <form onSubmit={handleCreateTaxonomy} className="space-y-3">
                        <select
                          value={catForm.type}
                          onChange={(e) =>
                            setCatForm({ ...catForm, type: e.target.value as 'category' | 'skill' })
                          }
                          className="h-10 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm text-[#173C3A]"
                        >
                          <option value="category">Job Category</option>
                          <option value="skill">Trade Skill</option>
                        </select>
                        <div className="grid gap-2.5 sm:grid-cols-3">
                          <input
                            placeholder="English Name"
                            value={catForm.nameEn}
                            onChange={(e) => setCatForm({ ...catForm, nameEn: e.target.value })}
                            className="h-10 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm text-[#173C3A]"
                            required
                          />
                          <input
                            placeholder="Kannada"
                            value={catForm.nameKn}
                            onChange={(e) => setCatForm({ ...catForm, nameKn: e.target.value })}
                            className="h-10 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm text-[#173C3A]"
                          />
                          <input
                            placeholder="Hindi"
                            value={catForm.nameHi}
                            onChange={(e) => setCatForm({ ...catForm, nameHi: e.target.value })}
                            className="h-10 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm text-[#173C3A]"
                          />
                        </div>
                        <PrimaryButton type="submit" disabled={busyAction}>
                          Add {catForm.type === 'category' ? 'Category' : 'Skill'}
                        </PrimaryButton>
                      </form>
                    </Card>
                  </div>
                </div>

                {/* Searchable Audit Logs */}
                <Card className="p-6">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Shield className="h-5 w-5 text-[#0D4946]" />
                      <h2 className="font-display text-lg font-bold text-[#173C3A]">
                        Administrative Security Audit Log ({filteredAuditLogs.length})
                      </h2>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#526A68]" />
                        <input
                          value={auditSearch}
                          onChange={(e) => setAuditSearch(e.target.value)}
                          placeholder="Filter audit actions..."
                          className="h-10 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] pl-9 pr-3 text-sm text-[#173C3A]"
                        />
                      </div>
                      <a
                        href="/api/admin/export?type=audit_logs"
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-xs font-semibold text-[#0D4946] hover:border-[#138985]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Audit CSV
                      </a>
                    </div>
                  </div>
                  <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                    {filteredAuditLogs.map((log) => (
                      <div
                        key={log.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-4 py-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#173C3A]">{log.action}</span>
                          <Badge variant="neutral">{log.entity_type}</Badge>
                          {log.actor_role && <Badge variant="teal">{log.actor_role}</Badge>}
                          {log.entity_id && (
                            <span className="font-mono text-[11px] text-[#526A68]">{log.entity_id}</span>
                          )}
                        </div>
                        <span className="text-[#526A68]">
                          {new Date(log.created_at).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Confirmation Dialog Modal */}
      {confirmDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D4946]/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-md p-6">
            <div className="mb-3 flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  confirmDialog.tone === 'danger'
                    ? 'bg-red-50 text-red-600'
                    : 'bg-[#138985]/15 text-[#0D4946]'
                }`}
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#173C3A]">{confirmDialog.title}</h3>
                <p className="mt-1 text-sm text-[#526A68]">{confirmDialog.description}</p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <SecondaryButton
                onClick={() => setConfirmDialog(null)}
                disabled={busyAction}
                className="min-h-10 px-4 text-xs"
              >
                Cancel
              </SecondaryButton>
              <button
                type="button"
                disabled={busyAction}
                onClick={async () => {
                  const fn = confirmDialog.action;
                  setConfirmDialog(null);
                  await fn();
                }}
                className={`inline-flex min-h-10 items-center justify-center rounded-xl px-4 text-xs font-semibold text-white transition disabled:opacity-60 ${
                  confirmDialog.tone === 'danger'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-[#0D4946] hover:bg-[#093533]'
                }`}
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </Card>
        </div>
      )}

      {/* Edit Worker Modal */}
      {editingWorker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D4946]/50 p-4 backdrop-blur-xs">
          <Card className="w-full max-w-lg p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#173C3A]">Edit Worker Profile</h3>
              <button type="button" onClick={() => setEditingWorker(null)} aria-label="Close">
                <X className="h-5 w-5 text-[#526A68]" />
              </button>
            </div>
            <form onSubmit={handleSaveWorkerEdit} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#173C3A]">Full Name</label>
                  <input
                    value={workerEditForm.fullName}
                    onChange={(e) => setWorkerEditForm({ ...workerEditForm, fullName: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#173C3A]">Mobile (+91)</label>
                  <input
                    value={workerEditForm.mobileNumber}
                    onChange={(e) => setWorkerEditForm({ ...workerEditForm, mobileNumber: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm"
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#173C3A]">District</label>
                  <input
                    value={workerEditForm.district}
                    onChange={(e) => setWorkerEditForm({ ...workerEditForm, district: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#173C3A]">City / Town</label>
                  <input
                    value={workerEditForm.cityOrVillage}
                    onChange={(e) =>
                      setWorkerEditForm({ ...workerEditForm, cityOrVillage: e.target.value })
                    }
                    className="h-10 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#173C3A]">Daily Wage (₹)</label>
                  <input
                    type="number"
                    value={workerEditForm.expectedDailyWage}
                    onChange={(e) =>
                      setWorkerEditForm({ ...workerEditForm, expectedDailyWage: e.target.value })
                    }
                    className="h-10 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#173C3A]">
                <input
                  type="checkbox"
                  checked={workerEditForm.isAvailable}
                  onChange={(e) =>
                    setWorkerEditForm({ ...workerEditForm, isAvailable: e.target.checked })
                  }
                />
                Available for Work
              </label>
              <textarea
                rows={2}
                placeholder="Admin verification / moderation notes"
                value={workerEditForm.verificationNotes}
                onChange={(e) =>
                  setWorkerEditForm({ ...workerEditForm, verificationNotes: e.target.value })
                }
                className="w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-3 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <SecondaryButton type="button" onClick={() => setEditingWorker(null)}>
                  Cancel
                </SecondaryButton>
                <PrimaryButton type="submit" disabled={busyAction}>
                  Save Worker Changes
                </PrimaryButton>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Edit Employer Modal */}
      {editingEmployer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D4946]/50 p-4 backdrop-blur-xs">
          <Card className="w-full max-w-lg p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#173C3A]">Edit Employer Profile</h3>
              <button type="button" onClick={() => setEditingEmployer(null)} aria-label="Close">
                <X className="h-5 w-5 text-[#526A68]" />
              </button>
            </div>
            <form onSubmit={handleSaveEmployerEdit} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#173C3A]">Business Name</label>
                  <input
                    value={employerEditForm.businessName}
                    onChange={(e) =>
                      setEmployerEditForm({ ...employerEditForm, businessName: e.target.value })
                    }
                    className="h-10 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#173C3A]">Owner Name</label>
                  <input
                    value={employerEditForm.ownerName}
                    onChange={(e) =>
                      setEmployerEditForm({ ...employerEditForm, ownerName: e.target.value })
                    }
                    className="h-10 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm"
                    required
                  />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#173C3A]">Category</label>
                  <input
                    value={employerEditForm.businessCategory}
                    onChange={(e) =>
                      setEmployerEditForm({ ...employerEditForm, businessCategory: e.target.value })
                    }
                    className="h-10 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#173C3A]">District</label>
                  <input
                    value={employerEditForm.district}
                    onChange={(e) =>
                      setEmployerEditForm({ ...employerEditForm, district: e.target.value })
                    }
                    className="h-10 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm"
                  />
                </div>
              </div>
              <input
                placeholder="Business Location"
                value={employerEditForm.businessLocation}
                onChange={(e) =>
                  setEmployerEditForm({ ...employerEditForm, businessLocation: e.target.value })
                }
                className="h-10 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Business Address"
                value={employerEditForm.businessAddress}
                onChange={(e) =>
                  setEmployerEditForm({ ...employerEditForm, businessAddress: e.target.value })
                }
                className="w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-3 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <SecondaryButton type="button" onClick={() => setEditingEmployer(null)}>
                  Cancel
                </SecondaryButton>
                <PrimaryButton type="submit" disabled={busyAction}>
                  Save Employer Changes
                </PrimaryButton>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Edit Job Modal */}
      {editingJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D4946]/50 p-4 backdrop-blur-xs">
          <Card className="w-full max-w-lg p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#173C3A]">Moderate &amp; Edit Job</h3>
              <button type="button" onClick={() => setEditingJob(null)} aria-label="Close">
                <X className="h-5 w-5 text-[#526A68]" />
              </button>
            </div>
            <form onSubmit={handleSaveJobEdit} className="space-y-3">
              <input
                value={jobEditForm.title}
                onChange={(e) => setJobEditForm({ ...jobEditForm, title: e.target.value })}
                placeholder="Job Title"
                className="h-10 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm"
                required
              />
              <textarea
                rows={3}
                value={jobEditForm.description}
                onChange={(e) => setJobEditForm({ ...jobEditForm, description: e.target.value })}
                placeholder="Job Description"
                className="w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-3 text-sm"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  value={jobEditForm.workLocation}
                  onChange={(e) => setJobEditForm({ ...jobEditForm, workLocation: e.target.value })}
                  placeholder="Work Location"
                  className="h-10 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm"
                />
                <input
                  value={jobEditForm.district}
                  onChange={(e) => setJobEditForm({ ...jobEditForm, district: e.target.value })}
                  placeholder="District"
                  className="h-10 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="number"
                  value={jobEditForm.dailyWageMin}
                  onChange={(e) => setJobEditForm({ ...jobEditForm, dailyWageMin: e.target.value })}
                  placeholder="Min Wage"
                  className="h-10 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm"
                />
                <input
                  type="number"
                  value={jobEditForm.dailyWageMax}
                  onChange={(e) => setJobEditForm({ ...jobEditForm, dailyWageMax: e.target.value })}
                  placeholder="Max Wage"
                  className="h-10 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm"
                />
                <select
                  value={jobEditForm.status}
                  onChange={(e) => setJobEditForm({ ...jobEditForm, status: e.target.value })}
                  className="h-10 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm"
                >
                  <option value="open">Open</option>
                  <option value="pending_review">Pending Review</option>
                  <option value="rejected">Rejected</option>
                  <option value="paused">Paused</option>
                  <option value="filled">Filled</option>
                  <option value="closed">Closed</option>
                  <option value="removed">Removed</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#173C3A]">
                <input
                  type="checkbox"
                  checked={jobEditForm.isEmergency}
                  onChange={(e) => setJobEditForm({ ...jobEditForm, isEmergency: e.target.checked })}
                />
                Mark as Urgent Hiring Job
              </label>
              <textarea
                rows={2}
                value={jobEditForm.moderationNotes}
                onChange={(e) => setJobEditForm({ ...jobEditForm, moderationNotes: e.target.value })}
                placeholder="Moderation note for employer audit trail"
                className="w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-3 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <SecondaryButton type="button" onClick={() => setEditingJob(null)}>
                  Cancel
                </SecondaryButton>
                <PrimaryButton type="submit" disabled={busyAction}>
                  Save Job Moderation
                </PrimaryButton>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
