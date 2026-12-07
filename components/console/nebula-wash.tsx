"use client";

/**
 * components/console/nebula-wash.tsx
 *
 * Phase 14F / v2 — Global Milky Way backdrop (Scene layer, Rule #9).
 *
 * - Mounted globally in `app/layout.tsx` (`fixed inset-0 -z-10 pointer-events-none`).
 * - Skips rendering on `/cosmos` (WebGL) and `GAME_ROUTES` (`/observatory`, `/outer-rim`)
 *   unless `alwaysRender` is explicitly set (used by static game briefing screens).
 * - Paints after first paint (`requestIdleCallback` with `setTimeout` fallback) via
 *   `renderMilkyWayBackdrop` in `lib/nebula/paint.ts`, once per `(preset, viewport)`.
 * - Debounces resize 120ms, caps DPR at 2, and fades in over 300ms (instant under
 *   `reducedMotion`).
 * - Parallax lives strictly in dynamically imported `NebulaWashFx` (`!reducedMotion` only).
 */

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useSiteMode } from "@/components/console/site-mode-context";
import { isGameRoute } from "@/lib/game-routes";
import {
  NEBULA_PRODUCTION_DEFAULTS,
  renderMilkyWayBackdrop,
} from "@/lib/nebula/paint";

const NebulaWashFx = dynamic(
  () => import("./nebula-wash-fx").then((mod) => mod.NebulaWashFx),
  { ssr: false },
);

export interface NebulaWashProps {
  /** Force rendering on excluded routes (e.g. static game briefing scenes). */
  alwaysRender?: boolean;
}

const PARALLAX_MAX_PX = 6;
const BLEED_PX = 12;

export function NebulaWash({ alwaysRender = false }: NebulaWashProps) {
  const pathname = usePathname();
  const { reducedMotion } = useSiteMode();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastRenderedKeyRef = useRef<string>("");
  const [hasPainted, setHasPainted] = useState(false);

  const isExcluded =
    !alwaysRender &&
    (pathname === "/cosmos" ||
      Boolean(pathname?.startsWith("/cosmos/")) ||
      Boolean(pathname?.startsWith("/dev/nebula")) ||
      isGameRoute(pathname));

  const isHome = pathname === "/";
  const presetKey = isHome ? "home" : "content";
  const intensity = isHome
    ? NEBULA_PRODUCTION_DEFAULTS.homeIntensity
    : NEBULA_PRODUCTION_DEFAULTS.contentIntensity;

  // Paint after first paint (requestIdleCallback / setTimeout fallback),
  // once per (preset, viewport), with 120ms debounced resize and DPR cap 2.
  useEffect(() => {
    if (isExcluded) {
      lastRenderedKeyRef.current = "";
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    let resizeTimer: number | null = null;
    let idleId: number | null = null;
    let timeoutId: number | null = null;
    let cancelled = false;

    const cancelScheduledPaint = () => {
      if (idleId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
        idleId = null;
      }
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    const paintIfNeeded = () => {
      if (cancelled) return;
      const target = canvasRef.current;
      if (!target) return;

      const cssW = Math.max(1, window.innerWidth + BLEED_PX * 2);
      const cssH = Math.max(1, window.innerHeight + BLEED_PX * 2);
      const dpr = Math.min(
        window.devicePixelRatio || 1,
        NEBULA_PRODUCTION_DEFAULTS.dprCap,
      );
      const renderKey = `${presetKey}:${cssW}x${cssH}x${dpr}`;

      if (lastRenderedKeyRef.current === renderKey) return;
      lastRenderedKeyRef.current = renderKey;

      renderMilkyWayBackdrop(target, {
        seed: NEBULA_PRODUCTION_DEFAULTS.seed,
        intensity,
        dustDepth: NEBULA_PRODUCTION_DEFAULTS.dustDepth,
        starDensity: NEBULA_PRODUCTION_DEFAULTS.starDensity,
        filmLift: NEBULA_PRODUCTION_DEFAULTS.filmLift,
        dprCap: NEBULA_PRODUCTION_DEFAULTS.dprCap,
        width: cssW,
        height: cssH,
      });

      setHasPainted(true);
    };

    const scheduleAfterFirstPaint = () => {
      cancelScheduledPaint();
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(
          () => {
            idleId = null;
            paintIfNeeded();
          },
          { timeout: 250 },
        );
      } else {
        timeoutId = window.setTimeout(() => {
          timeoutId = null;
          paintIfNeeded();
        }, 0);
      }
    };

    scheduleAfterFirstPaint();

    const onResize = () => {
      if (resizeTimer !== null) {
        window.clearTimeout(resizeTimer);
      }
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
        scheduleAfterFirstPaint();
      }, 120);
    };

    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      cancelled = true;
      window.removeEventListener("resize", onResize);
      if (resizeTimer !== null) {
        window.clearTimeout(resizeTimer);
      }
      cancelScheduledPaint();
    };
  }, [intensity, isExcluded, presetKey]);

  if (isExcluded) {
    return null;
  }

  const opacity = reducedMotion || hasPainted ? 1 : 0;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
    >
      <canvas
        ref={canvasRef}
        className="block"
        style={{
          width: `calc(100% + ${BLEED_PX * 2}px)`,
          height: `calc(100% + ${BLEED_PX * 2}px)`,
          marginLeft: `-${BLEED_PX}px`,
          marginTop: `-${BLEED_PX}px`,
          opacity,
          transition: reducedMotion
            ? "none"
            : "opacity 300ms ease-out",
          willChange: reducedMotion ? undefined : "transform",
        }}
      />
      {!reducedMotion && (
        <NebulaWashFx canvasRef={canvasRef} maxOffsetPx={PARALLAX_MAX_PX} />
      )}
    </div>
  );
}
