import 'server-only';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { checkRateLimit } from '@/lib/utils/rate-limit';
import { getCaptchaConfig } from '@/lib/env';

const EPHEMERAL_FALLBACK_KEY = randomBytes(32).toString('hex');

function getChallengeSecret(): string {
  const configured =
    process.env.CAPTCHA_CHALLENGE_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.VERCEL_DEPLOYMENT_ID?.trim();

  if (configured) {
    return createHmac('sha256', configured)
      .update('udyogamitra-captcha-hmac-v1')
      .digest('hex');
  }

  return EPHEMERAL_FALLBACK_KEY;
}

export interface CaptchaChallengePayload {
  mode: 'cloudflare_turnstile' | 'signed_challenge';
  siteKey: string | null;
  prompt: string | null;
  challengeToken: string | null;
}

export function issueSignedCaptchaChallenge(): CaptchaChallengePayload {
  const cfg = getCaptchaConfig();
  if (cfg.mode === 'cloudflare_turnstile' && cfg.siteKey) {
    return {
      mode: 'cloudflare_turnstile',
      siteKey: cfg.siteKey,
      prompt: null,
      challengeToken: null,
    };
  }

  const left = 2 + Math.floor(Math.random() * 8);
  const right = 1 + Math.floor(Math.random() * 9);
  const answer = String(left + right);
  const nonce = randomBytes(12).toString('hex');
  const expMs = Date.now() + 5 * 60 * 1000;
  const payload = `${nonce}.${expMs}.${answer}`;
  const sig = createHmac('sha256', getChallengeSecret()).update(payload).digest('hex');

  return {
    mode: 'signed_challenge',
    siteKey: null,
    prompt: `${left} + ${right}`,
    challengeToken: `${nonce}.${expMs}.${sig}`,
  };
}

function getAllowedTurnstileHostnames(requestHost?: string): Set<string> {
  const configured = (process.env.TURNSTILE_HOSTNAMES ?? '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  if (configured.length > 0) {
    return new Set(configured);
  }
  const defaults = new Set<string>(['udyogamitra.vercel.app']);
  if (requestHost) {
    const cleanHost = requestHost.split(':')[0]?.trim().toLowerCase();
    if (cleanHost) defaults.add(cleanHost);
  }
  return defaults;
}

export async function verifyCaptchaSubmission(params: {
  captchaToken?: string;
  challengeToken?: string;
  challengeAnswer?: string;
  expectedAction: 'otp_login' | 'otp_register';
  clientIp: string;
  requestHost?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const cfg = getCaptchaConfig();

  if (cfg.mode === 'cloudflare_turnstile') {
    const secret =
      process.env.TURNSTILE_SECRET?.trim() || process.env.TURNSTILE_SECRET_KEY?.trim() || '';
    const token = params.captchaToken?.trim() ?? '';
    if (!secret || !token || token.length > 2048) {
      return { ok: false, error: 'Please complete the CAPTCHA security verification.' };
    }

    try {
      const formBody = new URLSearchParams({
        secret,
        response: token,
        ...(params.clientIp && params.clientIp !== 'unknown' ? { remoteip: params.clientIp } : {}),
      });
      const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formBody,
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) {
        return { ok: false, error: 'CAPTCHA verification service unavailable. Please retry.' };
      }

      const result = (await res.json()) as {
        success?: boolean;
        action?: string;
        hostname?: string;
      };
      const allowedHostnames = getAllowedTurnstileHostnames(params.requestHost);
      const hostnameOk =
        !result.hostname || allowedHostnames.has(result.hostname.trim().toLowerCase());
      const actionOk = !result.action || result.action === params.expectedAction;

      if (!result.success || !actionOk || !hostnameOk) {
        return { ok: false, error: 'CAPTCHA verification failed. Please complete it again.' };
      }

      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to verify CAPTCHA right now. Please try again.' };
    }
  }

  // Signed human-verification challenge fallback when Turnstile keys are not configured
  const rawToken = params.challengeToken?.trim() ?? '';
  const rawAnswer = params.challengeAnswer?.trim() ?? '';
  const parts = rawToken.split('.');
  if (parts.length !== 3 || !/^[0-9]{1,3}$/.test(rawAnswer)) {
    return { ok: false, error: 'Please answer the security verification check below.' };
  }

  const [nonce, expStr, providedSig] = parts;
  const expMs = Number(expStr);
  if (!nonce || !Number.isFinite(expMs) || Date.now() > expMs) {
    return { ok: false, error: 'Security check expired. Please refresh and try again.' };
  }

  const expectedPayload = `${nonce}.${expStr}.${rawAnswer}`;
  const expectedSig = createHmac('sha256', getChallengeSecret())
    .update(expectedPayload)
    .digest('hex');

  const sigBuf = Buffer.from(providedSig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return { ok: false, error: 'Incorrect security verification answer. Please try again.' };
  }

  // Single-use nonce check prevents token replay across OTP sends
  const nonceGuard = await checkRateLimit({
    key: `captcha-nonce:${nonce}`,
    limit: 1,
    windowSeconds: 300,
  });
  if (!nonceGuard.allowed) {
    return { ok: false, error: 'Security check already used. Refreshing new check.' };
  }

  return { ok: true };
}
