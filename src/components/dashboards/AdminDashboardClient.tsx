'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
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
  Sparkles,
  Tags,
  Trash2,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { AnimatedCounter } from '@/components/ui/MotionPrimitives';
import { DashboardSkeleton } from '@/components/ui/Skeletons';
import { downloadCsvEndpoint, isNativeApp } from '@/lib/capacitor/native-bridge';
import { HorizontalBarChart, VerticalColumnChart } from '@/components/charts/AnalyticsCharts';
import { ADMIN_THEMES, useAdminTheme } from '@/lib/admin/theme';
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

type AdminBadgeTone = 'emerald' | 'saffron' | 'danger' | 'neutral' | 'info';

const ADMIN_BADGE_CLASSES: Record<AdminBadgeTone, string> = {
  emerald:
    'border-[var(--ad-primary)]/35 bg-[var(--ad-primary)]/12 text-[var(--ad-primary)]',
  saffron:
    'border-[var(--ad-secondary)]/35 bg-[var(--ad-secondary)]/12 text-[var(--ad-secondary)]',
  danger: 'border-red-400/35 bg-red-500/15 text-red-300',
  info: 'border-sky-400/35 bg-sky-500/12 text-sky-300',
  neutral: 'border-[var(--ad-border)] bg-[var(--ad-card-high)] text-[var(--ad-muted)]',
};

