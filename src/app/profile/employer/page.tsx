'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Building2, CheckCircle2 } from 'lucide-react';
import { Card, PrimaryButton, SetupRequiredBanner } from '@/components/ui/Primitives';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { SEED_CATEGORIES } from '@/lib/data/seed-taxonomy';

export default function EmployerProfileEditPage() {
  const supabase = getSupabaseBrowserClient();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [form, setForm] = useState({
    businessName: '',
    ownerName: '',
    mobileNumber: '',
    email: '',
    businessCategory: 'Construction',
    businessLocation: '',
    businessAddress: '',
    state: 'Karnataka',
    district: '',
  });

  useEffect(() => {
    fetch('/api/account/profile')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.employerProfile) {
          const ep = data.employerProfile;
          setForm({
            businessName: ep.business_name ?? '',
            ownerName: ep.owner_name ?? '',
            mobileNumber: ep.mobile_number ?? '',
            email: ep.email ?? '',
            businessCategory: ep.business_category ?? 'Construction',
            businessLocation: ep.business_location ?? '',
            businessAddress: ep.business_address ?? '',
            state: ep.state ?? 'Karnataka',
            district: ep.district ?? '',
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const res = await fetch('/api/account/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setMsg(res.ok ? 'Employer profile updated!' : data.error || 'Update failed.');
    setSaving(false);
  };

  if (!supabase) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <SetupRequiredBanner />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Link
        href="/employer"
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#10243A] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Employer Dashboard
      </Link>

      <Card className="mt-4 p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <Building2 className="h-6 w-6 text-[#10243A]" />
          <h1 className="text-2xl font-extrabold text-slate-900">Edit Employer Profile</h1>
        </div>

        {loading ? (
          <p className="mt-4 text-sm text-slate-500">Loading profile...</p>
        ) : (
          <form onSubmit={handleSave} className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-700">Business Name</label>
                <input
                  required
                  type="text"
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">Owner Name</label>
                <input
                  required
                  type="text"
                  value={form.ownerName}
                  onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">Mobile Number</label>
                <input
                  required
                  type="tel"
                  value={form.mobileNumber}
                  onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">Business Category</label>
                <select
                  value={form.businessCategory}
                  onChange={(e) => setForm({ ...form, businessCategory: e.target.value })}
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
                >
                  {SEED_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.name_en}>
                      {c.name_en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700">District</label>
                <input
                  type="text"
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">Business Location</label>
              <input
                required
                type="text"
                value={form.businessLocation}
                onChange={(e) => setForm({ ...form, businessLocation: e.target.value })}
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">Business Address</label>
              <input
                required
                type="text"
                value={form.businessAddress}
                onChange={(e) => setForm({ ...form, businessAddress: e.target.value })}
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm"
              />
            </div>

            {msg && (
              <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" /> {msg}
              </p>
            )}

            <PrimaryButton type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Changes'}
            </PrimaryButton>
          </form>
        )}
      </Card>
    </div>
  );
}
