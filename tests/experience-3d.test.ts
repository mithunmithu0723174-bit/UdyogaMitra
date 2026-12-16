import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import HeroSlider from '@/components/home/HeroSlider';
import Services3DSection from '@/components/home/Services3DSection';
import HowItWorks3DSection from '@/components/home/HowItWorks3DSection';
import Impact3DSection from '@/components/home/Impact3DSection';
import Stories3DSection from '@/components/home/Stories3DSection';
import Contact3DSection from '@/components/home/Contact3DSection';
import LandingClient from '@/components/home/LandingClient';
import { LanguageProvider } from '@/components/providers/LanguageProvider';
import { SAMPLE_PREVIEW_JOBS, SAMPLE_PREVIEW_WORKERS, SEED_CATEGORIES } from '@/lib/data/seed-taxonomy';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => '/',
}));

const BASE_STATS = {
  total_workers: 120,
  total_employers: 38,
  active_jobs: 42,
  demo_jobs: 10,
  total_applications: 240,
  successful_matches: 95,
  isLiveDatabase: false,
};

describe('3D Experience SSR & Accessibility Safety', () => {
  it('renders HeroSlider with 3D City fallback and required Find a Job / Start a Business CTAs', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        null,
        React.createElement(HeroSlider, { stats: BASE_STATS })
      )
    );
    expect(html).toContain('Find a Job');
    expect(html).toContain('Start a Business');
    expect(html).toContain('Find Work');
    expect(html).toContain('Hire Workers');
    expect(html).toContain('City of Opportunity 3D');
    expect(html).toContain('/renders/hero-city-cinema.jpg');
    expect(html).toContain('Connecting Skills With Opportunities.');
  });

  it('renders Services3DSection, HowItWorks3DSection, Impact3DSection (with placeholder marker), Stories3DSection, and Contact3DSection cleanly', () => {
    const servicesHtml = renderToStaticMarkup(
      React.createElement(LanguageProvider, null, React.createElement(Services3DSection))
    );
    expect(servicesHtml).toContain('Verified Local Jobs');
    expect(servicesHtml).toContain('/renders/service-jobs.jpg');
    expect(servicesHtml).toContain('/renders/service-training.jpg');
    expect(servicesHtml).toContain('/renders/service-schemes.jpg');
    expect(servicesHtml).toContain('/renders/service-business.jpg');
    expect(servicesHtml).toContain('Skill Training');
    expect(servicesHtml).toContain('Government Schemes Desk');
    expect(servicesHtml).toContain('Start &amp; Grow a Business');

    const howHtml = renderToStaticMarkup(
      React.createElement(LanguageProvider, null, React.createElement(HowItWorks3DSection))
    );
    expect(howHtml).toContain('How UdyogaMitra Works');
    expect(howHtml).toContain('Verify Profile &amp; Skills');

    const impactHtml = renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        null,
        React.createElement(Impact3DSection, { stats: BASE_STATS })
      )
    );
    expect(impactHtml).toContain('Platform Activity Across Districts');
    expect(impactHtml).toContain('Placeholder');
    expect(impactHtml).toContain('120');

    const storiesHtml = renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        null,
        React.createElement(Stories3DSection, {
          reviews: [],
          reviewsSource: 'sample_preview',
        })
      )
    );
    expect(storiesHtml).toContain('Rotating 3D success stories carousel');
    expect(storiesHtml).toContain('Sample Story');

    const contactHtml = renderToStaticMarkup(
      React.createElement(LanguageProvider, null, React.createElement(Contact3DSection))
    );
    expect(contactHtml).toContain('Send Message');
    expect(contactHtml).toContain('/contact');
  });

  it('renders complete 3D LandingClient without WebGL SSR errors', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        LanguageProvider,
        null,
        React.createElement(LandingClient, {
          stats: BASE_STATS,
          categories: SEED_CATEGORIES,
          jobs: SAMPLE_PREVIEW_JOBS,
          jobsSource: 'sample_preview',
          workers: SAMPLE_PREVIEW_WORKERS,
          workersSource: 'sample_preview',
          reviews: [],
          reviewsSource: 'sample_preview',
        })
      )
    );

    expect(html).toContain('Find a Job');
    expect(html).toContain('Start a Business');
    expect(html).toContain('Platform Activity Across Districts');
    expect(html).toContain('How UdyogaMitra Works');
    expect(html).toContain('Featured &amp; Recently Posted Jobs');
    expect(html).toContain('Recommended Skilled Tradespeople');
    expect(html).toContain('Frequently Asked Questions');
  });
});