function AdminBadge({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: React.ReactNode;
  tone?: AdminBadgeTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight ${ADMIN_BADGE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

type AdminBtnTone = 'primary' | 'secondary' | 'saffron' | 'danger';

const ADMIN_BTN_CLASSES: Record<AdminBtnTone, string> = {
  primary:
    'bg-[var(--ad-primary)] text-[var(--ad-on-primary)] hover:opacity-90 shadow-xs',
  secondary:
    'border border-[var(--ad-border)] bg-[var(--ad-card-high)] text-[var(--ad-text)] hover:border-[var(--ad-primary)]/50',
  saffron:
    'bg-[var(--ad-secondary)] text-[var(--ad-on-secondary)] hover:opacity-90 shadow-xs',
  danger: 'border border-red-400/35 bg-red-500/15 text-red-200 hover:bg-red-500/25',
};

function AdminBtn({
  tone = 'secondary',
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: AdminBtnTone }) {
  return (
    <button
      {...props}
      className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${ADMIN_BTN_CLASSES[tone]} ${className}`}
    >
      {children}
    </button>
  );
}

function AdminModal({
  title,
  onClose,
  maxWidth = 'max-w-lg',
  children,
}: {
  title: string;
  onClose: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className={`admin-card w-full ${maxWidth} p-6 shadow-2xl`}>
        <div className="mb-4 flex items-center justify-between border-b border-[var(--ad-border)] pb-3">
          <h3 className="font-display text-lg font-bold text-[var(--ad-text)]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ad-muted)] transition hover:bg-[var(--ad-card-high)] hover:text-[var(--ad-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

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
  const { adminTheme, setAdminTheme } = useAdminTheme();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminOverviewData | null>(initialData);
  const [banner, setBanner] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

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

  const handleGlobalSearch = (value: string) => {
    setGlobalSearch(value);
    setWorkerSearch(value);
    setEmployerSearch(value);
    setJobSearch(value);
    setAppSearch(value);
    setAuditSearch(value);
  };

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

  const pendingQueueItems = useMemo(() => {
    const verItems = (data?.verifications ?? [])
      .filter((v) => v.status === 'pending')
      .map((v) => ({
        kind: 'verification' as const,
        id: v.id,
        title: v.employer_profiles?.business_name ?? 'Employer Account',
        subtitle: `${v.document_type.replace('_', ' ')} • ${v.document_number_masked}`,
        dateLabel: new Date(v.submitted_at).toLocaleDateString(),
        status: v.status,
      }));
    const jobItems = (data?.jobs ?? [])
      .filter((j) => j.status === 'pending_review')
      .map((j) => ({
        kind: 'job' as const,
        id: j.id,
        title: j.title,
        subtitle: `${j.employer_profiles?.business_name ?? 'Employer'} • ${j.district}`,
        dateLabel: j.created_at ? new Date(j.created_at).toLocaleDateString() : 'Pending',
        status: j.status,
      }));
    return [...verItems, ...jobItems];
  }, [data?.verifications, data?.jobs]);

  return (
    <div
      className="admin-stitch-shell admin-grid-bg min-h-[calc(100vh-4.5rem)] w-full"
      data-admin-theme={adminTheme}
    >
      <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row">
        {/* Left Navigation Sidebar (Desktop Rail + Responsive Mobile Tab Strip) */}
        <aside className="border-b border-[var(--ad-border)] bg-[var(--ad-rail)] lg:flex lg:min-h-[calc(100vh-4.5rem)] lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:border-b-0 lg:border-r">
          <div>
            <div className="border-b border-[var(--ad-border)] px-4 py-4 sm:px-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--ad-primary)]/35 bg-[var(--ad-primary)]/15 text-[var(--ad-primary)]">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold tracking-tight text-[var(--ad-text)]">
                      Admin Command
                    </p>
                    <p className="text-[11px] text-[var(--ad-muted)]">Karnataka Ops Console</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--ad-primary)]/35 bg-[var(--ad-primary)]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--ad-primary)]">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--ad-primary)]" />
                  Live
                </span>
              </div>

              <div className="admin-subcard mt-3 p-2.5">
                <AdminBadge tone="saffron" className="w-full justify-center py-1 text-[10px]">
                  <ShieldCheck className="h-3 w-3" />
                  Verified RBAC Admin Console
                </AdminBadge>
                {adminEmail && (
                  <p className="mt-2 truncate text-center text-[11px] font-medium text-[var(--ad-muted)]">
                    {adminName ? `${adminName} • ` : ''}
                    {adminEmail}
                  </p>
                )}
              </div>
            </div>

            <nav
              aria-label="Admin sections"
              className="flex gap-1.5 overflow-x-auto px-4 py-3 lg:flex-col lg:overflow-visible lg:px-3 lg:py-4"
            >
              {TAB_ITEMS.map(({ id, label, icon: Icon }) => {
                const active = tab === id;
                const queueCount =
                  id === 'verifications'
                    ? (data?.metrics.pendingVerifications ?? 0)
                    : id === 'reports'
                      ? (data?.metrics.openReports ?? 0)
                      : id === 'jobs'
                        ? (data?.metrics.pendingJobs ?? 0)
                        : 0;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`flex min-h-10 shrink-0 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition lg:w-full ${
                      active
                        ? 'border-[var(--ad-primary)]/45 bg-[var(--ad-card-high)] text-[var(--ad-primary)] shadow-xs'
                        : 'border-transparent text-[var(--ad-muted)] hover:border-[var(--ad-border)] hover:bg-[var(--ad-card-alt)] hover:text-[var(--ad-text)]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{label}</span>
                    </span>
                    {queueCount > 0 && (
                      <span className="rounded-full border border-[var(--ad-secondary)]/35 bg-[var(--ad-secondary)]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--ad-secondary)]">
                        {queueCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="hidden space-y-3 border-t border-[var(--ad-border)] p-4 lg:block">
            <div className="admin-subcard p-3 text-[11px] text-[var(--ad-muted)]">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--ad-text)]">
                <Shield className="h-3.5 w-3.5 text-[var(--ad-primary)]" />
                RLS + Audit Trail Active
              </div>
              <p className="mt-1 leading-relaxed">
                Every moderation update and export logs a verifiable admin audit entry.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-[var(--ad-secondary)]/40 bg-[var(--ad-secondary)]/15 px-3 text-xs font-bold text-[var(--ad-secondary)] transition hover:bg-[var(--ad-secondary)] hover:text-[var(--ad-on-secondary)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Secure Sign Out
            </button>
          </div>
        </aside>

        {/* Main Operations Workspace */}
        <div className="min-w-0 flex-1 bg-[var(--ad-surface)]/45 px-4 py-6 sm:px-6 lg:px-8">
          {/* Top Command Header */}
          <header className="admin-card mb-6 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <AdminBadge tone="emerald">
                    <Sparkles className="h-3 w-3" />
                    Executive Governance Workspace
                  </AdminBadge>
                  {globalSearch.trim() && (
                    <AdminBadge tone="saffron">
                      Filter: &ldquo;{globalSearch.trim()}&rdquo;
                    </AdminBadge>
                  )}
                </div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--ad-text)] sm:text-3xl">
                  UdyogaMitra Platform Governance
                </h1>
                <p className="text-sm text-[var(--ad-muted)]">
                  Real-time moderation, worker &amp; employer verification, analytics, and auditable platform controls.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--ad-border)] bg-[var(--ad-card-alt)] p-1"
                  role="group"
                  aria-label="Dark mode theme variant"
                >
                  {ADMIN_THEMES.map((t) => {
                    const active = adminTheme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setAdminTheme(t.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                          active
                            ? 'bg-[var(--ad-card-high)] text-[var(--ad-text)] shadow-xs'
                            : 'text-[var(--ad-muted)] hover:text-[var(--ad-text)]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: t.accentDot }}
                        />
                        {t.shortLabel}
                      </button>
                    );
                  })}
                </div>

                <AdminBtn
                  type="button"
                  onClick={() => void loadOverview()}
                  disabled={refreshing}
                  className="min-h-10"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  Refresh
                </AdminBtn>

                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[var(--ad-secondary)] px-3.5 text-xs font-bold text-[var(--ad-on-secondary)] transition hover:opacity-90 lg:hidden"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>

            {/* Global Command Search + Export Bar */}
            <div className="mt-4 flex flex-col gap-3 border-t border-[var(--ad-border)] pt-4 xl:flex-row xl:items-center xl:justify-between">
              <div className="relative flex-1 xl:max-w-md">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--ad-muted)]" />
                <input
                  value={globalSearch}
                  onChange={(e) => handleGlobalSearch(e.target.value)}
                  placeholder="Global search across workers, employers, jobs, districts..."
                  className="admin-input h-10 w-full pl-9 pr-9 text-xs sm:text-sm placeholder:text-[var(--ad-muted)]/60"
                />
                {globalSearch && (
                  <button
                    type="button"
                    onClick={() => handleGlobalSearch('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-2.5 inline-flex h-5 w-5 items-center justify-center rounded text-[var(--ad-muted)] hover:text-[var(--ad-text)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="/api/admin/export?type=jobs"
                  onClick={(e) => {
                    if (isNativeApp()) {
                      e.preventDefault();
                      void downloadCsvEndpoint('/api/admin/export?type=jobs', 'udyogamitra-jobs.csv');
                    }
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--ad-border)] bg-[var(--ad-card-alt)] px-3 text-xs font-semibold text-[var(--ad-text)] transition hover:border-[var(--ad-primary)]/50 hover:text-[var(--ad-primary)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Jobs CSV
                </a>
                <a
                  href="/api/admin/export?type=users"
                  onClick={(e) => {
                    if (isNativeApp()) {
                      e.preventDefault();
                      void downloadCsvEndpoint('/api/admin/export?type=users', 'udyogamitra-users.csv');
                    }
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--ad-border)] bg-[var(--ad-card-alt)] px-3 text-xs font-semibold text-[var(--ad-text)] transition hover:border-[var(--ad-primary)]/50 hover:text-[var(--ad-primary)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Users CSV
                </a>
                <a
                  href="/api/admin/export?type=applications"
                  onClick={(e) => {
                    if (isNativeApp()) {
                      e.preventDefault();
                      void downloadCsvEndpoint('/api/admin/export?type=applications', 'udyogamitra-applications.csv');
                    }
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[var(--ad-border)] bg-[var(--ad-card-alt)] px-3 text-xs font-semibold text-[var(--ad-text)] transition hover:border-[var(--ad-primary)]/50 hover:text-[var(--ad-primary)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Applications CSV
                </a>
              </div>
            </div>
          </header>

          {/* Status Banners */}
          {banner && (
            <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-[var(--ad-primary)]/40 bg-[var(--ad-primary)]/12 px-4 py-3 text-sm font-medium text-[var(--ad-primary)]">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                {banner}
              </span>
              <button type="button" onClick={() => setBanner(null)} aria-label="Dismiss message">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {errorBanner && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-400/35 bg-red-500/12 px-4 py-3 text-sm font-medium text-red-300">
              <span className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                {errorBanner}
              </span>
              <div className="flex items-center gap-2">
                {!data && (
                  <Link
                    href="/admin/login"
                    className="rounded-lg border border-red-300/40 bg-red-500/20 px-2.5 py-1 text-xs font-bold text-red-200 transition hover:bg-red-500/30"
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

          {!data && !errorBanner && <DashboardSkeleton variant="dark" />}

          {/* Primary KPI Spotlight + Moderation Queue Strip */}
          {data && (
            <div className="mb-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: 'Registered Workers',
                    value: data.metrics.totalWorkers,
                    subtext: 'Verified + active labor force',
                    icon: Users,
                    tone: 'text-[var(--ad-primary)]',
                    barColor: 'var(--ad-primary)',
                  },
                  {
                    label: 'Registered Employers',
                    value: data.metrics.totalEmployers,
                    subtext: 'Contractors, MSMEs & shops',
                    icon: Building2,
                    tone: 'text-[var(--ad-text)]',
                    barColor: 'var(--ad-primary)',
                  },
                  {
                    label: 'Active Jobs',
                    value: data.metrics.activeJobs,
                    subtext: 'Open shifts across districts',
                    icon: Briefcase,
                    tone: 'text-[var(--ad-primary)]',
                    barColor: 'var(--ad-primary)',
                  },
                  {
                    label: 'Completed / Filled Work',
                    value: (data.metrics.completedWorkCount ?? 0) + data.metrics.filledJobs,
                    subtext: `${data.metrics.successfulMatches} verified matches`,
                    icon: CheckCircle2,
                    tone: 'text-[var(--ad-secondary)]',
                    barColor: 'var(--ad-secondary)',
                  },
                ].map((stat, idx) => {
                  const Icon = stat.icon;
                  return (
                    <motion.div
                      key={stat.label}
                      initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, delay: idx * 0.03 }}
                      className="admin-card relative overflow-hidden p-5"
                    >
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 top-0 h-0.5 opacity-80"
                        style={{ backgroundColor: stat.barColor }}
                      />
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ad-muted)]">
                          {stat.label}
                        </p>
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--ad-border)] bg-[var(--ad-card-alt)] text-[var(--ad-muted)]">
                          <Icon className="h-4 w-4" />
                        </span>
                      </div>
                      <p className={`mt-2 font-display text-3xl font-bold tracking-tight ${stat.tone}`}>
                        <AnimatedCounter value={stat.value} />
                      </p>
                      <p className="mt-1 text-xs text-[var(--ad-muted)]">{stat.subtext}</p>
                    </motion.div>
                  );
                })}
              </div>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: 'Pending Job Approvals',
                    value: data.metrics.pendingJobs ?? 0,
                    targetTab: 'jobs' as AdminTab,
                    onClickExtra: () => setJobStatusFilter('pending_review'),
                    accent: 'text-[var(--ad-secondary)]',
                    badgeTone: 'saffron' as AdminBadgeTone,
                  },
                  {
                    label: 'Job Applications',
                    value: data.metrics.totalApplications,
                    targetTab: 'applications' as AdminTab,
                    accent: 'text-[var(--ad-primary)]',
                    badgeTone: 'emerald' as AdminBadgeTone,
                  },
                  {
                    label: 'Pending Verifications',
                    value: data.metrics.pendingVerifications,
                    targetTab: 'verifications' as AdminTab,
                    accent: 'text-[var(--ad-secondary)]',
                    badgeTone: 'saffron' as AdminBadgeTone,
                  },
                  {
                    label: 'Open Safety Reports',
                    value: data.metrics.openReports,
                    targetTab: 'reports' as AdminTab,
                    accent: 'text-red-300',
                    badgeTone: 'danger' as AdminBadgeTone,
                  },
                ].map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => {
                      q.onClickExtra?.();
                      setTab(q.targetTab);
                    }}
                    className="admin-subcard flex items-center justify-between gap-3 px-4 py-3 text-left transition hover:border-[var(--ad-primary)]/45 hover:bg-[var(--ad-card-high)]"
                  >
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ad-muted)]">
                        {q.label}
                      </p>
                      <p className={`mt-0.5 font-display text-xl font-bold ${q.accent}`}>
                        <AnimatedCounter value={q.value} />
                      </p>
                    </div>
                    <AdminBadge tone={q.badgeTone}>
                      Review <ArrowUpRight className="h-3 w-3" />
                    </AdminBadge>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Active Workspace Tab Content */}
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
                        variant="dark"
                        title="Popular Job Categories"
                        data={data.analytics.popularCategories.map((c) => ({
                          label: c.name,
                          value: c.count,
                          tone: 'teal',
                        }))}
                      />

                      <HorizontalBarChart
                        variant="dark"
                        title="Jobs & Hiring Activity by District"
                        data={data.analytics.locationActivity.map((l) => ({
                          label: l.district,
                          value: l.count,
                          tone: 'turquoise',
                        }))}
                      />
                    </div>

                    <div className="grid gap-6 xl:grid-cols-12">
                      {/* Stitch 7-col Pending Verifications & Moderation Table */}
                      <div className="admin-card p-6 xl:col-span-7">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h2 className="font-display text-lg font-bold text-[var(--ad-text)]">
                              Pending Verifications &amp; Moderation
                            </h2>
                            <p className="text-xs text-[var(--ad-muted)]">
                              Direct approval queue for employer KYC submissions and job review requests.
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <AdminBtn onClick={() => setTab('verifications')}>
                              Verifications Queue
                            </AdminBtn>
                            <AdminBtn onClick={() => setTab('jobs')}>Jobs Queue</AdminBtn>
                          </div>
                        </div>

                        {pendingQueueItems.length === 0 ? (
                          <div className="admin-subcard flex flex-wrap items-center justify-between gap-3 p-5">
                            <div className="flex items-center gap-3">
                              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--ad-primary)]/35 bg-[var(--ad-primary)]/12 text-[var(--ad-primary)]">
                                <CheckCircle2 className="h-5 w-5" />
                              </span>
                              <div>
                                <p className="text-sm font-bold text-[var(--ad-text)]">
                                  All verification &amp; approval queues are clear
                                </p>
                                <p className="text-xs text-[var(--ad-muted)]">
                                  {data.verifications.length} total employer KYC records •{' '}
                                  {data.jobs.length} active or moderated listings.
                                </p>
                              </div>
                            </div>
                            <AdminBtn onClick={() => setTab('employers')}>
                              Browse Employers
                            </AdminBtn>
                          </div>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full min-w-[520px] text-left text-xs">
                              <thead>
                                <tr className="border-b border-[var(--ad-border)] text-[11px] uppercase tracking-wider text-[var(--ad-muted)]">
                                  <th className="py-2.5 pr-3">Entity</th>
                                  <th className="py-2.5 pr-3">Queue</th>
                                  <th className="py-2.5 pr-3">Submitted</th>
                                  <th className="py-2.5 text-right">Action</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[var(--ad-border)]/60">
                                {pendingQueueItems.slice(0, 6).map((item) => (
                                  <tr key={`${item.kind}-${item.id}`} className="hover:bg-[var(--ad-card-alt)]">
                                    <td className="py-3 pr-3">
                                      <p className="font-bold text-[var(--ad-text)]">{item.title}</p>
                                      <p className="text-[11px] text-[var(--ad-muted)]">{item.subtitle}</p>
                                    </td>
                                    <td className="py-3 pr-3">
                                      <AdminBadge tone="saffron">
                                        {item.kind === 'verification' ? 'Employer KYC' : 'Job Approval'}
                                      </AdminBadge>
                                    </td>
                                    <td className="py-3 pr-3 text-[var(--ad-muted)]">
                                      {item.dateLabel}
                                    </td>
                                    <td className="py-3 text-right">
                                      <AdminBtn
                                        tone="primary"
                                        disabled={busyAction}
                                        onClick={() =>
                                          void (item.kind === 'verification'
                                            ? runApiMutation(
                                                `/api/admin/verifications/${item.id}`,
                                                'PATCH',
                                                { decision: 'approved' },
                                                'Employer verification approved and verified badge granted.'
                                              )
                                            : runApiMutation(
                                                `/api/admin/jobs/${item.id}`,
                                                'PATCH',
                                                { status: 'open', moderationNotes: 'Approved by admin review' },
                                                'Job posting approved & live.'
                                              ))
                                        }
                                      >
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                        {item.kind === 'verification' ? 'Approve & Badge' : 'Approve'}
                                      </AdminBtn>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>

                      {/* Stitch 5-col Pipeline Column Chart + Quick Governance Actions */}
                      <div className="space-y-6 xl:col-span-5">
                        <VerticalColumnChart
                          variant="dark"
                          title="Platform Supply Pipeline"
                          bars={[
                            { label: 'Workers', value: data.metrics.totalWorkers, tone: 'teal' },
                            { label: 'Employers', value: data.metrics.totalEmployers, tone: 'turquoise' },
                            { label: 'Open Jobs', value: data.metrics.activeJobs, tone: 'saffron' },
                            { label: 'Apps', value: data.metrics.totalApplications, tone: 'teal' },
                          ]}
                        />

                        <div className="admin-card p-5">
                          <h2 className="font-display text-base font-bold text-[var(--ad-text)]">
                            Quick Governance Actions
                          </h2>
                          <p className="mt-0.5 text-xs text-[var(--ad-muted)]">
                            Jump directly to operational configuration, broadcasts, or safety review.
                          </p>
                          <div className="mt-4 flex flex-wrap gap-2">
                            <AdminBtn tone="saffron" onClick={() => setTab('settings')}>
                              <Megaphone className="h-3.5 w-3.5" />
                              New Announcement
                            </AdminBtn>
                            <AdminBtn onClick={() => setTab('settings')}>
                              <Tags className="h-3.5 w-3.5" />
                              Manage Categories
                            </AdminBtn>
                            <AdminBtn onClick={() => setTab('reports')}>
                              <FileWarning className="h-3.5 w-3.5" />
                              Safety Queue
                            </AdminBtn>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-6 xl:grid-cols-12">
                      <div className="admin-card p-6 xl:col-span-5">
                        <h2 className="mb-4 font-display text-lg font-bold text-[var(--ad-text)]">
                          Recent Registrations
                        </h2>
                        <div className="space-y-2.5">
                          {(data.recentRegistrations ?? data.users.slice(0, 6)).map((u) => (
                            <div
                              key={u.id}
                              className="admin-subcard flex items-center justify-between gap-3 px-3.5 py-2.5"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-[var(--ad-text)]">
                                  {u.full_name}
                                </p>
                                <p className="truncate text-xs text-[var(--ad-muted)]">
                                  {u.mobile_number ?? u.email ?? 'Account'} •{' '}
                                  {new Date(u.created_at).toLocaleDateString()}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <AdminBadge
                                  tone={
                                    u.role === 'employer'
                                      ? 'saffron'
                                      : u.role === 'admin'
                                        ? 'info'
                                        : 'emerald'
                                  }
                                >
                                  {u.role}
                                </AdminBadge>
                                {u.is_suspended && <AdminBadge tone="danger">Suspended</AdminBadge>}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="admin-card p-6 xl:col-span-7">
                        <div className="mb-4 flex items-center justify-between gap-2">
                          <h2 className="font-display text-lg font-bold text-[var(--ad-text)]">
                            Recent Platform Activity Log
                          </h2>
                          <AdminBtn onClick={() => setTab('settings')}>
                            View Full Audit Log
                          </AdminBtn>
                        </div>
                        <div className="space-y-2">
                          {data.auditLogs.slice(0, 8).map((log) => (
                            <div
                              key={log.id}
                              className="admin-subcard flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <Activity className="h-3.5 w-3.5 text-[var(--ad-primary)]" />
                                <span className="font-bold text-[var(--ad-text)]">{log.action}</span>
                                <AdminBadge tone="neutral">{log.entity_type}</AdminBadge>
                                {log.actor_role && <AdminBadge tone="emerald">{log.actor_role}</AdminBadge>}
                              </div>
                              <span className="text-[var(--ad-muted)]">
                                {new Date(log.created_at).toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. WORKER MANAGEMENT */}
                {tab === 'workers' && (
                  <div className="admin-card p-6">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-display text-lg font-bold text-[var(--ad-text)]">
                          Worker Management ({filteredWorkers.length})
                        </h2>
                        <p className="text-xs text-[var(--ad-muted)]">
                          Search, edit details, verify identities, or suspend worker accounts.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--ad-muted)]" />
                          <input
                            value={workerSearch}
                            onChange={(e) => setWorkerSearch(e.target.value)}
                            placeholder="Search name, district, skill..."
                            className="admin-input h-10 pl-9 pr-3 text-sm placeholder:text-[var(--ad-muted)]/60"
                          />
                        </div>
                        <select
                          value={workerFilter}
                          onChange={(e) => setWorkerFilter(e.target.value as typeof workerFilter)}
                          className="admin-input h-10 px-3 text-sm"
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
                        <p className="rounded-xl border border-dashed border-[var(--ad-border)] p-6 text-center text-sm text-[var(--ad-muted)]">
                          No workers match the active search/filter criteria.
                        </p>
                      ) : (
                        filteredWorkers.map((w) => {
                          const suspended = Boolean(w.profiles?.is_suspended);
                          return (
                            <div
                              key={w.id}
                              className="admin-subcard flex flex-wrap items-center justify-between gap-4 p-4"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="font-bold text-[var(--ad-text)]">
                                    {w.profiles?.full_name ?? 'Worker Account'}
                                  </p>
                                  {w.is_verified ? (
                                    <AdminBadge tone="emerald">
                                      <ShieldCheck className="h-3 w-3" /> Verified
                                    </AdminBadge>
                                  ) : (
                                    <AdminBadge tone="neutral">Unverified</AdminBadge>
                                  )}
                                  {w.is_available ? (
                                    <AdminBadge tone="info">Available</AdminBadge>
                                  ) : (
                                    <AdminBadge tone="saffron">Busy</AdminBadge>
                                  )}
                                  {suspended && <AdminBadge tone="danger">Suspended</AdminBadge>}
                                </div>
                                <p className="mt-1 text-xs text-[var(--ad-muted)]">
                                  {w.profiles?.mobile_number ?? w.profiles?.email ?? 'No phone'} •{' '}
                                  {w.city_or_village}, {w.district}
                                  {w.expected_daily_wage ? ` • ₹${w.expected_daily_wage}/day` : ''}
                                  {w.profile_completion_pct != null ? ` • ${w.profile_completion_pct}% profile` : ''}
                                </p>
                                {(w.worker_skills ?? []).length > 0 && (
                                  <div className="mt-2 flex flex-wrap gap-1.5">
                                    {(w.worker_skills ?? []).slice(0, 6).map((s, idx) =>
                                      s.skills?.name_en ? (
                                        <span
                                          key={idx}
                                          className="rounded-full border border-[var(--ad-border)] bg-[var(--ad-card)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ad-primary)]"
                                        >
                                          {s.skills.name_en}
                                        </span>
                                      ) : null
                                    )}
                                  </div>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <AdminBtn onClick={() => openEditWorker(w)}>
                                  <Edit3 className="h-3.5 w-3.5" />
                                  Edit
                                </AdminBtn>
                                {w.is_verified ? (
                                  <AdminBtn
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
                                    className="text-[var(--ad-secondary)]"
                                  >
                                    Unverify
                                  </AdminBtn>
                                ) : (
                                  <AdminBtn
                                    tone="primary"
                                    onClick={() =>
                                      void runApiMutation(
                                        `/api/admin/workers/${w.id}`,
                                        'PATCH',
                                        { isVerified: true },
                                        'Worker profile verified.'
                                      )
                                    }
                                  >
                                    <UserCheck className="h-3.5 w-3.5" />
                                    Verify
                                  </AdminBtn>
                                )}

                                <AdminBtn
                                  tone={suspended ? 'secondary' : 'danger'}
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
                                >
                                  {suspended ? 'Activate' : 'Suspend'}
                                </AdminBtn>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {/* 3. EMPLOYER MANAGEMENT */}
                {tab === 'employers' && (
                  <div className="admin-card p-6">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-display text-lg font-bold text-[var(--ad-text)]">
                          Employer Management ({filteredEmployers.length})
                        </h2>
                        <p className="text-xs text-[var(--ad-muted)]">
                          Inspect business accounts, grant trusted badges, edit details, or suspend accounts.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--ad-muted)]" />
                          <input
                            value={employerSearch}
                            onChange={(e) => setEmployerSearch(e.target.value)}
                            placeholder="Search business, owner, district..."
                            className="admin-input h-10 pl-9 pr-3 text-sm placeholder:text-[var(--ad-muted)]/60"
                          />
                        </div>
                        <select
                          value={employerFilter}
                          onChange={(e) => setEmployerFilter(e.target.value as typeof employerFilter)}
                          className="admin-input h-10 px-3 text-sm"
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
                        <p className="rounded-xl border border-dashed border-[var(--ad-border)] p-6 text-center text-sm text-[var(--ad-muted)]">
                          No employers match the current search.
                        </p>
                      ) : (
                        filteredEmployers.map((emp) => {
                          const suspended = Boolean(emp.profiles?.is_suspended);
                          return (
                            <div
                              key={emp.id}
                              className="admin-subcard flex flex-wrap items-center justify-between gap-4 p-4"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="font-bold text-[var(--ad-text)]">{emp.business_name}</p>
                                  {emp.verification_badge ? (
                                    <AdminBadge tone="emerald">Verified Employer</AdminBadge>
                                  ) : (
                                    <AdminBadge tone="saffron">{emp.verification_status}</AdminBadge>
                                  )}
                                  {suspended && <AdminBadge tone="danger">Suspended</AdminBadge>}
                                </div>
                                <p className="mt-1 text-xs text-[var(--ad-muted)]">
                                  Owner: {emp.owner_name} • {emp.business_category ?? 'General'} • {emp.district}
                                  {emp.mobile_number ? ` • ${emp.mobile_number}` : ''} • Total Hires: {emp.total_hires}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <AdminBtn onClick={() => openEditEmployer(emp)}>
                                  <Edit3 className="h-3.5 w-3.5" />
                                  Edit
                                </AdminBtn>
                                {emp.verification_badge ? (
                                  <AdminBtn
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
                                    className="text-[var(--ad-secondary)]"
                                  >
                                    Revoke Badge
                                  </AdminBtn>
                                ) : (
                                  <AdminBtn
                                    tone="primary"
                                    onClick={() =>
                                      void runApiMutation(
                                        `/api/admin/employers/${emp.id}`,
                                        'PATCH',
                                        { verificationBadge: true, verificationStatus: 'verified' },
                                        'Employer verified badge granted.'
                                      )
                                    }
                                  >
                                    <ShieldCheck className="h-3.5 w-3.5" />
                                    Verify
                                  </AdminBtn>
                                )}
                                <AdminBtn
                                  tone={suspended ? 'secondary' : 'danger'}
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
                                >
                                  {suspended ? 'Activate' : 'Suspend'}
                                </AdminBtn>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {/* 4. JOB MANAGEMENT */}
                {tab === 'jobs' && (
                  <div className="admin-card p-6">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-display text-lg font-bold text-[var(--ad-text)]">
                          Job Moderation &amp; Listings ({filteredJobs.length})
                        </h2>
                        <p className="text-xs text-[var(--ad-muted)]">
                          Approve pending jobs, edit wage/location details, reject policy violations, or remove spam listings.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--ad-muted)]" />
                          <input
                            value={jobSearch}
                            onChange={(e) => setJobSearch(e.target.value)}
                            placeholder="Search job title, district..."
                            className="admin-input h-10 pl-9 pr-3 text-sm placeholder:text-[var(--ad-muted)]/60"
                          />
                        </div>
                        <select
                          value={jobStatusFilter}
                          onChange={(e) => setJobStatusFilter(e.target.value)}
                          className="admin-input h-10 px-3 text-sm"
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
                        <p className="rounded-xl border border-dashed border-[var(--ad-border)] p-6 text-center text-sm text-[var(--ad-muted)]">
                          No job postings match your filter.
                        </p>
                      ) : (
                        filteredJobs.map((job) => (
                          <div
                            key={job.id}
                            className="admin-subcard flex flex-wrap items-center justify-between gap-4 p-4"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-bold text-[var(--ad-text)]">{job.title}</p>
                                <AdminBadge
                                  tone={
                                    job.status === 'open'
                                      ? 'emerald'
                                      : job.status === 'pending_review'
                                        ? 'saffron'
                                        : job.status === 'rejected' || job.status === 'removed'
                                          ? 'danger'
                                          : 'neutral'
                                  }
                                >
                                  {job.status.replace('_', ' ')}
                                </AdminBadge>
                                {job.is_emergency && <AdminBadge tone="saffron">Urgent</AdminBadge>}
                                {job.is_demo && <AdminBadge tone="neutral">Sample</AdminBadge>}
                              </div>
                              <p className="mt-1 text-xs text-[var(--ad-muted)]">
                                {job.employer_profiles?.business_name ?? 'Employer'} • {job.district}
                                {job.daily_wage_min != null && job.daily_wage_max != null
                                  ? ` • ₹${job.daily_wage_min}–₹${job.daily_wage_max}/day`
                                  : ''}
                              </p>
                              {job.moderation_notes && (
                                <p className="mt-1 text-xs text-[var(--ad-secondary)]">
                                  Note: {job.moderation_notes}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {job.status !== 'open' && (
                                <AdminBtn
                                  tone="primary"
                                  onClick={() =>
                                    void runApiMutation(
                                      `/api/admin/jobs/${job.id}`,
                                      'PATCH',
                                      { status: 'open', moderationNotes: 'Approved by admin review' },
                                      'Job posting approved & live.'
                                    )
                                  }
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Approve
                                </AdminBtn>
                              )}
                              <AdminBtn onClick={() => openEditJob(job)}>
                                <Edit3 className="h-3.5 w-3.5" />
                                Edit
                              </AdminBtn>
                              {job.status !== 'rejected' && (
                                <AdminBtn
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
                                  className="text-[var(--ad-secondary)]"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  Reject
                                </AdminBtn>
                              )}
                              {job.status !== 'removed' && (
                                <AdminBtn
                                  tone="danger"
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
                                >
                                  Remove
                                </AdminBtn>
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
                                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-red-400/35 bg-red-500/12 text-red-300 transition hover:bg-red-500/25"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* 5. APPLICATION MANAGEMENT */}
                {tab === 'applications' && (
                  <div className="admin-card p-6">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="font-display text-lg font-bold text-[var(--ad-text)]">
                          Application Monitoring ({filteredApplications.length})
                        </h2>
                        <p className="text-xs text-[var(--ad-muted)]">
                          Real-time overview of worker job applications, AI match scores, and hiring progression.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative">
                          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--ad-muted)]" />
                          <input
                            value={appSearch}
                            onChange={(e) => setAppSearch(e.target.value)}
                            placeholder="Search worker, job title..."
                            className="admin-input h-10 pl-9 pr-3 text-sm placeholder:text-[var(--ad-muted)]/60"
                          />
                        </div>
                        <select
                          value={appStatusFilter}
                          onChange={(e) => setAppStatusFilter(e.target.value)}
                          className="admin-input h-10 px-3 text-sm"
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
                          <tr className="border-b border-[var(--ad-border)] text-xs uppercase tracking-wider text-[var(--ad-muted)]">
                            <th className="py-3 pr-4">Worker</th>
                            <th className="py-3 pr-4">Job Posting</th>
                            <th className="py-3 pr-4">Proposed Wage</th>
                            <th className="py-3 pr-4">AI Match</th>
                            <th className="py-3 pr-4">Status</th>
                            <th className="py-3">Applied At</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--ad-border)]/70">
                          {filteredApplications.map((app) => (
                            <tr key={app.id} className="hover:bg-[var(--ad-card-alt)]">
                              <td className="py-3 pr-4 font-semibold text-[var(--ad-text)]">
                                {app.worker_profiles?.profiles?.full_name ?? 'Worker'}
                                {app.worker_profiles?.profiles?.mobile_number && (
                                  <span className="block text-xs font-normal text-[var(--ad-muted)]">
                                    {app.worker_profiles.profiles.mobile_number}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 pr-4">
                                <span className="font-medium text-[var(--ad-text)]">
                                  {app.jobs?.title ?? app.job_id}
                                </span>
                                {app.jobs?.district && (
                                  <span className="block text-xs text-[var(--ad-muted)]">
                                    {app.jobs.district}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 pr-4 text-[var(--ad-text)]">
                                {app.proposed_daily_wage ? `₹${app.proposed_daily_wage}/day` : 'As listed'}
                              </td>
                              <td className="py-3 pr-4 font-semibold text-[var(--ad-primary)]">
                                {app.compatibility_score != null ? `${app.compatibility_score}%` : '—'}
                              </td>
                              <td className="py-3 pr-4">
                                <AdminBadge
                                  tone={
                                    app.status === 'hired'
                                      ? 'emerald'
                                      : app.status === 'shortlisted'
                                        ? 'saffron'
                                        : app.status === 'rejected'
                                          ? 'danger'
                                          : 'info'
                                  }
                                >
                                  {app.status}
                                </AdminBadge>
                              </td>
                              <td className="py-3 text-xs text-[var(--ad-muted)]">
                                {new Date(app.applied_at).toLocaleDateString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* 6. VERIFICATION MANAGEMENT */}
                {tab === 'verifications' && (
                  <div className="space-y-6">
                    <div className="admin-card p-6">
                      <h2 className="mb-4 font-display text-lg font-bold text-[var(--ad-text)]">
                        Employer Document Verification Requests
                      </h2>
                      <div className="space-y-3">
                        {data.verifications.length === 0 ? (
                          <p className="text-sm text-[var(--ad-muted)]">
                            No employer verification submissions yet.
                          </p>
                        ) : (
                          data.verifications.map((ver) => (
                            <div
                              key={ver.id}
                              className="admin-subcard flex flex-wrap items-center justify-between gap-4 p-4"
                            >
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="font-bold text-[var(--ad-text)]">
                                    {ver.employer_profiles?.business_name ?? 'Employer Account'}
                                  </p>
                                  <AdminBadge
                                    tone={
                                      ver.status === 'approved'
                                        ? 'emerald'
                                        : ver.status === 'rejected'
                                          ? 'danger'
                                          : 'saffron'
                                    }
                                  >
                                    {ver.status}
                                  </AdminBadge>
                                </div>
                                <p className="mt-1 text-xs text-[var(--ad-muted)]">
                                  {ver.document_type.replace('_', ' ')} • {ver.document_number_masked} •{' '}
                                  {new Date(ver.submitted_at).toLocaleDateString()}
                                </p>
                              </div>
                              {ver.status === 'pending' && (
                                <div className="flex gap-2">
                                  <AdminBtn
                                    tone="primary"
                                    onClick={() =>
                                      void runApiMutation(
                                        `/api/admin/verifications/${ver.id}`,
                                        'PATCH',
                                        { decision: 'approved' },
                                        'Employer verification approved and verified badge granted.'
                                      )
                                    }
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Approve &amp; Badge
                                  </AdminBtn>
                                  <AdminBtn
                                    tone="danger"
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
                                  >
                                    Reject
                                  </AdminBtn>
                                </div>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="admin-card p-6">
                      <h2 className="mb-4 font-display text-lg font-bold text-[var(--ad-text)]">
                        Worker Identity Verification Queue
                      </h2>
                      <div className="space-y-3">
                        {(data.workers ?? []).filter((w) => !w.is_verified).length === 0 ? (
                          <p className="text-sm text-[var(--ad-muted)]">
                            All registered workers are currently verified.
                          </p>
                        ) : (
                          (data.workers ?? [])
                            .filter((w) => !w.is_verified)
                            .map((w) => (
                              <div
                                key={w.id}
                                className="admin-subcard flex flex-wrap items-center justify-between gap-4 p-4"
                              >
                                <div>
                                  <p className="font-bold text-[var(--ad-text)]">
                                    {w.profiles?.full_name ?? 'Worker'}
                                  </p>
                                  <p className="text-xs text-[var(--ad-muted)]">
                                    {w.city_or_village}, {w.district} • Profile Completion: {w.profile_completion_pct ?? 0}%
                                  </p>
                                </div>
                                <AdminBtn
                                  tone="primary"
                                  onClick={() =>
                                    void runApiMutation(
                                      `/api/admin/workers/${w.id}`,
                                      'PATCH',
                                      { isVerified: true },
                                      'Worker verified cleanly.'
                                    )
                                  }
                                >
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  Verify Worker
                                </AdminBtn>
                              </div>
                            ))
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* 7. REPORTS & ANALYTICS */}
                {tab === 'reports' && (
                  <div className="space-y-6">
                    <HorizontalBarChart
                      variant="dark"
                      title="Most Demanded Trade Skills Across Jobs"
                      data={data.analytics.demandedSkills.map((s) => ({
                        label: s.skill,
                        value: s.count,
                        tone: 'saffron',
                      }))}
                    />

                    <div className="admin-card p-6">
                      <h2 className="mb-4 font-display text-lg font-bold text-[var(--ad-text)]">
                        Safety Reports &amp; Abuse Queue
                      </h2>
                      <div className="space-y-3">
                        {data.reports.length === 0 ? (
                          <p className="text-sm text-[var(--ad-muted)]">
                            No safety or abuse reports submitted yet.
                          </p>
                        ) : (
                          data.reports.map((rep) => (
                            <div key={rep.id} className="admin-subcard p-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <AdminBadge
                                    tone={
                                      rep.status === 'open'
                                        ? 'danger'
                                        : rep.status === 'resolved'
                                          ? 'emerald'
                                          : 'neutral'
                                    }
                                  >
                                    {rep.status}
                                  </AdminBadge>
                                  <AdminBadge tone="neutral">{rep.target_type}</AdminBadge>
                                  <span className="font-bold text-[var(--ad-text)]">{rep.reason}</span>
                                </div>
                                <span className="text-xs text-[var(--ad-muted)]">
                                  {new Date(rep.created_at).toLocaleDateString()}
                                </span>
                              </div>
                              <p className="mt-2 text-sm text-[var(--ad-muted)]">{rep.description}</p>
                              {(rep.status === 'open' || rep.status === 'investigating') && (
                                <div className="mt-3 flex flex-wrap gap-2">
                                  {rep.target_type === 'job' && (
                                    <AdminBtn
                                      tone="danger"
                                      onClick={() =>
                                        setConfirmDialog({
                                          title: 'Remove Job & Resolve Report',
                                          description:
                                            'Remove the reported job posting from listings and close this safety report?',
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
                                    >
                                      Remove Job &amp; Resolve
                                    </AdminBtn>
                                  )}
                                  <AdminBtn
                                    tone="primary"
                                    onClick={() =>
                                      void runApiMutation(
                                        `/api/admin/reports/${rep.id}`,
                                        'PATCH',
                                        { status: 'resolved', removeTargetJob: false },
                                        'Report marked resolved.'
                                      )
                                    }
                                  >
                                    Resolve
                                  </AdminBtn>
                                  <AdminBtn
                                    onClick={() =>
                                      void runApiMutation(
                                        `/api/admin/reports/${rep.id}`,
                                        'PATCH',
                                        { status: 'dismissed', removeTargetJob: false },
                                        'Report dismissed.'
                                      )
                                    }
                                  >
                                    Dismiss
                                  </AdminBtn>
                                </div>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* 8. SETTINGS & AUDIT LOG */}
                {tab === 'settings' && (
                  <div className="space-y-6">
                    <div className="grid gap-6 lg:grid-cols-2">
                      {/* Platform Config */}
                      <div className="admin-card p-6">
                        <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-[var(--ad-text)]">
                          <Settings className="h-5 w-5 text-[var(--ad-primary)]" />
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
                                className="admin-subcard flex cursor-pointer items-start gap-3 p-3.5"
                              >
                                <input
                                  type="checkbox"
                                  checked={platformConfig[fieldKey]}
                                  onChange={(e) =>
                                    setPlatformConfig({
                                      ...platformConfig,
                                      [fieldKey]: e.target.checked,
                                    })
                                  }
                                  className="mt-1 h-4 w-4 accent-[var(--ad-primary)]"
                                />
                                <div>
                                  <span className="block text-sm font-semibold text-[var(--ad-text)]">
                                    {item.label}
                                  </span>
                                  <span className="text-xs text-[var(--ad-muted)]">{item.hint}</span>
                                </div>
                              </label>
                            );
                          })}

                          <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-[var(--ad-muted)]">
                                Support Email
                              </label>
                              <input
                                type="email"
                                value={platformConfig.supportEmail}
                                onChange={(e) =>
                                  setPlatformConfig({
                                    ...platformConfig,
                                    supportEmail: e.target.value,
                                  })
                                }
                                className="admin-input h-10 w-full px-3 text-sm"
                                required
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-[var(--ad-muted)]">
                                Support Phone
                              </label>
                              <input
                                value={platformConfig.supportPhone}
                                onChange={(e) =>
                                  setPlatformConfig({
                                    ...platformConfig,
                                    supportPhone: e.target.value,
                                  })
                                }
                                className="admin-input h-10 w-full px-3 text-sm"
                                required
                              />
                            </div>
                          </div>

                          <AdminBtn tone="primary" type="submit" disabled={busyAction} className="min-h-10 px-4">
                            Save Platform Configuration
                          </AdminBtn>
                        </form>
                      </div>

                      {/* Announcements & Taxonomy */}
                      <div className="space-y-6">
                        <div className="admin-card p-6">
                          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-[var(--ad-text)]">
                            <Megaphone className="h-5 w-5 text-[var(--ad-secondary)]" />
                            Global Platform Announcement
                          </h2>
                          <form onSubmit={handlePublishAnnouncement} className="space-y-3">
                            <input
                              value={announcementForm.title}
                              onChange={(e) =>
                                setAnnouncementForm({ ...announcementForm, title: e.target.value })
                              }
                              placeholder="Announcement Title"
                              className="admin-input h-10 w-full px-3 text-sm"
                              required
                            />
                            <textarea
                              rows={2}
                              value={announcementForm.message}
                              onChange={(e) =>
                                setAnnouncementForm({
                                  ...announcementForm,
                                  message: e.target.value,
                                })
                              }
                              placeholder="Enter platform notice or urgent guidance..."
                              className="admin-input w-full p-3 text-sm placeholder:text-[var(--ad-muted)]/60"
                              required
                            />
                            <div className="flex flex-wrap gap-4 text-xs font-medium text-[var(--ad-muted)]">
                              <label className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={announcementForm.enabled}
                                  onChange={(e) =>
                                    setAnnouncementForm({
                                      ...announcementForm,
                                      enabled: e.target.checked,
                                    })
                                  }
                                  className="accent-[var(--ad-secondary)]"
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
                                  className="accent-[var(--ad-secondary)]"
                                />
                                Notify Active Users In-App
                              </label>
                            </div>
                            <AdminBtn tone="saffron" type="submit" disabled={busyAction} className="min-h-10 px-4">
                              Publish Announcement
                            </AdminBtn>
                          </form>
                        </div>

                        <div className="admin-card p-6">
                          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-[var(--ad-text)]">
                            <Tags className="h-5 w-5 text-[var(--ad-primary)]" />
                            Add Category or Trade Skill
                          </h2>
                          <form onSubmit={handleCreateTaxonomy} className="space-y-3">
                            <select
                              value={catForm.type}
                              onChange={(e) =>
                                setCatForm({
                                  ...catForm,
                                  type: e.target.value as 'category' | 'skill',
                                })
                              }
                              className="admin-input h-10 w-full px-3 text-sm"
                            >
                              <option value="category">Job Category</option>
                              <option value="skill">Trade Skill</option>
                            </select>
                            <div className="grid gap-2.5 sm:grid-cols-3">
                              <input
                                placeholder="English Name"
                                value={catForm.nameEn}
                                onChange={(e) => setCatForm({ ...catForm, nameEn: e.target.value })}
                                className="admin-input h-10 px-3 text-sm"
                                required
                              />
                              <input
                                placeholder="Kannada"
                                value={catForm.nameKn}
                                onChange={(e) => setCatForm({ ...catForm, nameKn: e.target.value })}
                                className="admin-input h-10 px-3 text-sm"
                              />
                              <input
                                placeholder="Hindi"
                                value={catForm.nameHi}
                                onChange={(e) => setCatForm({ ...catForm, nameHi: e.target.value })}
                                className="admin-input h-10 px-3 text-sm"
                              />
                            </div>
                            <AdminBtn tone="primary" type="submit" disabled={busyAction} className="min-h-10 px-4">
                              Add {catForm.type === 'category' ? 'Category' : 'Skill'}
                            </AdminBtn>
                          </form>
                        </div>
                      </div>
                    </div>

                    {/* Searchable Audit Logs */}
                    <div className="admin-card p-6">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <Shield className="h-5 w-5 text-[var(--ad-primary)]" />
                          <h2 className="font-display text-lg font-bold text-[var(--ad-text)]">
                            Administrative Security Audit Log ({filteredAuditLogs.length})
                          </h2>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="relative">
                            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--ad-muted)]" />
                            <input
                              value={auditSearch}
                              onChange={(e) => setAuditSearch(e.target.value)}
                              placeholder="Filter audit actions..."
                              className="admin-input h-10 pl-9 pr-3 text-sm placeholder:text-[var(--ad-muted)]/60"
                            />
                          </div>
                          <a
                            href="/api/admin/export?type=audit_logs"
                            onClick={(e) => {
                              if (isNativeApp()) {
                                e.preventDefault();
                                void downloadCsvEndpoint('/api/admin/export?type=audit_logs', 'udyogamitra-audit-logs.csv');
                              }
                            }}
                            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--ad-border)] bg-[var(--ad-card-alt)] px-3 text-xs font-semibold text-[var(--ad-text)] transition hover:border-[var(--ad-primary)]/50 hover:text-[var(--ad-primary)]"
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
                            className="admin-subcard flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-[var(--ad-text)]">{log.action}</span>
                              <AdminBadge tone="neutral">{log.entity_type}</AdminBadge>
                              {log.actor_role && <AdminBadge tone="emerald">{log.actor_role}</AdminBadge>}
                              {log.entity_id && (
                                <span className="font-mono text-[11px] text-[var(--ad-muted)]">
                                  {log.entity_id}
                                </span>
                              )}
                            </div>
                            <span className="text-[var(--ad-muted)]">
                              {new Date(log.created_at).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* Confirmation Dialog Modal */}
      {confirmDialog && (
        <AdminModal
          title={confirmDialog.title}
          maxWidth="max-w-md"
          onClose={() => setConfirmDialog(null)}
        >
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                confirmDialog.tone === 'danger'
                  ? 'border-red-400/35 bg-red-500/15 text-red-300'
                  : 'border-[var(--ad-primary)]/35 bg-[var(--ad-primary)]/15 text-[var(--ad-primary)]'
              }`}
            >
              <AlertTriangle className="h-5 w-5" />
            </div>
            <p className="text-sm text-[var(--ad-muted)]">{confirmDialog.description}</p>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <AdminBtn onClick={() => setConfirmDialog(null)} disabled={busyAction}>
              Cancel
            </AdminBtn>
            <AdminBtn
              tone={confirmDialog.tone === 'danger' ? 'danger' : 'primary'}
              disabled={busyAction}
              onClick={async () => {
                const fn = confirmDialog.action;
                setConfirmDialog(null);
                await fn();
              }}
            >
              {confirmDialog.confirmLabel}
            </AdminBtn>
          </div>
        </AdminModal>
      )}

      {/* Edit Worker Modal */}
      {editingWorker && (
        <AdminModal title="Edit Worker Profile" onClose={() => setEditingWorker(null)}>
          <form onSubmit={handleSaveWorkerEdit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ad-muted)]">
                  Full Name
                </label>
                <input
                  value={workerEditForm.fullName}
                  onChange={(e) => setWorkerEditForm({ ...workerEditForm, fullName: e.target.value })}
                  className="admin-input h-10 w-full px-3 text-sm"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ad-muted)]">
                  Mobile (+91)
                </label>
                <input
                  value={workerEditForm.mobileNumber}
                  onChange={(e) =>
                    setWorkerEditForm({ ...workerEditForm, mobileNumber: e.target.value })
                  }
                  className="admin-input h-10 w-full px-3 text-sm"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ad-muted)]">
                  District
                </label>
                <input
                  value={workerEditForm.district}
                  onChange={(e) => setWorkerEditForm({ ...workerEditForm, district: e.target.value })}
                  className="admin-input h-10 w-full px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ad-muted)]">
                  City / Town
                </label>
                <input
                  value={workerEditForm.cityOrVillage}
                  onChange={(e) =>
                    setWorkerEditForm({ ...workerEditForm, cityOrVillage: e.target.value })
                  }
                  className="admin-input h-10 w-full px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ad-muted)]">
                  Daily Wage (₹)
                </label>
                <input
                  type="number"
                  value={workerEditForm.expectedDailyWage}
                  onChange={(e) =>
                    setWorkerEditForm({ ...workerEditForm, expectedDailyWage: e.target.value })
                  }
                  className="admin-input h-10 w-full px-3 text-sm"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-[var(--ad-text)]">
              <input
                type="checkbox"
                checked={workerEditForm.isAvailable}
                onChange={(e) =>
                  setWorkerEditForm({ ...workerEditForm, isAvailable: e.target.checked })
                }
                className="accent-[var(--ad-primary)]"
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
              className="admin-input w-full p-3 text-sm placeholder:text-[var(--ad-muted)]/60"
            />
            <div className="flex justify-end gap-2 pt-2">
              <AdminBtn type="button" onClick={() => setEditingWorker(null)}>
                Cancel
              </AdminBtn>
              <AdminBtn tone="primary" type="submit" disabled={busyAction}>
                Save Worker Changes
              </AdminBtn>
            </div>
          </form>
        </AdminModal>
      )}

      {/* Edit Employer Modal */}
      {editingEmployer && (
        <AdminModal title="Edit Employer Profile" onClose={() => setEditingEmployer(null)}>
          <form onSubmit={handleSaveEmployerEdit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ad-muted)]">
                  Business Name
                </label>
                <input
                  value={employerEditForm.businessName}
                  onChange={(e) =>
                    setEmployerEditForm({ ...employerEditForm, businessName: e.target.value })
                  }
                  className="admin-input h-10 w-full px-3 text-sm"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ad-muted)]">
                  Owner Name
                </label>
                <input
                  value={employerEditForm.ownerName}
                  onChange={(e) =>
                    setEmployerEditForm({ ...employerEditForm, ownerName: e.target.value })
                  }
                  className="admin-input h-10 w-full px-3 text-sm"
                  required
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ad-muted)]">
                  Category
                </label>
                <input
                  value={employerEditForm.businessCategory}
                  onChange={(e) =>
                    setEmployerEditForm({ ...employerEditForm, businessCategory: e.target.value })
                  }
                  className="admin-input h-10 w-full px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--ad-muted)]">
                  District
                </label>
                <input
                  value={employerEditForm.district}
                  onChange={(e) =>
                    setEmployerEditForm({ ...employerEditForm, district: e.target.value })
                  }
                  className="admin-input h-10 w-full px-3 text-sm"
                />
              </div>
            </div>
            <input
              placeholder="Business Location"
              value={employerEditForm.businessLocation}
              onChange={(e) =>
                setEmployerEditForm({ ...employerEditForm, businessLocation: e.target.value })
              }
              className="admin-input h-10 w-full px-3 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Business Address"
              value={employerEditForm.businessAddress}
              onChange={(e) =>
                setEmployerEditForm({ ...employerEditForm, businessAddress: e.target.value })
              }
              className="admin-input w-full p-3 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <AdminBtn type="button" onClick={() => setEditingEmployer(null)}>
                Cancel
              </AdminBtn>
              <AdminBtn tone="primary" type="submit" disabled={busyAction}>
                Save Employer Changes
              </AdminBtn>
            </div>
          </form>
        </AdminModal>
      )}

      {/* Edit Job Modal */}
      {editingJob && (
        <AdminModal title="Moderate &amp; Edit Job" onClose={() => setEditingJob(null)}>
          <form onSubmit={handleSaveJobEdit} className="space-y-3">
            <input
              value={jobEditForm.title}
              onChange={(e) => setJobEditForm({ ...jobEditForm, title: e.target.value })}
              placeholder="Job Title"
              className="admin-input h-10 w-full px-3 text-sm"
              required
            />
            <textarea
              rows={3}
              value={jobEditForm.description}
              onChange={(e) => setJobEditForm({ ...jobEditForm, description: e.target.value })}
              placeholder="Job Description"
              className="admin-input w-full p-3 text-sm"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                value={jobEditForm.workLocation}
                onChange={(e) => setJobEditForm({ ...jobEditForm, workLocation: e.target.value })}
                placeholder="Work Location"
                className="admin-input h-10 px-3 text-sm"
              />
              <input
                value={jobEditForm.district}
                onChange={(e) => setJobEditForm({ ...jobEditForm, district: e.target.value })}
                placeholder="District"
                className="admin-input h-10 px-3 text-sm"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="number"
                value={jobEditForm.dailyWageMin}
                onChange={(e) => setJobEditForm({ ...jobEditForm, dailyWageMin: e.target.value })}
                placeholder="Min Wage"
                className="admin-input h-10 px-3 text-sm"
              />
              <input
                type="number"
                value={jobEditForm.dailyWageMax}
                onChange={(e) => setJobEditForm({ ...jobEditForm, dailyWageMax: e.target.value })}
                placeholder="Max Wage"
                className="admin-input h-10 px-3 text-sm"
              />
              <select
                value={jobEditForm.status}
                onChange={(e) => setJobEditForm({ ...jobEditForm, status: e.target.value })}
                className="admin-input h-10 px-3 text-sm"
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
            <label className="flex items-center gap-2 text-xs font-semibold text-[var(--ad-text)]">
              <input
                type="checkbox"
                checked={jobEditForm.isEmergency}
                onChange={(e) => setJobEditForm({ ...jobEditForm, isEmergency: e.target.checked })}
                className="accent-[var(--ad-secondary)]"
              />
              Mark as Urgent Hiring Job
            </label>
            <textarea
              rows={2}
              value={jobEditForm.moderationNotes}
              onChange={(e) =>
                setJobEditForm({ ...jobEditForm, moderationNotes: e.target.value })
              }
              placeholder="Moderation note for employer audit trail"
              className="admin-input w-full p-3 text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <AdminBtn type="button" onClick={() => setEditingJob(null)}>
                Cancel
              </AdminBtn>
              <AdminBtn tone="primary" type="submit" disabled={busyAction}>
                Save Job Moderation
              </AdminBtn>
            </div>
          </form>
        </AdminModal>
      )}
    </div>
  );
}
