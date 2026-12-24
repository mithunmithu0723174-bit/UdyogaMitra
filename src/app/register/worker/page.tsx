'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff, HardHat, Info, KeyRound, Smartphone } from 'lucide-react';
import { AccentButton, Card, SetupRequiredBanner } from '@/components/ui/Primitives';
import { PhoneOtpAuthCard } from '@/components/auth/PhoneOtpAuthCard';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { navigateHard } from '@/lib/utils/navigation';

export default function WorkerRegisterPage() {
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
        navigateHard('/worker', '/worker');
        return;
      }

      setSuccess(
        data.requiresEmailConfirmation
          ? 'Account created! Open the confirmation link sent to your email inbox — it will verify your email and sign you in automatically.'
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

            <PhoneOtpAuthCard
              mode="register"
              lockedRole="worker"
              controlledPhoneDigits={form.mobileNumber}
              onPhoneDigitsChange={(digits) => setForm({ ...form, mobileNumber: digits })}
              onBeforeSendOtp={() =>
                form.fullName.trim().length < 2
                  ? 'Please enter your Full Name (at least 2 characters) first.'
                  : null
              }
              onSwitchToPassword={() => {
                setRegMethod('password');
                setError(null);
              }}
              registrationPayload={{
                role: 'worker',
                fullName: form.fullName.trim(),
                preferredLanguage: language,
                state: form.state.trim(),
                district: form.district.trim(),
                cityOrVillage: form.cityOrVillage.trim(),
                expectedDailyWage: form.expectedDailyWage
                  ? Number(form.expectedDailyWage)
                  : null,
              }}
              submitButtonLabel="Send 6-Digit OTP & Register"
            />
          </div>
        ) : (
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
                <label className="block text-sm font-bold text-[#0F2928]">Email *</label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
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

            <AccentButton type="submit" disabled={loading || !supabase} className="w-full">
              {loading ? 'Creating Worker Account...' : 'Create Worker Account'}
            </AccentButton>
          </form>
        )}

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
