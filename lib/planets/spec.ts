/**
 * lib/planets/spec.ts
 *
 * Pure deterministic planet specification generator (shared between Phase 14 2D
 * and Phase 15 3D WebGL shaders). Zero DOM dependencies.
 */

import type { PlanetKind, Project } from "@/lib/schemas";
import { createSeededRng, fnv1a } from "./seed";
import { pickPlanetPalette, type PlanetPalette } from "./planet-palettes";

/** Fixed uniform array cap shared with Phase 15 GLSL band shaders. */
export const MAX_BANDS = 11;

export interface PlanetBand {
  /** Normalized vertical coordinate along the planet disc (-1..1). */
  center: number;
  /** Normalized half-band width relative to planet radius. */
  thickness: number;
  /** Index into `spec.palette.colors`. */
  colorIndex: number;
  /** Band opacity in 0..1. */
  opacity: number;
}

export interface PlanetBandNoise {
  /** Edge turbulence amplitude in 0..0.06 (in radius units). */
  amplitude: number;
  /** Spatial frequency across the band width. */
  frequency: number;
  /** Integer seed for deterministic 1D/2D value noise. */
  seed: number;
  /** Phase offset in radians (0..2π). */
  phase: number;
  /** Three harmonic weights for shader/canvas turbulence consistency. */
  harmonics: readonly [number, number, number];
}

export interface PlanetRingSubBand {
  /** Normalized start position across [innerRadius, outerRadius] (0..1). */
  start: number;
  /** Normalized end position across [innerRadius, outerRadius] (0..1). */
  end: number;
  /** Sub-band opacity (0..1). */
  alpha: number;
  /** Index into `spec.palette.colors`. */
  colorIndex: number;
}

export interface PlanetRingSpec {
  /** Inner ring radius in planet-radius (R) units (1.25–1.45). */
  innerRadius: number;
  /** Outer ring radius in planet-radius (R) units (1.9–2.3). */
  outerRadius: number;
  /** Apparent foreshortening ratio (minor / major axis, ~0.3). */
  ellipseRatio: number;
  /** 3–5 concentric sub-bands. */
  subBands: PlanetRingSubBand[];
}

export interface PlanetMoonSpec {
  /** Moon orbital radius in planet-radius (R) units. */
  orbitRadius: number;
  /** Angular speed in radians per second. */
  speed: number;
  /** Starting phase in radians (0..2π). */
  phase: number;
  /** Moon radius in planet-radius (R) units. */
  size: number;
}

export interface PlanetSpec {
  /** Effective seed string (`project.seed || project.slug`). */
  seedKey: string;
  kind: PlanetKind;
  /** Deterministic base radius (px) at a 1440px-wide stage before scale/featured/depth. */
  baseRadius1440: number;
  palette: PlanetPalette;
  bands: PlanetBand[];
  bandNoise: PlanetBandNoise;
  ring?: PlanetRingSpec;
  moons: PlanetMoonSpec[];
  /** Atmospheric rim strength in 0..1. */
  atmosphere: number;
  /** Axial tilt in radians. */
  tilt: number;
}

export type PlanetSpecInput = Pick<Project, "slug"> &
  Partial<Pick<Project, "seed" | "planetKind" | "scale" | "featured">>;

const KIND_WEIGHTS: ReadonlyArray<{ kind: PlanetKind; weight: number }> = [
  { kind: "gas", weight: 35 },
  { kind: "ringed", weight: 20 },
  { kind: "rocky", weight: 30 },
  { kind: "ice", weight: 15 },
];

const KIND_RADIUS_RANGE_1440: Record<PlanetKind, readonly [number, number]> = {
  rocky: [9, 12],
  ice: [11, 14],
  ringed: [18, 23],
  gas: [20, 26],
};

const REFERENCE_STAGE_WIDTH = 1440;
const MIN_STAGE_BASE_RADIUS = 7;
const MAX_STAGE_WIDTH_RATIO = 0.035;
const MAX_DEPTH_SCALE = 1.18;

function pickWeightedKind(rng: () => number): PlanetKind {
  const total = KIND_WEIGHTS.reduce((sum, entry) => sum + entry.weight, 0);
  let cursor = rng() * total;
  for (const entry of KIND_WEIGHTS) {
    cursor -= entry.weight;
    if (cursor <= 0) return entry.kind;
  }
  return "gas";
}

function pickFeaturedKind(rng: () => number): PlanetKind {
  return rng() < 0.5 ? "gas" : "ringed";
}

function range(rng: () => number, min: number, max: number): number {
  return min + rng() * (max - min);
}

/**
 * Computes a project's pre-depth orbital radius at `stageWidth` using only the
 * project's own fields (`baseRadius1440`, `scale`, `featured`), scaled linearly
 * with stage width (minimum 7px) and capped so even at max depth (1.18×) the
 * largest body never exceeds ~3.5% of `stageWidth`.
 */
export function computePlanetStageRadius(
  spec: Pick<PlanetSpec, "baseRadius1440">,
  project: Partial<Pick<Project, "scale" | "featured">>,
  stageWidth: number,
): number {
  const safeWidth = Math.max(1, stageWidth);
  const linearBase = Math.max(
    MIN_STAGE_BASE_RADIUS,
    spec.baseRadius1440 * (safeWidth / REFERENCE_STAGE_WIDTH),
  );

  const rawScale = project.scale ?? 1;
  const clampedScale =
    typeof rawScale === "number" && Number.isFinite(rawScale)
      ? Math.max(0.6, Math.min(1.6, rawScale))
      : 1;
  const featuredMultiplier = project.featured ? 1.25 : 1;

  const maxPreDepth = Math.max(
    MIN_STAGE_BASE_RADIUS,
    (safeWidth * MAX_STAGE_WIDTH_RATIO) / MAX_DEPTH_SCALE,
  );

  return Math.min(maxPreDepth, linearBase * clampedScale * featuredMultiplier);
}

