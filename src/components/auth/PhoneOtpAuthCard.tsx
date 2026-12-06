'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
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
import { normalizeStrictIndianMobile } from '@/lib/utils/sanitize';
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

function mapSupabaseOtpError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('expired') || lower.includes('token has expired')) {
    return 'This OTP has expired or was already used. Tap Resend OTP to receive a fresh 6-digit code.';
  }
  if (lower.includes('invalid') && lower.includes('otp')) {
    return 'Incorrect 6-digit OTP entered. Please check your SMS inbox and re-enter carefully.';
  }
  if (lower.includes('phone') && (lower.includes('disabled') || lower.includes('provider'))) {
    return 'Phone SMS authentication is not enabled yet in the connected Supabase project Dashboard (Authentication -> Providers -> Phone). Configure Twilio / an SMS provider to deliver live SMS.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many OTP requests right now. Please wait a minute before trying again.';
  }
  return message;
}

function formatMaskedPhone(e164: string): string {
  const ten = e164.replace(/^\+91/, '');
  if (ten.length === 10) {
    return `+91 ${ten.slice(0, 2)}••••${ten.slice(-4)}`;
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
  submitButtonLabel?: string;
}) {
  const router = useRouter();
  const supabase = getSupabaseBrowserClient();

  const [internalDigits, setInternalDigits] = useState('');
  const phoneDigits = controlledPhoneDigits ?? internalDigits;
  const setPhoneDigits = (val: string) => {
    const cleaned = val.replace(/\D/g, '').slice(0, 10);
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
  const [captchaReset, setCaptchaReset] = useState(0);
  const [captchaState, setCaptchaState] = useState<CaptchaVerificationState>({
    mode: 'signed_challenge',
    ready: false,
  });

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

    if (onBeforeSendOtp) {
      const preError = onBeforeSendOtp();
      if (preError) {
        setError(preError);
        return;
      }
    }

    const strictPhone = normalizeStrictIndianMobile(phoneDigits);
    if (!strictPhone) {
      setError('Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.');
      return;
    }

    if (!captchaState.ready) {
      setError('Please complete the human security verification check first.');
      return;
    }

    setSending(true);
    try {
      // 1. Server-side CAPTCHA check, Indian +91 check, and sliding-window rate limit
      const guardRes = await fetch('/api/auth/otp/guard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: strictPhone,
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
        normalizedPhone?: string;
        cooldownSeconds?: number;
        retryAfterSeconds?: number;
      };

      if (!guardRes.ok || !guardData.ok) {
        if (guardData.retryAfterSeconds) {
          setResendCooldown(Math.min(120, guardData.retryAfterSeconds));
        }
        setError(guardData.error ?? 'Unable to authorize OTP request.');
        setCaptchaReset((c) => c + 1);
        return;
      }

      const targetPhone = guardData.normalizedPhone ?? strictPhone;

      // 2. Dispatch real SMS OTP via Supabase Auth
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
          shouldCreateUser: true,
          ...(captchaState.captchaToken ? { captchaToken: captchaState.captchaToken } : {}),
          data: metadata,
        },
      });

      setCaptchaReset((c) => c + 1);

      if (otpErr) {
        setError(mapSupabaseOtpError(otpErr.message));
        return;
      }

      setNormalizedPhone(targetPhone);
      setOtpSent(true);
      setOtpCode('');
      setCaptchaState({ mode: captchaState.mode, ready: false });
      setResendCooldown(guardData.cooldownSeconds ?? 60);
      setOtpExpirySeconds(300);
      setInfoMessage(`6-digit OTP sent via SMS to ${formatMaskedPhone(targetPhone)}.`);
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

      if (nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//')) {
        router.push(nextPath);
      } else {
        router.push(completeData.redirectTo ?? '/worker');
      }
      router.refresh();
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

  return (
    <div className="space-y-4">
      {!otpSent ? (
        <form onSubmit={dispatchOtp} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-[#0F2928]">
              Indian Mobile Number (+91)
            </label>
            <div className="mt-1 flex overflow-hidden rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/50 focus-within:border-[#138985] focus-within:bg-white">
              <span className="inline-flex shrink-0 items-center gap-1.5 border-r border-[#E5DFD1] bg-[#FAF7F0] px-3 text-sm font-extrabold text-[#0D4946]">
                <span aria-hidden="true">🇮🇳</span> +91
              </span>
              <input
                required
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phoneDigits}
                onChange={(e) => setPhoneDigits(e.target.value)}
                placeholder="9876543210"
                aria-label="10-digit Indian mobile number"
                className="min-h-11 w-full bg-transparent px-3 text-base font-semibold tracking-wide text-[#0F2928] placeholder:font-normal placeholder:text-[#526A68] focus:outline-none"
              />
            </div>
            <p className="mt-1 text-[11px] text-[#526A68]">
              We will send a real 6-digit SMS OTP via Supabase Auth. No password needed.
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

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-[#D9383A]/30 bg-[#D9383A]/10 p-3 text-xs font-semibold text-[#D9383A]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <PrimaryButton
            type="submit"
            disabled={sending || !supabase || phoneDigits.length < 10}
            className="w-full"
          >
            {sending ? (
              <LogoLoader variant="inline" label="Sending 6-digit OTP..." />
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
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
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

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-[#D9383A]/30 bg-[#D9383A]/10 p-3 text-xs font-semibold text-[#D9383A]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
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
                disabled={sending}
                className="inline-flex items-center gap-1 font-bold text-[#0D4946] hover:text-[#138985] hover:underline"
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
