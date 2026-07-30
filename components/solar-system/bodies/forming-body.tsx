"use client";

/**
 * components/solar-system/bodies/forming-body.tsx
 *
 * "Forming" — Actively in development. Protoplanetary disk stage.
 * Visual: partial solid circle with a faint animated particle ring
 * feeding inward (accretion). The body is visibly growing toward a final form.
 *
 * Phase 11 retrofit:
 *   - CSS `animation: forming-pulse` on particles → GSAP useGSAP opacity tween
 *   - Calm Mode: no tween registered (particles remain at base opacity)
 */

import { useRef, useMemo } from "react";
import { useSiteMode } from "@/components/console/site-mode-context";
import { seededRandom } from "@/lib/orbit-math";
import { useGSAP, gsap } from "@/lib/motion";

interface FormingBodyProps {
  x: number;
  y: number;
  size: number;
  id: string;
  seed: number;
}

export function FormingBody({ x, y, size, id, seed }: FormingBodyProps) {
  const { experienceMode } = useSiteMode();
  const isCalm = experienceMode === "calm";
  const gradientId = `forming-grad-${id}`;
  const particleGroupRef = useRef<SVGGElement>(null);

  // Accretion ring particles — deterministic positions
  const particles = useMemo(() => {
    const r = seededRandom(seed);
    return Array.from({ length: 8 }, (_, i) => {
      const baseAngle = (i / 8) * Math.PI * 2;
      const jitter = (r() - 0.5) * 0.4;
      const dist = size * (1.6 + r() * 0.8);
      return {
        angle: Math.round((baseAngle + jitter) * 10000) / 10000,
        dist: Math.round(dist * 10000) / 10000,
        r: Math.round((r() * 1.2 + 0.4) * 10000) / 10000,
        opacity: Math.round((r() * 0.4 + 0.2) * 10000) / 10000,
        animDelay: Math.round((r() * 1.5) * 10000) / 10000,
      };
    });
  }, [seed, size]);

  // GSAP accretion pulse — replaces CSS `forming-pulse` keyframe
  useGSAP(
    () => {
      if (isCalm || !particleGroupRef.current) return;

      const circles = particleGroupRef.current.querySelectorAll<SVGCircleElement>("circle");
      circles.forEach((circle, i) => {
        const p = particles[i];
        if (!p) return;
        gsap.to(circle, {
          opacity: Math.min(p.opacity + 0.35, 0.75),
          scale: 1.3,
          duration: 2.2,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          delay: p.animDelay,
          transformOrigin: "center center",
        });
      });
    },
    { dependencies: [isCalm, particles] },
  );

  return (
    <g>
      <defs>
        <radialGradient id={gradientId} cx="50%" cy="50%" r="50%">
          <stop offset="0%"   stopColor="var(--phosphor-amber)" stopOpacity="0.9" />
          <stop offset="70%"  stopColor="var(--phosphor-amber)" stopOpacity="0.4" />
          <stop offset="100%" stopColor="var(--phosphor-amber)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Accretion ring */}
      <circle
        cx={x}
        cy={y}
        r={size * 1.8}
        fill="none"
        stroke="var(--phosphor-amber)"
        strokeWidth={size * 0.4}
        opacity={0.08}
        strokeDasharray={`${size * 0.6} ${size * 0.3}`}
      />

      {/* Accretion particles — GSAP pulses opacity on these */}
      <g ref={particleGroupRef}>
        {particles.map((p, i) => (
          <circle
            key={i}
            cx={x + Math.cos(p.angle) * p.dist}
            cy={y + Math.sin(p.angle) * p.dist}
            r={p.r}
            fill="var(--phosphor-amber)"
            opacity={p.opacity}
          />
        ))}
      </g>

      {/* Partial body — looks like a protoplanet taking shape */}
      <circle
        cx={x}
        cy={y}
        r={size}
        fill={`url(#${gradientId})`}
      />

      {/* Irregular outer edge — a dashed arc giving "not yet solid" feel */}
      <circle
        cx={x}
        cy={y}
        r={size * 1.05}
        fill="none"
        stroke="var(--phosphor-amber)"
        strokeWidth={0.8}
        opacity={0.4}
        strokeDasharray={`${size * 0.9} ${size * 0.4}`}
      />
    </g>
  );
}
