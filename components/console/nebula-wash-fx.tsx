"use client";

/**
 * components/console/nebula-wash-fx.tsx
 *
 * Phase 14 / v2 — Fx enhancement layer for NebulaWash (Rule #9).
 *
 * Dynamically imported via `next/dynamic(..., { ssr: false })` inside `NebulaWash`
 * ONLY when `!reducedMotion` (Full mode only; zero bundle or listeners under
 * reduced motion / Calm).
 *
 * Applies rAF-throttled pointer parallax via direct `style.transform` mutation
 * and cleans up both the `pointermove` listener and pending animation frame.
 */

import { useEffect, type RefObject } from "react";

export interface NebulaWashFxProps {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  maxOffsetPx?: number;
}

export function NebulaWashFx({
  canvasRef,
  maxOffsetPx = 6,
}: NebulaWashFxProps) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let rafId: number | null = null;
    let targetX = 0;
    let targetY = 0;

    const applyTransform = () => {
      rafId = null;
      canvas.style.transform = `translate3d(${targetX.toFixed(2)}px, ${targetY.toFixed(2)}px, 0)`;
    };

    const onPointerMove = (e: PointerEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const nx = (e.clientX / w - 0.5) * 2;
      const ny = (e.clientY / h - 0.5) * 2;
      targetX = -nx * maxOffsetPx;
      targetY = -ny * maxOffsetPx;

      if (rafId === null) {
        rafId = window.requestAnimationFrame(applyTransform);
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      canvas.style.transform = "translate3d(0px, 0px, 0)";
    };
  }, [canvasRef, maxOffsetPx]);

  return null;
}

export default NebulaWashFx;
