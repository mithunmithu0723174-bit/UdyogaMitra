'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Briefcase, Eye, EyeOff, Info, KeyRound, Smartphone } from 'lucide-react';
import { Card, PrimaryButton, SetupRequiredBanner } from '@/components/ui/Primitives';
import { PhoneOtpAuthCard } from '@/components/auth/PhoneOtpAuthCard';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { navigateHard } from '@/lib/utils/navigation';
import { SEED_CATEGORIES } from '@/lib/data/seed-taxonomy';

export default function EmployerRegisterPage() {
  const { language } = useLanguage();
  const supabase = getSupabaseBrowserClient();

  const [regMethod, setRegMethod] = useState<'otp' | 'password'>('password');
  const [phoneOtpAvailable, setPhoneOtpAvailable] = useState(false);
  const [smsProvider, setSmsProvider] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/otp/status', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { phoneProviderEnabled?: boolean; smsProvider?: string | null } | null) => {
        if (!active || !data) return;
        const enabled = Boolean(data.phoneProviderEnabled);
        setPhoneOtpAvailable(enabled);
        setSmsProvider(data.smsProvider ?? null);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  const [form, setForm] = useState({
    businessName: '',
    ownerName: '',
    mobileNumber: '',
    email: '',
    businessCategory: 'Construction',
    businessLocation: 'Bengaluru, Karnataka',
    businessAddress: '',
    district: 'Bengaluru Urban',
    state: 'Karnataka',
    password: '',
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
          role: 'employer',
          fullName: form.ownerName,
          ownerName: form.ownerName,
          businessName: form.businessName,
          mobileNumber: form.mobileNumber,
          email: form.email,
          businessCategory: form.businessCategory,
          businessLocation: form.businessLocation,
          businessAddress: form.businessAddress,
          district: form.district,
          state: form.state,
          password: form.password,
          preferredLanguage: language,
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
        navigateHard('/employer', '/employer');
        return;
      }

      setSuccess(
        data.requiresEmailConfirmation
          ? 'Employer account created! Open the confirmation link sent to your email inbox — it will verify your email and sign you in automatically.'
          : 'Employer account created! Sign in to post jobs and upload verification documents.'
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
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0D4946]/10 text-[#0D4946]">
            <Briefcase className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-heading text-2xl font-extrabold text-[#0F2928]">
              Employer Registration
            </h1>
            <p className="text-sm text-[#526A68]">
              Register your business, shop, farm, factory, or contracting firm.
            </p>
          </div>
        </div>

        {(!phoneOtpAvailable || smsProvider === 'twilio') && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#138985]/30 bg-[#EEF8F7] px-3.5 py-2.5 text-xs text-[#0D4946]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#138985]" />
            <span>
              <strong>Email &amp; Password registration works immediately.</strong>{' '}
              {phoneOtpAvailable
                ? 'Mobile OTP uses Twilio — switch Supabase SMS Provider to Twilio Verify if your Twilio account is on Trial (Error 572006).'
                : 'Mobile SMS OTP unlocks once Phone Auth + Twilio Verify is enabled in Supabase Dashboard.'}
            </span>
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-1">
          <button
            type="button"
            onClick={() => {
              setRegMethod('password');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-bold transition ${
              regMethod === 'password' ? 'bg-[#0D4946] text-white shadow-xs' : 'text-[#526A68]'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" /> Email &amp; Password
          </button>
          <button
            type="button"
            onClick={() => {
              setRegMethod('otp');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-xs font-bold transition ${
              regMethod === 'otp' ? 'bg-[#0D4946] text-white shadow-xs' : 'text-[#526A68]'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" /> Mobile OTP {!phoneOtpAvailable ? '(Setup Required)' : '(SMS)'}
          </button>
        </div>

        {regMethod === 'otp' ? (
          <div className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-bold text-[#0F2928]">
                  Business / Employer Name *
                </label>
                <input
                  required
                  type="text"
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                  placeholder="e.g. Sri Lakshmi Builders"
                  className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#0F2928]">
                  Owner / Contact Name *
                </label>
                <input
                  required
                  type="text"
                  value={form.ownerName}
                  onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                  placeholder="e.g. Mahesh Shetty"
                  className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-bold text-[#0F2928]">
                  Business Category *
                </label>
                <select
                  value={form.businessCategory}
                  onChange={(e) => setForm({ ...form, businessCategory: e.target.value })}
                  className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
                >
                  {SEED_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.name_en}>
                      {c.name_en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-[#0F2928]">
                  Business Location *
                </label>
                <input
                  required
                  type="text"
                  value={form.businessLocation}
                  onChange={(e) => setForm({ ...form, businessLocation: e.target.value })}
                  placeholder="City / Town, State"
                  className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-[#0F2928]">
                Full Business Address *
              </label>
              <input
                required
                type="text"
                value={form.businessAddress}
                onChange={(e) => setForm({ ...form, businessAddress: e.target.value })}
                placeholder="Shop/Site No., Street, Landmark, PIN Code"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
              />
            </div>

            <PhoneOtpAuthCard
              mode="register"
              lockedRole="employer"
              controlledPhoneDigits={form.mobileNumber}
              onPhoneDigitsChange={(digits) => setForm({ ...form, mobileNumber: digits })}
              onBeforeSendOtp={() => {
                if (form.businessName.trim().length < 2) {
                  return 'Please enter your Business / Employer Name first.';
                }
                if (form.ownerName.trim().length < 2) {
                  return 'Please enter the Owner / Contact Name first.';
                }
                if (form.businessAddress.trim().length < 4) {
                  return 'Please enter your Full Business Address first.';
                }
                return null;
              }}
              onSwitchToPassword={() => {
                setRegMethod('password');
                setError(null);
              }}
              registrationPayload={{
                role: 'employer',
                fullName: form.ownerName.trim(),
                ownerName: form.ownerName.trim(),
                businessName: form.businessName.trim(),
                businessCategory: form.businessCategory,
                businessLocation: form.businessLocation.trim(),
                businessAddress: form.businessAddress.trim(),
                district: form.district.trim(),
                state: form.state.trim(),
                preferredLanguage: language,
              }}
              submitButtonLabel="Send 6-Digit OTP & Register Employer"
            />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-bold text-[#0F2928]">
                  Business / Employer Name *
                </label>
                <input
                  required
                  type="text"
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                  placeholder="e.g. Sri Lakshmi Builders"
                  className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#0F2928]">
                  Owner / Contact Name *
                </label>
                <input
                  required
                  type="text"
                  value={form.ownerName}
                  onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                  placeholder="e.g. Mahesh Shetty"
                  className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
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
              <div>
                <label className="block text-sm font-bold text-[#0F2928]">Email *</label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="owner@business.in"
                  className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-bold text-[#0F2928]">
                  Business Category *
                </label>
                <select
                  value={form.businessCategory}
                  onChange={(e) => setForm({ ...form, businessCategory: e.target.value })}
                  className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
                >
                  {SEED_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.name_en}>
                      {c.name_en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-[#0F2928]">
                  Business Location *
                </label>
                <input
                  required
                  type="text"
                  value={form.businessLocation}
                  onChange={(e) => setForm({ ...form, businessLocation: e.target.value })}
                  placeholder="City / Town, State"
                  className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-[#0F2928]">
                Full Business Address *
              </label>
              <input
                required
                type="text"
                value={form.businessAddress}
                onChange={(e) => setForm({ ...form, businessAddress: e.target.value })}
                placeholder="Shop/Site No., Street, Landmark, PIN Code"
                className="mt-1 min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#0F2928]">Password *</label>
              <div className="relative mt-1">
                <input
                  required
                  minLength={8}
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="Minimum 8 characters"
                  className="min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 px-3 pr-10 text-sm text-[#0F2928] focus:border-[#138985] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-2.5 inline-flex h-6 w-6 items-center justify-center text-[#526A68] hover:text-[#0D4946]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="space-y-2 rounded-xl border border-[#D9383A]/30 bg-[#D9383A]/10 p-3 text-sm font-semibold text-[#D9383A]">
                <p>{error}</p>
                {error.toLowerCase().includes('already') && (
                  <div className="flex flex-wrap gap-3 text-xs">
                    <Link href="/login" className="font-bold text-[#0D4946] underline">
                      Sign In Now →
                    </Link>
                    <Link href="/forgot-password" className="font-bold text-[#E47B00] underline">
                      Forgot / Reset Password →
                    </Link>
                  </div>
                )}
              </div>
            )}
            {success && (
              <div className="space-y-2 rounded-xl border border-[#138985]/30 bg-[#138985]/10 p-3 text-sm font-semibold text-[#0D4946]">
                <p>{success}</p>
                <Link href="/login" className="inline-block text-xs font-bold text-[#0D4946] underline">
                  Go to Sign In →
                </Link>
              </div>
            )}

            <PrimaryButton type="submit" disabled={loading || !supabase} className="w-full">
              {loading ? 'Creating Employer Account...' : 'Create Employer Account'}
            </PrimaryButton>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-[#526A68]">
          Looking for work instead?{' '}
          <Link href="/register/worker" className="font-bold text-[#E47B00] hover:underline">
            Worker Registration
          </Link>
        </p>
      </Card>
    </div>
  );
}
