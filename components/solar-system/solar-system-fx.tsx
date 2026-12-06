"use client";

/**
 * components/solar-system/solar-system-fx.tsx
 *
 * Phase 14C — Oblique Orbital Stage (Fx enhancement layer, Rule #9).
 *
 * Dynamically imported via `next/dynamic(..., { ssr: false })` inside
 * `SolarSystem` ONLY when `!reducedMotion`.
 *
 * Responsibilities:
 *   - Attaches to SolarSystemScene's existing `containerRef`, `canvasRef`, and
 *     `<ol>` `itemRefs` without creating duplicate canvases or hitboxes.
 *   - Creates one `useGSAP` tween per non-remnant body on an angle value
 *     (`ease: "none"`, `repeat: -1`, `duration` from `layoutProject`).
 *   - Runs a single `renderObliqueStage` draw call per frame via `gsap.ticker`.
 *   - Updates `<ol>` DOM label positions directly via `el.style.transform`
 *     inside the ticker (zero React `setState` per frame).
 *   - Handles resize via `ResizeObserver` (DPR capped at 2) and pauses
 *     ticker/tweens when `document.hidden` or offscreen (`IntersectionObserver`).
 *   - Pointer hit-testing on `<canvas>` (1.3× body radius) highlights hovered
 *     orbits and routes clicks to `/projects/[slug]`.
 */

import {
  useEffect,
  useLayoutEffect,
  useRef,
  type MutableRefObject,
  type RefObject,
} from "react";
import { useRouter } from "next/navigation";
import { gsap, useGSAP } from "@/lib/motion";
import { readTokens, type PlanetTokens } from "@/lib/planets/tokens";
import {
  measureLabelSizes,
  positionStageLabels,
  renderObliqueStage,
  type LabelBoxEstimate,
  type StageBodyPosition,
  type StageProjectLayout,
} from "./render-stage";

export interface SolarSystemFxProps {
  containerRef: RefObject<HTMLDivElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  itemRefs: MutableRefObject<Map<string, HTMLLIElement>>;
  layouts: StageProjectLayout[];
  hoveredSlug: string | null;
  onHoverChange?: (slug: string | null) => void;
}

interface AngleEntry {
  slug: string;
  angle: number;
}

const HIT_RADIUS_MULTIPLIER = 1.3;

