'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { PrimaryButton } from '@/components/ui/Primitives';
import { LogoLoader } from '@/components/ui/LogoLoader';
import {
  CaptchaChallenge,
  type CaptchaVerificationState,
} from '@/components/auth/CaptchaChallenge';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { navigateHard } from '@/lib/utils/navigation';
import {
  getOtpCountryOption,
  normalizePhoneForCountry,
  OTP_COUNTRY_OPTIONS,
  type OtpCountryIso,
} from '@/lib/utils/sanitize';
import type { SupportedLanguage, UserRole } from '@/types/domain';

export interface OtpRegistrationPayload {
  role: 'worker' | 'employer';
  fullName?: string;
  preferredLanguage?: SupportedLanguage;
  state?: string;
  district?: string;
  cityOrVillage?: string;
  expectedDailyWage?: number | null;
  businessName?: string;
  ownerName?: string;
  businessCategory?: string;
  businessLocation?: string;
  businessAddress?: string;
}

interface PhoneAuthStatusState {
  checked: boolean;
  checking: boolean;
  supabaseConfigured: boolean;
  phoneProviderEnabled: boolean;
  smsProvider: string | null;
  probeError?: string | null;
}

export function mapSupabaseOtpError(message: string): string {
  const lower = message.toLowerCase();
  if (
    lower.includes('572002') ||
    lower.includes('no twilio trial phone number') ||
    lower.includes('verified recipient') ||
    lower.includes('21608')
  ) {
    return 'Twilio Trial restriction (Error 572002): Your Twilio Trial account only delivers SMS to verified recipient numbers unless you upgrade Twilio / buy a dedicated number, or switch Supabase Phone Provider to Twilio Verify (VA... Service SID). Verify this number in Twilio Console → Verified Caller IDs, or sign in with Email & Password.';
  }
  if (
    lower.includes('572006') ||
    lower.includes('invalid template name') ||
    lower.includes('predefined sms templates')
  ) {
    return 'Twilio Trial restriction (Error 572006): Trial accounts only permit Twilio predefined OTP/Verify templates instead of custom SMS body text. Use Twilio Verify or select a predefined template under Twilio & Supabase Dashboard → Authentication → Providers → Phone.';
  }
  if (lower.includes('30007') || lower.includes('30008') || lower.includes('dlt')) {
    return 'India carrier / DLT SMS delivery filter triggered (Error 30007). Ensure your Twilio/MSG91 account has TRAI DLT Entity & Template ID approved for +91 SMS, or switch Supabase to Twilio Verify.';
  }
  if (lower.includes('signups not allowed for otp') || lower.includes('otp_disabled')) {
    return 'OTP signup is disabled in Supabase Auth settings for new mobile numbers. Register with Email & Password first or enable "Allow new users to sign up" in Supabase Dashboard → Authentication → Providers → Phone.';
  }
  if (
    lower.includes('phone') &&
    (lower.includes('disabled') || lower.includes('provider') || lower.includes('unsupported'))
  ) {
    return 'Phone SMS authentication is not enabled yet in the connected Supabase project Dashboard (Authentication → Providers → Phone).';
  }
  if (lower.includes('twilio') || lower.includes('sms') || lower.includes('unverified')) {
    return `SMS provider error reported by Supabase Auth: ${message}`;
  }
  if (lower.includes('expired') || lower.includes('token has expired')) {
    return 'This OTP has expired or was already used. Tap Resend OTP to receive a fresh 6-digit code.';
  }
  if (lower.includes('invalid') && (lower.includes('otp') || lower.includes('token'))) {
    return 'Incorrect 6-digit OTP entered. Please check your SMS inbox and re-enter carefully.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many OTP requests right now. Please wait a minute before trying again.';
  }
  return message;
}

function formatMaskedPhone(e164: string, dialCode: string): string {
  const local = e164.startsWith(dialCode) ? e164.slice(dialCode.length) : e164;
  if (local.length >= 6) {
    return `${dialCode} ${local.slice(0, 2)}••••${local.slice(-4)}`;
  }
  return e164;
}

