'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y, Keyboard } from 'swiper/modules';
import type { Swiper as SwiperInstance } from 'swiper';
import 'swiper/css';

/* -------------------------------------------------------------------------- */
/* Standardized Form Controls                                                 */
/* -------------------------------------------------------------------------- */

const BASE_FIELD_CLASS =
  'min-h-11 w-full rounded-xl border border-[#E5DFD1] bg-[#FAF7F0]/75 px-3.5 text-sm text-[#0F2928] placeholder:text-[#526A68] outline-none transition focus:border-[#138985] focus:bg-white focus:ring-2 focus:ring-[#138985]/15 disabled:cursor-not-allowed disabled:opacity-60';

export function FormField({
  label,
  hint,
  error,
  required,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  required?: boolean;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-bold text-[#0F2928]">
        {label} {required && <span className="text-[#E47B00]">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-xs font-semibold text-[#D9383A]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-[#526A68]">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextInput({
  className = '',
  leadingIcon,
  trailingNode,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  leadingIcon?: React.ReactNode;
  trailingNode?: React.ReactNode;
}) {
  if (!leadingIcon && !trailingNode) {
    return <input {...props} className={`${BASE_FIELD_CLASS} ${className}`} />;
  }
  return (
    <div className="relative flex items-center">
      {leadingIcon && (
        <span className="pointer-events-none absolute left-3.5 text-[#526A68]">{leadingIcon}</span>
      )}
      <input
        {...props}
        className={`${BASE_FIELD_CLASS} ${leadingIcon ? 'pl-10' : ''} ${
          trailingNode ? 'pr-10' : ''
        } ${className}`}
      />
      {trailingNode && <span className="absolute right-2.5">{trailingNode}</span>}
    </div>
  );
}

export function SelectInput({
  className = '',
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={`${BASE_FIELD_CLASS} font-medium ${className}`}>
      {children}
    </select>
  );
}

export function TextAreaInput({
  className = '',
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${BASE_FIELD_CLASS} min-h-24 py-2.5 ${className}`} />;
}

/* -------------------------------------------------------------------------- */
/* Unified Feedback & Empty States                                            */
/* -------------------------------------------------------------------------- */

const BANNER_STYLES = {
  success: 'border-[#138985]/35 bg-[#EEF8F7] text-[#0D4946]',
  error: 'border-red-300 bg-red-50 text-[#B42318]',
  info: 'border-[#138985]/25 bg-[#FAF7F0] text-[#0F2928]',
} as const;

export function FeedbackBanner({
  tone = 'info',
  message,
  onRetry,
  onDismiss,
}: {
  tone?: 'success' | 'error' | 'info';
  message: string;
  onRetry?: () => void;
  onDismiss?: () => void;
}) {
  const Icon =
    tone === 'success' ? CheckCircle2 : tone === 'error' ? AlertCircle : Info;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium ${BANNER_STYLES[tone]}`}
    >
      <span className="flex items-center gap-2">
        <Icon className="h-4 w-4 shrink-0" />
        <span>{message}</span>
      </span>
      <div className="flex items-center gap-2">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="min-h-9 rounded-lg border border-current/25 bg-white/80 px-3 text-xs font-bold transition hover:bg-white"
          >
            Retry
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss alert"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-black/5"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#D9D1C0] bg-white p-8 text-center shadow-2xs sm:p-10">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FAF7F0] text-[#138985]">
        {icon}
      </div>
      <h3 className="mt-3 font-display text-lg font-bold text-[#0F2928]">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-[#526A68]">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Reusable Swiper Carousel with Accessible Arrow Controls & Dots             */
/* -------------------------------------------------------------------------- */

export function HorizontalCardCarousel<T>({
  items,
  renderItem,
  keyExtractor,
  title,
  subtitle,
  badge,
  actionSlot,
  slidesPerViewDesktop = 3,
  slidesPerViewTablet = 2,
  slidesPerViewMobile = 1.15,
  showDots = false,
  ariaLabel = 'Swipeable items',
}: {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  keyExtractor: (item: T, index: number) => string;
  title?: string;
  subtitle?: string;
  badge?: React.ReactNode;
  actionSlot?: React.ReactNode;
  slidesPerViewDesktop?: number;
  slidesPerViewTablet?: number;
  slidesPerViewMobile?: number;
  showDots?: boolean;
  ariaLabel?: string;
}) {
  const [swiper, setSwiper] = useState<SwiperInstance | null>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(items.length > 1);
  const paginationId = useId().replace(/:/g, '');

  const syncNav = useCallback((instance: SwiperInstance) => {
    setCanPrev(!instance.isBeginning);
    setCanNext(!instance.isEnd);
  }, []);

  return (
    <div className="space-y-5">
      {(title || subtitle || badge || actionSlot) && (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            {badge}
            {title && (
              <h2 className="mt-2 font-display text-2xl font-extrabold text-[#173C3A] sm:text-3xl">
                {title}
              </h2>
            )}
            {subtitle && <p className="mt-1 text-sm text-[#526A68]">{subtitle}</p>}
          </div>

          <div className="flex items-center gap-2">
            {items.length > 1 && (
              <div className="flex items-center gap-1.5" role="group" aria-label={`${title ?? ariaLabel} controls`}>
                <button
                  type="button"
                  onClick={() => swiper?.slidePrev()}
                  disabled={!canPrev}
                  aria-label="Previous slide"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5DFD1] bg-white text-[#0D4946] shadow-2xs transition hover:border-[#138985] hover:bg-[#FAF7F0] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => swiper?.slideNext()}
                  disabled={!canNext}
                  aria-label="Next slide"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5DFD1] bg-white text-[#0D4946] shadow-2xs transition hover:border-[#138985] hover:bg-[#FAF7F0] disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
            {actionSlot}
          </div>
        </div>
      )}

      {/* Edge padding on phones prevents touch-swipes from conflicting with Android edge-back */}
      <div className="um-swiper um-swiper-safe-edges">
        <Swiper
          modules={[A11y, Keyboard]}
          keyboard={{ enabled: true }}
          touchStartPreventDefault={false}
          threshold={12}
          touchAngle={40}
          spaceBetween={14}
          slidesPerView={slidesPerViewMobile}
          breakpoints={{
            640: { slidesPerView: slidesPerViewTablet, spaceBetween: 16 },
            1024: { slidesPerView: slidesPerViewDesktop, spaceBetween: 20 },
          }}
          onSwiper={(instance) => {
            setSwiper(instance);
            syncNav(instance);
          }}
          onSlideChange={syncNav}
          onReachBeginning={syncNav}
          onReachEnd={syncNav}
          aria-label={ariaLabel}
        >
          {items.map((item, idx) => (
            <SwiperSlide key={keyExtractor(item, idx)} className="!h-auto pb-1">
              {renderItem(item, idx)}
            </SwiperSlide>
          ))}
        </Swiper>
      </div>

      {showDots && items.length > 1 && (
        <div id={paginationId} className="flex items-center justify-center gap-1.5 pt-1">
          {items.map((item, idx) => (
            <button
              key={keyExtractor(item, idx)}
              type="button"
              onClick={() => swiper?.slideTo(idx)}
              aria-label={`Jump to card ${idx + 1}`}
              className="h-2 w-2 rounded-full bg-[#0D4946]/25 transition hover:bg-[#E47B00]"
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Swipe-Down BottomSheet (Mobile Sheet / Desktop Centered Dialog)            */
/* -------------------------------------------------------------------------- */

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!open) return undefined;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 70 || info.velocity.y > 420) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close overlay"
            onClick={onClose}
            className="absolute inset-0 cursor-default"
          />

          <motion.div
            drag={prefersReduced ? false : 'y'}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.45 }}
            onDragEnd={handleDragEnd}
            initial={prefersReduced ? false : { opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 48 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 max-h-[88svh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-[#E5DFD1] bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6"
          >
            {/* Swipe Handle Bar */}
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-[#D9D1C0] sm:hidden" />

            <div className="mb-4 flex items-start justify-between gap-3 border-b border-[#EFE9DC] pb-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-[#0F2928]">{title}</h2>
                {subtitle && <p className="text-xs text-[#526A68]">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close sheet"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] text-[#0D4946] transition hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/* Touch Pull-To-Refresh Container                                            */
/* -------------------------------------------------------------------------- */

export function PullToRefresh({
  onRefresh,
  children,
}: {
  onRefresh: () => Promise<void> | void;
  children: React.ReactNode;
}) {
  const startY = useRef<number | null>(null);
  const [pullPx, setPullPx] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (window.scrollY <= 2 && e.touches.length === 1) {
      startY.current = e.touches[0].clientY;
    } else {
      startY.current = null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (startY.current == null || refreshing) return;
    const dy = e.touches[0].clientY - startY.current;
    if (dy > 8 && window.scrollY <= 2) {
      setPullPx(Math.min(82, dy * 0.48));
    }
  };

  const handleTouchEnd = async () => {
    const triggered = pullPx >= 56;
    startY.current = null;
    setPullPx(0);
    if (triggered && !refreshing) {
      setRefreshing(true);
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
      }
    }
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={() => void handleTouchEnd()}
      className="relative"
    >
      {(pullPx > 12 || refreshing) && (
        <div
          className="flex items-center justify-center gap-2 overflow-hidden py-2 text-xs font-bold text-[#0D4946]"
          role="status"
        >
          <RefreshCw className={`h-4 w-4 text-[#138985] ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Refreshing...' : pullPx >= 56 ? 'Release to refresh' : 'Pull to refresh'}</span>
        </div>
      )}
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Swipeable Action Row (With Confirm-Before-Delete & Explicit Buttons)       */
/* -------------------------------------------------------------------------- */

export function SwipeableRow({
  children,
  actionLabel = 'Remove',
  actionTone = 'danger',
  confirmTitle,
  confirmMessage,
  onAction,
}: {
  children: React.ReactNode;
  actionLabel?: string;
  actionTone?: 'danger' | 'primary';
  confirmTitle?: string;
  confirmMessage?: string;
  onAction: () => Promise<void> | void;
}) {
  const prefersReduced = useReducedMotion();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const triggerAction = () => {
    if (confirmTitle && confirmMessage) {
      setConfirmOpen(true);
    } else {
      void onAction();
    }
  };

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -75) {
      triggerAction();
    }
  };

  return (
    <>
      <div className="relative overflow-hidden rounded-2xl border border-[#E5DFD1] bg-white">
        <div
          aria-hidden="true"
          className={`absolute inset-y-0 right-0 flex w-28 items-center justify-center text-xs font-bold text-white ${
            actionTone === 'danger' ? 'bg-[#D9383A]' : 'bg-[#0D4946]'
          }`}
        >
          {actionLabel}
        </div>
        <motion.div
          drag={prefersReduced ? false : 'x'}
          dragConstraints={{ left: -96, right: 0 }}
          dragElastic={0.12}
          onDragEnd={handleDragEnd}
          className="relative z-10 flex items-center justify-between gap-3 bg-white p-4"
        >
          <div className="min-w-0 flex-1">{children}</div>
          <button
            type="button"
            onClick={triggerAction}
            className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition ${
              actionTone === 'danger'
                ? 'border border-red-200 bg-red-50 text-[#B42318] hover:bg-red-100'
                : 'border border-[#138985]/30 bg-[#EEF8F7] text-[#0D4946] hover:bg-[#138985]/15'
            }`}
          >
            {actionTone === 'danger' && <Trash2 className="h-3.5 w-3.5" />}
            {actionLabel}
          </button>
        </motion.div>
      </div>

      {confirmOpen && (
        <BottomSheet
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          title={confirmTitle ?? 'Confirm Action'}
          subtitle={confirmMessage}
        >
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="min-h-11 rounded-xl border border-[#E5DFD1] bg-[#FAF7F0] px-4 text-sm font-semibold text-[#0F2928]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmOpen(false);
                void onAction();
              }}
              className={`min-h-11 rounded-xl px-4 text-sm font-semibold text-white ${
                actionTone === 'danger' ? 'bg-[#D9383A] hover:bg-red-700' : 'bg-[#0D4946]'
              }`}
            >
              Confirm {actionLabel}
            </button>
          </div>
        </BottomSheet>
      )}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Multi-Step Form Wizard with Progress Bar                                   */
/* -------------------------------------------------------------------------- */

export interface WizardStep {
  id: string;
  title: string;
  subtitle?: string;
  validate?: () => string | null;
  content: React.ReactNode;
}

export function StepWizard({
  steps,
  onSubmit,
  submitLabel = 'Submit',
  submitting = false,
}: {
  steps: WizardStep[];
  onSubmit: () => void | Promise<void>;
  submitLabel?: string;
  submitting?: boolean;
}) {
  const prefersReduced = useReducedMotion();
  const [stepIdx, setStepIdx] = useState(0);
  const [stepError, setStepError] = useState<string | null>(null);

  const current = steps[stepIdx];
  const progressPct = Math.round(((stepIdx + 1) / steps.length) * 100);
  const isLast = stepIdx === steps.length - 1;

  const goNext = () => {
    const err = current?.validate?.();
    if (err) {
      setStepError(err);
      return;
    }
    setStepError(null);
    setStepIdx((prev) => Math.min(steps.length - 1, prev + 1));
  };

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#526A68]">
          <span>
            Step {stepIdx + 1} of {steps.length}:{' '}
            <strong className="text-[#0D4946]">{current?.title}</strong>
          </span>
          <span className="tabular-nums text-[#138985]">{progressPct}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFE9DA]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#0D4946] via-[#138985] to-[#E47B00] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        {current?.subtitle && <p className="mt-2 text-xs text-[#526A68]">{current.subtitle}</p>}
      </div>

      {stepError && <FeedbackBanner tone="error" message={stepError} onDismiss={() => setStepError(null)} />}

      <AnimatePresence mode="wait">
        <motion.div
          key={current?.id}
          initial={prefersReduced ? false : { opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={prefersReduced ? { opacity: 1 } : { opacity: 0, x: -12 }}
          transition={{ duration: 0.2 }}
        >
          {current?.content}
        </motion.div>
      </AnimatePresence>

      <div className="flex items-center justify-between gap-3 border-t border-[#EFE9DC] pt-4">
        <button
          type="button"
          onClick={() => {
            setStepError(null);
            setStepIdx((prev) => Math.max(0, prev - 1));
          }}
          disabled={stepIdx === 0 || submitting}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-[#D9D1C0] bg-white px-4 text-sm font-semibold text-[#0F2928] transition hover:bg-[#FAF7F0] disabled:opacity-45"
        >
          <ChevronLeft className="h-4 w-4" /> Back
        </button>

        {isLast ? (
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              const err = current?.validate?.();
              if (err) {
                setStepError(err);
                return;
              }
              setStepError(null);
              void onSubmit();
            }}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#E47B00] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-[#C96A00] disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : submitLabel}
            <CheckCircle2 className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={goNext}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#0D4946] px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-[#093533]"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
