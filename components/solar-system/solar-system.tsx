"use client";

/**
 * components/solar-system/solar-system.tsx
 *
 * The Projects solar system — an SVG canvas showing every project as an
 * orbiting body whose visual state is driven entirely by its lifecycleStage.
 *
 * Phase 11 retrofit — orbit engine replaced:
 *   - Hand-rolled RAF angle-loop removed entirely
 *   - GSAP MotionPathPlugin drives each body along its orbit <circle> path
 *   - Each orbit circle gets a unique id (orbit-ring-{slug}) as the path target
 *   - Body groups are moved via GSAP tweens on wrapper <g> elements
 *   - Calm Mode: gsap.set to starting position, no tween
 *   - Remnant bodies: same as Calm Mode (always frozen)
 *
 * Architecture (unchanged from Phase 4):
 *   - The ONE switch statement that branches on lifecycleStage lives here
 *   - Adding a new project .md file → zero component changes needed
 *   - SVG rendering, not Canvas, for accessibility + DOM interactivity
 *
 * Non-Negotiable Rule compliance:
 *   - No hardcoded hex — all colors via CSS var()
 *   - Lifecycle branching in one place (the renderBody() switch below)
 */

import {
  useRef,
  useState,
  useCallback,
  useMemo,
  useEffect,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSiteMode } from "@/components/console/site-mode-context";
import { InDriftBody } from "./bodies/in-drift-body";
import { NebulaBody } from "./bodies/nebula-body";
import { FormingBody } from "./bodies/forming-body";
import { ActiveBody } from "./bodies/active-body";
import { RemnantBody } from "./bodies/remnant-body";
import {
  computeOrbitPosition,
  dateToOrbitRadius,
  orbitAngularSpeed,
  projectStartAngle,
  generateStarfield,
  type ClusterPoint,
} from "@/lib/orbit-math";
import { useGSAP, gsap, MotionPathPlugin } from "@/lib/motion";
import type { Project, LifecycleStage } from "@/lib/schemas";

// ── SVG canvas ────────────────────────────────────────────────────────────────

const VB_W = 900;
const VB_H = 700;
const SUN_CX = VB_W / 2;   // 450
const SUN_CY = VB_H / 2;   // 350

// Base body size per lifecycle stage
const BASE_SIZES: Record<LifecycleStage, number> = {
  "in-drift":  5,
  nebula:      7,
  forming:     8,
  active:      10,
  remnant:     7,
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function bodySize(project: Project): number {
  const base = BASE_SIZES[project.lifecycleStage];
  const scale = project.scale ?? 1;
  return base * scale;
}

// ── The ONE lifecycle switch ──────────────────────────────────────────────────
// This is the single place in the codebase that branches on lifecycleStage.
// All five cases must be handled here. Adding a new stage = update here ONLY.

function renderBody(
  project: Project,
  x: number,
  y: number,
): React.ReactNode {
  const size = bodySize(project);
  const id = project.slug;
  // Stable seed from slug for deterministic PRNG
  const seed = project.slug.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);

  switch (project.lifecycleStage) {
    case "in-drift":
      return <InDriftBody x={x} y={y} size={size} seed={seed} />;
    case "nebula":
      return <NebulaBody x={x} y={y} size={size} id={id} />;
    case "forming":
      return <FormingBody x={x} y={y} size={size} id={id} seed={seed} />;
    case "active":
      return <ActiveBody x={x} y={y} size={size} id={id} featured={project.featured} />;
    case "remnant":
      return <RemnantBody x={x} y={y} size={size} id={id} />;
  }
}

// ── Component ─────────────────────────────────────────────────────────────────

interface SolarSystemProps {
  projects: Project[];
}

