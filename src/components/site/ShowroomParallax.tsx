'use client';

import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Cinematic showroom section — GSAP ScrollTrigger parallax + text reveals.
 */
export default function ShowroomParallax() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.parallax-img',
        { yPercent: -14, scale: 1.12 },
        {
          yPercent: 14,
          scale: 1.12,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
        }
      );
      gsap.fromTo(
        '.parallax-line',
        { xPercent: 8, opacity: 0.15 },
        {
          xPercent: -4,
          opacity: 1,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top 85%', end: 'center 45%', scrub: 0.5 },
        }
      );
      gsap.fromTo(
        '.parallax-badge',
        { y: 60, rotate: -6, opacity: 0 },
        {
          y: -20,
          rotate: 3,
          opacity: 1,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top 80%', end: 'bottom 55%', scrub: 0.7 },
        }
      );
    }, root);
    return () => ctx.revert();
  }, []);

  return <div ref={root} className="contents" />;
}
