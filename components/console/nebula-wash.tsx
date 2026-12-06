"use client";

/**
 * components/console/nebula-wash.tsx
 *
 * Phase 14F — Global atmospheric nebula wash & sparse starfield backdrop.
 *
 * - Mounted globally in `app/layout.tsx` (`fixed inset-0 -z-10 pointer-events-none`).
 * - Skips rendering on `/cosmos` (WebGL) and `GAME_ROUTES` (`/observatory`, `/outer-rim`)
 *   unless `alwaysRender` is explicitly set (used by static game briefing screens).
 * - Paints a single <canvas> ONCE on mount/resize (zero per-frame canvas redraws).
 * - Resolves all colors dynamically from DOM CSS tokens via `readTokens()`.
 * - Static under `reducedMotion`; applies a slow CSS-transitioned pointer parallax
 *   (<= 6px) when motion is permitted, with zero rAF loops.
 */

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useSiteMode } from "@/components/console/site-mode-context";
import { isGameRoute } from "@/lib/game-routes";
import { createSeededRng } from "@/lib/planets/seed";
import { readTokens, withAlpha } from "@/lib/planets/tokens";

export interface NebulaWashProps {
  /** Force rendering on excluded routes (e.g. static game briefing scenes). */
  alwaysRender?: boolean;
}

const PARALLAX_MAX_PX = 6;
const BLEED_PX = 12;

function paintNebulaCanvas(canvas: HTMLCanvasElement, width: number, height: number): void {
  const ctx = canvas.getContext("2d");
  if (!ctx || width <= 0 || height <= 0) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const tokens = readTokens();
  const nebulaBlue = tokens.nebulaBlue;
  const nebulaBlueHi = tokens.nebulaBlueHi;
  const starPalette = [tokens.parchment, tokens.starCore, tokens.textPrimary].filter(Boolean);

  const rng = createSeededRng("nebula-wash-plate-14f");
  const minDim = Math.min(width, height);
  const maxDim = Math.max(width, height);

  // Primary soft radial blobs in --nebula-blue (<= 30% opacity)
  if (nebulaBlue) {
    const blobCount = 6;
    for (let i = 0; i < blobCount; i++) {
      const cx = (0.08 + rng() * 0.84) * width;
      const cy = (0.08 + rng() * 0.84) * height;
      const radius = maxDim * (0.28 + rng() * 0.28);
      const peakAlpha = 0.16 + rng() * 0.12; // 0.16..0.28 <= 0.30

      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grad.addColorStop(0, withAlpha(nebulaBlue, peakAlpha));
      grad.addColorStop(0.55, withAlpha(nebulaBlue, peakAlpha * 0.42));
      grad.addColorStop(1, withAlpha(nebulaBlue, 0));

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Secondary highlight radial blobs in --nebula-blue-hi (<= 18% opacity)
  if (nebulaBlueHi) {
    const hiCount = 4;
    for (let i = 0; i < hiCount; i++) {
      const cx = (0.12 + rng() * 0.76) * width;
      const cy = (0.12 + rng() * 0.76) * height;
      const radius = minDim * (0.24 + rng() * 0.26);
      const peakAlpha = 0.09 + rng() * 0.07; // 0.09..0.16 <= 0.18

      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grad.addColorStop(0, withAlpha(nebulaBlueHi, peakAlpha));
      grad.addColorStop(0.5, withAlpha(nebulaBlueHi, peakAlpha * 0.35));
      grad.addColorStop(1, withAlpha(nebulaBlueHi, 0));

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sparse starfield specks in --parchment / --star-core / --text-primary
  if (starPalette.length > 0) {
    const starCount = width < 640 ? 44 : 76;
    for (let i = 0; i < starCount; i++) {
      const x = rng() * width;
      const y = rng() * height;
      const r = 0.45 + rng() * 0.8;
      const alpha = 0.14 + rng() * 0.42;
      const color = starPalette[Math.floor(rng() * starPalette.length)]!;

      ctx.fillStyle = withAlpha(color, alpha);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function NebulaWash({ alwaysRender = false }: NebulaWashProps) {
  const pathname = usePathname();
  const { reducedMotion } = useSiteMode();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const isExcluded =
    !alwaysRender &&
    (pathname === "/cosmos" ||
      Boolean(pathname?.startsWith("/cosmos/")) ||
      isGameRoute(pathname));

  // Paint once on mount and repaint only when viewport dimensions actually change
  useEffect(() => {
    if (isExcluded) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    let lastW = 0;
    let lastH = 0;
    let resizeTimer: number | null = null;

    const syncPaint = () => {
      const w = Math.max(1, window.innerWidth + BLEED_PX * 2);
      const h = Math.max(1, window.innerHeight + BLEED_PX * 2);
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      paintNebulaCanvas(canvas, w, h);
    };

    syncPaint();

    const onResize = () => {
      if (resizeTimer !== null) {
        window.clearTimeout(resizeTimer);
      }
      resizeTimer = window.setTimeout(syncPaint, 120);
    };

    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      if (resizeTimer !== null) {
        window.clearTimeout(resizeTimer);
      }
    };
  }, [isExcluded]);

  // Subtle CSS-composited pointer parallax when motion is permitted (zero rAF / canvas repaints)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (isExcluded || reducedMotion) {
      canvas.style.transform = "translate3d(0px, 0px, 0)";
      return;
    }

    const onPointerMove = (e: PointerEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const nx = (e.clientX / w - 0.5) * 2;
      const ny = (e.clientY / h - 0.5) * 2;
      const tx = (-nx * PARALLAX_MAX_PX).toFixed(2);
      const ty = (-ny * PARALLAX_MAX_PX).toFixed(2);
      canvas.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [isExcluded, reducedMotion]);

  if (isExcluded) {
    return null;
  }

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
          transition: reducedMotion
            ? undefined
            : "transform 1.1s cubic-bezier(0.22, 1, 0.36, 1)",
          willChange: reducedMotion ? undefined : "transform",
        }}
      />
    </div>
  );
}
