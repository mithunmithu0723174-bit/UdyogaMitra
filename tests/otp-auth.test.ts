import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  normalizePhoneForCountry,
  normalizeStrictIndianMobile,
} from '@/lib/utils/sanitize';
import {
  issueSignedCaptchaChallenge,
  verifyCaptchaSubmission,
} from '@/lib/security/captcha';
import {
  GET as otpGuardGet,
  POST as otpGuardPost,
} from '@/app/api/auth/otp/guard/route';
import { GET as otpStatusGet } from '@/app/api/auth/otp/status/route';
import { POST as otpCompletePost } from '@/app/api/auth/otp/complete/route';
import { POST as logoutPost } from '@/app/api/auth/logout/route';
import { PhoneOtpAuthCard } from '@/components/auth/PhoneOtpAuthCard';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}));

describe('Indian +91 Mobile OTP Auth, CAPTCHA & Rate Limiting', () => {
  it('strictly validates and normalizes Indian +91 mobile numbers', () => {
    expect(normalizeStrictIndianMobile('9876543210')).toBe('+919876543210');
    expect(normalizeStrictIndianMobile('+91 98765 43210')).toBe('+919876543210');
    expect(normalizeStrictIndianMobile('09876543210')).toBe('+919876543210');

    expect(normalizeStrictIndianMobile('5876543210')).toBeNull();
    expect(normalizeStrictIndianMobile('+14155551234')).toBeNull();
    expect(normalizeStrictIndianMobile('98765')).toBeNull();

    // Multi-country normalization
    expect(normalizePhoneForCountry('9876543210', 'IN').e164).toBe('+919876543210');
    expect(normalizePhoneForCountry('501234567', 'AE').e164).toBe('+971501234567');
    expect(normalizePhoneForCountry('81234567', 'SG').e164).toBe('+6581234567');
    expect(normalizePhoneForCountry('4155551234', 'US').e164).toBe('+14155551234');
    expect(normalizePhoneForCountry('12345', 'AE').e164).toBeNull();
  });

  it('verifies signed CAPTCHA challenges once and rejects wrong answers or replays', async () => {
    const challenge = issueSignedCaptchaChallenge();
    if (challenge.mode === 'signed_challenge') {
      expect(challenge.prompt).toBeTruthy();
      expect(challenge.challengeToken).toBeTruthy();

      const [a, b] = challenge.prompt!.split('+').map((v) => Number(v.trim()));
      const answer = String(a + b);

      const wrong = await verifyCaptchaSubmission({
        challengeToken: challenge.challengeToken!,
        challengeAnswer: '999',
        expectedAction: 'otp_login',
        clientIp: '203.0.113.10',
      });
      expect(wrong.ok).toBe(false);

      const valid = await verifyCaptchaSubmission({
        challengeToken: challenge.challengeToken!,
        challengeAnswer: answer,
        expectedAction: 'otp_login',
        clientIp: '203.0.113.10',
      });
      expect(valid.ok).toBe(true);

      const replay = await verifyCaptchaSubmission({
        challengeToken: challenge.challengeToken!,
        challengeAnswer: answer,
        expectedAction: 'otp_login',
        clientIp: '203.0.113.10',
      });
      expect(replay.ok).toBe(false);
    }
  });

  it('enforces validation, CAPTCHA, and resend cooldown on /api/auth/otp/guard', async () => {
    const getRes = await otpGuardGet();
    expect(getRes.status).toBe(200);
    const challenge = (await getRes.json()) as {
      mode: string;
      prompt: string | null;
      challengeToken: string | null;
    };

    // Invalid non-Indian format rejected with 400
    const badPhoneRes = await otpGuardPost(
      new Request('http://localhost:3000/api/auth/otp/guard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '+14155551234', intent: 'login' }),
      })
    );
    expect([400, 503]).toContain(badPhoneRes.status);

    if (challenge.mode === 'signed_challenge' && challenge.prompt && challenge.challengeToken) {
      const [a, b] = challenge.prompt.split('+').map((v) => Number(v.trim()));
      const answer = String(a + b);
      const uniquePhone = `98${String(Date.now()).slice(-8)}`;

      // Wrong CAPTCHA fails closed with 403
      const badCaptchaRes = await otpGuardPost(
        new Request('http://localhost:3000/api/auth/otp/guard', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-vercel-forwarded-for': '203.0.113.44',
          },
          body: JSON.stringify({
            phone: uniquePhone,
            intent: 'login',
            action: 'otp_login',
            challengeToken: challenge.challengeToken,
            challengeAnswer: '999',
          }),
        })
      );
      if (badCaptchaRes.status !== 503) {
        expect(badCaptchaRes.status).toBe(403);
      }

      // Solved CAPTCHA authorizes OTP dispatch
      const okRes = await otpGuardPost(
        new Request('http://localhost:3000/api/auth/otp/guard', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-vercel-forwarded-for': '203.0.113.44',
          },
          body: JSON.stringify({
            phone: uniquePhone,
            intent: 'login',
            action: 'otp_login',
            challengeToken: challenge.challengeToken,
            challengeAnswer: answer,
          }),
        })
      );

      if (okRes.status !== 503) {
        expect(okRes.status).toBe(200);
        const okJson = (await okRes.json()) as {
          ok: boolean;
          normalizedPhone: string;
          cooldownSeconds: number;
        };
        expect(okJson.ok).toBe(true);
        expect(okJson.normalizedPhone).toBe(`+91${uniquePhone}`);
        expect(okJson.cooldownSeconds).toBe(60);

        // Fresh challenge immediately triggers 429 cooldown for same mobile number
        const freshRes = await otpGuardGet();
        const freshChallenge = (await freshRes.json()) as {
          prompt: string;
          challengeToken: string;
        };
        const [c, d] = freshChallenge.prompt.split('+').map((v) => Number(v.trim()));

        const cooldownRes = await otpGuardPost(
          new Request('http://localhost:3000/api/auth/otp/guard', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-vercel-forwarded-for': '203.0.113.44',
            },
            body: JSON.stringify({
              phone: uniquePhone,
              intent: 'login',
              action: 'otp_login',
              challengeToken: freshChallenge.challengeToken,
              challengeAnswer: String(c + d),
            }),
          })
        );
        expect(cooldownRes.status).toBe(429);
      }
    }
  });

  it('rejects unauthenticated requests on /api/auth/otp/complete and supports /api/auth/logout', async () => {
    const completeRes = await otpCompletePost(
      new Request('http://localhost:3000/api/auth/otp/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intent: 'login' }),
      })
    );
    expect([401, 503]).toContain(completeRes.status);

    const logoutRes = await logoutPost();
    expect(logoutRes.status).toBe(200);
    const logoutData = (await logoutRes.json()) as { ok: boolean };
    expect(logoutData.ok).toBe(true);
  });

  it('renders PhoneOtpAuthCard with +91 country prefix, CAPTCHA, and OTP CTA', () => {
    const html = renderToStaticMarkup(
      React.createElement(PhoneOtpAuthCard, { mode: 'login' })
    );
    expect(html).toContain('+91');
    expect(html).toContain('+971');
    expect(html).toContain('+65');
    expect(html).toContain('+1');
    expect(html).toContain('Indian Mobile Number (+91)');
    expect(html).toContain('Send 6-Digit OTP');
    expect(html).toContain('Security Verification');
  });

  it('probes live Supabase Phone Auth readiness via GET /api/auth/otp/status cleanly', async () => {
    const res = await otpStatusGet();
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      supabaseConfigured: boolean;
      phoneProviderEnabled: boolean;
      smsProvider: string | null;
      checkedAt: string;
    };
    expect(typeof body.supabaseConfigured).toBe('boolean');
    expect(typeof body.phoneProviderEnabled).toBe('boolean');
    expect(typeof body.checkedAt).toBe('string');
  });
});
