"use client";

/**
 * components/solar-system/solar-system.tsx
 *
 * Phase 14C — Projects Oblique Orbital Stage coordinator (Rule #9 Scene/Fx split).
 *
 * - Always renders `SolarSystemScene` (static paint-once canvas + semantic `<ol>` links).
 * - Dynamically imports `SolarSystemFx` with `ssr: false` ONLY when `!reducedMotion`,
 *   so reduced-motion users download zero `SolarSystemFx` / GSAP ticker chunk.
 * - Zero lifecycle branching here (handled exclusively inside `lib/planets/draw2d.ts`
 *   and `LifecycleBadge`).
 */

import { useCallback, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useSiteMode } from "@/components/console/site-mode-context";
import type { Project } from "@/lib/schemas";
import { buildStageLayouts } from "./render-stage";
import { SolarSystemScene } from "./solar-system-scene";

const SolarSystemFx = dynamic(() => import("./solar-system-fx"), {
  ssr: false,
});

export interface SolarSystemProps {
  projects: Project[];
  /** Optional hover/focus callback for external telemetry (e.g. Phase 14D scale bar). */
  onHoverProject?: (project: Project | null) => void;
  className?: string;
}

export function SolarSystem({
  projects,
  onHoverProject,
  className = "",
}: SolarSystemProps) {
  const { reducedMotion } = useSiteMode();
  const fxEnabled = !reducedMotion;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const itemRefs = useRef<Map<string, HTMLLIElement>>(new Map());

  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);

  const layouts = useMemo(() => buildStageLayouts(projects), [projects]);

  const projectBySlug = useMemo(
    () => new Map(projects.map((p) => [p.slug, p])),
    [projects],
  );

  const handleHoverChange = useCallback(
    (slug: string | null) => {
      setHoveredSlug(slug);
      if (onHoverProject) {
        onHoverProject(slug ? (projectBySlug.get(slug) ?? null) : null);
      }
    },
    [onHoverProject, projectBySlug],
  );

  return (
    <SolarSystemScene
      projects={projects}
      containerRef={containerRef}
      canvasRef={canvasRef}
      itemRefs={itemRefs}
      layouts={layouts}
      hoveredSlug={hoveredSlug}
      onHoverChange={handleHoverChange}
      activeFx={fxEnabled}
      className={className}
      fxLayer={
        fxEnabled ? (
          <SolarSystemFx
            containerRef={containerRef}
            canvasRef={canvasRef}
            itemRefs={itemRefs}
            layouts={layouts}
            hoveredSlug={hoveredSlug}
            onHoverChange={handleHoverChange}
          />
        ) : null
      }
    />
  );
}
