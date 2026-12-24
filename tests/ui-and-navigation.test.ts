import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DICTIONARIES } from '@/lib/i18n/dictionaries';
import { SAMPLE_PREVIEW_JOBS, SEED_CATEGORIES } from '@/lib/data/seed-taxonomy';
import { LanguageProvider } from '@/components/providers/LanguageProvider';
import { Navbar } from '@/components/layout/Navbar';
import { CapacitorAppBridge } from '@/components/mobile/CapacitorAppBridge';
import { GoogleSignInButton } from '@/components/auth/GoogleSignInButton';
import { isNativeApp, getNativePlatform } from '@/lib/capacitor/native-bridge';
import { JobCard } from '@/components/jobs/JobCard';
import { FindWorkersClient } from '@/components/workers/FindWorkersClient';
import { LogoLoader } from '@/components/ui/LogoLoader';
import { DashboardSkeleton, JobCardSkeleton, ListRowsSkeleton } from '@/components/ui/Skeletons';
import AppLoading from '@/app/loading';
import AdminLoading from '@/app/admin/loading';
import WorkerLoading from '@/app/worker/loading';
import EmployerLoading from '@/app/employer/loading';
import {
  HorizontalBarChart,
  RadialProgressRing,
  VerticalColumnChart,
} from '@/components/charts/AnalyticsCharts';
import {
  BottomSheet,
  EmptyState,
  FeedbackBanner,
  StepWizard,
} from '@/components/ui/AppShellPrimitives';
import { WelcomeSlides } from '@/components/home/WelcomeSlides';
import { buildGoogleMapsDirectionsUrl } from '@/components/maps/JobMap';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn(), back: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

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

  it('renders LogoLoader, Skeletons, and AnalyticsCharts with accessible structure', () => {
    const loaderHtml = renderToStaticMarkup(
      React.createElement(LogoLoader, { variant: 'route', label: 'Connecting skills...' })
    );
    expect(loaderHtml).toContain('role="status"');
    expect(loaderHtml).toContain('Connecting skills...');
    expect(loaderHtml).toContain('/logo.png');

    const skeletonHtml = renderToStaticMarkup(React.createElement(DashboardSkeleton));
    expect(skeletonHtml).toContain('aria-busy="true"');

    const jobSkeletonHtml = renderToStaticMarkup(React.createElement(JobCardSkeleton));
    expect(jobSkeletonHtml).toContain('skeleton-shimmer');

    const ringHtml = renderToStaticMarkup(
      React.createElement(RadialProgressRing, {
        percentage: 85,
        label: 'Profile Completion',
        sublabel: 'Ready for matches',
      })
    );
    expect(ringHtml).toContain('85%');
    expect(ringHtml).toContain('Profile Completion');

    const hChartHtml = renderToStaticMarkup(
      React.createElement(HorizontalBarChart, {
        title: 'Popular Categories',
        data: [{ label: 'Construction', value: 12 }],
      })
    );
    expect(hChartHtml).toContain('Popular Categories');
    expect(hChartHtml).toContain('Construction');

    const vChartHtml = renderToStaticMarkup(
      React.createElement(VerticalColumnChart, {
        title: 'Weekly Activity',
        bars: [{ label: 'Mon', value: 4 }],
      })
    );
    expect(vChartHtml).toContain('Weekly Activity');
    expect(vChartHtml).toContain('Mon');
  });

  it('builds Google Maps directions URLs for coordinates and query fallback', () => {
    expect(buildGoogleMapsDirectionsUrl(12.9716, 77.5946)).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=12.9716,77.5946'
    );
    expect(buildGoogleMapsDirectionsUrl(null, null, 'Peenya Industrial Area, Bengaluru')).toBe(
      'https://www.google.com/maps/search/?api=1&query=Peenya%20Industrial%20Area%2C%20Bengaluru'
    );
  });

  it('renders staged LogoLoader telemetry, custom progress, and role route loading skeletons', () => {
    const stagedHtml = renderToStaticMarkup(
      React.createElement(LogoLoader, {
        variant: 'route',
        label: 'Synchronizing Feed',
        progressOverride: 72,
        stages: ['Stage 1 Boot', 'Stage 2 Sync', 'Stage 3 Finalizing', 'Stage 4 Ready'],
      })
    );
    expect(stagedHtml).toContain('role="progressbar"');
    expect(stagedHtml).toContain('72%');
    expect(stagedHtml).toContain('Stage 3 Finalizing');
    expect(stagedHtml).toContain('Live Sync');
    expect(stagedHtml).toContain('bg-aurora-grid');
    expect(stagedHtml).toContain('Skills');
    expect(stagedHtml).toContain('Jobs');

    const creamHtml = renderToStaticMarkup(
      React.createElement(LogoLoader, {
        variant: 'route',
        surface: 'cream',
        label: 'Cream Theme Check',
        progressOverride: 55,
      })
    );
    expect(creamHtml).toContain('bg-saas-grid');
    expect(creamHtml).toContain('55%');

    const completeHtml = renderToStaticMarkup(
      React.createElement(LogoLoader, {
        variant: 'fullscreen',
        label: 'Booting App',
        progressOverride: 100,
      })
    );
    expect(completeHtml).toContain('100%');
    expect(completeHtml).toContain('Complete');

    const inlineHtml = renderToStaticMarkup(
      React.createElement(LogoLoader, { variant: 'inline', label: 'Saving profile...' })
    );
    expect(inlineHtml).toContain('Saving profile...');

    const appLoadingHtml = renderToStaticMarkup(React.createElement(AppLoading));
    expect(appLoadingHtml).toContain('Loading UdyogaMitra...');

    const adminLoadingHtml = renderToStaticMarkup(React.createElement(AdminLoading));
    expect(adminLoadingHtml).toContain('Loading Stream');
    expect(adminLoadingHtml).toContain('Verifying administrator RBAC');

    const workerLoadingHtml = renderToStaticMarkup(React.createElement(WorkerLoading));
    expect(workerLoadingHtml).toContain('nearby job matches');

    const employerLoadingHtml = renderToStaticMarkup(React.createElement(EmployerLoading));
    expect(employerLoadingHtml).toContain('worker directory');

    const rowsHtml = renderToStaticMarkup(React.createElement(ListRowsSkeleton, { count: 2 }));
    expect(rowsHtml).toContain('aria-busy="true"');
  });

  it('renders WelcomeSlides onboarding, StepWizard, BottomSheet, FeedbackBanner, and EmptyState', () => {
    const welcomeHtml = renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        null,
        React.createElement(WelcomeSlides, { manualOpen: true })
      )
    );
    expect(welcomeHtml).toContain('Fair Daily-Wage Work Nearby');
    expect(welcomeHtml).toContain('Skip');
    expect(welcomeHtml).toContain('Next');

    const wizardHtml = renderToStaticMarkup(
      React.createElement(StepWizard, {
        onSubmit: () => {},
        steps: [
          { id: 's1', title: 'Basic Details', content: React.createElement('span', null, 'Step 1 Content') },
          { id: 's2', title: 'Wage & Location', content: React.createElement('span', null, 'Step 2 Content') },
        ],
      })
    );
    expect(wizardHtml).toContain('Step 1 of 2');
    expect(wizardHtml).toContain('50%');

    const sheetHtml = renderToStaticMarkup(
      React.createElement(
        BottomSheet,
        { open: true, onClose: () => {}, title: 'Filter Work' },
        React.createElement('span', null, 'Filter body')
      )
    );
    expect(sheetHtml).toContain('Filter Work');
    expect(sheetHtml).toContain('Filter body');

    const bannerHtml = renderToStaticMarkup(
      React.createElement(FeedbackBanner, {
        tone: 'error',
        message: 'Could not reach database',
        onRetry: () => {},
      })
    );
    expect(bannerHtml).toContain('Could not reach database');
    expect(bannerHtml).toContain('Retry');

    const emptyHtml = renderToStaticMarkup(
      React.createElement(EmptyState, {
        icon: React.createElement('span', null, '!'),
        title: 'Nothing Saved Yet',
        description: 'Bookmark shifts to revisit them quickly.',
      })
    );
    expect(emptyHtml).toContain('Nothing Saved Yet');
  });

  it('renders mobile bottom navigation bar and Capacitor native bridge safely', () => {
    const navHtml = renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        null,
        React.createElement(Navbar, {
          user: { authenticated: true, fullName: 'Ramesh', role: 'worker', unreadNotifications: 2 },
        })
      )
    );
    expect(navHtml).toContain('Mobile Bottom Navigation');
    expect(navHtml).toContain('/find-jobs');
    expect(navHtml).toContain('/find-workers');
    expect(navHtml).toContain('/notifications');
    expect(navHtml).toContain('/worker');

    const bridgeHtml = renderToStaticMarkup(React.createElement(CapacitorAppBridge));
    expect(typeof bridgeHtml).toBe('string');

    const googleHtml = renderToStaticMarkup(React.createElement(GoogleSignInButton));
    expect(typeof googleHtml).toBe('string');
    expect(isNativeApp()).toBe(false);
    expect(getNativePlatform()).toBe('web');
  });
});
