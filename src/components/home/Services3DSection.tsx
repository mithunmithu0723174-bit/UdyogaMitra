'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Briefcase,
  Building2,
  GraduationCap,
  Landmark,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '@/components/providers/LanguageProvider';
import { useViewportCapability } from '@/components/three/useViewportCapability';

interface ServiceItem {
  id: string;
  tag: string;
  imageSrc: string;
  imageAlt: string;
  titleEn: string;
  titleKn: string;
  descriptionEn: string;
  descriptionKn: string;
  highlights: string[];
  href: string;
  ctaEn: string;
  ctaKn: string;
  accentHex: string;
  badgeClass: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SERVICES: ServiceItem[] = [
  {
    id: 'jobs',
    tag: 'Jobs',
    imageSrc: '/renders/service-jobs.jpg',
    imageAlt: 'Electrical commissioning specialist at modern industrial facility',
    titleEn: 'Verified Local Jobs',
    titleKn: 'ದೃಢೀಕೃತ ಸ್ಥಳೀಯ ಉದ್ಯೋಗಗಳು',
    descriptionEn:
      'Connect directly with OTP-verified contractors, factories, and local employers across 31 districts with zero commission.',
    descriptionKn:
      'ಮಧ್ಯವರ್ತಿ ಶುಲ್ಕವಿಲ್ಲದೆ 31 ಜಿಲ್ಲೆಗಳಲ್ಲಿ ಪರಿಶೀಲಿತ ಉದ್ಯೋಗದಾತರೊಂದಿಗೆ ನೇರವಾಗಿ ಸಂಪರ್ಕ ಸಾಧಿಸಿ.',
    highlights: ['Direct call / WhatsApp', 'Transparent daily & monthly wages'],
    href: '/find-jobs',
    ctaEn: 'Explore Open Jobs',
    ctaKn: 'ಉದ್ಯೋಗಗಳನ್ನು ನೋಡಿ',
    accentHex: '#2AD1CA',
    badgeClass: 'bg-[#138985]/35 text-[#5EEAD4] border-[#2AD1CA]/40',
    icon: Briefcase,
  },
  {
    id: 'training',
    tag: 'Training',
    imageSrc: '/renders/service-training.jpg',
    imageAlt: 'Modern vocational and robotics training laboratory studio',
    titleEn: 'Skill Training & Upskilling',
    titleKn: 'ಕೌಶಲ್ಯ ತರಬೇತಿ',
    descriptionEn:
      'Hands-on vocational programs, trade safety badges, and digital readiness workshops tailored for modern Karnataka industries.',
    descriptionKn:
      'ಆಧುನಿಕ ಕೈಗಾರಿಕೆಗಳಿಗೆ ತಕ್ಕ ವೃತ್ತಿಪರ ತರಬೇತಿ ಮತ್ತು ಸುರಕ್ಷತಾ ಪ್ರಮಾಣಪತ್ರಗಳು.',
    highlights: ['Practical trade certifications', 'Kannada & English guidance'],
    href: '/how-it-works#services-training',
    ctaEn: 'View Training Tracks',
    ctaKn: 'ತರಬೇತಿ ವಿವರಗಳು',
    accentHex: '#F59E0B',
    badgeClass: 'bg-[#E47B00]/35 text-[#FCD34D] border-[#F59E0B]/40',
    icon: GraduationCap,
  },
  {
    id: 'schemes',
    tag: 'Schemes',
    imageSrc: '/renders/service-schemes.jpg',
    imageAlt: 'Monumental contemporary civic finance and enterprise center atrium',
    titleEn: 'Government Schemes Desk',
    titleKn: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು',
    descriptionEn:
      'Check eligibility for Mudra loans, PM Vishwakarma toolkit support, PMEGP subsidies, and Kaushalya Karnataka benefits.',
    descriptionKn:
      'ಮುದ್ರಾ ಸಾಲ, ಪಿಎಂ ವಿಶ್ವಕರ್ಮ ಮತ್ತು ಕೌಶಲ್ಯ ಕರ್ನಾಟಕ ಯೋಜನೆಗಳ ಅರ್ಹತೆಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
    highlights: ['Simplified checklist', 'Step-by-step application help'],
    href: '/how-it-works#services-schemes',
    ctaEn: 'Discover Schemes',
    ctaKn: 'ಯೋಜನೆಗಳನ್ನು ತಿಳಿಯಿರಿ',
    accentHex: '#38BDF8',
    badgeClass: 'bg-[#0284C7]/35 text-[#7DD3FC] border-[#38BDF8]/40',
    icon: Landmark,
  },
  {
    id: 'business',
    tag: 'Business',
    imageSrc: '/renders/service-business.jpg',
    imageAlt: 'Independent craft and electronics studio storefront at twilight',
    titleEn: 'Start & Grow a Business',
    titleKn: 'ಸ್ವಂತ ಉದ್ಯಮ ಪ್ರಾರಂಭಿಸಿ',
    descriptionEn:
      'Register your shop, micro-workshop, or service enterprise, hire skilled local talent, and access mentorship.',
    descriptionKn:
      'ನಿಮ್ಮ ಅಂಗಡಿ ಅಥವಾ ಕಾರ್ಯಾಗಾರವನ್ನು ನೋಂದಾಯಿಸಿ, ನುರಿತ ಕೆಲಸಗಾರರನ್ನು ನೇಮಿಸಿಕೊಳ್ಳಿ.',
    highlights: ['Zero-fee hiring board', 'Micro-enterprise toolkit'],
    href: '/register/employer?intent=business',
    ctaEn: 'Launch Entrepreneur Profile',
    ctaKn: 'ಉದ್ಯಮಿ ಖಾತೆ ತೆರೆಯಿರಿ',
    accentHex: '#34D399',
    badgeClass: 'bg-[#059669]/35 text-[#6EE7B7] border-[#34D399]/40',
    icon: Building2,
  },
];

interface TiltState {
  rx: number;
  ry: number;
  px: number;
  py: number;
  active: boolean;
}

const DEFAULT_TILT: TiltState = { rx: 0, ry: 0, px: 50, py: 50, active: false };

export default function Services3DSection() {
  const { language } = useLanguage();
  const { isMobile, prefersReduced } = useViewportCapability();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tiltMap, setTiltMap] = useState<Record<string, TiltState>>({});

