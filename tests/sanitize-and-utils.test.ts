import { describe, expect, it } from 'vitest';
import {
  buildCsv,
  calculateDistanceKm,
  escapeCsvCell,
  maskDocumentNumber,
  maskPhoneNumber,
  maskUpiId,
  normalizeIndianMobile,
  sanitizeText,
} from '@/lib/utils/sanitize';
import {
  compareWageWithMarket,
  computeWorkerCompletionPercentage,
} from '@/lib/utils/completion';

describe('Security & Privacy Sanitizers', () => {
  it('strips dangerous HTML characters from text', () => {
    expect(sanitizeText('<script>alert(1)</script>Mason')).toBe('scriptalert(1)/scriptMason');
  });

  it('normalizes valid 10-digit Indian mobile numbers and rejects invalid ones', () => {
    expect(normalizeIndianMobile('9876543210')).toBe('+919876543210');
    expect(normalizeIndianMobile('+91 98765 43210')).toBe('+919876543210');
    expect(normalizeIndianMobile('12345')).toBeNull();
    expect(normalizeIndianMobile('0123456789')).toBeNull();
  });

  it('masks sensitive phone numbers, UPI IDs, and document numbers', () => {
    expect(maskPhoneNumber('+919876543210')).toBe('91******10');
    expect(maskUpiId('ramesh.k@okicici')).toBe('ra***@okicici');
    expect(maskDocumentNumber('29ABCDE1234F1Z5')).toBe('***********F1Z5');
  });

  it('prevents CSV formula injection and builds RFC-4180 CSV', () => {
    expect(escapeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    const csv = buildCsv(['Name', 'Note'], [['Ravi', '=1+1'], ['Asha, M', 'Normal']]);
    expect(csv).toContain("'=1+1");
    expect(csv).toContain('"Asha, M"');
  });
});

describe('Geo Distance, Wage Benchmark & Profile Completion', () => {
  it('calculates realistic distance between Bengaluru and Mysuru (~125-145 km)', () => {
    const km = calculateDistanceKm(12.9716, 77.5946, 12.2958, 76.6394);
    expect(km).not.toBeNull();
    expect(km!).toBeGreaterThan(120);
    expect(km!).toBeLessThan(150);
  });

  it('compares job wages accurately against category benchmarks', () => {
    expect(compareWageWithMarket(900, 1100, 'construction').status).toBe('above_market');
    expect(compareWageWithMarket(680, 740, 'construction').status).toBe('fair');
    expect(compareWageWithMarket(350, 450, 'masonry').status).toBe('below_market');
  });

  it('computes worker profile completion percentage deterministically', () => {
    const lowPct = computeWorkerCompletionPercentage({
      profile: { full_name: 'Ravi' },
      worker: {},
      skillsCount: 0,
    });
    const fullPct = computeWorkerCompletionPercentage({
      profile: { full_name: 'Ravi', mobile_number: '+919876543210', avatar_url: 'https://img/a.jpg' },
      worker: {
        age: 28,
        state: 'Karnataka',
        district: 'Bengaluru Urban',
        city_or_village: 'Yelahanka',
        current_location_approx: 'Yelahanka',
        preferred_work_location: 'North Bengaluru',
        previous_experience: '5 years masonry',
        expected_daily_wage: 900,
        preferred_job_category_id: 'cat-masonry',
        available_days: ['mon', 'tue'],
        languages_known: ['kn', 'en'],
      },
      skillsCount: 2,
    });
    expect(lowPct).toBe(10);
    expect(fullPct).toBe(100);
  });
});
