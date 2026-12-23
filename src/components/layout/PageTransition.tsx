'use client';

import React, { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import gsap from 'gsap';
import { useReducedMotion } from 'framer-motion';

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReduced || !containerRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        containerRef.current,
        { opacity: 0.92, y: 10 },
        { opacity: 1, y: 0, duration: 0.36, ease: 'power3.out', clearProps: 'transform,opacity' }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [pathname, prefersReduced]);

  if (prefersReduced) {
    return <>{children}</>;
  }

  return <div ref={containerRef}>{children}</div>;
}
