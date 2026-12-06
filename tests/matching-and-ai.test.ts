import { describe, expect, it } from 'vitest';
import { evaluateWorkerJobMatch } from '@/lib/ai/matching';
import { generateAssistantReply } from '@/lib/ai/assistant';
import { SAMPLE_PREVIEW_JOBS } from '@/lib/data/seed-taxonomy';
import type { Job } from '@/types/domain';

describe('Hybrid AI Job Matching Engine', () => {
  it('scores high compatibility for matching construction/masonry/painting skills & location', () => {
    const sampleJob: Job = {
      ...SAMPLE_PREVIEW_JOBS[0],
      required_skills: ['Brick Masonry', 'Painting', 'Concrete Mixing'],
      daily_wage_min: 750,
      daily_wage_max: 900,
    };

    const result = evaluateWorkerJobMatch(
      {
        skills: ['Masonry', 'Painting', 'Construction'],
        district: 'Bengaluru Urban',
        cityOrVillage: 'Yelahanka',
        state: 'Karnataka',
        latitude: 13.101,
        longitude: 77.595,
        preferredRadiusKm: 15,
        expectedDailyWage: 800,
        experienceYears: 3,
        isAvailable: true,
      },
      sampleJob,
      'en'
    );

    expect(result.compatibilityScore).toBeGreaterThanOrEqual(80);
    expect(result.matchedSkills.length).toBeGreaterThan(0);
    expect(result.explanation).toContain('%');
    expect(result.engineSource).toBe('rule_based');
  });

  it('identifies missing skills for skill gap analysis and generates Kannada/Hindi explanations', () => {
    const job = SAMPLE_PREVIEW_JOBS[0];
    const knMatch = evaluateWorkerJobMatch(
      {
        skills: ['Wall Painting'],
        district: 'Mysuru',
        expectedDailyWage: 900,
      },
      job,
      'kn'
    );
    expect(knMatch.missingSkills.length).toBeGreaterThan(0);
    expect(knMatch.explanation).toContain('ಹೊಂದಾಣಿಕೆ');

    const hiMatch = evaluateWorkerJobMatch(
      {
        skills: ['Wall Painting'],
        district: 'Mysuru',
        expectedDailyWage: 900,
      },
      job,
      'hi'
    );
    expect(hiMatch.explanation).toContain('मिलान');
  });
});

describe('Grounded Multilingual UdyogaMitra Assistant', () => {
  it('never fabricates jobs or verified badges outside database records', async () => {
    const unverifiedJobs: Job[] = [
      {
        ...SAMPLE_PREVIEW_JOBS[0],
        employer: {
          ...SAMPLE_PREVIEW_JOBS[0].employer!,
          verification_badge: false,
        },
      },
    ];

    const res = await generateAssistantReply({
      message: 'Show construction jobs in Bengaluru',
      language: 'en',
      userRole: 'worker',
      liveJobs: unverifiedJobs,
    });

    expect(res.referencedJobs.length).toBe(1);
    expect(res.referencedJobs[0].verifiedEmployer).toBe(false);
    expect(res.reply).not.toContain('Verified Employer');
    expect(res.reply).toContain('Construction Helper');
  });

  it('responds in Kannada and Hindi when requested', async () => {
    const knRes = await generateAssistantReply({
      message: 'ಸುರಕ್ಷತೆ ಸಲಹೆ ನೀಡಿ',
      language: 'kn',
      userRole: 'worker',
      liveJobs: SAMPLE_PREVIEW_JOBS,
    });
    expect(knRes.reply).toContain('ಸುರಕ್ಷತಾ');

    const hiRes = await generateAssistantReply({
      message: 'सुरक्षा सुझाव बताएं',
      language: 'hi',
      userRole: 'worker',
      liveJobs: SAMPLE_PREVIEW_JOBS,
    });
    expect(hiRes.reply).toContain('सुरक्षा');
  });
});
