"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSiteMode } from "@/components/console/site-mode-context";
import { Plate } from "@/components/plate/plate";
import { drawPlanet2D, readTokens, type PlanetTokens } from "@/lib/planets/draw2d";
import { layoutProject, projectObliqueOrbit } from "@/lib/planets/layout";
import { withAlpha } from "@/lib/planets/tokens";
import {
  computePlanetStageRadius,
  makePlanetSpec,
  type PlanetSpec,
} from "@/lib/planets/spec";
import type { LifecycleStage, PlanetKind } from "@/lib/schemas";

const STAGES: readonly LifecycleStage[] = [
  "in-drift",
  "nebula",
  "forming",
  "active",
  "remnant",
];

interface SeedFixture {
  slug: string;
  label: string;
  planetKind?: PlanetKind;
  seed?: string;
  featured?: boolean;
}

const PLANET_FIXTURES: readonly SeedFixture[] = [
  { slug: "sovereign", label: "Sovereign (auto)", featured: true },
  { slug: "kepler-station", label: "Kepler Station", planetKind: "ringed", featured: true },
  { slug: "voyager-relay", label: "Voyager Relay", planetKind: "gas" },
  { slug: "meridian-core", label: "Meridian Core", planetKind: "rocky" },
  { slug: "europa-drill", label: "Europa Drill", planetKind: "ice" },
  { slug: "helios-beacon", label: "Helios Beacon", seed: "ember-override-01", planetKind: "gas" },
  { slug: "cassini-arc", label: "Cassini Arc", planetKind: "ringed" },
  { slug: "caldera-mesh", label: "Caldera Mesh", planetKind: "rocky" },
  { slug: "mirach-pulse", label: "Mirach Pulse" },
  { slug: "kuiper-index", label: "Kuiper Index", planetKind: "ice" },
  { slug: "titan-haze", label: "Titan Haze", planetKind: "gas" },
  { slug: "pioneer-10", label: "Pioneer 10" },
  { slug: "enceladus-jet", label: "Enceladus Jet", planetKind: "ringed" },
  { slug: "basalt-ledger", label: "Basalt Ledger", planetKind: "rocky" },
  { slug: "ganymede-bus", label: "Ganymede Bus" },
  { slug: "triton-shear", label: "Triton Shear", planetKind: "ice" },
  { slug: "io-flux", label: "Io Flux", seed: "volcanic-io-flux" },
  { slug: "chronos-ring", label: "Chronos Ring", planetKind: "ringed" },
  { slug: "atlas-telemetry", label: "Atlas Telemetry" },
  { slug: "oberon-vault", label: "Oberon Vault" },
  { slug: "vega-synth", label: "Vega Synth", planetKind: "gas" },
  { slug: "vesta-crust", label: "Vesta Crust", planetKind: "rocky" },
  { slug: "charon-drift", label: "Charon Drift", planetKind: "ice" },
  { slug: "solaris-node", label: "Solaris Node", featured: true },
];

const TRAJECTORY_PAIR_PROJECTS = [
  {
    slug: "mock-remnant-vault",
    title: "Local Vault v0",
    catalogNumber: "SOL-002",
    startDate: "2023-03-12",
    lifecycleStage: "remnant" as const,
    supersedes: "sovereign",
  },
  {
    slug: "sovereign",
    title: "Sovereign",
    catalogNumber: "SOL-001",
    startDate: "2026-01-01",
    lifecycleStage: "active" as const,
    featured: true,
  },
];

interface MatrixRowProps {
  fixture: SeedFixture;
  spec: PlanetSpec;
  sunAngleRad: number;
  time: number;
}

function PlanetMatrixRow({
  fixture,
  spec,
  sunAngleRad,
  time,
}: MatrixRowProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tokensRef = useRef<PlanetTokens | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!tokensRef.current) {
      tokensRef.current = readTokens(canvas);
    }
    const tokens = tokensRef.current;

    const width = 560;
    const height = 96;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const cellW = width / STAGES.length;
    const cy = height * 0.5;
    const baseRadius = 21;

    STAGES.forEach((stage, idx) => {
      const cx = cellW * (idx + 0.5);

      // Subtle vertical cell divider
      if (idx > 0) {
        ctx.save();
        ctx.strokeStyle = withAlpha(tokens.textMuted, 0.14);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cellW * idx, 10);
        ctx.lineTo(cellW * idx, height - 10);
        ctx.stroke();
        ctx.restore();
      }

      drawPlanet2D(ctx, {
        spec,
        stage,
        x: cx,
        y: cy,
        radius: baseRadius,
        sunAngle: sunAngleRad,
        time,
        featured: Boolean(fixture.featured),
        dpr,
        tokens,
      });
    });
  }, [fixture.featured, spec, sunAngleRad, time]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] items-center border-b border-text-muted/15 last:border-b-0">
      <div className="px-3 py-2.5 flex flex-col gap-1 border-b lg:border-b-0 lg:border-r border-text-muted/15">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs text-text-primary truncate">
            {fixture.label}
          </span>
          {fixture.featured && (
            <span className="plate-label text-amber shrink-0">FEAT</span>
          )}
        </div>
        <div className="plate-label text-text-muted flex flex-wrap gap-x-2.5 gap-y-0.5">
          <span>{spec.kind}</span>
          <span>·</span>
          <span>{computePlanetStageRadius(spec, fixture, 1440).toFixed(1)}px</span>
          <span>·</span>
          <span>{spec.palette.name}</span>
          <span>·</span>
          <span>{spec.bands.length}B</span>
          <span>·</span>
          <span>{spec.moons.length}M</span>
        </div>
        <div className="font-mono text-[11px] text-text-muted/80 truncate">
          seed: {spec.seedKey}
        </div>
      </div>

      <div className="px-2 py-1 overflow-x-auto">
        <canvas
          ref={canvasRef}
          className="block w-[560px] h-[96px] mx-auto"
          aria-label={`${fixture.label} across five lifecycle stages`}
        />
      </div>
    </div>
  );
}