/**
 * Deterministically derives a full procedural PlanetSpec from a Project (or slug/seed input).
 * Uses `project.seed || project.slug` as the seed key (Phase 14 D5).
 * Featured projects force `kind` to `"gas"` or `"ringed"` (seeded choice) unless
 * already explicitly set to `"gas"` or `"ringed"`.
 */
export function makePlanetSpec(project: PlanetSpecInput): PlanetSpec {
  const rawSeed = project.seed?.trim();
  const seedKey = rawSeed && rawSeed.length > 0 ? rawSeed : project.slug;
  const rng = createSeededRng(seedKey);

  let kind: PlanetKind;
  if (project.featured) {
    kind =
      project.planetKind === "gas" || project.planetKind === "ringed"
        ? project.planetKind
        : pickFeaturedKind(rng);
  } else {
    kind = project.planetKind ?? pickWeightedKind(rng);
  }

  const radiusRng = createSeededRng(`${seedKey}:radius1440`);
  const [minR, maxR] = KIND_RADIUS_RANGE_1440[kind];
  const baseRadius1440 = range(radiusRng, minR, maxR);

  const palette = pickPlanetPalette(rng, kind);

  // 5–11 bands (strictly <= MAX_BANDS for Phase 15 GLSL uniform arrays)
  const bandCount = Math.min(MAX_BANDS, 5 + Math.floor(rng() * 7));
  const bands: PlanetBand[] = [];
  const colorCount = palette.colors.length;

  for (let i = 0; i < bandCount; i++) {
    const t = bandCount > 1 ? i / (bandCount - 1) : 0.5;
    const jitter = range(rng, -0.09, 0.09);
    const center = Math.max(-0.88, Math.min(0.88, (t * 2 - 1) * 0.78 + jitter));
    const thickness =
      kind === "rocky" ? range(rng, 0.08, 0.22) : range(rng, 0.1, 0.28);
    const colorIndex = Math.floor(rng() * colorCount) % colorCount;
    const opacity =
      kind === "rocky" ? range(rng, 0.35, 0.72) : range(rng, 0.45, 0.92);

    bands.push({ center, thickness, colorIndex, opacity });
  }

  // Band edge turbulence (0..0.06 amplitude)
  const maxAmp = kind === "rocky" ? 0.032 : kind === "ice" ? 0.045 : 0.06;
  const bandNoise: PlanetBandNoise = {
    amplitude: range(rng, 0.008, maxAmp),
    frequency: range(rng, 2.2, 5.4),
    seed: fnv1a(`${seedKey}:band-noise`),
    phase: range(rng, 0, Math.PI * 2),
    harmonics: [
      range(rng, 0.45, 0.9),
      range(rng, 0.2, 0.5),
      range(rng, 0.08, 0.28),
    ],
  };

  // Optional ring system (when kind === "ringed")
  let ring: PlanetRingSpec | undefined;
  if (kind === "ringed") {
    const innerRadius = range(rng, 1.25, 1.45);
    const outerRadius = range(rng, 1.9, 2.3);
    const ellipseRatio = range(rng, 0.27, 0.33);
    const subBandCount = 3 + Math.floor(rng() * 3); // 3–5 sub-bands
    const subBands: PlanetRingSubBand[] = [];

    let cursor = 0;
    for (let i = 0; i < subBandCount; i++) {
      const remaining = 1 - cursor;
      const slotsLeft = subBandCount - i;
      const span =
        i === subBandCount - 1
          ? remaining
          : Math.min(remaining * 0.7, range(rng, 0.12, remaining / slotsLeft + 0.12));
      const gap = i === 0 ? 0 : range(rng, 0.02, 0.07);
      const start = Math.min(0.96, cursor + gap);
      const end = Math.min(1, start + Math.max(0.06, span - gap));
      cursor = end;

      subBands.push({
        start,
        end,
        alpha: range(rng, 0.28, 0.82),
        colorIndex: Math.floor(rng() * colorCount) % colorCount,
      });
    }

    ring = {
      innerRadius,
      outerRadius,
      ellipseRatio,
      subBands,
    };
  }

  // 0–3 seeded moons
  const moonCount = Math.floor(rng() * 4);
  const moons: PlanetMoonSpec[] = [];
  const minMoonOrbit = ring ? ring.outerRadius + 0.22 : 1.48;

  for (let i = 0; i < moonCount; i++) {
    const orbitRadius = minMoonOrbit + i * range(rng, 0.32, 0.52) + range(rng, 0, 0.18);
    const speed = range(rng, 0.18, 0.55) / Math.pow(orbitRadius, 0.75);
    const phase = range(rng, 0, Math.PI * 2);
    const size = range(rng, 0.085, 0.175);
    moons.push({ orbitRadius, speed, phase, size });
  }

  // Atmospheric rim strength (0..1)
  const atmosphere =
    kind === "rocky"
      ? range(rng, 0.08, 0.38)
      : kind === "ice"
        ? range(rng, 0.45, 0.85)
        : range(rng, 0.5, 0.95);

  // Axial tilt in radians (~ -22 deg to +22 deg)
  const tilt = range(rng, -0.38, 0.38);

  return {
    seedKey,
    kind,
    baseRadius1440,
    palette,
    bands,
    bandNoise,
    ring,
    moons,
    atmosphere,
    tilt,
  };
}