export function SolarSystem({ projects }: SolarSystemProps) {
  const { experienceMode } = useSiteMode();
  const router = useRouter();
  const isCalm = experienceMode === "calm";
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);

  // Body group refs — one per project, keyed by slug
  const bodyGroupRefs = useRef<Map<string, SVGGElement>>(new Map());

  const setBodyRef = useCallback(
    (slug: string) => (el: SVGGElement | null) => {
      if (el) bodyGroupRefs.current.set(slug, el);
      else bodyGroupRefs.current.delete(slug);
    },
    [],
  );

  // Mobile detection for star count
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // ── Derived orbit properties per project ────────────────────────────────
  const allDates = useMemo(
    () => projects.map((p) => p.startDate),
    [projects],
  );

  const orbitData = useMemo(() => {
    return projects.map((p) => {
      const radius = dateToOrbitRadius(p.startDate, allDates);
      const speed = orbitAngularSpeed(radius);
      const startAngle = projectStartAngle(p.slug);
      const orbitPeriodSeconds = (2 * Math.PI) / (speed * 1000); // speed is rad/ms
      // SVG arc path representation of a full circle centered at (SUN_CX, SUN_CY)
      const pathData = `M ${SUN_CX - radius},${SUN_CY} a ${radius},${radius} 0 1,0 ${radius * 2},0 a ${radius},${radius} 0 1,0 -${radius * 2},0`;
      return { project: p, radius, speed, startAngle, orbitPeriodSeconds, pathData };
    });
  }, [projects, allDates]);

  // ── GSAP MotionPath orbit tweens ─────────────────────────────────────────
  useGSAP(
    () => {
      // Ensure MotionPathPlugin is available (registered via GsapProvider)
      if (!MotionPathPlugin) return;

      orbitData.forEach(({ project, radius, startAngle, orbitPeriodSeconds, pathData }) => {
        const groupEl = bodyGroupRefs.current.get(project.slug);
        if (!groupEl) return;

        const pathId = `orbit-ring-${project.slug}`;
        const pathEl = document.getElementById(pathId) as SVGPathElement | null;

        const isRemnant = project.lifecycleStage === "remnant";
        const shouldAnimate = !isCalm && !isRemnant;

        // Initial position via orbit-math (ensures no hydration flash)
        const startPos = computeOrbitPosition(SUN_CX, SUN_CY, radius, startAngle);

        if (!shouldAnimate) {
          // Calm or remnant: park at start position
          gsap.set(groupEl, { x: startPos.x, y: startPos.y });
          return;
        }

        // Full Experience: tween along the SVG orbit path
        // Use the DOM pathEl if available, otherwise fall back to pathData string
        const targetPath = pathEl || pathData;
        const startProgress = startAngle / (2 * Math.PI);

        gsap.to(groupEl, {
          motionPath: {
            path: targetPath,
            autoRotate: false,
            start: startProgress,
            end: startProgress + 1,
          },
          duration: orbitPeriodSeconds,
          repeat: -1,
          ease: "none",
        });
      });
    },
    {
      // Re-run when calm mode changes or project list changes
      dependencies: [isCalm, orbitData],
      // Scope to SVG ref so GSAP context is properly cleaned up
      scope: svgRef,
    },
  );

  // ── Background starfield ──────────────────────────────────────────────────
  const starfield: ClusterPoint[] = useMemo(
    () =>
      generateStarfield({
        width: VB_W,
        height: VB_H,
        count: isMobile ? 60 : 130,
        seed: 19,
      }),
    [isMobile],
  );

  return (
    <div className="relative w-full h-full" style={{ backgroundColor: "var(--void-black)" }}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VB_W} ${VB_H}`}
        preserveAspectRatio="xMidYMid meet"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
        aria-label="Solar system — your projects in orbit"
        style={{ display: "block" }}
      >
        {/* ── Starfield ── */}
        <g aria-hidden="true">
          {starfield.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="var(--text-primary)" opacity={s.opacity} />
          ))}
        </g>

        {/* ── Orbit rings — also serve as MotionPath paths ── */}
        <g aria-hidden="true">
          {orbitData.map(({ project, pathData }) => (
            <path
              key={`ring-${project.slug}`}
              id={`orbit-ring-${project.slug}`}
              d={pathData}
              fill="none"
              stroke="var(--text-muted)"
              strokeWidth={0.4}
              opacity={project.lifecycleStage === "remnant" ? 0.06 : 0.12}
              strokeDasharray="3 6"
            />
          ))}
        </g>

        {/* ── Central star (sun / quasar core) ── */}
        <g aria-hidden="true">
          <circle cx={SUN_CX} cy={SUN_CY} r={18} fill="var(--phosphor-amber)" opacity={0.08} />
          <circle cx={SUN_CX} cy={SUN_CY} r={10} fill="var(--phosphor-amber)" opacity={0.18} />
          <circle cx={SUN_CX} cy={SUN_CY} r={4}  fill="var(--phosphor-amber)" opacity={0.85} />
        </g>

        {/* ── Planet bodies — GSAP drives the <g> position via MotionPath ── */}
        {orbitData.map(({ project, radius, startAngle }) => {
          const isHovered = hoveredSlug === project.slug;
          const hoverR = bodySize(project) * (project.featured ? 2.2 : 1.8);

          // Compute initial position for stable SSR render
          const startPos = computeOrbitPosition(SUN_CX, SUN_CY, radius, startAngle);

          return (
            <g key={project.slug}>
              {/*
               * Body group — GSAP MotionPath animates x/y on this element.
               * The body renderer uses (0,0) relative to this group origin;
               * GSAP positions the group itself along the orbit path.
               */}
              <g
                ref={setBodyRef(project.slug)}
                // Initial position so SSR/hydration matches GSAP start
                transform={`translate(${startPos.x}, ${startPos.y})`}
              >
                {/* Invisible hit area — centered on this group's local origin */}
                <circle
                  cx={0}
                  cy={0}
                  r={hoverR}
                  fill="transparent"
                  style={{ cursor: "pointer" }}
                  onMouseEnter={() => setHoveredSlug(project.slug)}
                  onMouseLeave={() => setHoveredSlug(null)}
                  role="button"
                  tabIndex={0}
                  aria-label={`${project.title} — ${project.lifecycleStage}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      router.push(`/projects/${project.slug}`);
                    }
                  }}
                />

                {/* Body renderer — the ONE lifecycle switch. Renders at local (0,0) */}
                {renderBody(project, 0, 0)}

                {/* Hover readout — console style */}
                {isHovered && (
                  <g aria-hidden="true">
                    <rect
                      x={hoverR + 4}
                      y={-16}
                      width={140}
                      height={34}
                      rx={2}
                      fill="var(--deep-navy)"
                      stroke="var(--phosphor-amber)"
                      strokeWidth={0.5}
                      opacity={0.95}
                    />
                    <text
                      x={hoverR + 10}
                      y={-3}
                      fontFamily="var(--font-mono)"
                      fontSize="8"
                      fill="var(--text-primary)"
                    >
                      {project.catalogNumber}
                    </text>
                    <text
                      x={hoverR + 10}
                      y={10}
                      fontFamily="var(--font-mono)"
                      fontSize="9"
                      fill="var(--phosphor-amber)"
                    >
                      {project.title.length > 16
                        ? project.title.slice(0, 16) + "…"
                        : project.title}
                    </text>
                  </g>
                )}

                {/* Invisible link overlay for click navigation */}
                <foreignObject
                  x={-hoverR}
                  y={-hoverR}
                  width={hoverR * 2}
                  height={hoverR * 2}
                  style={{ overflow: "visible", pointerEvents: "none" }}
                >
                  <Link
                    href={`/projects/${project.slug}`}
                    style={{
                      display: "block",
                      width: "100%",
                      height: "100%",
                      borderRadius: "50%",
                      opacity: 0,
                      pointerEvents: "auto",
                    }}
                    aria-label={`View project: ${project.title}`}
                    tabIndex={-1} // hitbox circle above handles keyboard
                  >
                    {project.title}
                  </Link>
                </foreignObject>
              </g>
            </g>
          );
        })}
      </svg>

      {/* Screen reader navigation */}
      <nav aria-label="Projects" className="sr-only">
        {projects.map((p) => (
          <Link key={p.slug} href={`/projects/${p.slug}`}>
            {p.title} ({p.lifecycleStage})
          </Link>
        ))}
      </nav>
    </div>
  );
}
