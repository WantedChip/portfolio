"use client";

/**
 * components/galaxy/current-orbit-strip.tsx
 *
 * A plainly-labeled text strip showing what the portfolio owner is actively
 * focused on right now. NOT a cosmic object — just honest text.
 *
 * Status headline & phase copy are sourced from `lib/site-config.ts`.
 *
 * When reducedMotion is false:
 *   - Status indicator dot pulses via GSAP useGSAP (matching pulse-entry.tsx)
 *   - Subtle blinking cursor at the end of the status line
 * When reducedMotion is true: fully static.
 */

import { useRef } from "react";
import { useSiteMode } from "@/components/console/site-mode-context";
import { useGSAP, gsap } from "@/lib/motion";
import { SITE_CONFIG } from "@/lib/site-config";

// ── Component ─────────────────────────────────────────────────────────────────

export function CurrentOrbitStrip() {
  const { reducedMotion } = useSiteMode();
  const dotRef = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      if (reducedMotion || !dotRef.current) return;

      gsap.to(dotRef.current, {
        opacity: 0.35,
        scale: 1.35,
        duration: 1,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        transformOrigin: "center center",
      });
    },
    { dependencies: [reducedMotion] },
  );

  return (
    <div
      className="flex flex-col gap-1"
      aria-label="Current focus area"
    >
      {/* Console prefix label */}
      <span
        className="font-mono text-xs tracking-widest uppercase"
        style={{ color: "var(--phosphor-amber)" }}
      >
        Current Orbit
      </span>

      {/* Main status line */}
      <div className="flex items-center gap-2">
        {/* Pulsing status indicator — GSAP driven when motion is permitted */}
        <span
          ref={dotRef}
          className="h-1.5 w-1.5 rounded-full shrink-0"
          style={{
            backgroundColor: "var(--phosphor-green)",
          }}
          aria-hidden="true"
        />

        <span
          className="font-sans text-sm"
          style={{ color: "var(--text-primary)" }}
        >
          {SITE_CONFIG.statusHeadline}
          {/* Blinking cursor when motion is permitted */}
          {!reducedMotion && (
            <span
              className="ml-1 inline-block font-mono"
              style={{
                color: "var(--phosphor-amber)",
                animation: "cursor-blink 1.1s step-end infinite",
              }}
              aria-hidden="true"
            >
              _
            </span>
          )}
        </span>
      </div>

      {/* Detail line */}
      <span
        className="font-sans text-xs"
        style={{ color: "var(--text-muted)" }}
      >
        {SITE_CONFIG.statusPhase}
      </span>
    </div>
  );
}
