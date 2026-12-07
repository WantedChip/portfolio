"use client";

/**
 * components/solar-system/solar-system-scene.tsx
 *
 * Phase 14C — Oblique Orbital Stage (Scene layer, Rule #9 + D7).
 *
 * Standing Scene/Fx rules:
 *   - ZERO GSAP imports and ZERO `SolarSystemFx` imports.
 *   - Complete, standalone static experience under `reducedMotion`:
 *     (a) Paints the oblique solar system `<canvas>` ONCE on mount/resize
 *         (and on static link hover/focus) with all bodies at seeded `restAngle`
 *         and `time = 0` via `renderObliqueStage` + `drawPlanet2D`.
 *     (b) Renders a semantic `<ol>` of projects as real keyboard-focusable
 *         `<Link href="/projects/[slug]">` elements positioned adjacent to
 *         each body (zero overlapping hitboxes).
 *   - Exposes `containerRef`, `canvasRef`, `itemRefs`, and `layouts` so
 *     `SolarSystemFx` attaches to the exact same DOM elements without duplicate
 *     canvases or React `setState` per frame.
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type MutableRefObject,
  type ReactNode,
  type RefObject,
} from "react";
import Link from "next/link";
import { formatCatalogMonthYear } from "@/lib/planets/layout";
import { readTokens, type PlanetTokens } from "@/lib/planets/tokens";
import type { Project } from "@/lib/schemas";
import {
  buildStageLayouts,
  measureLabelSizes,
  positionStageLabels,
  renderObliqueStage,
  type StageProjectLayout,
} from "./render-stage";

export interface SolarSystemSceneProps {
  projects: Project[];
  containerRef: RefObject<HTMLDivElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  itemRefs: MutableRefObject<Map<string, HTMLLIElement>>;
  layouts?: StageProjectLayout[];
  hoveredSlug: string | null;
  onHoverChange?: (slug: string | null) => void;
  /** True when SolarSystemFx is active and owns ongoing canvas repaints. */
  activeFx?: boolean;
  /** Optional Fx layer slot (null under reducedMotion). */
  fxLayer?: ReactNode;
  className?: string;
}

export function SolarSystemScene({
  projects,
  containerRef,
  canvasRef,
  itemRefs,
  layouts: externalLayouts,
  hoveredSlug,
  onHoverChange,
  activeFx = false,
  fxLayer,
  className = "",
}: SolarSystemSceneProps) {
  const tokensRef = useRef<PlanetTokens | null>(null);
  const monoFontRef = useRef<string>(
    "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  );

  const internalLayouts = useMemo(
    () => externalLayouts ?? buildStageLayouts(projects),
    [externalLayouts, projects],
  );

  const setItemRef = useCallback(
    (slug: string) => (el: HTMLLIElement | null) => {
      if (el) {
        itemRefs.current.set(slug, el);
      } else {
        itemRefs.current.delete(slug);
      }
    },
    [itemRefs],
  );

  const paintStaticFrame = useCallback(
    (highlightSlug: string | null) => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width || container.clientWidth));
      const height = Math.max(1, Math.round(rect.height || container.clientHeight));
      if (width <= 1 || height <= 1) return;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const pixelW = Math.round(width * dpr);
      const pixelH = Math.round(height * dpr);
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }

      if (!tokensRef.current) {
        tokensRef.current = readTokens(canvas);
        const computedMono = window
          .getComputedStyle(document.documentElement)
          .getPropertyValue("--font-mono")
          .trim();
        if (computedMono) {
          monoFontRef.current = `${computedMono}, ui-monospace, monospace`;
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isFloating = window.innerWidth >= 640;
      const labelSizes = isFloating
        ? measureLabelSizes(itemRefs.current)
        : undefined;
      const { placements } = renderObliqueStage(ctx, {
        width,
        height,
        dpr,
        tokens: tokensRef.current,
        layouts: internalLayouts,
        time: 0,
        hoveredSlug: highlightSlug,
        monoFont: monoFontRef.current,
        labelSizes,
        trajectoryProgress: 1,
        floatingLabels: isFloating,
      });

      positionStageLabels(placements, itemRefs.current);
    },
    [canvasRef, containerRef, internalLayouts, itemRefs],
  );

  // Paint immediately once on initial mount so there is never a blank frame
  // while an async Fx chunk is downloading, and reset when projects change.
  useEffect(() => {
    paintStaticFrame(hoveredSlug);
    // Only re-run here when layouts change or on first mount; hover/resize
    // updates are managed by the static-mode effect below when !activeFx.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [internalLayouts]);

  // Static mode (reducedMotion / no Fx): own ResizeObserver and hover repaints.
  // When activeFx is true, SolarSystemFx owns resize & per-frame painting.
  useEffect(() => {
    if (activeFx) return;

    paintStaticFrame(hoveredSlug);

    const container = containerRef.current;
    if (!container) return;

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        paintStaticFrame(hoveredSlug);
      });
      resizeObserver.observe(container);
    }

    const handleWindowResize = () => paintStaticFrame(hoveredSlug);
    window.addEventListener("resize", handleWindowResize);

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", handleWindowResize);
    };
  }, [activeFx, containerRef, hoveredSlug, paintStaticFrame]);

  return (
    <div
      className={`relative flex w-full flex-col sm:block sm:h-full ${className}`}
      role="region"
      aria-label="Oblique orbital solar system of projects"
    >
      <div
        ref={containerRef}
        className="relative h-[300px] w-full overflow-hidden sm:h-full"
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="block h-full w-full"
        />
      </div>

      {projects.length > 0 ? (
        <ol
          aria-label="Projects in orbit"
          className="m-0 flex list-none flex-col gap-2.5 border-t border-text-muted/20 p-3 sm:pointer-events-none sm:absolute sm:inset-0 sm:block sm:border-t-0 sm:p-0"
        >
          {projects.map((project) => {
            const isHovered = hoveredSlug === project.slug;
            const monYy = formatCatalogMonthYear(project.startDate);
            return (
              <li
                key={project.slug}
                ref={setItemRef(project.slug)}
                className="sm:pointer-events-none sm:absolute sm:left-0 sm:top-0 sm:will-change-transform"
              >
                <Link
                  href={`/projects/${project.slug}`}
                  onMouseEnter={() => onHoverChange?.(project.slug)}
                  onMouseLeave={() => onHoverChange?.(null)}
                  onFocus={() => onHoverChange?.(project.slug)}
                  onBlur={() => onHoverChange?.(null)}
                  className={`pointer-events-auto inline-flex flex-col gap-0.5 py-1.5 sm:py-0.5 px-1 font-mono text-[11px] leading-tight whitespace-nowrap transition-opacity duration-150 focus:outline-none focus-visible:ring-1 ${
                    isHovered ? "opacity-100" : "opacity-95 hover:opacity-100"
                  }`}
                  style={
                    {
                      "--tw-ring-color": "var(--phosphor-amber)",
                      textShadow:
                        "0 0 6px var(--void-black), 0 0 3px var(--void-black), 0 1px 2px var(--void-black)",
                    } as React.CSSProperties
                  }
                >
                  <span className="tracking-[var(--tracking-label)] text-amber">
                    {project.catalogNumber} · {monYy}
                  </span>
                  <span
                    className={`tracking-[var(--tracking-label)] transition-colors duration-150 ${
                      isHovered
                        ? "text-amber underline decoration-amber/60 underline-offset-2"
                        : "text-text-primary"
                    }`}
                  >
                    {project.title}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p className="plate-label text-text-muted">
            NO PROJECTS IN ORBIT
          </p>
        </div>
      )}

      {fxLayer}
    </div>
  );
}
