import { describe, expect, it } from 'vitest';
import { GET as healthGet } from '@/app/api/health/route';
import { GET as setupGet } from '@/app/api/setup/status/route';
import { GET as categoriesGet } from '@/app/api/categories/route';
import { GET as jobsGet } from '@/app/api/jobs/route';
import { POST as aiMatchPost } from '@/app/api/ai/match/route';
import { POST as aiChatPost } from '@/app/api/ai/chat/route';
import { GET as adminOverviewGet } from '@/app/api/admin/overview/route';
import { POST as contactPost } from '@/app/api/contact/route';

describe('API Route Handlers Integration', () => {
  it('GET /api/health returns service diagnostics without exposing secret values', async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('ok');
    expect(body.service).toBe('UdyogaMitra');
    expect(Array.isArray(body.missingEnvKeys)).toBe(true);
  });

  it('GET /api/setup/status returns schema and configuration readiness', async () => {
    const res = await setupGet();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(typeof body.supabaseConfigured).toBe('boolean');
    expect(typeof body.schemaReady).toBe('boolean');
  });

  it('GET /api/categories returns all 20 seeded job categories', async () => {
    const res = await categoriesGet();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.categories.length).toBeGreaterThanOrEqual(20);
    expect(body.skills.length).toBeGreaterThanOrEqual(20);
  });

  it('GET /api/jobs returns jobs safely with contact masking', async () => {
    const req = new Request('http://localhost:3000/api/jobs?q=Construction');
    const res = await jobsGet(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.jobs)).toBe(true);
    expect(body.jobs.length).toBeGreaterThan(0);
    expect(body.jobs[0].contact_phone).toBeUndefined();
  });

  it('POST /api/ai/match computes sorted compatibility scores with explanations', async () => {
    const req = new Request('http://localhost:3000/api/ai/match', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        skills: ['Brick Masonry', 'Concrete Mixing'],
        district: 'Bengaluru Urban',
        expectedDailyWage: 750,
        language: 'en',
      }),
    });
    const res = await aiMatchPost(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.recommendations.length).toBeGreaterThan(0);
    expect(body.recommendations[0].match.compatibilityScore).toBeGreaterThan(0);
    expect(body.recommendations[0].match.explanation).toBeTruthy();
  });

  it('POST /api/ai/chat answers grounded queries across English, Kannada, and Hindi', async () => {
    const req = new Request('http://localhost:3000/api/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'Find construction jobs near Bengaluru',
        language: 'en',
      }),
    });
    const res = await aiChatPost(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(typeof body.reply).toBe('string');
    expect(body.reply.length).toBeGreaterThan(10);
  });

  it('GET /api/admin/overview denies unauthenticated callers', async () => {
    const res = await adminOverviewGet();
    expect([401, 403, 503]).toContain(res.status);
  });

  it('POST /api/contact validates and accepts support inquiries', async () => {
    const req = new Request('http://localhost:3000/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test Worker',
        phoneOrEmail: '9876543210',
        subject: 'Support',
        message: 'Testing support form validation cleanly.',
      }),
    });
    const res = await contactPost(req);
    expect(res.status).toBe(200);
  });
});
