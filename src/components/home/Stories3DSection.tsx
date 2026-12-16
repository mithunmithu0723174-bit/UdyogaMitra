'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Pause,
  Play,
  Quote,
  Star,
} from 'lucide-react';
import { useViewportCapability } from '@/components/three/useViewportCapability';
import { useLanguage } from '@/components/providers/LanguageProvider';
import type { HomepageReviewItem } from '@/lib/data/jobs-repository';

interface StoryCard {
  id: string;
  name: string;
  roleEn: string;
  roleKn: string;
  district: string;
  quoteEn: string;
  quoteKn: string;
  rating: number;
  tag: string;
  isLiveReview: boolean;
}

const SAMPLE_STORIES: StoryCard[] = [
  {
    id: 'story-1',
    name: 'Manjunath K.',
    roleEn: 'Certified Electrician • Job Placement',
    roleKn: 'ಪ್ರಮಾಣೀಕೃತ ಎಲೆಕ್ಟ್ರಿಷಿಯನ್ • ಉದ್ಯೋಗ',
    district: 'Bengaluru Urban',
    quoteEn:
      'Registered by mobile OTP in two minutes and got matched with two residential wiring contracts near Yelahanka with direct bank transfer.',
    quoteKn:
      'ಮೊಬೈಲ್ OTP ಮೂಲಕ ಎರಡೇ ನಿಮಿಷದಲ್ಲಿ ನೋಂದಾಯಿಸಿ ಯಲಹಂಕ ಹತ್ತಿರ ನೇರ ವೇತನದ ಕೆಲಸ ಪಡೆದೆ.',
    rating: 5,
    tag: 'Sample Story • Job Match',
    isLiveReview: false,
  },
  {
    id: 'story-2',
    name: 'Lakshmi Devi',
    roleEn: 'Tailoring Entrepreneur • Mudra & Shop Setup',
    roleKn: 'ಟೈಲರಿಂಗ್ ಉದ್ಯಮಿ • ಮುದ್ರಾ ಸಾಲ ನೆರವು',
    district: 'Mysuru',
    quoteEn:
      'Used the Government Schemes checklist to apply for a micro-enterprise sewing setup and hired three neighborhood assistants directly here.',
    quoteKn:
      'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳ ಮಾರ್ಗದರ್ಶನ ಪಡೆದು ನನ್ನದೇ ಟೈಲರಿಂಗ್ ಘಟಕ ಪ್ರಾರಂಭಿಸಿ ಮೂವರಿಗೆ ಕೆಲಸ ನೀಡಿದ್ದೇನೆ.',
    rating: 5,
    tag: 'Sample Story • Start a Business',
    isLiveReview: false,
  },
  {
    id: 'story-3',
    name: 'Prakash Shetty',
    roleEn: 'Solar & Welding Technician • Upskilling',
    roleKn: 'ಸೌರಶಕ್ತಿ ಮತ್ತು ವೆಲ್ಡಿಂಗ್ ತಂತ್ರಜ್ಞ',
    district: 'Dakshina Kannada',
    quoteEn:
      'Completed safety certification training listed on UdyogaMitra and stepped up from helper wages to specialized rooftop installation pay.',
    quoteKn:
      'ಉದ್ಯೋಗಮಿತ್ರ ತರಬೇತಿ ವಿಭಾಗದ ಮೂಲಕ ಸುರಕ್ಷತಾ ಪ್ರಮಾಣಪತ್ರ ಪಡೆದು ಉತ್ತಮ ವೇತನದ ಕೆಲಸಕ್ಕೆ ಸೇರಿದೆ.',
    rating: 5,
    tag: 'Sample Story • Skill Training',
    isLiveReview: false,
  },
  {
    id: 'story-4',
    name: 'Shanthamma N.',
    roleEn: 'Catering Collective • Community Enterprise',
    roleKn: 'ಆಹಾರ ತಯಾರಿಕೆ ಉದ್ಯಮಿ • ಗುಂಪು ಉದ್ಯಮ',
    district: 'Tumakuru',
    quoteEn:
      'PM Vishwakarma guidance and our verified employer listing helped our five-woman kitchen supply daily meals to nearby industrial units.',
    quoteKn:
      'ಸ್ಥಳೀಯ ಕಾರ್ಖಾನೆಗಳಿಗೆ ಊಟ ಪೂರೈಸಲು ನಮ್ಮ ಮಹಿಳಾ ಘಟಕಕ್ಕೆ ನೇರ ಉದ್ಯಮ ಸಂಪರ್ಕ ದೊರೆಯಿತು.',
    rating: 5,
    tag: 'Sample Story • MSME Growth',
    isLiveReview: false,
  },
  {
    id: 'story-5',
    name: 'Ravi Kumar S.',
    roleEn: 'Site Supervisor • Civil & Plumbing Contractor',
    roleKn: 'ಸೈಟ್ ಮೇಲ್ವಿಚಾರಕ • ಗುತ್ತಿಗೆದಾರ',
    district: 'Hubballi-Dharwad',
    quoteEn:
      'Instead of calling brokers, I browse nearby OTP-verified plumbers and masons in my district and pay workers transparently every week.',
    quoteKn:
      'ಮಧ್ಯವರ್ತಿಗಳಿಲ್ಲದೆ ನಮ್ಮ ಜಿಲ್ಲೆಯ ನುರಿತ ಕೆಲಸಗಾರರನ್ನು ನೇರವಾಗಿ ಸಂಪರ್ಕಿಸಲು ತುಂಬಾ ಸಹಕಾರಿಯಾಗಿದೆ.',
    rating: 5,
    tag: 'Sample Story • Direct Hiring',
    isLiveReview: false,
  },
];

