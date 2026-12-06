/**
 * components/instruments/probe-glyph.tsx
 *
 * SVG renderer for deterministic procedural probe glyphs (Phase 14E).
 * Consumes `makeProbeGlyphSpec()` and `buildProbeSvgPrimitives()` from
 * `lib/glyphs/probe-glyph.ts` — zero hardcoded colors, zero lifecycle
 * branching in JSX.
 */

import { useMemo } from "react";
import {
  buildProbeSvgPrimitives,
  makeProbeGlyphSpec,
  type ProbeGlyphSpec,
} from "@/lib/glyphs/probe-glyph";
import type { LifecycleStage } from "@/lib/schemas";

export interface ProbeGlyphProps {
  slug: string;
  stage: LifecycleStage;
  /** Optional pre-built spec (useful for dev matrices inspecting spec fields). */
  spec?: ProbeGlyphSpec;
  /** Decorative by default when rendered beside a tool title/link. */
  decorative?: boolean;
  /** Accessible label used when `decorative` is false. */
  label?: string;
  className?: string;
}

export function ProbeGlyph({
  slug,
  stage,
  spec: providedSpec,
  decorative = true,
  label,
  className = "",
}: ProbeGlyphProps) {
  const svg = useMemo(() => {
    const spec = providedSpec ?? makeProbeGlyphSpec(slug, stage);
    return buildProbeSvgPrimitives(spec, stage);
  }, [providedSpec, slug, stage]);

  return (
    <svg
      viewBox={svg.viewBox}
      width={svg.width}
      height={svg.height}
      aria-hidden={decorative ? true : undefined}
      role={decorative ? undefined : "img"}
      aria-label={
        decorative
          ? undefined
          : (label ?? `Probe schematic for ${slug} (${stage})`)
      }
      focusable="false"
      className={`select-none overflow-visible ${className}`}
    >
      <g opacity={svg.style.opacity}>
        {svg.primitives.map((primitive) => (
          <path
            key={primitive.id}
            d={primitive.d}
            stroke={primitive.stroke}
            strokeWidth={primitive.strokeWidth}
            strokeDasharray={primitive.strokeDasharray}
            strokeOpacity={primitive.strokeOpacity}
            fill={primitive.fill ?? "none"}
            fillOpacity={primitive.fillOpacity ?? 0}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
    </svg>
  );
}