const SIZE_SPREAD_FIXTURES: readonly SeedFixture[] = [
  { slug: "meridian-core", label: "Rocky (9–12)", planetKind: "rocky" },
  { slug: "europa-drill", label: "Ice (11–14)", planetKind: "ice" },
  { slug: "cassini-arc", label: "Ringed (18–23)", planetKind: "ringed" },
  { slug: "voyager-relay", label: "Gas (20–26)", planetKind: "gas" },
  { slug: "sovereign", label: "Featured (×1.25)", featured: true },
];

function SizeSpreadPreview({
  sunAngleRad,
  time,
}: {
  sunAngleRad: number;
  time: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tokensRef = useRef<PlanetTokens | null>(null);

  const items = useMemo(
    () =>
      SIZE_SPREAD_FIXTURES.map((fixture) => {
        const spec = makePlanetSpec(fixture);
        const radius = computePlanetStageRadius(spec, fixture, 1440);
        return { fixture, spec, radius };
      }),
    [],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!tokensRef.current) {
      tokensRef.current = readTokens(canvas);
    }
    const tokens = tokensRef.current;

    const width = 760;
    const height = 148;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const colW = width / items.length;
    const cy = 62;

    items.forEach(({ fixture, spec, radius }, idx) => {
      const cx = colW * (idx + 0.5);

      if (idx > 0) {
        ctx.save();
        ctx.strokeStyle = withAlpha(tokens.textMuted, 0.14);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(colW * idx, 10);
        ctx.lineTo(colW * idx, height - 10);
        ctx.stroke();
        ctx.restore();
      }

      drawPlanet2D(ctx, {
        spec,
        stage: "active",
        x: cx,
        y: cy,
        radius,
        sunAngle: sunAngleRad,
        time,
        featured: Boolean(fixture.featured),
        dpr,
        tokens,
      });

      ctx.save();
      ctx.font = "11px monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = tokens.phosphorAmber;
      ctx.fillText(`${spec.kind.toUpperCase()} · ${radius.toFixed(1)}px`, cx, height - 26);
      ctx.fillStyle = tokens.textMuted;
      ctx.fillText(fixture.label, cx, height - 10);
      ctx.restore();
    });
  }, [items, sunAngleRad, time]);

  return (
    <div className="p-4 border-b border-text-muted/25 bg-navy/25">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="plate-label text-amber">
          SIZE SPREAD · 1440PX STAGE SCALE (PRE-DEPTH)
        </span>
        <span className="plate-label text-text-muted">
          ROCKY 9–12 | ICE 11–14 | RINGED 18–23 | GAS 20–26 | FEATURED ×1.25
        </span>
      </div>
      <div className="overflow-x-auto">
        <canvas
          ref={canvasRef}
          className="block w-[760px] h-[148px] mx-auto"
          aria-label="Planet size spread comparison across rocky, ice, ringed, gas, and featured classes"
        />
      </div>
    </div>
  );
}

interface TrajectoryTestPreviewProps {
  time: number;
}

