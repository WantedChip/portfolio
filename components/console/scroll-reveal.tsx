"use client";

/**
 * components/console/scroll-reveal.tsx
 *
 * A lightweight wrapper that reveals its children as they scroll into view.
 * Uses GSAP ScrollTrigger for the intersection detection and a restrained
 * y-offset + fade animation.
 *
 * Design principle (from phase-11 spec):
 *   One consistent reveal effect across all text-heavy pages — not a
 *   different effect per section just because GSAP makes it easy to do.
 *   Powerful tooling doesn't change the restraint principle.
 *
 * Calm Mode: no animation — content is immediately visible.
 *
 * Usage:
 *   <ScrollReveal>
 *     <section>...</section>
 *   </ScrollReveal>
 */

import { useRef } from "react";
import { useGSAP, gsap, ScrollTrigger } from "@/lib/motion";
import { useSiteMode } from "@/components/console/site-mode-context";

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  /**
   * Delay in seconds before the reveal animation starts after entering viewport.
   * Useful for staggering sibling reveals.
   */
  delay?: number;
}

export function ScrollReveal({ children, className, delay = 0 }: ScrollRevealProps) {
  const { experienceMode } = useSiteMode();
  const isCalm = experienceMode === "calm";
  const containerRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!containerRef.current) return;

      if (isCalm) {
        // Calm Mode: immediately fully visible
        gsap.set(containerRef.current, { opacity: 1, y: 0 });
        return;
      }

      // Start hidden, slightly below
      gsap.set(containerRef.current, { opacity: 0, y: 16 });

      // Reveal on scroll entry — one restrained effect, applied consistently
      gsap.to(containerRef.current, {
        opacity: 1,
        y: 0,
        duration: 0.55,
        ease: "power2.out",
        delay,
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top 88%",
          // once = true: reveal only on first entry, not re-hide on scroll up
          toggleActions: "play none none none",
        },
      });
    },
    { dependencies: [isCalm, delay], scope: containerRef },
  );

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  );
}
