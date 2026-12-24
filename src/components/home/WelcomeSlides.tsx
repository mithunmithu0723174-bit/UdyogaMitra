'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y, Keyboard } from 'swiper/modules';
import type { Swiper as SwiperInstance } from 'swiper';
import 'swiper/css';
import { useLanguage } from '@/components/providers/LanguageProvider';
import type { SupportedLanguage } from '@/types/domain';

const ONBOARDING_STORAGE_KEY = 'um_onboarding_done_v1';

interface OnboardingSlideContent {
  badge: string;
  title: string;
  body: string;
  highlight: string;
  image: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ONBOARDING_COPY: Record<
  SupportedLanguage,
  {
    skip: string;
    next: string;
    back: string;
    done: string;
    slides: OnboardingSlideContent[];
  }
> = {
  en: {
    skip: 'Skip',
    next: 'Next',
    back: 'Back',
    done: 'Explore Jobs',
    slides: [
      {
        badge: 'Welcome 1 of 3',
        title: 'Fair Daily-Wage Work Nearby',
        body: 'Find mason, electrician, plumbing, painting, carpentry, and local jobs with transparent daily wages and zero worker fees.',
        highlight: 'Food, stay & urgent shift badges shown upfront.',
        image: '/images/hero-slide-1.jpg',
        icon: Sparkles,
      },
      {
        badge: 'Welcome 2 of 3',
        title: 'Fast +91 OTP & Smart Matching',
        body: 'Sign in with your mobile number or email in English, ಕನ್ನಡ, or हिन्दी and view AI skill match scores instantly.',
        highlight: 'Speak or type your trade to filter in seconds.',
        image: '/images/hero-slide-2.jpg',
        icon: Smartphone,
      },
      {
        badge: 'Welcome 3 of 3',
        title: 'GPS Routes & Verified Employers',
        body: 'Open exact Google Maps directions to worksites and connect safely with verified local employers.',
        highlight: 'Mobile numbers stay privacy-protected.',
        image: '/images/hero-slide-3.jpg',
        icon: Compass,
      },
    ],
  },
  kn: {
    skip: 'ಸ್ಕಿಪ್',
    next: 'ಮುಂದೆ',
    back: 'ಹಿಂದೆ',
    done: 'ಕೆಲಸ ನೋಡಿ',
    slides: [
      {
        badge: 'ಸ್ವಾಗತ 1 / 3',
        title: 'ಹತ್ತಿರದಲ್ಲೇ ನ್ಯಾಯಯುತ ದಿನಗೂಲಿ ಕೆಲಸ',
        body: 'ಮೇಸ್ತ್ರಿ, ಎಲೆಕ್ಟ್ರಿಷಿಯನ್, ಪ್ಲಂಬಿಂಗ್, ಪೇಂಟಿಂಗ್ ಮತ್ತು ಸ್ಥಳೀಯ ಕೆಲಸಗಳನ್ನು ಪಾರದರ್ಶಕ ವೇತನದೊಂದಿಗೆ ಹುಡುಕಿ.',
        highlight: 'ಊಟ, ವಸತಿ ಮತ್ತು ತುರ್ತು ಮಾಹಿತಿ ಮೊದಲೇ ಲಭ್ಯ.',
        image: '/images/hero-slide-1.jpg',
        icon: Sparkles,
      },
      {
        badge: 'ಸ್ವಾಗತ 2 / 3',
        title: 'ತ್ವರಿತ +91 OTP ಮತ್ತು AI ಹೊಂದಾಣಿಕೆ',
        body: 'ಕನ್ನಡ, English ಅಥವಾ हिन्दी ಯಲ್ಲಿ ಮೊಬೈಲ್ OTP ಮೂಲಕ ಲಾಗಿನ್ ಆಗಿ ಮತ್ತು AI ಕೌಶಲ್ಯ ಹೊಂದಾಣಿಕೆ ನೋಡಿ.',
        highlight: 'ಕಾರ್ಮಿಕರಿಗೆ ಶೂನ್ಯ ಶುಲ್ಕ.',
        image: '/images/hero-slide-2.jpg',
        icon: Smartphone,
      },
      {
        badge: 'ಸ್ವಾಗತ 3 / 3',
        title: 'GPS ದಿಕ್ಕುಗಳು ಮತ್ತು ಪರಿಶೀಲಿಸಿದ ಉದ್ಯೋಗದಾತರು',
        body: 'ಕೆಲಸದ ಸ್ಥಳದ ನಿಖರ Google Maps ದಾರಿ ನೋಡಿ ಮತ್ತು ಸುರಕ್ಷಿತವಾಗಿ ನೇರ ಸಂಪರ್ಕ ಸಾಧಿಸಿ.',
        highlight: 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆಗಳಿಗೆ ಗೌಪ್ಯತೆ ರಕ್ಷಣೆ.',
        image: '/images/hero-slide-3.jpg',
        icon: Compass,
      },
    ],
  },
  hi: {
    skip: 'छोड़ें',
    next: 'आगे',
    back: 'पीछे',
    done: 'काम देखें',
    slides: [
      {
        badge: 'स्वागत 1 / 3',
        title: 'पास में उचित दैनिक वेतन वाला काम',
        body: 'राजमिस्त्री, इलेक्ट्रीशियन, प्लंबर, पेंटर और कारपेंटर के काम साफ़ दैनिक वेतन और शून्य शुल्क के साथ खोजें।',
        highlight: 'भोजन, ठहरने और तुरंत शिफ्ट की जानकारी पहले से।',
        image: '/images/hero-slide-1.jpg',
        icon: Sparkles,
      },
      {
        badge: 'स्वागत 2 / 3',
        title: 'तेज़ +91 OTP और स्मार्ट AI मिलान',
        body: 'English, ಕನ್ನಡ या हिन्दी में मोबाइल OTP से साइन इन करें और तुरंत कौशल मिलान प्रतिशत देखें।',
        highlight: 'बोलकर या लिखकर काम खोजें।',
        image: '/images/hero-slide-2.jpg',
        icon: Smartphone,
      },
      {
        badge: 'स्वागत 3 / 3',
        title: 'GPS रास्ता और सत्यापित नियोक्ता',
        body: 'कार्यस्थल का सटीक Google Maps रास्ता देखें और सत्यापित नियोक्ताओं से सुरक्षित जुड़ें।',
        highlight: 'फ़ोन नंबर गोपनीयता द्वारा सुरक्षित।',
        image: '/images/hero-slide-3.jpg',
        icon: Compass,
      },
    ],
  },
};

export function WelcomeSlides({
  manualOpen = false,
  onDismiss,
}: {
  manualOpen?: boolean;
  onDismiss?: () => void;
}) {
  const { language } = useLanguage();
  const copy = ONBOARDING_COPY[language];
  const prefersReduced = useReducedMotion();

  const [autoOpen, setAutoOpen] = useState(false);
  const [swiper, setSwiper] = useState<SwiperInstance | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const isOpen = manualOpen || autoOpen;

  useEffect(() => {
    try {
      const done = window.localStorage.getItem(ONBOARDING_STORAGE_KEY);
      if (!done) {
        const timer = window.setTimeout(() => setAutoOpen(true), 220);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // Ignore storage access errors in restricted environments
    }
    return undefined;
  }, []);

  const closeOnboarding = () => {
    setAutoOpen(false);
    setActiveSlide(0);
    try {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    onDismiss?.();
  };

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeOnboarding();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const isLast = activeSlide === copy.slides.length - 1;

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0D4946]/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Welcome to UdyogaMitra"
        >
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-lg overflow-hidden rounded-t-3xl border border-[#E5DFD1] bg-[#FAF7F0] shadow-2xl sm:rounded-3xl"
          >
            {/* Top Skip & Close Bar */}
            <div className="flex items-center justify-between border-b border-[#E5DFD1] bg-white px-5 py-3.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0D4946]">
                <ShieldCheck className="h-4 w-4 text-[#E47B00]" />
                UdyogaMitra Guide
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={closeOnboarding}
                  className="min-h-9 rounded-xl px-3 text-xs font-bold text-[#526A68] transition hover:bg-[#FAF7F0] hover:text-[#0D4946]"
                >
                  {copy.skip}
                </button>
                <button
                  type="button"
                  onClick={closeOnboarding}
                  aria-label="Close welcome guide"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] text-[#0D4946] hover:bg-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Swiper 3-Slide Onboarding Track */}
            <div className="um-swiper">
              <Swiper
                modules={[A11y, Keyboard]}
                keyboard={{ enabled: true }}
                touchStartPreventDefault={false}
                threshold={10}
                slidesPerView={1}
                onSwiper={setSwiper}
                onSlideChange={(s) => setActiveSlide(s.activeIndex)}
              >
                {copy.slides.map((slide, idx) => {
                  const Icon = slide.icon;
                  return (
                    <SwiperSlide key={idx}>
                      <div className="p-5 sm:p-6">
                        <div className="relative h-48 w-full overflow-hidden rounded-2xl border border-[#E5DFD1] bg-[#0D4946] sm:h-52">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={slide.image}
                            alt={slide.title}
                            width={960}
                            height={540}
                            loading={idx === 0 ? 'eager' : 'lazy'}
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-[#0D4946]/80 via-transparent to-transparent"
                          />
                          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#0D4946] shadow-xs">
                            <Icon className="h-3.5 w-3.5 text-[#E47B00]" />
                            {slide.badge}
                          </span>
                        </div>

                        <h2 className="mt-4 font-display text-xl font-extrabold text-[#0F2928] sm:text-2xl">
                          {slide.title}
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-[#526A68]">
                          {slide.body}
                        </p>
                        <p className="mt-3 rounded-xl border border-[#138985]/25 bg-white px-3.5 py-2 text-xs font-semibold text-[#0D4946]">
                          {slide.highlight}
                        </p>
                      </div>
                    </SwiperSlide>
                  );
                })}
              </Swiper>
            </div>

            {/* Footer Controls: Back + Dots + Next/Done */}
            <div className="flex items-center justify-between gap-3 border-t border-[#E5DFD1] bg-white px-5 py-4">
              <button
                type="button"
                onClick={() => swiper?.slidePrev()}
                disabled={activeSlide === 0}
                className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-3.5 text-xs font-bold text-[#0F2928] transition hover:bg-white disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {copy.back}
              </button>

              <div className="flex items-center gap-1.5" role="tablist" aria-label="Welcome slides">
                {copy.slides.map((s, idx) => (
                  <button
                    key={s.title}
                    type="button"
                    role="tab"
                    aria-selected={activeSlide === idx}
                    aria-label={`Welcome slide ${idx + 1}`}
                    onClick={() => swiper?.slideTo(idx)}
                    className={`h-2 rounded-full transition-all ${
                      activeSlide === idx
                        ? 'w-7 bg-[#E47B00]'
                        : 'w-2 bg-[#0D4946]/25 hover:bg-[#138985]'
                    }`}
                  />
                ))}
              </div>

              {isLast ? (
                <Link
                  href="/find-jobs"
                  onClick={closeOnboarding}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#E47B00] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#C96A00]"
                >
                  {copy.done}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => swiper?.slideNext()}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#0D4946] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#093533]"
                >
                  {copy.next}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