function TrajectoryTestPreview({ time }: TrajectoryTestPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tokensRef = useRef<PlanetTokens | null>(null);

  const pairSpecs = useMemo(() => {
    const predecessor = TRAJECTORY_PAIR_PROJECTS[0];
    const successor = TRAJECTORY_PAIR_PROJECTS[1];
    return {
      predecessor,
      successor,
      predSpec: makePlanetSpec(predecessor),
      succSpec: makePlanetSpec(successor),
      predLayout: layoutProject(predecessor, TRAJECTORY_PAIR_PROJECTS, {
        minRadius: 86,
        maxRadius: 172,
        basePeriodSeconds: 36,
      }),
      succLayout: layoutProject(successor, TRAJECTORY_PAIR_PROJECTS, {
        minRadius: 86,
        maxRadius: 172,
        basePeriodSeconds: 36,
      }),
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!tokensRef.current) {
      tokensRef.current = readTokens(canvas);
    }
    const tokens = tokensRef.current;

    const width = 680;
    const height = 230;
    const dpr = Math.min(2, window.devicePixelRatio || 1);

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const sunX = width * 0.5;
    const sunY = height * 0.52;

    const { predecessor, successor, predSpec, succSpec, predLayout, succLayout } =
      pairSpecs;

    // Draw oblique orbit ellipses
    const drawOrbitEllipse = (r: number, isRemnant: boolean) => {
      ctx.save();
      ctx.translate(sunX, sunY);
      ctx.rotate((-12 * Math.PI) / 180);
      ctx.strokeStyle = withAlpha(tokens.parchment, isRemnant ? 0.16 : 0.34);
      ctx.lineWidth = 1;
      if (isRemnant) ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    drawOrbitEllipse(predLayout.radius, true);
    drawOrbitEllipse(succLayout.radius, false);

    // Remnant stays static at restAngle; successor orbits
    const predAngle = predLayout.restAngle;
    const succAngle =
      succLayout.restAngle + (time / succLayout.period) * Math.PI * 2;

    const predPt = projectObliqueOrbit(predLayout.radius, predAngle);
    const succPt = projectObliqueOrbit(succLayout.radius, succAngle);

    const px = sunX + predPt.x;
    const py = sunY + predPt.y;
    const sx = sunX + succPt.x;
    const sy = sunY + succPt.y;

    // Supersedes Bézier arc curving away from sun
    const midX = (px + sx) * 0.5;
    const midY = (py + sy) * 0.5;
    const awayX = midX - sunX;
    const awayY = midY - sunY;
    const awayLen = Math.hypot(awayX, awayY) || 1;
    const ctrlX = midX + (awayX / awayLen) * 48;
    const ctrlY = midY + (awayY / awayLen) * 48;

    ctx.save();
    ctx.strokeStyle = withAlpha(tokens.trajectory, 0.72);
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(ctrlX, ctrlY, sx, sy);
    ctx.stroke();

    // Label at Bézier midpoint t=0.5
    const arcMidX = 0.25 * px + 0.5 * ctrlX + 0.25 * sx;
    const arcMidY = 0.25 * py + 0.5 * ctrlY + 0.25 * sy;
    ctx.setLineDash([]);
    ctx.font = "11px monospace";
    ctx.fillStyle = withAlpha(tokens.trajectory, 0.88);
    ctx.textAlign = "center";
    ctx.fillText("SUPERSEDED BY", arcMidX, arcMidY - 6);
    ctx.restore();

    // Painter's-order sort for far body -> sun -> near body
    const drawSun = () => {
      ctx.save();
      const corona = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, 28);
      corona.addColorStop(0, tokens.starCore);
      corona.addColorStop(0.35, withAlpha(tokens.phosphorAmber, 0.72));
      corona.addColorStop(1, withAlpha(tokens.phosphorAmber, 0));
      ctx.fillStyle = corona;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const bodies = [
      {
        key: predecessor.slug,
        spec: predSpec,
        stage: predecessor.lifecycleStage,
        x: px,
        y: py,
        r: computePlanetStageRadius(predSpec, { featured: false }, 1440) * predPt.scale,
        alpha: predPt.alpha,
        depth: predPt.depth,
        featured: false,
      },
      {
        key: successor.slug,
        spec: succSpec,
        stage: successor.lifecycleStage,
        x: sx,
        y: sy,
        r: computePlanetStageRadius(succSpec, { featured: true }, 1440) * succPt.scale,
        alpha: succPt.alpha,
        depth: succPt.depth,
        featured: true,
      },
    ].sort((a, b) => a.y - b.y);

    const drawBody = (b: (typeof bodies)[number]) => {
      const sunAngle = Math.atan2(sunY - b.y, sunX - b.x);
      drawPlanet2D(ctx, {
        spec: b.spec,
        stage: b.stage,
        x: b.x,
        y: b.y,
        radius: b.r,
        sunAngle,
        time,
        featured: b.featured,
        dpr,
        tokens,
        alpha: b.alpha,
      });

      ctx.save();
      ctx.font = "11px monospace";
      ctx.fillStyle = withAlpha(tokens.textPrimary, 0.85);
      ctx.textAlign = "left";
      ctx.fillText(
        b.key === predecessor.slug ? "SOL-002 · REMNANT" : "SOL-001 · ACTIVE",
        b.x + b.r + 8,
        b.y + 4,
      );
      ctx.restore();
    };

    for (const b of bodies) {
      if (b.depth < 0) drawBody(b);
    }
    drawSun();
    for (const b of bodies) {
      if (b.depth >= 0) drawBody(b);
    }
  }, [pairSpecs, time]);

  return (
    <div className="p-4 border-b border-text-muted/25 bg-navy/20">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="plate-label text-amber">
          SUPERSEDES TRAJECTORY TEST PAIR · REMNANT → ACTIVE
        </span>
        <span className="plate-label text-text-muted">
          mock-remnant-vault (2023) → sovereign (2026)
        </span>
      </div>
      <div className="overflow-x-auto">
        <canvas
          ref={canvasRef}
          className="block w-[680px] h-[230px] mx-auto"
          aria-label="Supersedes trajectory preview connecting remnant predecessor and active successor"
        />
      </div>
    </div>
  );
}

export function PlanetsPreview() {
  const { reducedMotion } = useSiteMode();
  const [sunAngleDeg, setSunAngleDeg] = useState(315);
  const [paused, setPaused] = useState(false);
  const [time, setTime] = useState(0);
  const timeRef = useRef(0);

  const specs = useMemo(
    () => PLANET_FIXTURES.map((fixture) => ({ fixture, spec: makePlanetSpec(fixture) })),
    [],
  );

  const isAnimating = !reducedMotion && !paused;
  const effectiveTime = reducedMotion ? 0 : time;

  useEffect(() => {
    if (!isAnimating) return;
    let rafId = 0;
    const start = performance.now() - timeRef.current * 1000;

    const tick = (now: number) => {
      const nextTime = (now - start) / 1000;
      timeRef.current = nextTime;
      setTime(nextTime);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isAnimating]);

  const sunAngleRad = (sunAngleDeg * Math.PI) / 180;

  return (
    <div className="min-h-dvh px-4 pt-20 pb-20 sm:px-8 bg-void text-text-primary">
      <div className="mx-auto max-w-5xl">
        <Plate
          title="PLANET ENGINE"
          plateNumber="DEV-01"
          code="PHASE 14B"
          showDefaultScaleBar
          footerTitle="PROCEDURAL MATRIX"
          footerMeta={
            <>
              <span>24 SEEDED SPECIMENS × 5 LIFECYCLE STAGES</span>
              <span>ZERO RAW HEX IN RENDERER · DESIGN TOKENS ONLY</span>
            </>
          }
        >
          {/* Controls bar */}
          <div className="px-4 py-3 border-b border-text-muted/25 flex flex-wrap items-center justify-between gap-4 bg-navy/30">
            <div className="flex items-center gap-3">
              <label
                htmlFor="sun-angle-slider"
                className="plate-label text-text-muted"
              >
                SUN ANGLE: {sunAngleDeg}°
              </label>
              <input
                id="sun-angle-slider"
                type="range"
                min={0}
                max={360}
                value={sunAngleDeg}
                onChange={(e) => setSunAngleDeg(Number(e.target.value))}
                className="accent-amber"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={reducedMotion}
                onClick={() => setPaused((prev) => !prev)}
                className="border border-amber/40 bg-amber/10 px-3 py-1 plate-label text-amber hover:bg-amber/20 transition-colors disabled:opacity-40"
              >
                {reducedMotion
                  ? "REDUCED MOTION"
                  : isAnimating
                    ? "PAUSE MOTION"
                    : "PLAY MOTION"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPaused(true);
                  timeRef.current = 0;
                  setTime(0);
                }}
                className="border border-text-muted/30 px-3 py-1 plate-label text-text-muted hover:text-text-primary transition-colors"
              >
                RESET T=0
              </button>
            </div>
          </div>

          {/* Size spread row at 1440px reference scale */}
          <SizeSpreadPreview sunAngleRad={sunAngleRad} time={effectiveTime} />

          {/* Live supersedes trajectory pair */}
          <TrajectoryTestPreview time={effectiveTime} />

          {/* Matrix column header */}
          <div className="hidden lg:grid lg:grid-cols-[240px_1fr] items-center border-b border-text-muted/25 bg-navy/40">
            <div className="px-3 py-2 plate-label text-text-muted border-r border-text-muted/15">
              SPECIMEN / SEED
            </div>
            <div className="px-2 py-2">
              <div className="w-[560px] mx-auto grid grid-cols-5 text-center plate-label text-amber">
                {STAGES.map((stage) => (
                  <span key={stage}>{stage}</span>
                ))}
              </div>
            </div>
          </div>

          {/* 24 seeded planets × 5 lifecycle stages */}
          <div>
            {specs.map(({ fixture, spec }) => (
              <PlanetMatrixRow
                key={fixture.slug}
                fixture={fixture}
                spec={spec}
                sunAngleRad={sunAngleRad}
                time={effectiveTime}
              />
            ))}
          </div>
        </Plate>
      </div>
    </div>
  );
}
