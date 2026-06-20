"use client";

/**
 * components/landing/parallax.tsx
 * Lightweight, dependency-free scroll primitives for the landing page.
 *
 *  - useScrollY()      : current window scrollY (rAF-throttled).
 *  - <Parallax speed>  : translates children on scroll for depth.
 *  - <Reveal>          : fade + slide-up when scrolled into view (IntersectionObserver).
 */
import React, { useEffect, useRef, useState } from 'react';

// ── Global scroll position (rAF-throttled, single listener) ──────────────────
export function useScrollY(): number {
  const [y, setY] = useState(0);
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setY(window.scrollY));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);
  return y;
}

// ── Parallax: drifts content relative to scroll ──────────────────────────────
interface ParallaxProps {
  /** Positive = moves up as you scroll down (foreground). Negative = lags (background). */
  speed?: number;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

export function Parallax({ speed = -0.15, className, style, children }: ParallaxProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        // Distance of element center from viewport center, scaled by speed.
        const center = rect.top + rect.height / 2 - window.innerHeight / 2;
        setOffset(center * speed);
      });
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      cancelAnimationFrame(raf);
    };
  }, [speed]);

  return (
    <div ref={ref} className={className}
      style={{ ...style, transform: `translate3d(0, ${offset.toFixed(1)}px, 0)`, willChange: 'transform' }}>
      {children}
    </div>
  );
}

// ── Reveal: fade + slide up on first scroll into view ────────────────────────
interface RevealProps {
  delay?: number;
  className?: string;
  children: React.ReactNode;
}

export function Reveal({ delay = 0, className = '', children }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setShown(true); io.disconnect(); } },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: shown ? 1 : 0,
        transform: shown ? 'translateY(0)' : 'translateY(36px)',
        transition: `opacity 0.7s cubic-bezier(0.22,1,0.36,1) ${delay}ms, transform 0.7s cubic-bezier(0.22,1,0.36,1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}
