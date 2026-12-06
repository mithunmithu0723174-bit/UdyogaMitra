'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Download,
  FileWarning,
  Megaphone,
  Shield,
  Tags,
  Trash2,
  Users,
} from 'lucide-react';
import { AccentButton, Badge, Card, PrimaryButton, SecondaryButton } from '@/components/ui/Primitives';
import { AnimatedCounter } from '@/components/ui/MotionPrimitives';
import { DashboardSkeleton } from '@/components/ui/Skeletons';
import { HorizontalBarChart, VerticalColumnChart } from '@/components/charts/AnalyticsCharts';

type AdminTab =
  | 'analytics'
  | 'users'
  | 'verifications'
  | 'reports'
  | 'taxonomy'
  | 'audit';

interface AdminOverviewData {
  metrics: {
    totalWorkers: number;
    totalEmployers: number;
    activeJobs: number;
    filledJobs: number;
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
  jobs: Array<{
    id: string;
    title: string;
    district: string;
    status: string;
    is_demo: boolean;
    employer_profiles?: { business_name?: string } | null;
  }>;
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
  announcement: { enabled?: boolean; title?: string; message?: string; level?: string } | null;
}

export function AdminDashboardClient() {
  const shouldReduceMotion = useReducedMotion();
  const [tab, setTab] = useState<AdminTab>('analytics');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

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

  const loadOverview = useCallback(async () => {
    const res = await fetch('/api/admin/overview');
    if (res.ok) {
      const json = (await res.json()) as AdminOverviewData;
      setData(json);
      if (json.announcement) {
        setAnnouncementForm((prev) => ({
          ...prev,
          title: json.announcement?.title ?? prev.title,
          message: json.announcement?.message ?? '',
          enabled: json.announcement?.enabled ?? true,
        }));
      }
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/overview')
      .then((res) => (res.ok ? res.json() : null))
      .then((json: AdminOverviewData | null) => {
        if (!active || !json) return;
        setData(json);
        if (json.announcement) {
          setAnnouncementForm((prev) => ({
            ...prev,
            title: json.announcement?.title ?? prev.title,
            message: json.announcement?.message ?? '',
            enabled: json.announcement?.enabled ?? true,
          }));
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSuspendUser = async (userId: string, suspend: boolean) => {
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        isSuspended: suspend,
        reason: suspend ? 'Suspended by admin review' : 'Account reinstated',
      }),
    });
    if (res.ok) {
      setBanner(suspend ? 'User suspended.' : 'User activated.');
      void loadOverview();
    }
  };

  const handleVerifyDecision = async (verId: string, decision: 'approved' | 'rejected') => {
    const res = await fetch(`/api/admin/verifications/${verId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision }),
    });
    if (res.ok) {
      setBanner(`Employer verification ${decision}.`);
      void loadOverview();
    }
  };

  const handleReportDecision = async (
    reportId: string,
    status: 'resolved' | 'dismissed',
    removeTargetJob = false
  ) => {
    const res = await fetch(`/api/admin/reports/${reportId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, removeTargetJob }),
    });
    if (res.ok) {
      setBanner(`Report marked ${status}.`);
      void loadOverview();
    }
  };

  const handleRemoveJob = async (jobId: string) => {
    const res = await fetch(`/api/jobs/${jobId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'removed' }),
    });
    if (res.ok) {
      setBanner('Fraudulent/suspicious job listing removed.');
      void loadOverview();
    }
  };

  const handleCreateTaxonomy = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(catForm),
    });
    if (res.ok) {
      setBanner(`Added ${catForm.type}: ${catForm.nameEn}`);
      setCatForm({ ...catForm, nameEn: '', nameKn: '', nameHi: '' });
      void loadOverview();
    }
  };

  const handleUpdateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/announcements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(announcementForm),
    });
    if (res.ok) {
      setBanner('Platform announcement saved!');
      void loadOverview();
    }
  };

  if (!data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <DashboardSkeleton />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl border border-[#E5DFD1] bg-gradient-to-br from-white via-[#FAF7F0] to-[#0D4946]/10 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge variant="teal">
              <Shield className="h-3.5 w-3.5" /> Authorized Administrator Panel
            </Badge>
            <h1 className="mt-2 font-heading text-3xl font-extrabold text-[#0F2928]">
              UdyogaMitra Admin Control Center
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['jobs', 'applications', 'users', 'audit_logs'] as const).map((exportType) => (
              <a
                key={exportType}
                href={`/api/admin/export?type=${exportType}`}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#E5DFD1] bg-white px-3 py-2 text-xs font-bold text-[#0D4946] shadow-sm transition hover:border-[#138985] hover:bg-[#FAF7F0]"
              >
                <Download className="h-3.5 w-3.5 text-[#138985]" />
                Export {exportType.replace('_', ' ')} CSV
              </a>
            ))}
          </div>
        </div>
      </div>

      {banner && (
        <div className="mt-4 rounded-xl border border-[#138985]/30 bg-[#138985]/10 px-4 py-3 text-sm font-semibold text-[#0D4946]">
          {banner}
        </div>
      )}

      {/* Metrics Grid */}
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        {[
          { label: 'Total Workers', value: data.metrics.totalWorkers, tone: 'text-[#0D4946]' },
          { label: 'Total Employers', value: data.metrics.totalEmployers, tone: 'text-[#0D4946]' },
          { label: 'Live Active Jobs', value: data.metrics.activeJobs, tone: 'text-[#138985]' },
          {
            label: 'Total Applications',
            value: data.metrics.totalApplications,
            tone: 'text-[#0F2928]',
          },
          {
            label: 'Successful Matches',
            value: data.metrics.successfulMatches,
            tone: 'text-[#138985]',
          },
          { label: 'Jobs Filled', value: data.metrics.filledJobs, tone: 'text-[#0F2928]' },
          {
            label: 'Pending Verifications',
            value: data.metrics.pendingVerifications,
            tone: 'text-[#E47B00]',
          },
          { label: 'Open Safety Reports', value: data.metrics.openReports, tone: 'text-[#D9383A]' },
        ].map((m) => (
          <Card key={m.label} className="p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-[#526A68]">{m.label}</p>
            <p className={`mt-1 font-heading text-3xl font-extrabold ${m.tone}`}>
              <AnimatedCounter value={m.value} />
            </p>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-[#E5DFD1] pb-3">
        {[
          { id: 'analytics', label: 'Analytics & Charts', icon: BarChart3 },
          { id: 'users', label: `Users & Jobs (${data.users.length})`, icon: Users },
          {
            id: 'verifications',
            label: `Verifications (${data.metrics.pendingVerifications})`,
            icon: CheckCircle2,
          },
          { id: 'reports', label: `Reports (${data.metrics.openReports})`, icon: FileWarning },
          { id: 'taxonomy', label: 'Categories & Announcements', icon: Tags },
          { id: 'audit', label: 'Audit Logs', icon: Activity },
        ].map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as AdminTab)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
                active
                  ? 'bg-[#0D4946] text-white shadow-sm'
                  : 'border border-[#E5DFD1] bg-white text-[#526A68] hover:border-[#138985]/40 hover:bg-[#FAF7F0] hover:text-[#0D4946]'
              }`}
            >
              <item.icon className={`h-4 w-4 ${active ? 'text-[#E47B00]' : ''}`} />
              {item.label}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
          animate={shouldReduceMotion ? undefined : { opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: 0.22 }}
          className="mt-6"
        >
          {tab === 'analytics' && (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-2">
                <HorizontalBarChart
                  title="Popular Job Categories"
                  subtitle="Live job distribution across primary skilled trades"
                  data={data.analytics.popularCategories.map((c, idx) => ({
                    label: c.name,
                    value: c.count,
                    tone: idx % 3 === 0 ? 'teal' : idx % 3 === 1 ? 'turquoise' : 'saffron',
                  }))}
                  emptyText="No live jobs recorded yet."
                />
                <HorizontalBarChart
                  title="Location-Wise Activity"
                  subtitle="Active district demand across Karnataka"
                  data={data.analytics.locationActivity.map((loc, idx) => ({
                    label: loc.district,
                    value: loc.count,
                    suffix: 'jobs',
                    tone: idx % 2 === 0 ? 'turquoise' : 'teal',
                  }))}
                  emptyText="No location activity yet."
                />
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <VerticalColumnChart
                  title="Platform Supply & Hiring Pipeline"
                  subtitle="Live verified database volume across accounts and placements"
                  bars={[
                    { label: 'Workers', value: data.metrics.totalWorkers, tone: 'teal' },
                    { label: 'Employers', value: data.metrics.totalEmployers, tone: 'turquoise' },
                    { label: 'Active Jobs', value: data.metrics.activeJobs, tone: 'saffron' },
                    { label: 'Applications', value: data.metrics.totalApplications, tone: 'teal' },
                    { label: 'Matches', value: data.metrics.successfulMatches, tone: 'turquoise' },
                    { label: 'Filled', value: data.metrics.filledJobs, tone: 'saffron' },
                  ]}
                />

                <Card className="p-5">
                  <h3 className="font-heading text-base font-extrabold text-[#0F2928]">
                    Most Demanded Skills
                  </h3>
                  <p className="mt-0.5 text-xs text-[#526A68]">
                    Top skills cited across open employer job postings
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {data.analytics.demandedSkills.length === 0 ? (
                      <p className="text-xs text-[#526A68]">No skill demand recorded yet.</p>
                    ) : (
                      data.analytics.demandedSkills.map((sk, idx) => (
                        <Badge
                          key={sk.skill}
                          variant={idx % 3 === 0 ? 'teal' : idx % 3 === 1 ? 'saffron' : 'blue'}
                        >
                          {sk.skill} ({sk.count})
                        </Badge>
                      ))
                    )}
                  </div>
                </Card>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="grid gap-8 lg:grid-cols-2">
              <Card className="p-5">
                <h2 className="font-heading text-lg font-extrabold text-[#0F2928]">
                  User Accounts
                </h2>
                <div className="mt-4 space-y-3">
                  {data.users.map((u) => (
                    <div
                      key={u.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 p-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#0F2928]">
                          {u.full_name} <Badge variant="neutral">{u.role.toUpperCase()}</Badge>
                        </p>
                        <p className="text-xs text-[#526A68]">
                          {u.mobile_number || u.email} •{' '}
                          <span className={u.is_suspended ? 'font-bold text-[#D9383A]' : ''}>
                            {u.is_suspended ? 'SUSPENDED' : 'Active'}
                          </span>
                        </p>
                      </div>
                      {u.role !== 'admin' && (
                        <SecondaryButton
                          type="button"
                          onClick={() => void handleSuspendUser(u.id, !u.is_suspended)}
                        >
                          {u.is_suspended ? 'Activate' : 'Suspend'}
                        </SecondaryButton>
                      )}
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-5">
                <h2 className="font-heading flex items-center gap-2 text-lg font-extrabold text-[#0F2928]">
                  <Briefcase className="h-5 w-5 text-[#138985]" /> Job Moderation
                </h2>
                <div className="mt-4 space-y-3">
                  {data.jobs.map((j) => (
                    <div
                      key={j.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 p-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#0F2928]">{j.title}</p>
                        <p className="text-xs text-[#526A68]">
                          {j.employer_profiles?.business_name} • {j.district} • Status: {j.status}
                          {j.is_demo ? ' (DEMO)' : ''}
                        </p>
                      </div>
                      {j.status !== 'removed' && (
                        <button
                          type="button"
                          onClick={() => void handleRemoveJob(j.id)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#D9383A]/30 bg-[#D9383A]/8 px-3 text-xs font-bold text-[#D9383A] transition hover:bg-[#D9383A]/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {tab === 'verifications' && (
            <div className="space-y-4">
              {data.verifications.map((v) => (
                <Card key={v.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <Badge
                      variant={
                        v.status === 'approved'
                          ? 'teal'
                          : v.status === 'rejected'
                          ? 'red'
                          : 'saffron'
                      }
                    >
                      {v.status.toUpperCase()}
                    </Badge>
                    <h3 className="mt-2 font-heading text-base font-bold text-[#0F2928]">
                      {v.employer_profiles?.business_name ?? 'Employer'} —{' '}
                      {v.document_type.replace('_', ' ').toUpperCase()} ({v.document_number_masked})
                    </h3>
                    <p className="text-xs text-[#526A68]">
                      Submitted {new Date(v.submitted_at).toLocaleString('en-IN')}
                    </p>
                  </div>
                  {v.status === 'pending' && (
                    <div className="flex gap-2">
                      <AccentButton
                        type="button"
                        onClick={() => void handleVerifyDecision(v.id, 'approved')}
                      >
                        Approve & Grant Badge
                      </AccentButton>
                      <button
                        type="button"
                        onClick={() => void handleVerifyDecision(v.id, 'rejected')}
                        className="min-h-11 rounded-xl border border-[#D9383A]/30 px-4 text-xs font-bold text-[#D9383A] transition hover:bg-[#D9383A]/8"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}

          {tab === 'reports' && (
            <div className="space-y-4">
              {data.reports.length === 0 ? (
                <Card className="p-8 text-center text-sm text-[#526A68]">No reports filed.</Card>
              ) : (
                data.reports.map((r) => (
                  <Card key={r.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                    <div>
                      <Badge variant={r.status === 'resolved' ? 'teal' : 'red'}>
                        {r.status.toUpperCase()} • {r.target_type.toUpperCase()}
                      </Badge>
                      <h3 className="mt-2 font-heading text-base font-bold text-[#0F2928]">
                        Reason: {r.reason.replace('_', ' ')}
                      </h3>
                      <p className="text-sm text-[#526A68]">{r.description}</p>
                    </div>
                    {r.status !== 'resolved' && r.status !== 'dismissed' && (
                      <div className="flex flex-wrap gap-2">
                        {r.target_type === 'job' && (
                          <button
                            type="button"
                            onClick={() => void handleReportDecision(r.id, 'resolved', true)}
                            className="min-h-10 rounded-xl bg-[#D9383A] px-4 text-xs font-bold text-white transition hover:bg-[#B82C2E]"
                          >
                            Remove Job & Resolve
                          </button>
                        )}
                        <AccentButton
                          type="button"
                          onClick={() => void handleReportDecision(r.id, 'resolved', false)}
                        >
                          Resolve
                        </AccentButton>
                        <SecondaryButton
                          type="button"
                          onClick={() => void handleReportDecision(r.id, 'dismissed', false)}
                        >
                          Dismiss
                        </SecondaryButton>
                      </div>
                    )}
                  </Card>
                ))
              )}
            </div>
          )}

          {tab === 'taxonomy' && (
            <div className="grid gap-8 lg:grid-cols-2">
              <Card className="p-6">
                <h2 className="font-heading text-lg font-extrabold text-[#0F2928]">
                  Add Job Category or Trade Skill
                </h2>
                <form onSubmit={handleCreateTaxonomy} className="mt-4 space-y-3">
                  <select
                    value={catForm.type}
                    onChange={(e) =>
                      setCatForm({ ...catForm, type: e.target.value as 'category' | 'skill' })
                    }
                    className="min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/40 px-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none"
                  >
                    <option value="category">Job Category</option>
                    <option value="skill">Trade Skill</option>
                  </select>
                  <input
                    required
                    type="text"
                    value={catForm.nameEn}
                    onChange={(e) => setCatForm({ ...catForm, nameEn: e.target.value })}
                    placeholder="English Name (e.g. Solar Helper)"
                    className="min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/40 px-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none"
                  />
                  <input
                    type="text"
                    value={catForm.nameKn}
                    onChange={(e) => setCatForm({ ...catForm, nameKn: e.target.value })}
                    placeholder="Kannada Label (ಕನ್ನಡ)"
                    className="min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/40 px-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none"
                  />
                  <input
                    type="text"
                    value={catForm.nameHi}
                    onChange={(e) => setCatForm({ ...catForm, nameHi: e.target.value })}
                    placeholder="Hindi Label (हिन्दी)"
                    className="min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/40 px-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none"
                  />
                  <PrimaryButton type="submit" className="w-full">
                    Add to Platform Taxonomy
                  </PrimaryButton>
                </form>
              </Card>

              <Card className="p-6">
                <h2 className="font-heading flex items-center gap-2 text-lg font-extrabold text-[#0F2928]">
                  <Megaphone className="h-5 w-5 text-[#E47B00]" /> Platform Announcements
                </h2>
                <form onSubmit={handleUpdateAnnouncement} className="mt-4 space-y-3">
                  <input
                    required
                    type="text"
                    value={announcementForm.title}
                    onChange={(e) =>
                      setAnnouncementForm({ ...announcementForm, title: e.target.value })
                    }
                    className="min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/40 px-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none"
                  />
                  <textarea
                    required
                    rows={3}
                    value={announcementForm.message}
                    onChange={(e) =>
                      setAnnouncementForm({ ...announcementForm, message: e.target.value })
                    }
                    placeholder="Announcement message for workers & employers..."
                    className="w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/40 p-3 text-sm focus:border-[#138985] focus:bg-white focus:outline-none"
                  />
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#0F2928]">
                    <input
                      type="checkbox"
                      checked={announcementForm.broadcastToUsers}
                      onChange={(e) =>
                        setAnnouncementForm({
                          ...announcementForm,
                          broadcastToUsers: e.target.checked,
                        })
                      }
                      className="accent-[#0D4946]"
                    />
                    Also send as an in-app notification to all active users
                  </label>
                  <AccentButton type="submit" className="w-full">
                    Save & Publish Announcement
                  </AccentButton>
                </form>
              </Card>
            </div>
          )}

          {tab === 'audit' && (
            <Card className="overflow-x-auto p-5">
              <h2 className="mb-4 font-heading text-lg font-extrabold text-[#0F2928]">
                Security & Admin Audit Logs
              </h2>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5DFD1] text-[#526A68]">
                    <th className="py-2 pr-4">Timestamp</th>
                    <th className="py-2 pr-4">Role</th>
                    <th className="py-2 pr-4">Action</th>
                    <th className="py-2 pr-4">Entity</th>
                    <th className="py-2">Entity ID</th>
                  </tr>
                </thead>
                <tbody>
                  {data.auditLogs.map((log) => (
                    <tr key={log.id} className="border-b border-[#FAF7F0] hover:bg-[#FAF7F0]/60">
                      <td className="py-2.5 pr-4 text-[#526A68]">
                        {new Date(log.created_at).toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 pr-4 font-bold text-[#0F2928]">
                        {log.actor_role ?? 'system'}
                      </td>
                      <td className="py-2.5 pr-4 font-semibold text-[#0D4946]">{log.action}</td>
                      <td className="py-2.5 pr-4 text-[#526A68]">{log.entity_type}</td>
                      <td className="py-2.5 font-mono text-[11px] text-[#526A68]">
                        {log.entity_id ?? '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
