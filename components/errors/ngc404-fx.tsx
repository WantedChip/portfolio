"use client";

/**
 * components/errors/ngc404-fx.tsx
 *
 * Phase 12 + Task 3 — 404 Page: NGC-404 / Mirach's Ghost (Fx layer).
 *
 * Standing Scene/Fx pattern (Rule #9):
 *   - Enhancement-only layer loaded exclusively via next/dynamic(..., { ssr: false })
 *     when experienceMode === "full".
 *   - Renders a Canvas 2D particle field over Ngc404Scene's glare point:
 *     1) Inward gravitational pull streaks accelerating toward Mirach's glare.
 *     2) Hyperbolic gravitational slingshot particles that whip past Mirach and
 *        get flung outward across the void toward the distant Outer Rim sector.
 *   - When `slingshotting` is triggered, runs a GSAP + full-viewport radial warp
 *     throw animation that launches the user into `/outer-rim`.
 *   - Resolves all colors dynamically from DOM CSS custom properties (no hardcoded hex).
 *   - Manually cancels all requestAnimationFrame loops on unmount so nothing leaks.
 */

import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { useGSAP, gsap } from "@/lib/motion";
import { useSound } from "@/lib/audio";

export interface Ngc404FxProps {
  rootRef: RefObject<HTMLDivElement | null>;
  stageRef: RefObject<HTMLDivElement | null>;
  glareRef: RefObject<HTMLSpanElement | null>;
  titleRef: RefObject<HTMLHeadingElement | null>;
  slingshotting?: boolean;
  onSlingshotComplete?: () => void;
}

interface StreakParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  speedFactor: number;
  alphaScale: number;
  lineWidth: number;
  tint: "amber" | "primary" | "green";
  mode: "pull" | "slingshot";
}

interface WarpStreak {
  angle: number;
  dist: number;
  speed: number;
  length: number;
  alpha: number;
  isGreen: boolean;
}

const PARTICLE_COUNT = 88;
const CENTER_RECYCLE_RADIUS = 5;
const BASE_PULL_PX_PER_SEC = 28;
const NEAR_PULL_NUMERATOR = 4200;