export function SolarSystemFx({
  containerRef,
  canvasRef,
  itemRefs,
  layouts,
  hoveredSlug,
  onHoverChange,
}: SolarSystemFxProps) {
  const router = useRouter();

  const routerRef = useRef(router);
  const hoveredSlugRef = useRef<string | null>(hoveredSlug);
  const onHoverChangeRef = useRef(onHoverChange);
  const layoutsRef = useRef(layouts);

  const tokensRef = useRef<PlanetTokens | null>(null);
  const monoFontRef = useRef<string>(
    "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  );

  const sizeRef = useRef<{ width: number; height: number; dpr: number }>({
    width: 0,
    height: 0,
    dpr: 1,
  });

  const angleEntriesRef = useRef<AngleEntry[]>([]);
  const angleMapRef = useRef<Map<string, number>>(new Map());
  const trajectoryProgressRef = useRef<{ value: number }>({ value: 0 });
  const tweensRef = useRef<gsap.core.Tween[]>([]);
  const latestBodiesRef = useRef<StageBodyPosition[]>([]);
  const labelSizesRef = useRef<Map<string, LabelBoxEstimate>>(new Map());
  const lastCanvasHoverRef = useRef<string | null>(null);

  const elapsedSecRef = useRef(0);
  const isHiddenRef = useRef(false);
  const isVisibleRef = useRef(true);
  const isPausedRef = useRef(false);

  useLayoutEffect(() => {
    routerRef.current = router;
    hoveredSlugRef.current = hoveredSlug;
    onHoverChangeRef.current = onHoverChange;
    layoutsRef.current = layouts;
  });

  // One GSAP tween per non-remnant body on its orbital angle
  useGSAP(
    () => {
      const entries: AngleEntry[] = [];
      const tweens: gsap.core.Tween[] = [];
      const angleMap = angleMapRef.current;
      angleMap.clear();

      for (let i = 0; i < layouts.length; i++) {
        const { project, layout } = layouts[i];
        const entry: AngleEntry = {
          slug: project.slug,
          angle: layout.restAngle,
        };
        entries.push(entry);
        angleMap.set(project.slug, entry.angle);

        if (project.lifecycleStage !== "remnant") {
          const tween = gsap.to(entry, {
            angle: layout.restAngle + Math.PI * 2,
            duration: layout.period,
            ease: "none",
            repeat: -1,
          });
          tweens.push(tween);
        }
      }

      angleEntriesRef.current = entries;

      // Animate `supersedes` trajectories from 0 -> 1 on initial mount/reveal
      trajectoryProgressRef.current.value = 0;
      const trajectoryTween = gsap.to(trajectoryProgressRef.current, {
        value: 1,
        duration: 1.4,
        ease: "power2.out",
      });
      tweens.push(trajectoryTween);

      tweensRef.current = tweens;

      if (isPausedRef.current) {
        for (let i = 0; i < tweens.length; i++) {
          tweens[i].pause();
        }
      }

      return () => {
        tweensRef.current = [];
      };
    },
    {
      dependencies: [layouts],
      scope: containerRef,
    },
  );

  // Ticker draw loop, ResizeObserver, visibility/intersection pause, and canvas pointer interaction
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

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

    const drawFrame = () => {
      const { width, height, dpr } = sizeRef.current;
      if (width <= 1 || height <= 1 || !tokensRef.current) return;

      const entries = angleEntriesRef.current;
      const angleMap = angleMapRef.current;
      for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        angleMap.set(e.slug, e.angle);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isFloating = window.innerWidth >= 640;
      const { bodies, placements } = renderObliqueStage(ctx, {
        width,
        height,
        dpr,
        tokens: tokensRef.current,
        layouts: layoutsRef.current,
        angles: angleMap,
        time: elapsedSecRef.current,
        hoveredSlug: hoveredSlugRef.current,
        monoFont: monoFontRef.current,
        labelSizes: isFloating ? labelSizesRef.current : undefined,
        trajectoryProgress: trajectoryProgressRef.current.value,
        floatingLabels: isFloating,
      });

      latestBodiesRef.current = bodies;

      positionStageLabels(placements, itemRefs.current);
    };

    const syncDimensions = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width || container.clientWidth));
      const height = Math.max(1, Math.round(rect.height || container.clientHeight));
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      const pixelW = Math.round(width * dpr);
      const pixelH = Math.round(height * dpr);
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }

      sizeRef.current = { width, height, dpr };
      labelSizesRef.current = measureLabelSizes(itemRefs.current);
      drawFrame();
    };

    const onTick = (_time: number, deltaTimeMs: number) => {
      if (isPausedRef.current) return;
      // GSAP ticker deltaTime is in milliseconds; clamp spikes on resume
      const dtSec = Math.min(0.1, Math.max(0, deltaTimeMs / 1000));
      elapsedSecRef.current += dtSec;
      drawFrame();
    };

    const syncPauseState = () => {
      const shouldPause = isHiddenRef.current || !isVisibleRef.current;
      if (shouldPause === isPausedRef.current) return;
      isPausedRef.current = shouldPause;

      const tweens = tweensRef.current;
      if (shouldPause) {
        for (let i = 0; i < tweens.length; i++) {
          tweens[i].pause();
        }
        gsap.ticker.remove(onTick);
      } else {
        for (let i = 0; i < tweens.length; i++) {
          tweens[i].resume();
        }
        gsap.ticker.add(onTick);
        drawFrame();
      }
    };

    syncDimensions();
    isHiddenRef.current = typeof document !== "undefined" ? document.hidden : false;

    if (!isHiddenRef.current) {
      gsap.ticker.add(onTick);
    } else {
      isPausedRef.current = true;
    }

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(syncDimensions);
      resizeObserver.observe(container);
    }
    window.addEventListener("resize", syncDimensions);

    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          isVisibleRef.current = entry.isIntersecting;
          syncPauseState();
        },
        { threshold: 0.01 },
      );
      intersectionObserver.observe(container);
    }

    const handleVisibilityChange = () => {
      isHiddenRef.current = document.hidden;
      syncPauseState();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Canvas pointer hit-testing (1.3× visual radius; ignores <ol> link clicks)
    const findNearestBody = (clientX: number, clientY: number): StageBodyPosition | null => {
      const rect = canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;

      let best: StageBodyPosition | null = null;
      let bestDist = Infinity;
      const bodies = latestBodiesRef.current;

      for (let i = bodies.length - 1; i >= 0; i--) {
        const b = bodies[i];
        const hitRadius = b.radius * HIT_RADIUS_MULTIPLIER;
        const dist = Math.hypot(px - b.x, py - b.y);
        if (dist <= hitRadius && dist < bestDist) {
          bestDist = dist;
          best = b;
        }
      }
      return best;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.target !== canvas) return;
      const hit = findNearestBody(e.clientX, e.clientY);
      const nextSlug = hit?.slug ?? null;
      if (nextSlug !== lastCanvasHoverRef.current) {
        lastCanvasHoverRef.current = nextSlug;
        canvas.style.cursor = nextSlug ? "pointer" : "";
        onHoverChangeRef.current?.(nextSlug);
      }
    };

    const handlePointerLeave = () => {
      if (lastCanvasHoverRef.current !== null) {
        lastCanvasHoverRef.current = null;
        canvas.style.cursor = "";
        onHoverChangeRef.current?.(null);
      }
    };

    const handleClick = (e: MouseEvent) => {
      if (e.target !== canvas) return;
      const hit = findNearestBody(e.clientX, e.clientY);
      if (hit) {
        routerRef.current.push(`/projects/${hit.slug}`);
      }
    };

    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerleave", handlePointerLeave);
    canvas.addEventListener("click", handleClick);

    return () => {
      gsap.ticker.remove(onTick);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      window.removeEventListener("resize", syncDimensions);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      canvas.removeEventListener("pointermove", handlePointerMove);
      canvas.removeEventListener("pointerleave", handlePointerLeave);
      canvas.removeEventListener("click", handleClick);
      canvas.style.cursor = "";
    };
  }, [canvasRef, containerRef, itemRefs]);

  return null;
}

export default SolarSystemFx;
