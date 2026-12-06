import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DICTIONARIES } from '@/lib/i18n/dictionaries';
import { SAMPLE_PREVIEW_JOBS, SEED_CATEGORIES } from '@/lib/data/seed-taxonomy';
import { LanguageProvider } from '@/components/providers/LanguageProvider';
import { JobCard } from '@/components/jobs/JobCard';
import { FindWorkersClient } from '@/components/workers/FindWorkersClient';

describe('UdyogaMitra SaaS UI & Navigation', () => {
  it('includes required English copy and full EN/KN/HI dictionary keys', () => {
    expect(DICTIONARIES.en.hero.title).toBe('Connecting Skills With Opportunities.');
    expect(DICTIONARIES.en.hero.workerCta).toBe('Find Work');
    expect(DICTIONARIES.en.hero.employerCta).toBe('Hire Workers');
    expect(DICTIONARIES.en.nav.getStarted).toBe('Get Started');
    expect(DICTIONARIES.en.nav.findWorkers).toBe('Find Workers');

    for (const lang of ['en', 'kn', 'hi'] as const) {
      const dict = DICTIONARIES[lang];
      expect(dict.nav.home).toBeTruthy();
      expect(dict.nav.findJobs).toBeTruthy();
      expect(dict.nav.findWorkers).toBeTruthy();
      expect(dict.nav.howItWorks).toBeTruthy();
      expect(dict.nav.about).toBeTruthy();
      expect(dict.nav.contact).toBeTruthy();
      expect(dict.nav.login).toBeTruthy();
      expect(dict.nav.register).toBeTruthy();
      expect(dict.nav.getStarted).toBeTruthy();
      expect(dict.hero.title).toBeTruthy();
      expect(dict.hero.subtitle).toBeTruthy();
    }
  });

  it('includes all 10 featured job category slugs in taxonomy', () => {
    const slugs = new Set(SEED_CATEGORIES.map((c) => c.slug));
    for (const requiredSlug of [
      'construction',
      'plumbing',
      'electrical-work',
      'painting',
      'driving',
      'cleaning',
      'agriculture',
      'carpenter',
      'delivery',
      'general-labour',
    ]) {
      expect(slugs.has(requiredSlug)).toBe(true);
    }
  });

  it('renders JobCard with employer, salary, location, duration, skills, and Apply Now CTA', () => {
    const sampleJob = SAMPLE_PREVIEW_JOBS[0];
    const html = renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        null,
        React.createElement(JobCard, { job: sampleJob })
      )
    );

    expect(html).toContain('Construction Helper');
    expect(html).toContain('Concrete Mixing');
    expect(html).toContain(sampleJob.employer!.business_name);
    expect(html).toContain(`₹${sampleJob.daily_wage_min}`);
    expect(html).toContain(sampleJob.work_location);
    expect(html).toContain(sampleJob.duration_text);
    expect(html).toContain(sampleJob.required_skills[0]);
    expect(html).toContain('Apply Now');
  });

  it('renders FindWorkersClient safely with Sample Preview label when unauthenticated', () => {
    const html = renderToStaticMarkup(
      React.createElement(FindWorkersClient, {
        dataSource: 'sample_preview',
        canViewLiveWorkers: false,
        workers: [
          {
            id: 'w-1',
            user_id: 'u-1',
            full_name: 'Raghavendra M. (Sample Preview)',
            avatar_url: null,
            district: 'Bengaluru Urban',
            state: 'Karnataka',
            city_or_village: 'Yelahanka',
            current_location_approx: 'Yelahanka area',
            preferred_work_location: 'North Bengaluru',
            experience_years: 5,
            previous_experience: 'Masonry work',
            expected_daily_wage: 900,
            available_days: ['mon', 'tue'],
            is_available: true,
            languages_known: ['kn', 'en'],
            bio_ai_enhanced: 'Sample profile description.',
            profile_completion_pct: 90,
            reliability_score: 95,
            verified_completions_count: 10,
            share_token: 'tok-1',
            skills: ['Brick Masonry'],
            isDemo: true,
          },
        ],
      })
    );

    expect(html).toContain('Find Workers');
    expect(html).toContain('Sample Preview');
    expect(html).toContain('Brick Masonry');
    expect(html).toContain('Yelahanka area');
  });
});