function spawnAtRandomEdge(width: number, height: number): { x: number; y: number } {
  const edge = Math.floor(Math.random() * 4);
  switch (edge) {
    case 0:
      return { x: Math.random() * width, y: 0 };
    case 1:
      return { x: width, y: Math.random() * height };
    case 2:
      return { x: Math.random() * width, y: height };
    default:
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

  const tintRoll = Math.random();
  return {
    x: pos.x,
    y: pos.y,
    vx: 0,
    vy: 0,
    speedFactor: 0.75 + Math.random() * 0.55,
    alphaScale: 0.35 + Math.random() * 0.55,
    lineWidth: 0.75 + Math.random() * 0.65,
    tint: tintRoll < 0.25 ? "primary" : "amber",
    mode: "pull",
  };
}

export function Ngc404Fx({
  rootRef,
  stageRef,
  glareRef,
  titleRef,
  slingshotting = false,
  onSlingshotComplete,
}: Ngc404FxProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const warpOverlayRef = useRef<HTMLDivElement>(null);
  const warpCanvasRef = useRef<HTMLCanvasElement>(null);
  const warpLabelRef = useRef<HTMLSpanElement>(null);

  const { play: playWarp } = useSound("/audio/calibrate-confirm.mp3");
  const playWarpRef = useRef(playWarp);
  const onCompleteRef = useRef(onSlingshotComplete);

  useLayoutEffect(() => {
    playWarpRef.current = playWarp;
    onCompleteRef.current = onSlingshotComplete;
  });

  // Subtle DOM title pulse managed automatically by useGSAP
  useGSAP(
    () => {
      if (!titleRef.current || slingshotting) return;
      gsap.to(titleRef.current, {
        opacity: 0.8,
        duration: 2.6,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    },
    { dependencies: [titleRef, slingshotting] },
  );

  // Full-screen gravitational slingshot throw transition when triggered
  useGSAP(
    () => {
      if (!slingshotting) return;
      playWarpRef.current();

      const tl = gsap.timeline({
        onComplete: () => onCompleteRef.current?.(),
      });

      if (stageRef.current) {
        tl.to(
          stageRef.current,
          {
            scale: 1.24,
            duration: 0.42,
            ease: "power2.in",
          },
          0,
        );
      }

      if (rootRef.current) {
        tl.to(
          rootRef.current,
          {
            opacity: 0.15,
            scale: 1.06,
            duration: 0.55,
            ease: "power2.in",
          },
          0.18,
        );
      }

      if (warpOverlayRef.current) {
        tl.fromTo(
          warpOverlayRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.35, ease: "power2.out" },
          0.12,
        );
      }

      if (warpLabelRef.current) {
        tl.fromTo(
          warpLabelRef.current,
          { opacity: 0, letterSpacing: "0.4em" },
          { opacity: 1, letterSpacing: "0.2em", duration: 0.3, ease: "power2.out" },
          0.2,
        );
      }

      // Hold warp streaks briefly so the throw feels physical across the cosmos
      tl.to({}, { duration: 0.4 });
    },
    { dependencies: [slingshotting] },
  );

  // Stage Canvas 2D rAF loop: gravitational pull + outward slingshot flings
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rootStyles = window.getComputedStyle(document.documentElement);
    const fallbackColor = window.getComputedStyle(canvas).color;
    const amberColor =
      rootStyles.getPropertyValue("--phosphor-amber").trim() || fallbackColor;
    const primaryColor =
      rootStyles.getPropertyValue("--text-primary").trim() || amberColor;
    const greenColor =
      rootStyles.getPropertyValue("--phosphor-green").trim() || amberColor;

    let width = 0;
    let height = 0;
    let glareX = 0;
    let glareY = 0;
    let targetX = 0;
    let targetY = 0;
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

      const glareEl = glareRef.current;
      if (glareEl && rect) {
        const glareRect = glareEl.getBoundingClientRect();
        glareX = glareRect.left + glareRect.width / 2 - rect.left;
        glareY = glareRect.top + glareRect.height / 2 - rect.top;
      } else {
        glareX = nextWidth * 0.53;
        glareY = nextHeight * 0.52;
      }

      // Distant Outer Rim target coordinate in upper-right of the SVG plate (356/400, 46/300)
      targetX = nextWidth * 0.89;
      targetY = nextHeight * 0.153;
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

        if (p.mode === "slingshot") {
          // Hyperbolic ejection flung outward toward the distant cosmos marker
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 1 + 1.35 * dt;
          p.vy *= 1 + 1.35 * dt;

          const speed = Math.hypot(p.vx, p.vy) || 1;
          const ux = p.vx / speed;
          const uy = p.vy / speed;
          const streakLen = Math.min(28, Math.max(8, speed * 0.065));

          ctx.globalAlpha = 0.85 * p.alphaScale;
          ctx.strokeStyle = greenColor;
          ctx.lineWidth = p.lineWidth * 1.15;
          ctx.beginPath();
          ctx.moveTo(p.x - ux * streakLen, p.y - uy * streakLen);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          if (p.x < -30 || p.x > width + 30 || p.y < -30 || p.y > height + 30) {
            const edgePos = spawnAtRandomEdge(width, height);
            p.x = edgePos.x;
            p.y = edgePos.y;
            p.vx = 0;
            p.vy = 0;
            p.mode = "pull";
            p.tint = Math.random() < 0.25 ? "primary" : "amber";
          }
          continue;
        }

        const dx = glareX - p.x;
        const dy = glareY - p.y;
        const dist = Math.hypot(dx, dy);

        // Near Mirach's core: ~35% of particles catch a gravitational slingshot
        // and get flung outward toward Outer Rim; the rest recycle cleanly.
        if (dist <= CENTER_RECYCLE_RADIUS + 4) {
          if (Math.random() < 0.35) {
            const toTargetX = targetX - glareX;
            const toTargetY = targetY - glareY;
            const baseAngle = Math.atan2(toTargetY, toTargetX);
            const spread = (Math.random() - 0.5) * 0.55;
            const ejectAngle = baseAngle + spread;
            const ejectSpeed = 165 + Math.random() * 110;

            p.mode = "slingshot";
            p.tint = "green";
            p.x = glareX + Math.cos(ejectAngle) * 8;
            p.y = glareY + Math.sin(ejectAngle) * 8;
            p.vx = Math.cos(ejectAngle) * ejectSpeed;
            p.vy = Math.sin(ejectAngle) * ejectSpeed;
            continue;
          }

          if (dist <= CENTER_RECYCLE_RADIUS) {
            const edgePos = spawnAtRandomEdge(width, height);
            p.x = edgePos.x;
            p.y = edgePos.y;
            continue;
          }
        }

        const ux = dx / dist;
        const uy = dy / dist;

        const pullSpeed =
          (BASE_PULL_PX_PER_SEC + NEAR_PULL_NUMERATOR / Math.max(dist, 16)) *
          p.speedFactor;
        const step = Math.min(dist, pullSpeed * dt);

        p.x += ux * step;
        p.y += uy * step;

        const streakLen = Math.min(dist, Math.max(4, pullSpeed * 0.11));
        const tailX = p.x - ux * streakLen;
        const tailY = p.y - uy * streakLen;

        const proximity = 1 - Math.min(1, dist / maxRadius);
        const coreFade = Math.min(1, dist / 24);
        const alpha = Math.min(0.9, (0.18 + proximity * 0.65) * p.alphaScale * coreFade);

        ctx.globalAlpha = alpha;
        ctx.strokeStyle = p.tint === "primary" ? primaryColor : amberColor;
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

  // Full-viewport hyperspace warp streak loop during slingshot ejection
  useEffect(() => {
    if (!slingshotting) return;
    const warpCanvas = warpCanvasRef.current;
    if (!warpCanvas) return;
    const ctx = warpCanvas.getContext("2d");
    if (!ctx) return;

    const rootStyles = window.getComputedStyle(document.documentElement);
    const voidColor =
      rootStyles.getPropertyValue("--void-black").trim() || "rgba(5, 6, 10, 1)";
    const amberColor =
      rootStyles.getPropertyValue("--phosphor-amber").trim() || "rgba(255, 180, 84, 1)";
    const greenColor =
      rootStyles.getPropertyValue("--phosphor-green").trim() || amberColor;

    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    warpCanvas.width = Math.round(w * dpr);
    warpCanvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxR = Math.hypot(cx, cy);

    const streaks: WarpStreak[] = Array.from({ length: 120 }, () => ({
      angle: Math.random() * Math.PI * 2,
      dist: 14 + Math.random() * maxR * 0.7,
      speed: 520 + Math.random() * 980,
      length: 18 + Math.random() * 44,
      alpha: 0.35 + Math.random() * 0.65,
      isGreen: Math.random() < 0.45,
    }));

    let active = true;
    let rafId: number | null = null;
    let lastTime = performance.now();

    const tickWarp = (now: number) => {
      if (!active) return;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.fillStyle = voidColor;
      ctx.globalAlpha = 0.38;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      ctx.lineCap = "round";

      for (const s of streaks) {
        s.dist += s.speed * dt;
        s.speed *= 1 + 1.8 * dt;

        const x2 = cx + Math.cos(s.angle) * s.dist;
        const y2 = cy + Math.sin(s.angle) * s.dist;
        const tailDist = Math.max(0, s.dist - s.length * (1 + s.dist / maxR));
        const x1 = cx + Math.cos(s.angle) * tailDist;
        const y1 = cy + Math.sin(s.angle) * tailDist;

        ctx.globalAlpha = s.alpha;
        ctx.strokeStyle = s.isGreen ? greenColor : amberColor;
        ctx.lineWidth = s.isGreen ? 1.5 : 1.1;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        if (s.dist > maxR + 80) {
          s.dist = 8 + Math.random() * 40;
          s.speed = 520 + Math.random() * 900;
        }
      }

      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(tickWarp);
    };

    rafId = requestAnimationFrame(tickWarp);

    return () => {
      active = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };
  }, [slingshotting]);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {slingshotting && (
        <div
          ref={warpOverlayRef}
          aria-hidden="true"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-void/90"
        >
          <canvas
            ref={warpCanvasRef}
            className="absolute inset-0 h-full w-full"
          />
          <span
            ref={warpLabelRef}
            className="relative z-10 font-mono text-xs uppercase tracking-[0.2em]"
            style={{ color: "var(--phosphor-green)" }}
          >
            GRAVITY_ASSIST // THROWING TO OUTER_RIM
          </span>
        </div>
      )}
    </>
  );
}
