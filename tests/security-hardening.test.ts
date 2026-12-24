import { describe, expect, it } from 'vitest';
import { verifyFileMagicBytes } from '@/lib/security/file-signature';
import {
  contactInquirySchema,
  jobUpdateSchema,
  loginSchema,
  shareTokenSchema,
  uuidParamSchema,
} from '@/lib/security/validation';
import { getClientIdentifier } from '@/lib/utils/rate-limit';
import { isAllowedOrigin, isNativeCapacitorOrigin } from '@/proxy';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { PATCH as jobPatch } from '@/app/api/jobs/[id]/route';

describe('Professional Security & Protection Hardening', () => {
  it('validates binary file signatures against spoofed MIME headers', () => {
    const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const jpegHeader = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00]);
    const pdfHeader = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e]);
    const spoofedHtml = new TextEncoder().encode('<script>alert(1)</script>');

    expect(verifyFileMagicBytes(pngHeader, 'image/png')).toBe(true);
    expect(verifyFileMagicBytes(jpegHeader, 'image/jpeg')).toBe(true);
    expect(verifyFileMagicBytes(pdfHeader, 'application/pdf')).toBe(true);
    expect(verifyFileMagicBytes(spoofedHtml, 'image/png')).toBe(false);
    expect(verifyFileMagicBytes(pngHeader, 'image/jpeg')).toBe(false);
  });

  it('enforces strict CORS origin allowlist blocking third-party vercel.app domains', () => {
    expect(isAllowedOrigin('https://udyogamitra.vercel.app', 'https://udyogamitra.vercel.app')).toBe(true);
    expect(
      isAllowedOrigin(
        'https://udyogamitra-git-main-atoms-571b.vercel.app',
        'https://udyogamitra.vercel.app'
      )
    ).toBe(true);
    expect(
      isAllowedOrigin('https://evil-phishing.vercel.app', 'https://udyogamitra.vercel.app')
    ).toBe(false);
    expect(isAllowedOrigin('https://attacker.com', 'https://udyogamitra.vercel.app')).toBe(false);
    expect(isNativeCapacitorOrigin('https://localhost')).toBe(true);
    expect(isNativeCapacitorOrigin('capacitor://localhost')).toBe(true);
    expect(isAllowedOrigin('https://localhost', 'https://udyogamitra.vercel.app')).toBe(true);
    expect(isAllowedOrigin('capacitor://localhost', 'https://udyogamitra.vercel.app')).toBe(true);
    expect(isNativeCapacitorOrigin('https://attacker.com')).toBe(false);
  });

  it('prioritizes trusted edge IP headers over spoofable x-forwarded-for', () => {
    const req = new Request('https://udyogamitra.vercel.app/api/health', {
      headers: {
        'x-vercel-forwarded-for': '203.0.113.55',
        'x-real-ip': '198.51.100.2',
        'x-forwarded-for': '1.1.1.1',
      },
    });
    expect(getClientIdentifier(req)).toBe('203.0.113.55');
  });

  it('validates UUID route parameters, share tokens, contact forms, and job updates', () => {
    expect(uuidParamSchema.safeParse('550e8400-e29b-41d4-a716-446655440000').success).toBe(true);
    expect(uuidParamSchema.safeParse('not-a-uuid').success).toBe(false);
    expect(shareTokenSchema.safeParse('abc123def456').success).toBe(true);
    expect(shareTokenSchema.safeParse('../etc/passwd').success).toBe(false);
    expect(loginSchema.safeParse({ identifier: '9876543210', password: 'secret-password' }).success).toBe(true);
    expect(
      jobUpdateSchema.safeParse({ dailyWageMin: 900, dailyWageMax: 700 }).success
    ).toBe(false);
    expect(
      contactInquirySchema.safeParse({
        name: 'Asha',
        phoneOrEmail: '9876543210',
        message: 'Valid support inquiry message.',
      }).success
    ).toBe(true);
  });

  it('returns controlled error responses on /api/auth/login and invalid /api/jobs/[id] requests', async () => {
    const loginRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: '9876543210', password: 'password123' }),
      })
    );
    expect([400, 401, 503]).toContain(loginRes.status);

    const jobPatchRes = await jobPatch(
      new Request('http://localhost:3000/api/jobs/not-a-uuid', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Updated' }),
      }),
      { params: Promise.resolve({ id: 'not-a-uuid' }) }
    );
    expect([400, 401, 503]).toContain(jobPatchRes.status);
  });
});