export default function Stories3DSection({
  reviews,
  reviewsSource,
}: {
  reviews: HomepageReviewItem[];
  reviewsSource: 'supabase' | 'sample_preview';
}) {
  const { language } = useLanguage();
  const isKn = language === 'kn';
  const { isMobile, prefersReduced } = useViewportCapability();

  const stories: StoryCard[] = useMemo(() => {
    if (reviewsSource === 'supabase' && reviews.length > 0) {
      const liveCards: StoryCard[] = reviews.map((rev, i) => ({
        id: rev.id,
        name: `Verified Member #${i + 1}`,
        roleEn: 'Verified Work Completion Review',
        roleKn: 'ಪರಿಶೀಲಿತ ಕಾರ್ಯ ಅನುಭವ',
        district: 'Karnataka Network',
        quoteEn: rev.comment,
        quoteKn: rev.comment,
        rating: rev.rating,
        tag: 'Verified Completion',
        isLiveReview: true,
      }));
      // Keep 5 items for a balanced 3D carousel ring
      const combined = [...liveCards];
      for (const sample of SAMPLE_STORIES) {
        if (combined.length >= 5) break;
        combined.push(sample);
      }
      return combined;
    }
    return SAMPLE_STORIES;
  }, [reviews, reviewsSource]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || prefersReduced) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % stories.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [paused, prefersReduced, stories.length]);

  const stepCarousel = (delta: number) => {
    setActiveIndex((prev) => ((prev + delta) % stories.length + stories.length) % stories.length);
  };

  return (
    <section
      id="stories"
      aria-labelledby="stories-3d-heading"
      onMouseEnter={() => !isMobile && setPaused(true)}
      onMouseLeave={() => !isMobile && setPaused(false)}
      className="relative overflow-hidden border-t border-white/10 bg-[#0D1430] py-16 text-white sm:py-24"
    >
      <div
        className="pointer-events-none absolute -bottom-24 left-1/3 h-80 w-80 rounded-full bg-[#E47B00]/14 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#2AD1CA]/35 bg-[#138985]/20 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#5EEAD4]">
              <Award className="h-3.5 w-3.5" />
              {isKn ? 'ಯಶೋಗಾಥೆಗಳು' : 'Success Stories'}
            </span>
            <h2
              id="stories-3d-heading"
              className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
            >
              {isKn
                ? 'ಕಾರ್ಮಿಕರು ಮತ್ತು ಸ್ಥಳೀಯ ಉದ್ಯಮಿಗಳ ಅನುಭವಗಳು'
                : 'Voices Across Our 3D Opportunity Network'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">
              {reviewsSource === 'supabase'
                ? 'Verified work completion reviews alongside illustrative regional success previews.'
                : 'Sample regional stories (placeholder showcase) highlighting direct jobs, skilling, and small business growth.'}
            </p>
          </div>

          {/* Play/Pause + Navigation Controls */}
          <div className="flex items-center gap-2">
            {!prefersReduced && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? 'Resume story rotation' : 'Pause story rotation'}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-xs font-bold text-slate-200 transition hover:border-[#2AD1CA]"
              >
                {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                <span>{paused ? 'Resume' : 'Pause'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => stepCarousel(-1)}
              aria-label="Previous success story"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:border-[#F59E0B] hover:bg-[#E47B00]"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => stepCarousel(1)}
              aria-label="Next success story"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:border-[#F59E0B] hover:bg-[#E47B00]"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Rotating 3D Perspective Stage */}
        <div
          className="relative mt-12 flex h-[360px] items-center justify-center sm:h-[380px]"
          style={{ perspective: isMobile ? '900px' : '1400px' }}
        >
          <div
            className="relative flex h-full w-full items-center justify-center preserve-3d"
            aria-roledescription="carousel"
            aria-label="Rotating 3D success stories carousel"
          >
            {stories.map((story, idx) => {
              const total = stories.length;
              // Compute circular signed offset in range [-floor(N/2), +floor(N/2)]
              let offset = idx - activeIndex;
              if (offset > total / 2) offset -= total;
              if (offset < -total / 2) offset += total;

              const isFront = offset === 0;
              const absOffset = Math.abs(offset);
              const rotateY = isMobile ? offset * 18 : offset * 38;
              const translateX = isMobile ? offset * 215 : offset * 285;
              const translateZ = isFront ? 70 : -absOffset * 130;
              const scale = isFront ? 1 : Math.max(0.72, 1 - absOffset * 0.14);
              const opacity = absOffset > 2 ? 0 : isFront ? 1 : Math.max(0.32, 0.78 - absOffset * 0.22);

              const transform = prefersReduced
                ? isFront
                  ? 'translate3d(0,0,0) scale(1)'
                  : `translate3d(${offset * 40}px,0,0) scale(0.9)`
                : `translate3d(${translateX}px, 0px, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`;

              return (
                <article
                  key={story.id}
                  onClick={() => {
                    if (!isFront) {
                      setActiveIndex(idx);
                    } else if (isMobile) {
                      stepCarousel(1);
                    }
                  }}
                  style={{
                    transform,
                    opacity,
                    zIndex: 20 - absOffset,
                    pointerEvents: absOffset > 1 && isMobile ? 'none' : 'auto',
                  }}
                  className={`glass-indigo absolute w-[88%] max-w-md cursor-pointer rounded-3xl p-6 transition-all duration-500 ease-out sm:p-7 ${
                    isFront
                      ? 'border-[#2AD1CA]/65 shadow-[0_28px_65px_-20px_rgba(42,209,202,0.5)]'
                      : 'border-white/10 hover:border-white/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5 text-[#F59E0B]">
                      {Array.from({ length: story.rating }).map((_, sIdx) => (
                        <Star key={sIdx} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                        story.isLiveReview
                          ? 'border-[#2AD1CA]/40 bg-[#138985]/25 text-[#5EEAD4]'
                          : 'border-[#F59E0B]/35 bg-[#E47B00]/15 text-[#FCD34D]'
                      }`}
                    >
                      {story.tag}
                    </span>
                  </div>

                  <Quote className="mt-4 h-6 w-6 text-[#2AD1CA]/70" />
                  <p className="mt-2 text-sm leading-relaxed text-slate-100 sm:text-base">
                    “{isKn ? story.quoteKn : story.quoteEn}”
                  </p>

                  <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                    <div>
                      <p className="font-display text-sm font-bold text-white">
                        {story.name}
                      </p>
                      <p className="text-xs text-slate-300">
                        {isKn ? story.roleKn : story.roleEn}
                      </p>
                    </div>
                    <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-[#5EEAD4]">
                      {story.district}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Story Indicator Pills */}
        <div className="mt-6 flex items-center justify-center gap-2">
          {stories.map((story, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={story.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Focus story ${idx + 1}: ${story.name}`}
                className={`h-2.5 rounded-full transition-all ${
                  active ? 'w-8 bg-[#2AD1CA]' : 'w-2.5 bg-white/25 hover:bg-white/50'
                }`}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
