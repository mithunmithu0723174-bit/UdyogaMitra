'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { HardHat } from 'lucide-react';
import { AccentButton, Card, SetupRequiredBanner } from '@/components/ui/Primitives';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';

export default function WorkerRegisterPage() {
  const { language } = useLanguage();
  const router = useRouter();
  const supabase = getSupabaseBrowserClient();

  const [form, setForm] = useState({
    fullName: '',
    mobileNumber: '',
    email: '',
    password: '',
    state: 'Karnataka',
    district: 'Bengaluru Urban',
    cityOrVillage: '',
    expectedDailyWage: '750',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'worker',
          fullName: form.fullName,
          mobileNumber: form.mobileNumber,
          email: form.email,
          password: form.password,
          preferredLanguage: language,
          state: form.state,
          district: form.district,
          cityOrVillage: form.cityOrVillage,
          expectedDailyWage: Number(form.expectedDailyWage || 0),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Registration failed.');
        setLoading(false);
        return;
      }

      if (supabase && data.loginEmail && !data.requiresEmailConfirmation) {
        await supabase.auth.signInWithPassword({
          email: data.loginEmail,
          password: form.password,
        });
        router.push('/worker');
        router.refresh();
        return;
      }

      setSuccess(
        data.requiresEmailConfirmation
          ? 'Account created! Please verify your email link and then sign in.'
          : 'Worker account created! You can now sign in with your mobile number or email.'
      );
    } catch {
      setError('Network error during registration.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      {!supabase && (
        <div className="mb-6">
          <SetupRequiredBanner />
        </div>
      )}

      <Card className="p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E47B00]/12 text-[#E47B00]">
            <HardHat className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-heading text-2xl font-extrabold text-[#0F2928]">
              Worker Registration
            </h1>
            <p className="text-sm text-[#526A68]">
              Create your free profile to get matched with nearby jobs.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-bold text-[#0F2928]">Full Name *</label>
              <input
                required
                type="text"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="e.g. Ravi Kumar"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#0F2928]">Mobile Number *</label>
              <input
                required
                type="tel"
                value={form.mobileNumber}
                onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                placeholder="10-digit mobile number"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-bold text-[#0F2928]">Email (Optional)</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#0F2928]">Password *</label>
              <input
                required
                minLength={8}
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 8 characters"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-sm font-bold text-[#0F2928]">State</label>
              <input
                type="text"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#0F2928]">District</label>
              <input
                type="text"
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-[#0F2928]">City or Village</label>
              <input
                type="text"
                value={form.cityOrVillage}
                onChange={(e) => setForm({ ...form, cityOrVillage: e.target.value })}
                placeholder="e.g. Yelahanka"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-[#0F2928]">
              Expected Daily Wage (₹)
            </label>
            <input
              type="number"
              min={100}
              value={form.expectedDailyWage}
              onChange={(e) => setForm({ ...form, expectedDailyWage: e.target.value })}
              className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-[#D9383A]/30 bg-[#D9383A]/10 p-3 text-sm font-semibold text-[#D9383A]">
              {error}
            </div>
          )}
          {success && (
            <div className="rounded-xl border border-[#138985]/30 bg-[#138985]/10 p-3 text-sm font-semibold text-[#0D4946]">
              {success}
            </div>
          )}

          <AccentButton type="submit" disabled={loading || !supabase} className="w-full">
            {loading ? 'Creating Worker Account...' : 'Create Worker Account'}
          </AccentButton>
        </form>

        <p className="mt-5 text-center text-sm text-[#526A68]">
          Want to hire workers instead?{' '}
          <Link href="/register/employer" className="font-bold text-[#0D4946] hover:underline">
            Employer Registration
          </Link>
        </p>
      </Card>
    </div>
  );
}