export function PhoneOtpAuthCard({
  mode,
  nextPath,
  defaultRole = 'worker',
  lockedRole,
  registrationPayload,
  controlledPhoneDigits,
  onPhoneDigitsChange,
  onBeforeSendOtp,
  onSwitchToPassword,
  submitButtonLabel,
}: {
  mode: 'login' | 'register';
  nextPath?: string | null;
  defaultRole?: 'worker' | 'employer';
  lockedRole?: 'worker' | 'employer';
  registrationPayload?: OtpRegistrationPayload;
  controlledPhoneDigits?: string;
  onPhoneDigitsChange?: (digits: string) => void;
  onBeforeSendOtp?: () => string | null;
  onSwitchToPassword?: () => void;
  submitButtonLabel?: string;
}) {
  const supabase = getSupabaseBrowserClient();

  const [countryIso, setCountryIso] = useState<OtpCountryIso>('IN');
  const selectedCountry = getOtpCountryOption(countryIso);

  const [internalDigits, setInternalDigits] = useState('');
  const phoneDigits = (controlledPhoneDigits ?? internalDigits).slice(0, selectedCountry.maxDigits);

  const setPhoneDigits = (val: string) => {
    const cleaned = val.replace(/\D/g, '').slice(0, selectedCountry.maxDigits);
    if (onPhoneDigitsChange) onPhoneDigitsChange(cleaned);
    else setInternalDigits(cleaned);
  };

  const [selectedNewRole, setSelectedNewRole] = useState<'worker' | 'employer'>(
    lockedRole ?? defaultRole
  );
  const [otpSent, setOtpSent] = useState(false);
  const [normalizedPhone, setNormalizedPhone] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpExpirySeconds, setOtpExpirySeconds] = useState(0);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);
  const [captchaState, setCaptchaState] = useState<CaptchaVerificationState>({
    mode: 'signed_challenge',
    ready: false,
  });

  const [authStatus, setAuthStatus] = useState<PhoneAuthStatusState>({
    checked: false,
    checking: false,
    supabaseConfigured: Boolean(supabase),
    phoneProviderEnabled: true,
    smsProvider: null,
    probeError: null,
  });

  const checkLivePhoneStatus = useCallback(async () => {
    setAuthStatus((prev) => ({ ...prev, checking: true }));
    try {
      const res = await fetch('/api/auth/otp/status', { cache: 'no-store' });
      if (!res.ok) {
        setAuthStatus((prev) => ({ ...prev, checked: true, checking: false }));
        return;
      }
      const data = (await res.json()) as {
        supabaseConfigured: boolean;
        phoneProviderEnabled: boolean;
        smsProvider: string | null;
        probeError?: string | null;
      };
      setAuthStatus({
        checked: true,
        checking: false,
        supabaseConfigured: data.supabaseConfigured,
        phoneProviderEnabled: data.phoneProviderEnabled,
        smsProvider: data.smsProvider,
        probeError: data.probeError ?? null,
      });
    } catch {
      setAuthStatus((prev) => ({
        ...prev,
        checked: true,
        checking: false,
      }));
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/otp/status', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            supabaseConfigured: boolean;
            phoneProviderEnabled: boolean;
            smsProvider: string | null;
            probeError?: string | null;
          } | null
        ) => {
          if (!active || !data) return;
          setAuthStatus({
            checked: true,
            checking: false,
            supabaseConfigured: data.supabaseConfigured,
            phoneProviderEnabled: data.phoneProviderEnabled,
            smsProvider: data.smsProvider,
            probeError: data.probeError ?? null,
          });
        }
      )
      .catch(() => {
        if (active) {
          setAuthStatus((prev) => ({ ...prev, checked: true, checking: false }));
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCaptchaStateChange = useCallback((next: CaptchaVerificationState) => {
    setCaptchaState(next);
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (!otpSent || otpExpirySeconds <= 0) return;
    const timer = setInterval(() => {
      setOtpExpirySeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpSent, otpExpirySeconds]);

  const activeRole = lockedRole ?? registrationPayload?.role ?? selectedNewRole;

  const dispatchOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!supabase || sending) return;

    setError(null);
    setInfoMessage(null);
    setSuccessMessage(null);

    if (onBeforeSendOtp) {
      const preError = onBeforeSendOtp();
      if (preError) {
        setError(preError);
        return;
      }
    }

    const phoneValidation = normalizePhoneForCountry(phoneDigits, countryIso);
    if (!phoneValidation.e164) {
      setError(phoneValidation.error ?? 'Enter a valid mobile number.');
      return;
    }

    if (!captchaState.ready) {
      setError('Please complete the human security verification check first.');
      return;
    }

    setSending(true);
    try {
      // 1. Server-side CAPTCHA, phone format, live provider status, and sliding-window rate limits
      const guardRes = await fetch('/api/auth/otp/guard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: phoneValidation.e164,
          countryCode: countryIso,
          intent: mode,
          action: mode === 'register' ? 'otp_register' : 'otp_login',
          captchaToken: captchaState.captchaToken,
          challengeToken: captchaState.challengeToken,
          challengeAnswer: captchaState.challengeAnswer,
        }),
      });
      const guardData = (await guardRes.json()) as {
        ok?: boolean;
        error?: string;
        code?: string;
        normalizedPhone?: string;
        cooldownSeconds?: number;
        retryAfterSeconds?: number;
        phoneAuthStatus?: {
          supabaseConfigured: boolean;
          phoneProviderEnabled: boolean;
          smsProvider: string | null;
        };
      };

      if (!guardRes.ok || !guardData.ok) {
        if (guardData.code === 'PHONE_PROVIDER_DISABLED' && guardData.phoneAuthStatus) {
          setAuthStatus({
            checked: true,
            checking: false,
            supabaseConfigured: guardData.phoneAuthStatus.supabaseConfigured,
            phoneProviderEnabled: false,
            smsProvider: guardData.phoneAuthStatus.smsProvider,
            probeError: null,
          });
        }
        if (guardData.retryAfterSeconds) {
          setResendCooldown(Math.min(120, guardData.retryAfterSeconds));
        }
        setError(guardData.error ?? 'Unable to authorize OTP request.');
        setCaptchaReset((c) => c + 1);
        return;
      }

      const targetPhone = guardData.normalizedPhone ?? phoneValidation.e164;

      // 2. Dispatch genuine SMS OTP via Supabase Auth
      const metadata: Record<string, unknown> = {
        role: activeRole,
        mobile_number: targetPhone,
        ...(registrationPayload?.fullName ? { full_name: registrationPayload.fullName } : {}),
        ...(registrationPayload?.preferredLanguage
          ? { preferred_language: registrationPayload.preferredLanguage }
          : {}),
        ...(registrationPayload?.state ? { state: registrationPayload.state } : {}),
        ...(registrationPayload?.district ? { district: registrationPayload.district } : {}),
        ...(registrationPayload?.cityOrVillage
          ? { city_or_village: registrationPayload.cityOrVillage }
          : {}),
        ...(registrationPayload?.expectedDailyWage != null
          ? { expected_daily_wage: String(registrationPayload.expectedDailyWage) }
          : {}),
        ...(registrationPayload?.businessName
          ? { business_name: registrationPayload.businessName }
          : {}),
        ...(registrationPayload?.ownerName
          ? { owner_name: registrationPayload.ownerName }
          : {}),
        ...(registrationPayload?.businessCategory
          ? { business_category: registrationPayload.businessCategory }
          : {}),
        ...(registrationPayload?.businessLocation
          ? { business_location: registrationPayload.businessLocation }
          : {}),
        ...(registrationPayload?.businessAddress
          ? { business_address: registrationPayload.businessAddress }
          : {}),
      };

      const { error: otpErr } = await supabase.auth.signInWithOtp({
        phone: targetPhone,
        options: {
          channel: 'sms',
          shouldCreateUser: true,
          ...(captchaState.captchaToken ? { captchaToken: captchaState.captchaToken } : {}),
          data: metadata,
        },
      });

      setCaptchaReset((c) => c + 1);

      if (otpErr) {
        const mapped = mapSupabaseOtpError(otpErr.message);
        if (
          otpErr.message.toLowerCase().includes('disabled') ||
          otpErr.message.toLowerCase().includes('provider')
        ) {
          void checkLivePhoneStatus();
        }
        setError(mapped);
        return;
      }

      setNormalizedPhone(targetPhone);
      setOtpSent(true);
      setOtpCode('');
      setCaptchaState({ mode: captchaState.mode, ready: false });
      setResendCooldown(guardData.cooldownSeconds ?? 60);
      setOtpExpirySeconds(300);
      setInfoMessage(
        `6-digit OTP sent via SMS to ${formatMaskedPhone(targetPhone, selectedCountry.dialCode)}.`
      );
    } catch {
      setError('Network error while sending OTP. Please check your connection and retry.');
      setCaptchaReset((c) => c + 1);
    } finally {
      setSending(false);
    }
  };

  const verifyOtpCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || verifying || !normalizedPhone) return;

    setError(null);
    setSuccessMessage(null);
    const cleanOtp = otpCode.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      setError('Enter all 6 digits from your SMS verification message.');
      return;
    }

    if (otpExpirySeconds === 0 && otpSent) {
      setError('This OTP has likely expired. Please tap Resend OTP for a fresh code.');
      return;
    }

    setVerifying(true);
    try {
      const { data, error: verifyErr } = await supabase.auth.verifyOtp({
        phone: normalizedPhone,
        token: cleanOtp,
        type: 'sms',
      });

      if (verifyErr || !data.user) {
        setError(mapSupabaseOtpError(verifyErr?.message ?? 'OTP verification failed.'));
        return;
      }

      // 3. Create or retrieve existing role profile securely using authenticated user ID
      const completeRes = await fetch('/api/auth/otp/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intent: mode,
          role: activeRole,
          ...(registrationPayload ?? {}),
        }),
      });
      const completeData = (await completeRes.json()) as {
        ok?: boolean;
        error?: string;
        role?: UserRole;
        redirectTo?: string;
      };

      if (!completeRes.ok || !completeData.ok) {
        setError(
          completeData.error ?? 'OTP verified, but profile initialization failed. Try again.'
        );
        return;
      }

      setSuccessMessage(
        mode === 'register'
          ? 'Mobile number verified & account ready! Opening your dashboard...'
          : 'Mobile OTP verified! Signing you in...'
      );

      navigateHard(
        nextPath ?? completeData.redirectTo ?? '/worker',
        completeData.redirectTo ?? '/worker'
      );
    } catch {
      setError('Network error while verifying OTP. Please retry.');
    } finally {
      setVerifying(false);
    }
  };

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${mins}:${String(rem).padStart(2, '0')}`;
  };

  const phoneFieldLabel =
    countryIso === 'IN'
      ? 'Indian Mobile Number (+91)'
      : `${selectedCountry.label} Mobile Number (${selectedCountry.dialCode})`;

  const providerDisabled =
    authStatus.checked && authStatus.supabaseConfigured && !authStatus.phoneProviderEnabled;

  const renderErrorBanner = () => {
    if (!error) return null;
    const isTwilioSetupError =
      error.includes('572002') ||
      error.includes('572006') ||
      error.includes('30007') ||
      error.includes('21608') ||
      error.toLowerCase().includes('sms provider error');
    const showPasswordFallback = Boolean(
      onSwitchToPassword &&
        (isTwilioSetupError ||
          error.toLowerCase().includes('sms') ||
          error.toLowerCase().includes('twilio') ||
          error.toLowerCase().includes('otp signup') ||
          error.toLowerCase().includes('provider') ||
          error.toLowerCase().includes('rate limit'))
    );
    return (
      <div className="space-y-2.5 rounded-xl border border-[#D9383A]/30 bg-[#D9383A]/10 p-3.5 text-xs font-semibold text-[#D9383A]">
        <div className="flex items-start gap-2">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
        {isTwilioSetupError && (
          <p className="rounded-lg bg-white/85 px-2.5 py-2 text-[11px] font-medium leading-relaxed text-[#0F2928]">
            <strong>Fix SMS permanently:</strong> In Twilio Console, add this destination number under{' '}
            <strong>Verified Caller IDs</strong> (for Trial) or create a{' '}
            <strong>Verify Service</strong> (SID starting with{' '}
            <code className="font-mono font-bold">VA...</code>) and set Supabase Dashboard →
            Authentication → Providers → Phone to <strong>Twilio Verify</strong>.
          </p>
        )}
        {showPasswordFallback && onSwitchToPassword && (
          <button
            type="button"
            onClick={onSwitchToPassword}
            className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#0D4946] px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#093533]"
          >
            <KeyRound className="h-3.5 w-3.5" />
            Continue with Email &amp; Password Instead
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Live Supabase Phone Auth Verification Banner (disappears automatically once enabled) */}
      {providerDisabled && (
        <div
          role="status"
          className="space-y-3 rounded-2xl border border-[#E47B00]/40 bg-[#FFF5E8] p-4 text-xs text-[#173C3A]"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E47B00]" />
              <div>
                <p className="font-bold text-[#B85F00]">
                  Phone SMS Provider Not Enabled Yet in Supabase Dashboard
                </p>
                <p className="mt-1 leading-relaxed text-[#526A68]">
                  {authStatus.probeError ? (
                    <>Could not verify live Supabase Phone Auth settings ({authStatus.probeError}). Retry below or use Email &amp; Password.</>
                  ) : (
                    <>
                      Live check on your connected Supabase Auth settings detected{' '}
                      <code className="rounded bg-white px-1 py-0.5 font-mono text-[11px] font-bold text-[#0D4946]">
                        external.phone = false
                      </code>{' '}
                      (SMS backend:{' '}
                      <code className="rounded bg-white px-1 py-0.5 font-mono text-[11px] font-bold text-[#0D4946]">
                        {authStatus.smsProvider ?? 'not configured'}
                      </code>
                      ).
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>

          <ol className="list-decimal space-y-1 pl-5 text-[11px] leading-relaxed text-[#173C3A]">
            <li>
              Open <strong>Supabase Dashboard → Authentication → Providers → Phone</strong> and toggle{' '}
              <strong>Enable Phone provider</strong> ON.
            </li>
            <li>
              Enter your live <strong>Twilio</strong> (or MSG91) Account SID, Auth Token, and Messaging / Verify Service SID.
            </li>
            <li>
              For Indian <code className="font-mono font-bold">+91</code> numbers, ensure TRAI DLT Entity ID, Sender Header, and approved OTP template are configured on your SMS account.
            </li>
          </ol>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => void checkLivePhoneStatus()}
              disabled={authStatus.checking}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-[#0D4946]/25 bg-white px-3 text-[11px] font-bold text-[#0D4946] transition hover:border-[#138985] disabled:opacity-60"
            >
              <RefreshCw className={`h-3 w-3 ${authStatus.checking ? 'animate-spin' : ''}`} />
              Re-check Supabase Status
            </button>
            <Link
              href="/setup"
              className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-[#0D4946] px-3 text-[11px] font-bold text-white transition hover:bg-[#093533]"
            >
              Setup Diagnostics <ExternalLink className="h-3 w-3" />
            </Link>
            {onSwitchToPassword && (
              <button
                type="button"
                onClick={onSwitchToPassword}
                className="inline-flex min-h-8 items-center rounded-lg border border-[#E47B00]/40 bg-white px-3 text-[11px] font-bold text-[#B85F00] transition hover:bg-[#FAF7F0]"
              >
                Use Email &amp; Password Now
              </button>
            )}
          </div>
        </div>
      )}

      {authStatus.checked && authStatus.phoneProviderEnabled && !otpSent && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#138985]/30 bg-[#EEF8F7] px-3 py-2 text-[11px] font-semibold text-[#0D4946]">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#138985]" />
            {authStatus.smsProvider === 'twilio'
              ? 'Supabase Phone Auth enabled (Twilio SMS — use Twilio Verify if on Trial)'
              : `Supabase Phone Auth enabled (${authStatus.smsProvider ?? 'SMS provider'} ready)`}
          </span>
        </div>
      )}

      {!otpSent ? (
        <form onSubmit={dispatchOtp} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-[#0F2928]">
              {phoneFieldLabel}
            </label>
            <div className="mt-1 flex overflow-hidden rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 focus-within:border-[#138985] focus-within:bg-white">
              <select
                aria-label="Country code"
                value={countryIso}
                onChange={(e) => {
                  const nextIso = e.target.value as OtpCountryIso;
                  setCountryIso(nextIso);
                  const nextCountry = getOtpCountryOption(nextIso);
                  if (phoneDigits.length > nextCountry.maxDigits) {
                    setPhoneDigits(phoneDigits.slice(0, nextCountry.maxDigits));
                  }
                  setError(null);
                }}
                className="shrink-0 border-r border-[#E5DFD1] bg-[#FAF7F0] px-2.5 text-xs font-extrabold text-[#0D4946] focus:outline-none sm:px-3 sm:text-sm"
              >
                {OTP_COUNTRY_OPTIONS.map((opt) => (
                  <option key={opt.iso} value={opt.iso}>
                    {opt.flag} {opt.dialCode} ({opt.iso})
                  </option>
                ))}
              </select>
              <input
                required
                type="tel"
                inputMode="numeric"
                maxLength={selectedCountry.maxDigits}
                value={phoneDigits}
                onChange={(e) => {
                  setError(null);
                  setPhoneDigits(e.target.value);
                }}
                placeholder={selectedCountry.placeholder}
                aria-label={`${selectedCountry.label} mobile number`}
                className="min-h-11 w-full bg-transparent px-3 text-base font-semibold tracking-wide text-[#0F2928] placeholder:font-normal placeholder:text-[#526A68] focus:outline-none"
              />
            </div>
            <p className="mt-1 text-[11px] text-[#526A68]">
              Real 6-digit SMS OTP powered by Supabase Auth ({selectedCountry.dialCode}). Enter{' '}
              {selectedCountry.minDigits === selectedCountry.maxDigits
                ? `${selectedCountry.minDigits} digits`
                : `${selectedCountry.minDigits}–${selectedCountry.maxDigits} digits`}.
            </p>
          </div>

          {mode === 'login' && !lockedRole && (
            <div className="rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/60 p-3">
              <p className="text-[11px] font-bold text-[#0F2928]">
                First time on UdyogaMitra with this mobile? Select role (existing accounts keep
                their saved role automatically):
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'worker', label: 'Worker (Find Work)' },
                    { id: 'employer', label: 'Employer (Hire Staff)' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedNewRole(item.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                      selectedNewRole === item.id
                        ? 'border-[#0D4946] bg-[#0D4946] text-white'
                        : 'border-[#E5DFD1] bg-white text-[#526A68] hover:text-[#0D4946]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <CaptchaChallenge
            action={mode === 'register' ? 'otp_register' : 'otp_login'}
            resetTrigger={captchaReset}
            onStateChange={handleCaptchaStateChange}
          />

          {renderErrorBanner()}

          <PrimaryButton
            type="submit"
            disabled={
              sending ||
              !supabase ||
              providerDisabled ||
              phoneDigits.length < selectedCountry.minDigits
            }
            className="w-full"
          >
            {sending ? (
              <LogoLoader variant="inline" label="Sending 6-digit OTP..." />
            ) : providerDisabled ? (
              <>
                <Smartphone className="h-4 w-4" />
                Enable Phone Provider in Supabase First
              </>
            ) : (
              <>
                <Smartphone className="h-4 w-4" />
                {submitButtonLabel ?? 'Send 6-Digit OTP'}
              </>
            )}
          </PrimaryButton>
        </form>
      ) : (
        <form onSubmit={verifyOtpCode} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#138985]/30 bg-[#138985]/10 px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0D4946]">
              <CheckCircle2 className="h-4 w-4 text-[#138985]" />
              <span>{infoMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setOtpSent(false);
                setOtpCode('');
                setError(null);
                setSuccessMessage(null);
              }}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#E47B00] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Change Number
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-sm font-bold text-[#0F2928]">
                Enter 6-Digit SMS OTP
              </label>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#526A68]">
                <Clock className="h-3.5 w-3.5 text-[#E47B00]" />
                {otpExpirySeconds > 0
                  ? `Expires in ${formatTimer(otpExpirySeconds)}`
                  : 'OTP expired'}
              </span>
            </div>
            <input
              required
              autoFocus
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otpCode}
              onChange={(e) => {
                setError(null);
                setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6));
              }}
              placeholder="••••••"
              aria-label="6-digit OTP code"
              className="mt-1.5 min-h-14 w-full rounded-2xl border-2 border-[#E5DFD1] bg-[#FAF7F0] px-4 text-center font-mono text-2xl font-extrabold tracking-[0.55em] text-[#0D4946] placeholder:tracking-[0.4em] placeholder:text-[#526A68]/40 focus:border-[#138985] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Captcha refreshes cleanly after initial send so Resend stays protected */}
          {resendCooldown === 0 && (
            <CaptchaChallenge
              action={mode === 'register' ? 'otp_register' : 'otp_login'}
              resetTrigger={captchaReset}
              onStateChange={handleCaptchaStateChange}
            />
          )}

          {renderErrorBanner()}

          {successMessage && (
            <div className="flex items-start gap-2 rounded-xl border border-[#138985]/35 bg-[#EEF8F7] p-3 text-xs font-bold text-[#0D4946]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#138985]" />
              <span>{successMessage}</span>
            </div>
          )}

          <PrimaryButton
            type="submit"
            disabled={verifying || otpCode.length !== 6}
            className="w-full"
          >
            {verifying ? (
              <LogoLoader variant="inline" label="Verifying OTP & signing in..." />
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                {mode === 'register'
                  ? 'Verify OTP & Complete Registration'
                  : 'Verify OTP & Sign In'}
              </>
            )}
          </PrimaryButton>

          <div className="flex items-center justify-between pt-1 text-xs">
            <span className="text-[#526A68]">Didn&apos;t receive the SMS?</span>
            {resendCooldown > 0 ? (
              <span className="font-bold text-[#526A68]">
                Resend OTP in {resendCooldown}s
              </span>
            ) : (
              <button
                type="button"
                onClick={() => void dispatchOtp()}
                disabled={sending || providerDisabled}
                className="inline-flex items-center gap-1 font-bold text-[#0D4946] hover:text-[#138985] hover:underline disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${sending ? 'animate-spin' : ''}`} />
                Resend OTP
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