  const isKn = language === 'kn';

  const handlePointerMove = (
    id: string,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (isMobile || prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const py = (e.clientY - rect.top) / Math.max(rect.height, 1);
    const ry = (px - 0.5) * 14;
    const rx = (0.5 - py) * 12;
    setTiltMap((prev) => ({
      ...prev,
      [id]: {
        rx,
        ry,
        px: Math.round(px * 100),
        py: Math.round(py * 100),
        active: true,
      },
    }));
  };

  const handlePointerLeave = (id: string) => {
    if (isMobile || prefersReduced) return;
    setTiltMap((prev) => ({ ...prev, [id]: DEFAULT_TILT }));
  };

  const handleCardTap = (id: string) => {
    if (!isMobile) return;
    setSelectedId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="services"
      aria-labelledby="services-3d-heading"
      className="relative overflow-hidden border-t border-white/10 bg-[#060916] py-16 text-white sm:py-24"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-indigo-grid opacity-45"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -top-24 right-1/4 h-72 w-72 rounded-full bg-[#138985]/14 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#F59E0B]/35 bg-[#E47B00]/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#FCD34D]">
              <Sparkles className="h-3.5 w-3.5" />
              {isKn ? 'ಉದ್ಯೋಗಮಿತ್ರ ಸೇವೆಗಳು' : 'Core Pillars'}
            </span>
            <h2
              id="services-3d-heading"
              className="mt-3 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
            >
              {isKn
                ? 'ಉದ್ಯೋಗ, ತರಬೇತಿ ಮತ್ತು ಉದ್ಯಮ ಬೆಂಬಲ — ಒಂದೇ ವೇದಿಕೆಯಲ್ಲಿ'
                : 'Four Real-World Pathways for Careers & Enterprise'}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300 sm:text-base">
              {isKn
                ? 'ನಿಮ್ಮ ವೃತ್ತಿ ಅಥವಾ ಸ್ವಂತ ಉದ್ಯಮವನ್ನು ಪ್ರಾರಂಭಿಸಲು ಪ್ರತಿ ಸೇವಾ ಕಾರ್ಡ್ ಅನ್ನು ಸ್ಪರ್ಶಿಸಿ ಅಥವಾ ಹೋವರ್ ಮಾಡಿ.'
                : isMobile
                  ? 'Tap any depth card to lift and spotlight workspace imagery and jump straight in.'
                  : 'Hover over any 3D depth card to tilt the studio frame, parallax the interior photography, and jump into action.'}
            </p>
          </div>
          <p className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-slate-300">
            {isKn
              ? 'ಕನ್ನಡ ಮತ್ತು ಇಂಗ್ಲಿಷ್ ಬೆಂಬಲ'
              : '3D Cinema Depth Cards • EN & ಕನ್ನಡ'}
          </p>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 perspective-1200">
          {SERVICES.map((service) => {
            const Icon = service.icon;
            const tilt = tiltMap[service.id] ?? DEFAULT_TILT;
            const isTapped = isMobile && selectedId === service.id;

            const transformStyle = prefersReduced
              ? 'none'
              : isMobile
                ? isTapped
                  ? 'translateY(-8px) scale(1.02) rotateX(3deg)'
                  : 'translateY(0px) scale(1)'
                : tilt.active
                  ? `perspective(1200px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateY(-10px) scale(1.02)`
                  : 'perspective(1200px) rotateX(0deg) rotateY(0deg) translateY(0px) scale(1)';

            const photoShiftX = !isMobile && !prefersReduced && tilt.active ? (50 - tilt.px) * 0.14 : 0;
            const photoShiftY = !isMobile && !prefersReduced && tilt.active ? (50 - tilt.py) * 0.14 : 0;

            return (
              <div
                key={service.id}
                onPointerMove={(e) => handlePointerMove(service.id, e)}
                onPointerLeave={() => handlePointerLeave(service.id)}
                onClick={() => handleCardTap(service.id)}
                role={isMobile ? 'button' : undefined}
                tabIndex={isMobile ? 0 : undefined}
                aria-pressed={isMobile ? isTapped : undefined}
                onKeyDown={
                  isMobile
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleCardTap(service.id);
                        }
                      }
                    : undefined
                }
                style={{
                  transform: transformStyle,
                  transition: tilt.active
                    ? 'transform 110ms ease-out, border-color 200ms ease'
                    : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), border-color 200ms ease',
                }}
                className={`group preserve-3d glass-indigo relative flex flex-col justify-between overflow-hidden rounded-3xl focus:outline-none ${
                  isTapped || tilt.active
                    ? 'border-[#2AD1CA]/60 shadow-[0_28px_60px_-18px_rgba(42,209,202,0.35)]'
                    : 'hover:border-white/25'
                }`}
              >
                {/* Photorealistic 3D Depth Image Header Viewport */}
                <div className="relative h-44 w-full overflow-hidden border-b border-white/10 bg-[#050814]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={service.imageSrc}
                    alt={service.imageAlt}
                    style={
                      prefersReduced
                        ? undefined
                        : {
                            transform: tilt.active
                              ? `translate3d(${photoShiftX}px, ${photoShiftY}px, 0) scale(1.09)`
                              : isTapped
                                ? 'scale(1.07)'
                                : 'scale(1.01)',
                          }
                    }
                    className="h-full w-full object-cover transition-transform duration-500 ease-out"
                  />
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1026] via-[#0A1026]/25 to-transparent"
                    aria-hidden="true"
                  />

                  {/* Specular Studio Light Sweep on Hover */}
                  {!prefersReduced && tilt.active && !isMobile && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background: `radial-gradient(circle at ${tilt.px}% ${tilt.py}%, rgba(255,255,255,0.22), transparent 58%)`,
                      }}
                    />
                  )}

