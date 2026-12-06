"use client";

/**
 * components/galaxy/galaxy-map.tsx
 *
 * The homepage galaxy map — a full-screen SVG canvas showing two galaxy
 * clusters (Projects, Tools) in a sparse starfield.
 *
 * Phase 11 retrofit:
 *   - viewBox zoom animation replaced: hand-rolled RAF + easeInOutCubic
 *     → GSAP tween on a plain JS progress object with onUpdate callback.
 *     lerpViewBox / zoomTargetViewBox from orbit-math.ts are still used
 *     as math helpers; only the RAF loop itself is gone.
 *   - Reduced motion: skip animation entirely — navigate immediately (unchanged).
 *
 * SVG coordinate system: 1000 × 600 units (aspect-ratio preserved via
 * viewBox + preserveAspectRatio). Clusters sit at fixed coordinates in this
 * space — responsive via SVG scaling, not CSS layout.
 *
 * Non-Negotiable Rule check:
 *   - No WebGL / 3D — pure SVG, 2.5D orthographic ✓
 *   - Respects reducedMotion from SiteModeProvider ✓
 *   - No hardcoded hex — all colors via CSS var() ✓
 */

import { useRef, useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GalaxyCluster } from "./galaxy-cluster";
import { useSiteMode } from "@/components/console/site-mode-context";
import {
  generateStarfield,
  lerpViewBox,
  zoomTargetViewBox,
  viewBoxToString,
  type ViewBox,
  type ClusterPoint,
} from "@/lib/orbit-math";
import { gsap } from "@/lib/motion";

// ── SVG canvas dimensions (coordinate space) ──────────────────────────────────

const VB_W = 1000;
const VB_H = 600;

const INITIAL_VIEWBOX: ViewBox = { x: 0, y: 0, w: VB_W, h: VB_H };

// ── Galaxy definitions ────────────────────────────────────────────────────────

const GALAXIES = [
  {
    id: "projects",
    label: "Projects",
    href: "/projects",
    cx: 330,
    cy: 270,
    radius: 72,
    count: 180,      // desktop; halved for mobile in component
    seed: 42,
    accentColor: "var(--phosphor-amber)",
  },
  {
    id: "tools",
    label: "Tools",
    href: "/tools",
    cx: 680,
    cy: 320,
    radius: 58,
    count: 140,
    seed: 137,
    accentColor: "var(--phosphor-green)",
  },
] as const;

// ── Component ─────────────────────────────────────────────────────────────────

