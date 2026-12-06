"use client";

/**
 * components/errors/ngc404-fx.tsx
 *
 * Phase 12 — 404 Page: NGC-404 / Mirach's Ghost (Fx layer).
 *
 * Standing Scene/Fx pattern:
 *   - Enhancement-only layer loaded exclusively via next/dynamic(..., { ssr: false })
 *     when experienceMode === "full".
 *   - Renders a Canvas 2D particle field over Ngc404Scene's glare point, nudging
 *     points fractionally toward Mirach's coordinates with pull strength
 *     increasing near the center and drawing each point as a directional streak.
 *   - Recycles particles reaching the center back to random canvas edges.
 *   - Resolves all colors dynamically from DOM CSS custom properties (no hardcoded hex).
 *   - Manually cancels requestAnimationFrame on unmount so no loop leaks across routes.
 */

import { useEffect, useRef, type RefObject } from "react";
import { useGSAP, gsap } from "@/lib/motion";

export interface Ngc404FxProps {
  stageRef: RefObject<HTMLDivElement | null>;
  glareRef: RefObject<HTMLSpanElement | null>;
  titleRef: RefObject<HTMLHeadingElement | null>;
}

interface StreakParticle {
  x: number;
  y: number;
  speedFactor: number;
  alphaScale: number;
  lineWidth: number;
  usePrimaryTint: boolean;
}

const PARTICLE_COUNT = 84;
const CENTER_RECYCLE_RADIUS = 5;
const BASE_PULL_PX_PER_SEC = 28;
const NEAR_PULL_NUMERATOR = 4200;

function spawnAtRandomEdge(width: number, height: number): { x: number; y: number } {
  const edge = Math.floor(Math.random() * 4);
  switch (edge) {
    case 0: // top
      return { x: Math.random() * width, y: 0 };
    case 1: // right
      return { x: width, y: Math.random() * height };
    case 2: // bottom
      return { x: Math.random() * width, y: height };
    default: // left
      return { x: 0, y: Math.random() * height };
  }
}

function createParticle(
  width: number,
  height: number,
  scatterAcrossCanvas: boolean,
): StreakParticle {
  const pos = scatterAcrossCanvas
    ? { x: Math.random() * width, y: Math.random() * height }
    : spawnAtRandomEdge(width, height);

  return {
    x: pos.x,
    y: pos.y,
    speedFactor: 0.75 + Math.random() * 0.55,
    alphaScale: 0.35 + Math.random() * 0.55,
    lineWidth: 0.75 + Math.random() * 0.65,
    usePrimaryTint: Math.random() < 0.28,
  };
}

export function Ngc404Fx({ stageRef, glareRef, titleRef }: Ngc404FxProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Subtle DOM title pulse managed automatically by useGSAP
  useGSAP(
    () => {
      if (!titleRef.current) return;
      gsap.to(titleRef.current, {
        opacity: 0.8,
        duration: 2.6,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    },
    { dependencies: [titleRef] },
  );

  // Raw Canvas 2D rAF loop with explicit manual cancelAnimationFrame teardown
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Resolve palette dynamically from CSS custom properties on :root
    const rootStyles = window.getComputedStyle(document.documentElement);
    const fallbackColor = window.getComputedStyle(canvas).color;
    const amberColor =
      rootStyles.getPropertyValue("--phosphor-amber").trim() || fallbackColor;
    const primaryColor =
      rootStyles.getPropertyValue("--text-primary").trim() || amberColor;

    let width = 0;
    let height = 0;
    let glareX = 0;
    let glareY = 0;
    let maxRadius = 1;
    let particles: StreakParticle[] = [];

    const syncDimensions = () => {
      const host = stageRef.current ?? canvas.parentElement;
      const rect = host?.getBoundingClientRect();
      const nextWidth = Math.max(1, Math.round(rect?.width ?? canvas.clientWidth));
      const nextHeight = Math.max(1, Math.round(rect?.height ?? canvas.clientHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(nextWidth * dpr);
      canvas.height = Math.round(nextHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Compute glare coordinates relative to the canvas host
      const glareEl = glareRef.current;
      if (glareEl && rect) {
        const glareRect = glareEl.getBoundingClientRect();
        glareX = glareRect.left + glareRect.width / 2 - rect.left;
        glareY = glareRect.top + glareRect.height / 2 - rect.top;
      } else {
        glareX = nextWidth * 0.53;
        glareY = nextHeight * 0.52;
      }

      maxRadius = Math.max(1, Math.hypot(nextWidth, nextHeight) * 0.65);

      if (particles.length === 0) {
        particles = Array.from({ length: PARTICLE_COUNT }, () =>
          createParticle(nextWidth, nextHeight, true),
        );
      } else if (width > 0 && height > 0) {
        const scaleX = nextWidth / width;
        const scaleY = nextHeight / height;
        for (const p of particles) {
          p.x *= scaleX;
          p.y *= scaleY;
        }
      }

      width = nextWidth;
      height = nextHeight;
    };

    syncDimensions();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && (stageRef.current || canvas.parentElement)) {
      resizeObserver = new ResizeObserver(syncDimensions);
      resizeObserver.observe(stageRef.current ?? (canvas.parentElement as Element));
    }
    window.addEventListener("resize", syncDimensions);

    let active = true;
    let rafId: number | null = null;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (!active) return;

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = "round";

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const dx = glareX - p.x;
        const dy = glareY - p.y;
        const dist = Math.hypot(dx, dy);

        if (dist <= CENTER_RECYCLE_RADIUS) {
          const edgePos = spawnAtRandomEdge(width, height);
          p.x = edgePos.x;
          p.y = edgePos.y;
          continue;
        }

        const ux = dx / dist;
        const uy = dy / dist;

        // Pull strength increases the closer the particle gets to the glare center
        const pullSpeed =
          (BASE_PULL_PX_PER_SEC + NEAR_PULL_NUMERATOR / Math.max(dist, 16)) *
          p.speedFactor;
        const step = Math.min(dist, pullSpeed * dt);

        p.x += ux * step;
        p.y += uy * step;

        // Stretch each point along its travel vector into a gravitational streak
        const streakLen = Math.min(dist, Math.max(4, pullSpeed * 0.11));
        const tailX = p.x - ux * streakLen;
        const tailY = p.y - uy * streakLen;

        // Brightness rises near the glare and softly tapers right at the core
        const proximity = 1 - Math.min(1, dist / maxRadius);
        const coreFade = Math.min(1, dist / 24);
        const alpha = Math.min(0.9, (0.18 + proximity * 0.65) * p.alphaScale * coreFade);

        ctx.globalAlpha = alpha;
        ctx.strokeStyle = p.usePrimaryTint ? primaryColor : amberColor;
        ctx.lineWidth = p.lineWidth;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      active = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      resizeObserver?.disconnect();
      window.removeEventListener("resize", syncDimensions);
    };
  }, [stageRef, glareRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
