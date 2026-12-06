import { describe, expect, it } from 'vitest';
import {
  jobPostingSchema,
  registerSchema,
  workerProfileUpdateSchema,
} from '@/lib/security/validation';
import { checkRateLimit } from '@/lib/utils/rate-limit';

describe('Security Validation & RBAC Guards', () => {
  it('blocks self-registration as admin', () => {
    const parsed = registerSchema.safeParse({
      role: 'admin',
      fullName: 'Hacker',
      mobileNumber: '9876543210',
      password: 'Password123',
    });
    expect(parsed.success).toBe(false);
  });

  it('enforces minimum legal worker age >= 18', () => {
    const underage = workerProfileUpdateSchema.safeParse({ age: 15 });
    expect(underage.success).toBe(false);

    const adult = workerProfileUpdateSchema.safeParse({ age: 21 });
    expect(adult.success).toBe(true);
  });

  it('rejects job postings where max wage is less than min wage', () => {
    const invalid = jobPostingSchema.safeParse({
      title: 'Site Helper',
      description: 'Need helper for site material work in Bengaluru.',
      requiredSkills: ['Loading'],
      workersNeeded: 2,
      dailyWageMin: 900,
      dailyWageMax: 600,
      workLocation: 'Peenya, Bengaluru',
      district: 'Bengaluru Urban',
      cityOrVillage: 'Peenya',
      pinCode: '560058',
      jobType: 'daily_wage',
      workingHours: '9 AM - 6 PM',
      durationText: '5 days',
      experienceRequired: 'none',
      contactPhone: '9876543210',
    });
    expect(invalid.success).toBe(false);
  });

  it('enforces sliding-window rate limits cleanly', async () => {
    const key = `test-rl-${Date.now()}`;
    const r1 = await checkRateLimit({ key, limit: 2, windowSeconds: 60 });
    const r2 = await checkRateLimit({ key, limit: 2, windowSeconds: 60 });
    const r3 = await checkRateLimit({ key, limit: 2, windowSeconds: 60 });

    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(false);
  });
});
