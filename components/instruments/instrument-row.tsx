"use client";

/**
 * components/instruments/instrument-row.tsx
 *
 * Phase 14E — Instrument Strip Column.
 *
 * Renders a single vertical spec column on the ruled grid inside a CategoryGroup:
 *   1. Header: category + title in tracked JetBrains Mono (`plate-label`, >= 11px) + LifecycleBadge
 *   2. Two-line spec text (`tool.summary` clamp + compact `techStack` summary)
 *   3. Seeded `<ProbeGlyph>` vector art below on the 24px `--grid-amber` grid
 *
 * Keeps the GSAP scan-line hover sweep gated strictly on `!reducedMotion`
 * from `useSiteMode()`. Zero hardcoded hex colors; zero lifecycle branching here.
 */

import { useRef } from "react";
import Link from "next/link";
import { LifecycleBadge } from "../solar-system/lifecycle-badge";
import { useSiteMode } from "@/components/console/site-mode-context";
import { useGSAP, gsap } from "@/lib/motion";
import type { Tool } from "@/lib/schemas";
import { ProbeGlyph } from "./probe-glyph";

interface InstrumentRowProps {
  tool: Tool;
}

export function InstrumentRow({ tool }: InstrumentRowProps) {
  const { reducedMotion } = useSiteMode();
  const colRef = useRef<HTMLAnchorElement>(null);
  const scanLineRef = useRef<HTMLSpanElement>(null);

  // GSAP scan-line sweep on hover (gated on !reducedMotion)
  useGSAP(
    (context) => {
      if (reducedMotion || !colRef.current || !scanLineRef.current) return;

      const col = colRef.current;
      const line = scanLineRef.current;

      gsap.set(line, { scaleY: 0, transformOrigin: "top center" });

      context.add("enter", () => {
        gsap.to(line, { scaleY: 1, duration: 0.24, ease: "power1.out" });
      });

      context.add("leave", () => {
        gsap.to(line, { scaleY: 0, duration: 0.18, ease: "power1.in" });
      });

      col.addEventListener("mouseenter", context.enter);
      col.addEventListener("mouseleave", context.leave);

      return () => {
        col.removeEventListener("mouseenter", context.enter);
        col.removeEventListener("mouseleave", context.leave);
      };
    },
    { dependencies: [reducedMotion] },
  );

  const techSummary =
    tool.techStack.length > 0
      ? tool.techStack.slice(0, 4).join(" · ")
      : "STANDALONE MODULE";

  return (
    <Link
      ref={colRef}
      href={`/tools/${tool.slug}`}
      className="group relative flex flex-col justify-between border-t border-l border-text-muted/20 p-4 sm:p-5 min-h-[290px] transition-colors duration-150 hover:bg-amber/[0.04] focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-amber"
    >
      {/* Scan-line highlight sweep — GSAP animates scaleY on this element */}
      <span
        ref={scanLineRef}
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--phosphor-amber) 9%, transparent) 0%, color-mix(in srgb, var(--phosphor-amber) 3%, transparent) 60%, transparent 100%)",
          transformOrigin: "top center",
          transform: "scaleY(0)",
        }}
        aria-hidden="true"
      />

      {/* Top edge accent bar on hover/focus */}
      <span
        className="pointer-events-none absolute top-0 left-0 right-0 h-0.5 bg-amber opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
        aria-hidden="true"
      />

      {/* 1. Header + 2. Spec Readout */}
      <div className="relative z-10">
        <div className="flex items-center justify-between gap-2">
          <span className="plate-label text-amber truncate">
            {tool.category}
          </span>
          <div className="shrink-0">
            <LifecycleBadge stage={tool.lifecycleStage} />
          </div>
        </div>

        <h3 className="plate-label mt-1.5 text-sm font-semibold text-text-primary">
          {tool.title}
        </h3>

        <p className="mt-2 font-mono text-xs leading-relaxed text-text-muted line-clamp-2 min-h-[2.45rem]">
          {tool.summary}
        </p>

        <p className="plate-label mt-2 text-text-primary truncate">
          {techSummary}
        </p>
      </div>

      {/* 3. Seeded Probe Glyph on the ruled grid */}
      <div className="relative z-10 mt-4 pt-3 border-t border-text-muted/15 flex flex-1 items-center justify-center">
        <ProbeGlyph
          slug={tool.slug}
          stage={tool.lifecycleStage}
          decorative
          className="w-full max-w-[216px] h-auto transition-transform duration-200 group-hover:scale-[1.02]"
        />
      </div>
    </Link>
  );
}
