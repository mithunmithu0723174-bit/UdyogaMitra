'use client';

import { useEffect, useState } from 'react';

export interface ViewportCapability {
  /** True once client hydration has inspected media queries and canvas support. */
  ready: boolean;
  /** Mirrors `(prefers-reduced-motion: reduce)` and updates live. */
  prefersReduced: boolean;
  /** True on narrow screens (< 768px) or coarse-pointer touch devices. */
  isMobile: boolean;
  /** True when the browser can create a WebGL/WebGL2 rendering context. */
  webglSupported: boolean;
  /** Recommended canvas device pixel ratio tuple [min, max]. */
  dpr: [number, number];
}

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { powerPreference: 'default' }) ??
      canvas.getContext('webgl') ??
      canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

/**
 * Tracks viewport capabilities for responsive, accessible Three.js scenes:
 * - Respects `prefers-reduced-motion` cleanly
 * - Detects touch/mobile devices to swap hover for tap & lower DPR for 30+ FPS
 * - Probes WebGL support before attempting to mount a <Canvas>
 */
export function useViewportCapability(): ViewportCapability {
  const [state, setState] = useState<ViewportCapability>({
    ready: false,
    prefersReduced: false,
    isMobile: false,
    webglSupported: false,
    dpr: [1, 1.5],
  });

  useEffect(() => {
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileMq = window.matchMedia('(max-width: 767px), (pointer: coarse)');
    const webglSupported = detectWebGLSupport();

    const sync = () => {
      const prefersReduced = motionMq.matches;
      const isMobile = mobileMq.matches;
      setState({
        ready: true,
        prefersReduced,
        isMobile,
        webglSupported,
        dpr: isMobile ? [1, 1.25] : [1, 1.75],
      });
    };

    sync();

    motionMq.addEventListener?.('change', sync);
    mobileMq.addEventListener?.('change', sync);
    return () => {
      motionMq.removeEventListener?.('change', sync);
      mobileMq.removeEventListener?.('change', sync);
    };
  }, []);

  return state;
}
