"use client";

/**
 * components/instruments/instrument-row.tsx
 *
 * A single equipment ledger row for an instrument (tool).
 * Prioritizes monospace elements (JetBrains Mono) and data-focused layout.
 *
 * Phase 11 retrofit:
 *   - Scan-line sweep on hover: a thin highlight bar tweened from scaleX(0)
 *     to scaleX(1) on mouseenter, reversed on mouseleave, via GSAP.
 *   - Calm Mode: no tween registered — bar stays invisible.
 *   - useGSAP handles event listener cleanup automatically.
 *
 * Keyboard navigable: wraps standard next/link pointing to /tools/[slug]
 * Reuses the LifecycleBadge from components/solar-system/lifecycle-badge.tsx.
 */

import { useRef } from "react";
import Link from "next/link";
import { LifecycleBadge } from "../solar-system/lifecycle-badge";
import { useSiteMode } from "@/components/console/site-mode-context";
import { useGSAP, gsap } from "@/lib/motion";
import type { Tool } from "@/lib/schemas";

interface InstrumentRowProps {
  tool: Tool;
}

export function InstrumentRow({ tool }: InstrumentRowProps) {
  const { experienceMode } = useSiteMode();
  const isCalm = experienceMode === "calm";
  const rowRef = useRef<HTMLAnchorElement>(null);
  const scanLineRef = useRef<HTMLSpanElement>(null);

  // GSAP scan-line sweep on hover
  useGSAP(
    (context) => {
      if (isCalm || !rowRef.current || !scanLineRef.current) return;

      const row = rowRef.current;
      const line = scanLineRef.current;

      // Start collapsed
      gsap.set(line, { scaleX: 0, transformOrigin: "left center" });

      context.add("enter", () => {
        gsap.to(line, { scaleX: 1, duration: 0.22, ease: "power1.out" });
      });

      context.add("leave", () => {
        gsap.to(line, { scaleX: 0, duration: 0.18, ease: "power1.in" });
      });

      row.addEventListener("mouseenter", context.enter);
      row.addEventListener("mouseleave", context.leave);

      return () => {
        row.removeEventListener("mouseenter", context.enter);
        row.removeEventListener("mouseleave", context.leave);
      };
    },
    { dependencies: [isCalm] },
  );

  return (
    <Link
      ref={rowRef}
      href={`/tools/${tool.slug}`}
      className="group relative flex flex-col gap-4 border p-4 transition-colors duration-150 md:flex-row md:items-center justify-between focus:outline-none focus-visible:ring-1 hover:bg-amber/[0.03] hover:border-amber/25"
      style={
        {
          backgroundColor: "rgba(11, 18, 38, 0.3)",
          borderColor: "rgba(136, 144, 166, 0.12)",
          "--tw-ring-color": "var(--phosphor-amber)",
        } as React.CSSProperties
      }
    >
      {/* Scan-line highlight sweep — GSAP animates scaleX on this element */}
      <span
        ref={scanLineRef}
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(90deg, rgba(255, 180, 84, 0.06) 0%, rgba(255, 180, 84, 0.02) 60%, transparent 100%)",
          transformOrigin: "left center",
          transform: "scaleX(0)",
        }}
        aria-hidden="true"
      />

      {/* Subtle telemetry status light on left */}
      <span
        className="absolute left-0 top-0 bottom-0 w-0.5 transition-all duration-150 group-hover:opacity-100"
        style={{
          backgroundColor: "var(--phosphor-amber)",
          opacity: 0,
        }}
        aria-hidden="true"
      />

      {/* Instrument identification and summary */}
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mb-1.5">
          <span
            className="font-mono text-[9px] tracking-widest uppercase px-1.5 py-0.5 border"
            style={{
              borderColor: "rgba(255, 180, 84, 0.15)",
              color: "var(--phosphor-amber)",
            }}
          >
            {tool.category}
          </span>
          <h3
            className="font-sans text-sm font-semibold tracking-wide"
            style={{ color: "var(--text-primary)" }}
          >
            {tool.title}
          </h3>
          <LifecycleBadge stage={tool.lifecycleStage} compact />
        </div>
        <p
          className="font-mono text-xs line-clamp-1"
          style={{ color: "var(--text-muted)", opacity: 0.8 }}
        >
          {tool.summary}
        </p>
      </div>

      {/* Tech stack specification chips */}
      <div className="flex flex-wrap gap-1.5 max-w-xs justify-start md:justify-end shrink-0">
        {tool.techStack.map((tech) => (
          <span
            key={tech}
            className="font-mono text-[9px] px-2 py-0.5 border"
            style={{
              backgroundColor: "rgba(136, 144, 166, 0.04)",
              borderColor: "rgba(136, 144, 166, 0.1)",
              color: "var(--text-muted)",
            }}
          >
            {tech}
          </span>
        ))}
      </div>
    </Link>
  );
}
