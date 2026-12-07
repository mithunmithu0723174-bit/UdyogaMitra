'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useReducedMotion } from 'framer-motion';

/**
 * Top slim route-transition progress simulation bar.
 * Starts smooth asymptotic progress on internal navigation clicks and completes cleanly
 * once the target App Router pathname/query settles.
 */
export function RouteProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const prefersReduced = useReducedMotion();

  const routeKey = `${pathname}?${searchParams?.toString() ?? ''}`;
  const prevRouteRef = useRef(routeKey);
  const trickleRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const clearTimers = () => {
      if (trickleRef.current !== null) {
        window.clearInterval(trickleRef.current);
        trickleRef.current = null;
      }
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
        finishTimerRef.current = null;
      }
      if (safetyTimerRef.current !== null) {
        window.clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = null;
      }
    };

    const startNavigationProgress = () => {
      clearTimers();
      setVisible(true);
      setProgress(prefersReduced ? 65 : 28);

      if (!prefersReduced) {
        trickleRef.current = window.setInterval(() => {
          setProgress((prev) => {
            if (prev >= 88) return 88;
            const delta = prev < 55 ? 8 : prev < 75 ? 4 : 1.5;
            return Math.min(88, Math.round(prev + delta));
          });
        }, 140);
      }

      safetyTimerRef.current = window.setTimeout(() => {
        clearTimers();
        setProgress(100);
        finishTimerRef.current = window.setTimeout(() => {
          setVisible(false);
          setProgress(0);
        }, 240);
      }, 8000);
    };

    const handleClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest('a');
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) {
        return;
      }

      const rawHref = anchor.getAttribute('href');
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
        return;
      }

      try {
        const nextUrl = new URL(anchor.href, window.location.origin);
        if (nextUrl.origin !== window.location.origin) return;
        const currentKey = `${window.location.pathname}${window.location.search}`;
        const nextKey = `${nextUrl.pathname}${nextUrl.search}`;
        if (currentKey === nextKey) return;
        startNavigationProgress();
      } catch {
        // Ignore malformed URLs
      }
    };

    document.addEventListener('click', handleClick, true);
    return () => {
      document.removeEventListener('click', handleClick, true);
      clearTimers();
    };
  }, [prefersReduced]);

  useEffect(() => {
    if (prevRouteRef.current === routeKey) return undefined;
    prevRouteRef.current = routeKey;

    if (trickleRef.current !== null) {
      window.clearInterval(trickleRef.current);
      trickleRef.current = null;
    }
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }

    const frame = requestAnimationFrame(() => {
      setVisible(true);
      setProgress(100);
    });

    finishTimerRef.current = window.setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 260);

    return () => {
      cancelAnimationFrame(frame);
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
        finishTimerRef.current = null;
      }
    };
  }, [routeKey]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 right-0 top-0 z-[70] h-[3px] bg-transparent"
    >
      <div
        className="loading-progress-bar h-full shadow-[0_0_10px_rgba(19,137,133,0.45)] transition-[width,opacity] duration-200 ease-out"
        style={{
          width: `${progress}%`,
          opacity: progress >= 100 ? 0.85 : 1,
        }}
      />
    </div>
  );
}