                  <div
                    className="absolute inset-x-4 top-3.5 flex items-center justify-between"
                    style={prefersReduced ? undefined : { transform: 'translateZ(26px)' }}
                  >
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-[#060916]/75 backdrop-blur-md"
                      style={{ color: service.accentHex }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider backdrop-blur-md ${service.badgeClass}`}
                    >
                      {service.tag}
                    </span>
                  </div>
                </div>

                <div
                  className="relative flex flex-1 flex-col justify-between p-5"
                  style={prefersReduced ? undefined : { transform: 'translateZ(22px)' }}
                >
                  <div>
                    <h3 className="font-display text-lg font-bold text-white">
                      {isKn ? service.titleKn : service.titleEn}
                    </h3>
                    {!isKn && (
                      <p className="mt-0.5 text-xs font-medium text-[#94A3B8]">
                        {service.titleKn}
                      </p>
                    )}

                    <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                      {isKn ? service.descriptionKn : service.descriptionEn}
                    </p>

                    <ul className="mt-4 space-y-1.5 text-xs text-slate-200">
                      {service.highlights.map((item) => (
                        <li key={item} className="flex items-center gap-2">
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: service.accentHex }}
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-5 border-t border-white/10 pt-4">
                    <Link
                      href={service.href}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex w-full items-center justify-between rounded-2xl border border-white/15 bg-white/8 px-4 py-2.5 text-xs font-bold text-white transition hover:border-[#F59E0B]/60 hover:bg-[#E47B00] hover:text-[#060916]"
                    >
                      <span>{isKn ? service.ctaKn : service.ctaEn}</span>
                      <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
