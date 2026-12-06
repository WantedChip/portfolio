"use client";

/**
 * components/console/observatory-transition.tsx
 *
 * Dedicated GSAP-driven transition overlay for simulation routes (/observatory
 * and future game sectors).
 *
 * - On enter (motion permitted): sweeps a horizontal oscilloscope scanline and
 *   collapses a crosshair targeting reticle before fading out.
 * - On exit (`exiting === true`): expands a coordinate disengage flash/iris
 *   and invokes `onExitComplete` to route back home cleanly.
 * - Reduced motion: renders nothing and completes immediately without animation.
 */

import { useRef, useState } from "react";
import { useSiteMode } from "@/components/console/site-mode-context";
import { useGSAP, gsap } from "@/lib/motion";

interface ObservatoryTransitionProps {
  /** Sector code displayed briefly during the lock-on sweep */
  sectorLabel?: string;
  /** Set true to trigger the exit disengage animation */
  exiting?: boolean;
  /** Called once the exit animation finishes (or immediately under reduced motion) */
  onExitComplete?: () => void;
}

export function ObservatoryTransition({
  sectorLabel = "OBS_00 // VECTOR_LOCK",
  exiting = false,
  onExitComplete,
}: ObservatoryTransitionProps) {
  const { reducedMotion } = useSiteMode();
  const [entered, setEntered] = useState(false);

  const overlayRef = useRef<HTMLDivElement>(null);
  const scanlineRef = useRef<HTMLDivElement>(null);
  const reticleRef = useRef<SVGSVGElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  // Entry lock-on animation (runs once on mount when motion is permitted)
  useGSAP(
    () => {
      if (reducedMotion || entered || exiting) return;
      if (!overlayRef.current) return;

      const tl = gsap.timeline({
        onComplete: () => setEntered(true),
      });

      tl.set(overlayRef.current, { opacity: 1 });

      if (reticleRef.current) {
        tl.fromTo(
          reticleRef.current,
          { scale: 1.8, opacity: 0.9, rotation: -35 },
          { scale: 1, opacity: 0.75, rotation: 0, duration: 0.34, ease: "power2.out" },
          0,
        );
      }

      if (scanlineRef.current) {
        tl.fromTo(
          scanlineRef.current,
          { yPercent: -100, opacity: 0.85 },
          { yPercent: 100, opacity: 0.15, duration: 0.45, ease: "power1.inOut" },
          0.05,
        );
      }

      if (labelRef.current) {
        tl.fromTo(
          labelRef.current,
          { opacity: 0, letterSpacing: "0.45em" },
          { opacity: 0.85, letterSpacing: "0.22em", duration: 0.28, ease: "power2.out" },
          0.06,
        );
      }

      tl.to(
        overlayRef.current,
        { opacity: 0, duration: 0.25, ease: "power2.in" },
        0.42,
      );
    },
    { dependencies: [reducedMotion, entered, exiting] },
  );

  // Exit disengage animation
  useGSAP(
    () => {
      if (!exiting) return;

      if (reducedMotion) {
        onExitComplete?.();
        return;
      }

      if (!overlayRef.current) {
        onExitComplete?.();
        return;
      }

      const tl = gsap.timeline({
        onComplete: () => onExitComplete?.(),
      });

      tl.fromTo(
        overlayRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.22, ease: "power2.out" },
        0,
      );

      if (reticleRef.current) {
        tl.fromTo(
          reticleRef.current,
          { scale: 1, opacity: 0.7, rotation: 0 },
          { scale: 0.2, opacity: 0, rotation: 45, duration: 0.32, ease: "power2.in" },
          0.04,
        );
      }

      if (scanlineRef.current) {
        tl.fromTo(
          scanlineRef.current,
          { yPercent: 100, opacity: 0.6 },
          { yPercent: -100, opacity: 0, duration: 0.32, ease: "power2.in" },
          0,
        );
      }
    },
    { dependencies: [exiting, reducedMotion, onExitComplete] },
  );

  if (reducedMotion || (entered && !exiting)) {
    return null;
  }

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-void"
      style={{ opacity: exiting ? 0 : 1 }}
    >
      {/* Sweeping oscilloscope scanline */}
      <div
        ref={scanlineRef}
        className="absolute inset-x-0 top-0 h-24"
        style={{
          background:
            "linear-gradient(180deg, transparent 0%, rgba(255, 180, 84, 0.16) 50%, transparent 100%)",
        }}
      />

      {/* Targeting reticle */}
      <svg
        ref={reticleRef}
        width="96"
        height="96"
        viewBox="0 0 96 96"
        fill="none"
        className="shrink-0"
      >
        <circle
          cx="48"
          cy="48"
          r="38"
          stroke="var(--phosphor-amber)"
          strokeWidth="1"
          strokeDasharray="6 4"
          opacity="0.7"
        />
        <circle
          cx="48"
          cy="48"
          r="16"
          stroke="var(--phosphor-green)"
          strokeWidth="1"
          opacity="0.6"
        />
        <line x1="48" y1="2" x2="48" y2="22" stroke="var(--phosphor-amber)" strokeWidth="1" />
        <line x1="48" y1="74" x2="48" y2="94" stroke="var(--phosphor-amber)" strokeWidth="1" />
        <line x1="2" y1="48" x2="22" y2="48" stroke="var(--phosphor-amber)" strokeWidth="1" />
        <line x1="74" y1="48" x2="94" y2="48" stroke="var(--phosphor-amber)" strokeWidth="1" />
      </svg>

      <span
        ref={labelRef}
        className="mt-4 font-mono text-[10px] uppercase tracking-[0.22em]"
        style={{ color: "var(--phosphor-amber)" }}
      >
        {exiting ? "DISENGAGING // RETURNING_TO_ORIGIN" : sectorLabel}
      </span>
    </div>
  );
}