export function GalaxyMap() {
  const router = useRouter();
  const { reducedMotion } = useSiteMode();

  const [viewBox, setViewBox] = useState<ViewBox>(INITIAL_VIEWBOX);
  const [navigating, setNavigating] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [anomalyHovered, setAnomalyHovered] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  // Ref to the active GSAP tween so we can kill it on unmount
  const tweenRef = useRef<gsap.core.Tween | null>(null);

  // Detect mobile for star count cap
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Background starfield — deterministic, generated once
  const starfield: ClusterPoint[] = useMemo(
    () =>
      generateStarfield({
        width: VB_W,
        height: VB_H,
        count: isMobile ? 80 : 180,
        seed: 7,
      }),
    [isMobile],
  );

  // Kill any in-progress tween on unmount
  useEffect(() => {
    return () => {
      tweenRef.current?.kill();
    };
  }, []);

  /**
   * Zooms toward (targetCx, targetCy) using GSAP, then calls onComplete.
   * Replaces the hand-rolled RAF loop from Phase 3.
   */
  const animateZoom = useCallback(
    (
      targetCx: number,
      targetCy: number,
      onComplete: () => void,
      zoomScale = 0.18,
      duration = 0.52,
    ) => {
      const fromVB = INITIAL_VIEWBOX;
      const toVB = zoomTargetViewBox(fromVB, targetCx, targetCy, zoomScale);

      // Tween a plain progress object — mutate SVG viewBox attribute directly
      // during 60fps updates to avoid reconciling hundreds of star nodes per frame
      const proxy = { progress: 0 };

      tweenRef.current?.kill();
      tweenRef.current = gsap.to(proxy, {
        progress: 1,
        duration,
        ease: "power2.inOut",
        onUpdate: () => {
          const nextVB = viewBoxToString(lerpViewBox(fromVB, toVB, proxy.progress));
          svgRef.current?.setAttribute("viewBox", nextVB);
        },
        onComplete: () => {
          setViewBox(INITIAL_VIEWBOX); // sync React state & reset for back-navigation
          svgRef.current?.setAttribute("viewBox", viewBoxToString(INITIAL_VIEWBOX));
          onComplete();
        },
      });
    },
    [],
  );

  const handleGalaxyClick = useCallback(
    (galaxy: (typeof GALAXIES)[number]) => {
      if (navigating) return; // debounce double-clicks
      setNavigating(true);

      if (reducedMotion) {
        // Reduced motion: navigate immediately — no animation
        router.push(galaxy.href);
      } else {
        // Motion permitted: zoom then navigate
        animateZoom(galaxy.cx, galaxy.cy, () => {
          router.push(galaxy.href);
        });
      }
    },
    [navigating, reducedMotion, router, animateZoom],
  );

  const currentVBStr = viewBoxToString(viewBox);

  return (
    <div
      className="relative w-full h-full"
      style={{ backgroundColor: "var(--void-black)" }}
    >
      <svg
        ref={svgRef}
        viewBox={currentVBStr}
        preserveAspectRatio="xMidYMid meet"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
        aria-label="Galaxy map — navigate to a section by clicking a galaxy cluster"
        role="group"
        style={{
          display: "block",
          // Prevent SVG from catching pointer events during animation
          pointerEvents: navigating && !reducedMotion ? "none" : "auto",
        }}
      >
        {/* ── Background starfield ── */}
        <g aria-hidden="true">
          {starfield.map((s, i) => (
            <circle
              key={i}
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill="var(--text-primary)"
              opacity={s.opacity}
            />
          ))}
        </g>

        {/* ── Subtle grid lines (engraving aesthetic) ── */}
        <g aria-hidden="true" opacity="0.03">
          {Array.from({ length: 11 }, (_, i) => (
            <line
              key={`v${i}`}
              x1={i * 100}
              y1={0}
              x2={i * 100}
              y2={VB_H}
              stroke="var(--text-primary)"
              strokeWidth="0.5"
            />
          ))}
          {Array.from({ length: 7 }, (_, i) => (
            <line
              key={`h${i}`}
              x1={0}
              y1={i * 100}
              x2={VB_W}
              y2={i * 100}
              stroke="var(--text-primary)"
              strokeWidth="0.5"
            />
          ))}
        </g>

        {/* ── Galaxy clusters ── */}
        {GALAXIES.map((g) => (
          <GalaxyCluster
            key={g.id}
            cx={g.cx}
            cy={g.cy}
            radius={g.radius}
            count={isMobile ? Math.floor(g.count / 2) : g.count}
            seed={g.seed}
            label={g.label}
            accentColor={g.accentColor}
            onClick={() => handleGalaxyClick(g)}
          />
        ))}

        {/* ── Remapped hidden phantom signal (Secret entry point to Observatory) ── */}
        <g
          transform="translate(932, 536)"
          onClick={() => {
            if (navigating) return;
            setNavigating(true);
            if (reducedMotion) {
              router.push("/observatory");
            } else {
              animateZoom(
                932,
                536,
                () => {
                  router.push("/observatory");
                },
                0.08,
                0.62,
              );
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (navigating) return;
              setNavigating(true);
              if (reducedMotion) {
                router.push("/observatory");
              } else {
                animateZoom(
                  932,
                  536,
                  () => {
                    router.push("/observatory");
                  },
                  0.08,
                  0.62,
                );
              }
            }
          }}
          onMouseEnter={() => setAnomalyHovered(true)}
          onMouseLeave={() => setAnomalyHovered(false)}
          onFocus={() => setAnomalyHovered(true)}
          onBlur={() => setAnomalyHovered(false)}
          role="button"
          tabIndex={0}
          aria-label="Uncharted signal anomaly — Observatory"
          style={{ cursor: "pointer", outline: "none" }}
        >
          {/* Subtle hit target */}
          <circle cx={0} cy={0} r={18} fill="transparent" />
          {/* Camouflaged dim micro-constellation at rest; locks onto signal-red on hover/focus */}
          <circle cx={-4} cy={-3} r={0.9} fill={anomalyHovered ? "var(--signal-red)" : "var(--text-muted)"} opacity={anomalyHovered ? 0.9 : 0.35} />
          <circle cx={5} cy={-1} r={1.1} fill={anomalyHovered ? "var(--signal-red)" : "var(--text-muted)"} opacity={anomalyHovered ? 0.95 : 0.3} />
          <circle cx={-1} cy={5} r={0.8} fill={anomalyHovered ? "var(--signal-red)" : "var(--text-muted)"} opacity={anomalyHovered ? 0.85 : 0.28} />
          <circle cx={0} cy={0} r={anomalyHovered ? 2.1 : 1.1} fill={anomalyHovered ? "var(--signal-red)" : "var(--text-muted)"} opacity={anomalyHovered ? 1 : 0.4} />
          {/* Targeting reticle & coordinate tag only revealed on hover/focus */}
          <circle
            cx={0}
            cy={0}
            r={11}
            fill="none"
            stroke="var(--signal-red)"
            strokeWidth={0.75}
            strokeDasharray="2 2"
            opacity={anomalyHovered ? 0.75 : 0}
            style={{ transition: "opacity 0.2s" }}
          />
          <text
            x={-16}
            y={3}
            textAnchor="end"
            fontFamily="var(--font-mono)"
            fontSize="6.5"
            letterSpacing="1"
            fill="var(--signal-red)"
            opacity={anomalyHovered ? 0.85 : 0}
            style={{ transition: "opacity 0.2s", pointerEvents: "none" }}
          >
            OBS-00
          </text>
        </g>

        {/* ── Coordinate labels (atlas aesthetic) ── */}
        <g aria-hidden="true" opacity="0.2">
          <text
            x={8}
            y={14}
            fontFamily="var(--font-mono)"
            fontSize="7"
            fill="var(--text-muted)"
            letterSpacing="1"
          >
            00°N 00°E
          </text>
          <text
            x={VB_W - 8}
            y={14}
            fontFamily="var(--font-mono)"
            fontSize="7"
            fill="var(--text-muted)"
            letterSpacing="1"
            textAnchor="end"
          >
            SECTOR VII
          </text>
          <text
            x={8}
            y={VB_H - 8}
            fontFamily="var(--font-mono)"
            fontSize="7"
            fill="var(--text-muted)"
            letterSpacing="1"
          >
            OBSERVATION LOG
          </text>
        </g>
      </svg>

      {/* ── Screen-reader accessible navigation links ── */}
      <nav aria-label="Section navigation" className="sr-only">
        {GALAXIES.map((g) => (
          <Link key={g.id} href={g.href}>
            Navigate to {g.label}
          </Link>
        ))}
        <Link href="/observatory">Navigate to Observatory Simulation</Link>
      </nav>
    </div>
  );
}
