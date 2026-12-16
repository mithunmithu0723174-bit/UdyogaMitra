'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useViewportCapability } from './useViewportCapability';

interface LazyWebGLViewProps {
  /** Scene or 3D canvas child rendered only when in range and WebGL is ready. */
  children: React.ReactNode;
  /** Accessible / reduced-motion / loading fallback painted before or instead of WebGL. */
  fallback: React.ReactNode;
  /** Optional className wrapping the observer container. */
  className?: string;
  /** Viewport margin before the section becomes visible so scenes pre-warm smoothly. */
  rootMargin?: string;
  /** Allow mounting even when prefers-reduced-motion is enabled (e.g., static 3D diorama). */
  allowWhenReducedMotion?: boolean;
  /** Optional aria-label for the outer 3D viewport container. */
  ariaLabel?: string;
}

/**
 * Lazy-mounts a WebGL <Canvas> subtree only while near the viewport so the page
 * stays strictly within browser WebGL context limits and sustains 60 FPS desktop / 30+ FPS mobile.
 * Falls back cleanly on SSR, unsupported WebGL environments, or when motion should stay minimal.
 */
export default function LazyWebGLView({
  children,
  fallback,
  className = '',
  rootMargin = '100px 0px',
  allowWhenReducedMotion = true,
  ariaLabel,
}: LazyWebGLViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { ready, prefersReduced, webglSupported } = useViewportCapability();
  const [nearViewport, setNearViewport] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setNearViewport(entry.isIntersecting);
        }
      },
      { rootMargin, threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin]);

  const shouldRender3D =
    ready &&
    webglSupported &&
    nearViewport &&
    (allowWhenReducedMotion || !prefersReduced);

  return (
    <div ref={containerRef} className={className} aria-label={ariaLabel}>
      {shouldRender3D ? children : fallback}
    </div>
  );
}
