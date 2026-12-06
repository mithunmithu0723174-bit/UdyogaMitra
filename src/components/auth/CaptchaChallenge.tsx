'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { RefreshCw, ShieldCheck } from 'lucide-react';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          action: string;
          theme?: 'light' | 'dark' | 'auto';
          callback: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        }
      ) => string;
      reset: (widgetId: string) => void;
    };
  }
}

export interface CaptchaVerificationState {
  mode: 'cloudflare_turnstile' | 'signed_challenge';
  ready: boolean;
  captchaToken?: string;
  challengeToken?: string;
  challengeAnswer?: string;
}

export function CaptchaChallenge({
  action,
  resetTrigger,
  onStateChange,
}: {
  action: 'otp_login' | 'otp_register';
  resetTrigger: number;
  onStateChange: (state: CaptchaVerificationState) => void;
}) {
  const [mode, setMode] = useState<'cloudflare_turnstile' | 'signed_challenge'>(
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ? 'cloudflare_turnstile' : 'signed_challenge'
  );
  const [siteKey, setSiteKey] = useState<string | null>(
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || null
  );
  const [prompt, setPrompt] = useState<string | null>(null);
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);

  const turnstileRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);

  const loadChallenge = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp/guard', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as {
        mode: 'cloudflare_turnstile' | 'signed_challenge';
        siteKey: string | null;
        prompt: string | null;
        challengeToken: string | null;
      };
      setMode(data.mode);
      setSiteKey(data.siteKey);
      setPrompt(data.prompt);
      setChallengeToken(data.challengeToken);
      setAnswer('');
      onStateChange({
        mode: data.mode,
        ready: false,
        challengeToken: data.challengeToken ?? undefined,
        challengeAnswer: '',
        captchaToken: undefined,
      });
    } finally {
      setLoading(false);
    }
  }, [onStateChange]);

  useEffect(() => {
    if (mode === 'cloudflare_turnstile' && widgetIdRef.current && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current);
      onStateChange({ mode: 'cloudflare_turnstile', ready: false, captchaToken: undefined });
      return;
    }
    void loadChallenge();
  }, [resetTrigger, loadChallenge, mode, onStateChange]);

  const renderTurnstileWidget = useCallback(() => {
    if (!siteKey || !turnstileRef.current || !window.turnstile || widgetIdRef.current) return;
    widgetIdRef.current = window.turnstile.render(turnstileRef.current, {
      sitekey: siteKey,
      action,
      theme: 'light',
      callback: (token: string) => {
        onStateChange({ mode: 'cloudflare_turnstile', ready: true, captchaToken: token });
      },
      'expired-callback': () => {
        onStateChange({ mode: 'cloudflare_turnstile', ready: false, captchaToken: undefined });
      },
      'error-callback': () => {
        onStateChange({ mode: 'cloudflare_turnstile', ready: false, captchaToken: undefined });
      },
    });
  }, [action, onStateChange, siteKey]);

  useEffect(() => {
    if (mode === 'cloudflare_turnstile' && window.turnstile) {
      renderTurnstileWidget();
    }
  }, [mode, renderTurnstileWidget]);

  if (mode === 'cloudflare_turnstile' && siteKey) {
    return (
      <div className="rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/70 p-3">
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          strategy="afterInteractive"
          onReady={renderTurnstileWidget}
        />
        <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#0D4946]">
          <ShieldCheck className="h-4 w-4 text-[#138985]" />
          <span>Human Security Check</span>
        </div>
        <div ref={turnstileRef} className="min-h-[65px]" />
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-bold text-[#0D4946]">
          <ShieldCheck className="h-4 w-4 text-[#138985]" />
          Security Verification (Anti-Spam)
        </span>
        <button
          type="button"
          onClick={() => void loadChallenge()}
          disabled={loading}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E5DFD1] bg-white px-2 py-1 text-[11px] font-semibold text-[#526A68] transition hover:border-[#138985] hover:text-[#0D4946]"
          title="Refresh security question"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
          New Check
        </button>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
        <span className="rounded-lg border border-[#E5DFD1] bg-white px-3 py-2 font-mono text-sm font-extrabold text-[#0D4946]">
          {prompt ? `${prompt} = ?` : 'Loading check...'}
        </span>
        <input
          type="text"
          inputMode="numeric"
          maxLength={3}
          value={answer}
          onChange={(e) => {
            const digitsOnly = e.target.value.replace(/\D/g, '');
            setAnswer(digitsOnly);
            onStateChange({
              mode: 'signed_challenge',
              ready: digitsOnly.length > 0 && Boolean(challengeToken),
              challengeToken: challengeToken ?? undefined,
              challengeAnswer: digitsOnly,
            });
          }}
          placeholder="Answer"
          aria-label="Security verification answer"
          className="min-h-10 w-24 rounded-xl border border-[#E5DFD1] bg-white px-3 text-center text-sm font-bold text-[#0F2928] focus:border-[#138985] focus:outline-none"
        />
      </div>
    </div>
  );
}
