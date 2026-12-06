/**
 * lib/glyphs/probe-glyph.ts
 *
 * Pure deterministic procedural probe glyph generator (Phase 14E, shared with Phase 15).
 *
 * Zero DOM dependencies — safe in Node/SSR, Workers, and Three.js (Phase 15)
 * orbital station module builders.
 *
 * Lifecycle branching (D6) lives strictly inside `getProbeStageStyle()` and
 * `buildProbeSvgPrimitives()` — never scattered across page or card components.
 *
 * Colors reference CSS custom properties exclusively (`var(--phosphor-amber)`,
 * `var(--parchment)`, `var(--text-muted)`) with zero hardcoded hex values.
 */

import { createSeededRng, fnv1a } from "@/lib/planets/seed";
import type { LifecycleStage } from "@/lib/schemas";

// ── Geometry Grammar Types (Shared 2D + Phase 15 3D) ──────────────────────────

export type ProbeBodyKind = "cylinder" | "box";

export interface ProbeBodySpec {
  kind: ProbeBodyKind;
  width: number;
  length: number;
  depth: number;
  ribCount: number;
}

export interface ProbeSolarPanelPairsSpec {
  count: 0 | 1 | 2;
  span: number;
  chord: number;
  gridCols: number;
  gridRows: number;
  axialOffset: number;
  cantDeg: number;
}

export interface ProbeDishSpec {
  present: boolean;
  radius: number;
  depth: number;
  axialOffset: number;
}

export interface ProbeBoomSpec {
  present: boolean;
  length: number;
  angleOffset: number;
  endNodeRadius: number;
  axialOffset: number;
}

export interface ProbeThrustersSpec {
  count: 1 | 2 | 3;
  nozzleLength: number;
  nozzleWidth: number;
}

export interface ProbeSensorEyeSpec {
  present: boolean;
  radius: number;
  axialOffset: number;
}

export interface ProbeGlyphSpec {
  slug: string;
  seedHash: number;
  stage: LifecycleStage;
  obliqueAngleDeg: number;
  pitchDeg: number;
  body: ProbeBodySpec;
  solarPanelPairs: ProbeSolarPanelPairsSpec;
  dish: ProbeDishSpec;
  boom: ProbeBoomSpec;
  thrusters: ProbeThrustersSpec;
  sensorEye: ProbeSensorEyeSpec;
}

// ── Stage Style Descriptors (D6) ──────────────────────────────────────────────

export type ProbeDrawMode =
  | "ghost-dashed"
  | "partial-silhouette"
  | "blueprint-hybrid"
  | "solid"
  | "remnant-fractured";

export interface ProbeStageStyle {
  stage: LifecycleStage;
  mode: ProbeDrawMode;
  primaryColor: string;
  detailColor: string;
  opacity: number;
  fillOpacity: number;
  detailFillOpacity: number;
  primaryStrokeWidth: number;
  detailStrokeWidth: number;
  coreSolid: boolean;
  primaryDash?: string;
  secondaryDash?: string;
  showGridLines: boolean;
  showSecondaryDetails: boolean;
  showAxisGuides: boolean;
  fractured: boolean;
}

const STAGE_STYLES: Record<LifecycleStage, ProbeStageStyle> = {
  "in-drift": {
    stage: "in-drift",
    mode: "ghost-dashed",
    primaryColor: "var(--phosphor-amber)",
    detailColor: "var(--parchment)",
    opacity: 0.48,
    fillOpacity: 0,
    detailFillOpacity: 0,
    primaryStrokeWidth: 1.0,
    detailStrokeWidth: 0.75,
    coreSolid: false,
    primaryDash: "3 3",
    secondaryDash: "2 3",
    showGridLines: false,
    showSecondaryDetails: false,
    showAxisGuides: true,
    fractured: false,
  },
  nebula: {
    stage: "nebula",
    mode: "partial-silhouette",
    primaryColor: "var(--phosphor-amber)",
    detailColor: "var(--parchment)",
    opacity: 0.68,
    fillOpacity: 0.03,
    detailFillOpacity: 0,
    primaryStrokeWidth: 1.15,
    detailStrokeWidth: 0.8,
    coreSolid: false,
    primaryDash: "8 4 3 4",
    secondaryDash: "4 5",
    showGridLines: false,
    showSecondaryDetails: false,
    showAxisGuides: false,
    fractured: false,
  },
  forming: {
    stage: "forming",
    mode: "blueprint-hybrid",
    primaryColor: "var(--phosphor-amber)",
    detailColor: "var(--parchment)",
    opacity: 0.92,
    fillOpacity: 0.08,
    detailFillOpacity: 0.02,
    primaryStrokeWidth: 1.3,
    detailStrokeWidth: 0.85,
    coreSolid: true,
    primaryDash: undefined,
    secondaryDash: "3 2.5",
    showGridLines: true,
    showSecondaryDetails: true,
    showAxisGuides: true,
    fractured: false,
  },
  active: {
    stage: "active",
    mode: "solid",
    primaryColor: "var(--phosphor-amber)",
    detailColor: "var(--parchment)",
    opacity: 1,
    fillOpacity: 0.14,
    detailFillOpacity: 0.06,
    primaryStrokeWidth: 1.35,
    detailStrokeWidth: 0.9,
    coreSolid: true,
    primaryDash: undefined,
    secondaryDash: undefined,
    showGridLines: true,
    showSecondaryDetails: true,
    showAxisGuides: false,
    fractured: false,
  },
  remnant: {
    stage: "remnant",
    mode: "remnant-fractured",
    primaryColor: "var(--text-muted)",
    detailColor: "var(--text-muted)",
    opacity: 0.82,
    fillOpacity: 0,
    detailFillOpacity: 0,
    primaryStrokeWidth: 1.1,
    detailStrokeWidth: 0.8,
    coreSolid: false,
    primaryDash: "6 2.5 1.5 2.5",
    secondaryDash: "3 3",
    showGridLines: true,
    showSecondaryDetails: false,
    showAxisGuides: false,
    fractured: true,
  },
};

/**
 * Pure lifecycle stage descriptor for probe glyphs.
 */
export function getProbeStageStyle(stage: LifecycleStage): ProbeStageStyle {
  return STAGE_STYLES[stage];
}

// ── Deterministic Spec Generator ──────────────────────────────────────────────

/**
 * Generates a deterministic probe schematic specification from a tool slug and stage.
 * Identical slugs produce identical geometry across SSR, client, and Phase 15 3D.
 */
export function makeProbeGlyphSpec(
  slug: string,
  stage: LifecycleStage,
): ProbeGlyphSpec {
  const seedHash = fnv1a(slug);
  const rng = createSeededRng(`probe:${slug}`);

  const bodyKind: ProbeBodyKind = rng() < 0.52 ? "cylinder" : "box";
  const bodyWidth = 16 + rng() * 10;
  const bodyLength = 28 + rng() * 18;
  const bodyDepth =
    bodyKind === "cylinder" ? bodyWidth : bodyWidth * (0.68 + rng() * 0.28);
  const ribCount = 2 + Math.floor(rng() * 4);

  const pairRoll = rng();
  const pairCount: 0 | 1 | 2 =
    pairRoll < 0.18 ? 0 : pairRoll < 0.68 ? 1 : 2;
  const panelSpan = 22 + rng() * 18;
  const panelChord = 11 + rng() * 8;
  const gridCols = 3 + Math.floor(rng() * 3);
  const gridRows = 2 + Math.floor(rng() * 2);
  const panelAxialOffset =
    pairCount === 2
      ? bodyLength * (0.24 + rng() * 0.08)
      : pairCount === 1
        ? (rng() - 0.5) * bodyLength * 0.26
        : 0;
  const cantDeg = 10 + rng() * 14;

  const dishPresent = pairCount === 0 ? true : rng() < 0.74;
  const dishRadius = 11 + rng() * 6.5;
  const dishDepth = 4 + rng() * 3.5;
  const dishAxialOffset = 5 + rng() * 4.5;

  const boomPresent = rng() < 0.68;
  const boomSign = rng() < 0.5 ? 1 : -1;
  const boomAngleOffset = boomSign * (0.62 + rng() * 0.45);
  const boomLength = 20 + rng() * 15;
  const boomNodeRadius = 2.2 + rng() * 1.4;
  const boomAxialOffset = (rng() - 0.3) * bodyLength * 0.4;

  const thrusterCount = (1 + Math.floor(rng() * 3)) as 1 | 2 | 3;
  const nozzleLength = 6 + rng() * 4.5;
  const nozzleWidth = 4.5 + rng() * 3.2;

  const sensorPresent = !dishPresent ? true : rng() < 0.64;
  const sensorRadius = 3.4 + rng() * 2.4;
  const sensorAxialOffset = (rng() - 0.15) * bodyLength * 0.34;

  const obliqueAngleDeg = 27 + rng() * 9;
  const pitchDeg = 24 + rng() * 6;

  return {
    slug,
    seedHash,
    stage,
    obliqueAngleDeg,
    pitchDeg,
    body: {
      kind: bodyKind,
      width: bodyWidth,
      length: bodyLength,
      depth: bodyDepth,
      ribCount,
    },
    solarPanelPairs: {
      count: pairCount,
      span: panelSpan,
      chord: panelChord,
      gridCols,
      gridRows,
      axialOffset: panelAxialOffset,
      cantDeg,
    },
    dish: {
      present: dishPresent,
      radius: dishRadius,
      depth: dishDepth,
      axialOffset: dishAxialOffset,
    },
    boom: {
      present: boomPresent,
      length: boomLength,
      angleOffset: boomAngleOffset,
      endNodeRadius: boomNodeRadius,
      axialOffset: boomAxialOffset,
    },
    thrusters: {
      count: thrusterCount,
      nozzleLength,
      nozzleWidth,
    },
    sensorEye: {
      present: sensorPresent,
      radius: sensorRadius,
      axialOffset: sensorAxialOffset,
    },
  };
}

// ── 3D-to-2D Oblique Axonometric Projection ───────────────────────────────────

export interface Point2D {
  x: number;
  y: number;
}

export interface Point3D {
  a: number; // longitudinal spine (+a = fore/dish, -a = aft/thrusters)
  t: number; // transverse symmetry axis (+t / -t = solar wings)
  n: number; // dorsal/ventral axis (+n = up)
}

/**
 * Projects a local 3D probe coordinate `(a, t, n)` onto an oblique 2D plane
 * centered at `(0, 0)` with `+a` oriented up-right for consistent drafting posture.
 */
export function projectProbePoint(
  point: Point3D,
  obliqueAngleDeg: number,
  pitchDeg: number,
): Point2D {
  const yaw = (obliqueAngleDeg * Math.PI) / 180;
  const pitch = (pitchDeg * Math.PI) / 180;

  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  // Rotate (a, t) around dorsal axis n, then pitch toward camera
  const x1 = point.a * cosY - point.t * sinY;
  const z1 = point.a * sinY + point.t * cosY;
  const y1 = point.n;

  return {
    x: x1,
    y: -y1 * cosP - z1 * sinP,
  };
}

// ── SVG Primitive Builder ─────────────────────────────────────────────────────

export type ProbePrimitiveRole =
  | "axis"
  | "body"
  | "rib"
  | "panel"
  | "panel-grid"
  | "dish"
  | "boom"
  | "thruster"
  | "sensor"
  | "fracture";

export interface ProbeSvgPathPrimitive {
  id: string;
  role: ProbePrimitiveRole;
  d: string;
  stroke: string;
  strokeWidth: number;
  strokeDasharray?: string;
  strokeOpacity?: number;
  fill?: string;
  fillOpacity?: number;
}

export interface ProbeSvgResult {
  viewBox: string;
  width: number;
  height: number;
  style: ProbeStageStyle;
  primitives: ProbeSvgPathPrimitive[];
}

interface RawPathItem {
  id: string;
  role: ProbePrimitiveRole;
  points: Point2D[][];
  closed: boolean[];
  stroke: string;
  strokeWidth: number;
  strokeDasharray?: string;
  strokeOpacity?: number;
  fill?: string;
  fillOpacity?: number;
}

const VIEW_WIDTH = 188;
const VIEW_HEIGHT = 138;
const VIEW_PAD = 14;
const MAX_FIT_SCALE = 1.38;

function fmt(n: number): string {
  return n.toFixed(2);
}

function pointsToPath(pts: Point2D[], closed: boolean): string {
  if (pts.length === 0) return "";
  let d = `M ${fmt(pts[0].x)} ${fmt(pts[0].y)}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${fmt(pts[i].x)} ${fmt(pts[i].y)}`;
  }
  if (closed) d += " Z";
  return d;
}

function sampleRing(
  a: number,
  radiusT: number,
  radiusN: number,
  startU: number,
  endU: number,
  steps: number,
  spec: ProbeGlyphSpec,
): Point2D[] {
  const pts: Point2D[] = [];
  for (let i = 0; i <= steps; i++) {
    const u = startU + ((endU - startU) * i) / steps;
    pts.push(
      projectProbePoint(
        {
          a,
          t: radiusT * Math.cos(u),
          n: radiusN * Math.sin(u),
        },
        spec.obliqueAngleDeg,
        spec.pitchDeg,
      ),
    );
  }
  return pts;
}

/**
 * Builds normalized 2D oblique SVG vector primitives for a probe glyph.
 * All paths are deterministically ordered and auto-centered inside the viewBox.
 */
export function buildProbeSvgPrimitives(
  spec: ProbeGlyphSpec,
  stageOverride?: LifecycleStage,
): ProbeSvgResult {
  const stage = stageOverride ?? spec.stage;
  const style = getProbeStageStyle(stage);
  const raw: RawPathItem[] = [];

  const proj = (a: number, t: number, n: number) =>
    projectProbePoint({ a, t, n }, spec.obliqueAngleDeg, spec.pitchDeg);

  const halfL = spec.body.length * 0.5;
  const halfW = spec.body.width * 0.5;
  const halfD = spec.body.depth * 0.5;

  const coreStrokeDash = style.coreSolid ? undefined : style.primaryDash;
  const secStrokeDash = style.secondaryDash ?? style.primaryDash;

  const pushRaw = (
    id: string,
    role: ProbePrimitiveRole,
    subpaths: Point2D[][],
    closedFlags: boolean[],
    opts: {
      stroke: string;
      strokeWidth: number;
      strokeDasharray?: string;
      strokeOpacity?: number;
      fill?: string;
      fillOpacity?: number;
    },
  ) => {
    raw.push({
      id,
      role,
      points: subpaths,
      closed: closedFlags,
      ...opts,
    });
  };

  // 1. Optional drafting centerline axis (in-drift / forming)
  if (style.showAxisGuides) {
    const axisSpan = halfL + spec.dish.axialOffset + spec.thrusters.nozzleLength + 10;
    pushRaw(
      "axis-spine",
      "axis",
      [[proj(-axisSpan * 0.62, 0, 0), proj(axisSpan * 0.68, 0, 0)]],
      [false],
      {
        stroke: style.detailColor,
        strokeWidth: 0.7,
        strokeDasharray: "2 4",
        strokeOpacity: 0.45,
      },
    );
  }

  // 2. Thruster nozzles (aft: -halfL)
  {
    const { count, nozzleLength, nozzleWidth } = spec.thrusters;
    const offsets: number[] =
      count === 1
        ? [0]
        : count === 2
          ? [-halfW * 0.42, halfW * 0.42]
          : [-halfW * 0.52, 0, halfW * 0.52];

    offsets.forEach((tOff, idx) => {
      if (style.mode === "partial-silhouette" && idx === 1 && count === 3) {
        return;
      }
      const rIn = nozzleWidth * 0.34;
      const rOut = nozzleWidth * 0.56;
      const a0 = -halfL;
      const a1 = -halfL - nozzleLength;

      const bellPts = [
        proj(a0, tOff, rIn),
        proj(a1, tOff, rOut),
        proj(a1, tOff, -rOut),
        proj(a0, tOff, -rIn),
      ];

      pushRaw(`thruster-${idx}`, "thruster", [bellPts], [true], {
        stroke: style.primaryColor,
        strokeWidth: style.detailStrokeWidth,
        strokeDasharray: coreStrokeDash,
        fill: style.fillOpacity > 0 ? style.primaryColor : undefined,
        fillOpacity: style.fillOpacity * 0.85,
      });

      if (style.mode !== "ghost-dashed" && style.mode !== "partial-silhouette") {
        const exitRing = sampleRing(a1, rOut * 0.7, rOut, 0, Math.PI * 2, 16, spec).map(
          (pt) => {
            const centerShift = proj(a1, tOff, 0);
            const origin = proj(a1, 0, 0);
            return {
              x: pt.x + (centerShift.x - origin.x),
              y: pt.y + (centerShift.y - origin.y),
            };
          },
        );
        pushRaw(`thruster-exit-${idx}`, "thruster", [exitRing], [true], {
          stroke: style.detailColor,
          strokeWidth: style.detailStrokeWidth * 0.85,
          strokeDasharray: coreStrokeDash,
          strokeOpacity: 0.85,
        });
      }
    });
  }

  // 3. Solar panel pairs (0 | 1 | 2 symmetric pairs)
  if (spec.solarPanelPairs.count > 0) {
    const { count, span, chord, gridCols, gridRows, axialOffset, cantDeg } =
      spec.solarPanelPairs;
    const cantRad = (cantDeg * Math.PI) / 180;
    const panelCenters =
      count === 1 ? [axialOffset] : [axialOffset, -axialOffset];
    const gap = 3.2;

    panelCenters.forEach((aCenter, pairIdx) => {
      ([-1, 1] as const).forEach((side, sideIdx) => {
        // In partial-silhouette mode, omit one wing on secondary pair for incomplete feel
        if (
          style.mode === "partial-silhouette" &&
          pairIdx === 1 &&
          sideIdx === 1
        ) {
          return;
        }

        // In remnant mode, droop/fracture the +1 wing slightly
        const fractureDrop = style.fractured && side === 1 ? -4.2 : 0;
        const fractureTwist = style.fractured && side === 1 ? 0.14 : 0;

        const tInner = side * (halfW + gap);
        const tOuter = side * (halfW + gap + span);
        const da = (chord * 0.5) * Math.cos(cantRad + fractureTwist);
        const dn = (chord * 0.5) * Math.sin(cantRad + fractureTwist);

        const c00 = proj(aCenter + da, tInner, dn + fractureDrop * 0.35);
        const c10 = proj(aCenter + da, tOuter, dn + fractureDrop);
        const c11 = proj(aCenter - da, tOuter, -dn + fractureDrop);
        const c01 = proj(aCenter - da, tInner, -dn + fractureDrop * 0.35);

        // Mounting strut
        const strutStart = proj(aCenter, side * halfW, 0);
        const strutEnd = proj(aCenter, tInner, fractureDrop * 0.35);

        pushRaw(
          `panel-strut-${pairIdx}-${sideIdx}`,
          "panel",
          [[strutStart, strutEnd]],
          [false],
          {
            stroke: style.detailColor,
            strokeWidth: style.detailStrokeWidth,
            strokeDasharray: secStrokeDash,
          },
        );

        pushRaw(
          `panel-wing-${pairIdx}-${sideIdx}`,
          "panel",
          [[c00, c10, c11, c01]],
          [true],
          {
            stroke: style.primaryColor,
            strokeWidth: style.primaryStrokeWidth * 0.92,
            strokeDasharray: secStrokeDash,
            fill: style.detailFillOpacity > 0 ? style.primaryColor : undefined,
            fillOpacity: style.detailFillOpacity,
          },
        );

        if (style.showGridLines) {
          const gridLines: Point2D[][] = [];
          const gridClosed: boolean[] = [];

          for (let c = 1; c < gridCols; c++) {
            const f = c / gridCols;
            const tc = tInner + (tOuter - tInner) * f;
            const fd = fractureDrop * (0.35 + 0.65 * f);
            gridLines.push([
              proj(aCenter + da, tc, dn + fd),
              proj(aCenter - da, tc, -dn + fd),
            ]);
            gridClosed.push(false);
          }

          for (let r = 1; r < gridRows; r++) {
            const f = r / gridRows;
            const aLine = aCenter + da - 2 * da * f;
            const nLine = dn - 2 * dn * f;
            gridLines.push([
              proj(aLine, tInner, nLine + fractureDrop * 0.35),
              proj(aLine, tOuter, nLine + fractureDrop),
            ]);
            gridClosed.push(false);
          }

          pushRaw(
            `panel-grid-${pairIdx}-${sideIdx}`,
            "panel-grid",
            gridLines,
            gridClosed,
            {
              stroke: style.detailColor,
              strokeWidth: style.detailStrokeWidth * 0.72,
              strokeDasharray: secStrokeDash,
              strokeOpacity: 0.68,
            },
          );
        }
      });
    });
  }

  // 4. Core body (cylinder or box)
  if (spec.body.kind === "cylinder") {
    const foreRing = sampleRing(halfL, halfW, halfD, 0, Math.PI * 2, 24, spec);
    const aftRing = sampleRing(-halfL, halfW, halfD, 0, Math.PI * 2, 24, spec);

    // Find extreme silhouette tangent points along projected transverse/dorsal span
    const tangentTopAft = proj(-halfL, -halfW * 0.25, halfD * 0.96);
    const tangentTopFore = proj(halfL, -halfW * 0.25, halfD * 0.96);
    const tangentBotAft = proj(-halfL, halfW * 0.25, -halfD * 0.96);
    const tangentBotFore = proj(halfL, halfW * 0.25, -halfD * 0.96);

    // Unified body hull polygon for fill + crisp outer silhouette
    const hullPts = [
      ...sampleRing(-halfL, halfW, halfD, Math.PI * 0.42, Math.PI * 1.42, 12, spec),
      ...sampleRing(halfL, halfW, halfD, -Math.PI * 0.58, Math.PI * 0.42, 12, spec),
    ];

    if (style.mode === "partial-silhouette") {
      pushRaw(
        "body-partial",
        "body",
        [
          [tangentTopAft, tangentTopFore],
          [tangentBotAft, tangentBotFore],
          sampleRing(halfL, halfW, halfD, -Math.PI * 0.6, Math.PI * 0.6, 12, spec),
        ],
        [false, false, false],
        {
          stroke: style.primaryColor,
          strokeWidth: style.primaryStrokeWidth,
          strokeDasharray: coreStrokeDash,
        },
      );
    } else {
      pushRaw("body-hull", "body", [hullPts], [true], {
        stroke: style.primaryColor,
        strokeWidth: style.primaryStrokeWidth,
        strokeDasharray: coreStrokeDash,
        fill: style.fillOpacity > 0 ? style.primaryColor : undefined,
        fillOpacity: style.fillOpacity,
      });

      pushRaw("body-fore-cap", "body", [foreRing], [true], {
        stroke: style.primaryColor,
        strokeWidth: style.primaryStrokeWidth * 0.9,
        strokeDasharray: coreStrokeDash,
      });

      if (style.mode === "ghost-dashed" || style.mode === "blueprint-hybrid") {
        pushRaw("body-aft-cap", "body", [aftRing], [true], {
          stroke: style.detailColor,
          strokeWidth: style.detailStrokeWidth * 0.85,
          strokeDasharray: "2.5 2.5",
          strokeOpacity: 0.6,
        });
      }

      if (style.showSecondaryDetails || style.coreSolid) {
        const ribPaths: Point2D[][] = [];
        const ribClosed: boolean[] = [];
        for (let r = 1; r <= spec.body.ribCount; r++) {
          const aRib = -halfL + (spec.body.length * r) / (spec.body.ribCount + 1);
          ribPaths.push(
            sampleRing(
              aRib,
              halfW,
              halfD,
              -Math.PI * 0.48,
              Math.PI * 0.58,
              12,
              spec,
            ),
          );
          ribClosed.push(false);
        }
        pushRaw("body-ribs", "rib", ribPaths, ribClosed, {
          stroke: style.detailColor,
          strokeWidth: style.detailStrokeWidth * 0.85,
          strokeDasharray: coreStrokeDash,
          strokeOpacity: 0.78,
        });
      }
    }
  } else {
    // Box spacecraft bus
    const fTR = proj(halfL, halfW, halfD);
    const fTL = proj(halfL, -halfW, halfD);
    const fBL = proj(halfL, -halfW, -halfD);
    const fBR = proj(halfL, halfW, -halfD);

    const bTR = proj(-halfL, halfW, halfD);
    const bTL = proj(-halfL, -halfW, halfD);
    const bBL = proj(-halfL, -halfW, -halfD);
    const bBR = proj(-halfL, halfW, -halfD);

    if (style.mode === "partial-silhouette") {
      pushRaw(
        "box-partial",
        "body",
        [
          [bTL, fTL, fTR, bTR],
          [fTR, fBR, bBR],
        ],
        [false, false],
        {
          stroke: style.primaryColor,
          strokeWidth: style.primaryStrokeWidth,
          strokeDasharray: coreStrokeDash,
        },
      );
    } else {
      // Visible faces of oblique box bus
      const silhouette = [bTL, bTR, fTR, fBR, fBL, bBL];
      pushRaw("box-hull", "body", [silhouette], [true], {
        stroke: style.primaryColor,
        strokeWidth: style.primaryStrokeWidth,
        strokeDasharray: coreStrokeDash,
        fill: style.fillOpacity > 0 ? style.primaryColor : undefined,
        fillOpacity: style.fillOpacity,
      });

      // Internal visible edges (top ridge + fore bulkhead)
      pushRaw(
        "box-edges",
        "body",
        [
          [fTL, fTR],
          [fTL, fBL],
          [fTL, bTL],
        ],
        [false, false, false],
        {
          stroke: style.primaryColor,
          strokeWidth: style.detailStrokeWidth,
          strokeDasharray: coreStrokeDash,
        },
      );

      if (style.mode === "ghost-dashed" || style.mode === "blueprint-hybrid") {
        pushRaw(
          "box-hidden-edges",
          "rib",
          [
            [bTL, bBL],
            [bBL, bBR],
            [bTR, bBR],
          ],
          [false, false, false],
          {
            stroke: style.detailColor,
            strokeWidth: style.detailStrokeWidth * 0.78,
            strokeDasharray: "2 2.5",
            strokeOpacity: 0.55,
          },
        );
      }

      if (style.showSecondaryDetails || style.coreSolid) {
        const ribLines: Point2D[][] = [];
        const ribClosed: boolean[] = [];
        for (let r = 1; r <= spec.body.ribCount; r++) {
          const aRib = -halfL + (spec.body.length * r) / (spec.body.ribCount + 1);
          ribLines.push([
            proj(aRib, -halfW, -halfD),
            proj(aRib, -halfW, halfD),
            proj(aRib, halfW, halfD),
          ]);
          ribClosed.push(false);
        }
        pushRaw("box-ribs", "rib", ribLines, ribClosed, {
          stroke: style.detailColor,
          strokeWidth: style.detailStrokeWidth * 0.8,
          strokeDasharray: coreStrokeDash,
          strokeOpacity: 0.75,
        });
      }
    }
  }

  // 5. Magnetometer / instrument boom
  if (spec.boom.present) {
    const { length, angleOffset, endNodeRadius, axialOffset } = spec.boom;
    const dirT = Math.sin(angleOffset);
    const dirN = Math.cos(angleOffset);
    const baseR = halfW * 0.85;
    const pBase = proj(axialOffset, dirT * baseR, dirN * baseR);
    const pTip = proj(
      axialOffset + 4,
      dirT * (baseR + length),
      dirN * (baseR + length),
    );

    // Parallel truss offset perpendicular in (a)
    const pBaseB = proj(axialOffset - 2.4, dirT * baseR, dirN * baseR);
    const pTipB = proj(
      axialOffset + 2.6,
      dirT * (baseR + length * 0.94),
      dirN * (baseR + length * 0.94),
    );

    if (style.mode === "partial-silhouette") {
      pushRaw("boom-partial", "boom", [[pBase, pTip]], [false], {
        stroke: style.primaryColor,
        strokeWidth: style.detailStrokeWidth,
        strokeDasharray: secStrokeDash,
      });
    } else {
      pushRaw(
        "boom-truss",
        "boom",
        [
          [pBase, pTip],
          [pBaseB, pTipB],
        ],
        [false, false],
        {
          stroke: style.primaryColor,
          strokeWidth: style.detailStrokeWidth,
          strokeDasharray: secStrokeDash,
        },
      );

      // End sensor node (diamond/octagon)
      const nodeRing: Point2D[] = [];
      for (let i = 0; i < 8; i++) {
        const u = (i / 8) * Math.PI * 2;
        const pOff = proj(
          axialOffset + 4 + endNodeRadius * 0.4 * Math.cos(u),
          dirT * (baseR + length) + endNodeRadius * Math.sin(u),
          dirN * (baseR + length) + endNodeRadius * Math.cos(u),
        );
        nodeRing.push(pOff);
      }
      pushRaw("boom-node", "boom", [nodeRing], [true], {
        stroke: style.detailColor,
        strokeWidth: style.detailStrokeWidth,
        strokeDasharray: secStrokeDash,
        fill: style.fillOpacity > 0 ? style.detailColor : undefined,
        fillOpacity: style.detailFillOpacity * 1.4,
      });
    }
  }

  // 6. Dorsal sensor eye / optical turret
  if (spec.sensorEye.present && style.mode !== "partial-silhouette") {
    const { radius, axialOffset } = spec.sensorEye;
    const baseN = halfD;
    const topN = halfD + radius * 0.85;

    const ringPts: Point2D[] = [];
    for (let i = 0; i <= 14; i++) {
      const u = (i / 14) * Math.PI * 2;
      ringPts.push(
        proj(
          axialOffset + radius * Math.cos(u),
          radius * 0.7 * Math.sin(u),
          topN,
        ),
      );
    }

    pushRaw(
      "sensor-housing",
      "sensor",
      [
        [
          proj(axialOffset - radius, 0, baseN),
          proj(axialOffset - radius, 0, topN),
        ],
        [
          proj(axialOffset + radius, 0, baseN),
          proj(axialOffset + radius, 0, topN),
        ],
        ringPts,
      ],
      [false, false, true],
      {
        stroke: style.detailColor,
        strokeWidth: style.detailStrokeWidth,
        strokeDasharray: secStrokeDash,
        fill: style.detailFillOpacity > 0 ? style.detailColor : undefined,
        fillOpacity: style.detailFillOpacity,
      },
    );

    if (style.showSecondaryDetails) {
      const irisPts: Point2D[] = [];
      for (let i = 0; i <= 12; i++) {
        const u = (i / 12) * Math.PI * 2;
        irisPts.push(
          proj(
            axialOffset + radius * 0.45 * Math.cos(u),
            radius * 0.35 * Math.sin(u),
            topN + 0.5,
          ),
        );
      }
      pushRaw("sensor-iris", "sensor", [irisPts], [true], {
        stroke: style.primaryColor,
        strokeWidth: style.detailStrokeWidth * 0.85,
        strokeDasharray: secStrokeDash,
      });
    }
  }

  // 7. Fore high-gain parabolic dish
  if (spec.dish.present) {
    const { radius, depth, axialOffset } = spec.dish;
    const mastBase = proj(halfL, 0, 0);
    const dishVertexA = halfL + axialOffset;
    const dishRimA = dishVertexA + depth;

    pushRaw(
      "dish-mast",
      "dish",
      [[mastBase, proj(dishVertexA, 0, 0)]],
      [false],
      {
        stroke: style.primaryColor,
        strokeWidth: style.primaryStrokeWidth,
        strokeDasharray: secStrokeDash,
      },
    );

    const rimPts = sampleRing(dishRimA, radius, radius, 0, Math.PI * 2, 24, spec);
    pushRaw("dish-rim", "dish", [rimPts], [true], {
      stroke: style.primaryColor,
      strokeWidth: style.primaryStrokeWidth,
      strokeDasharray: secStrokeDash,
      fill: style.fillOpacity > 0 ? style.primaryColor : undefined,
      fillOpacity: style.fillOpacity * 0.75,
    });

    if (style.mode !== "ghost-dashed" && style.mode !== "partial-silhouette") {
      // Parabolic meridian ribs + feed horn tripod
      const hornTip = proj(dishRimA + depth * 1.15, 0, 0);
      const meridians: Point2D[][] = [
        [proj(dishRimA, 0, radius), proj(dishVertexA, 0, 0), proj(dishRimA, 0, -radius)],
        [proj(dishRimA, radius, 0), proj(dishVertexA, 0, 0), proj(dishRimA, -radius, 0)],
      ];
      pushRaw("dish-bowl", "dish", meridians, [false, false], {
        stroke: style.detailColor,
        strokeWidth: style.detailStrokeWidth * 0.8,
        strokeDasharray: secStrokeDash,
        strokeOpacity: 0.75,
      });

      if (style.showSecondaryDetails) {
        const tripod: Point2D[][] = [
          [proj(dishRimA, 0, radius * 0.72), hornTip],
          [proj(dishRimA, radius * 0.62, -radius * 0.36), hornTip],
          [proj(dishRimA, -radius * 0.62, -radius * 0.36), hornTip],
        ];
        pushRaw("dish-feed", "dish", tripod, [false, false, false], {
          stroke: style.detailColor,
          strokeWidth: style.detailStrokeWidth * 0.78,
          strokeDasharray: secStrokeDash,
        });
      }
    }
  }

  // 8. Remnant fracture indicator (distinct structural break / decommissioning cross)
  if (style.fractured) {
    const fA = halfL * 0.15;
    pushRaw(
      "remnant-fracture",
      "fracture",
      [
        [proj(fA - 5, -halfW * 1.15, 3), proj(fA + 5, halfW * 1.15, -3)],
        [proj(fA + 4, -halfW * 0.8, -5), proj(fA - 4, halfW * 0.8, 5)],
      ],
      [false, false],
      {
        stroke: style.primaryColor,
        strokeWidth: 1.0,
        strokeDasharray: "2 2",
        strokeOpacity: 0.9,
      },
    );
  }

  // ── Normalize & Center inside ViewBox ──────────────────────────────────────
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const item of raw) {
    for (const sub of item.points) {
      for (const pt of sub) {
        if (pt.x < minX) minX = pt.x;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.y > maxY) maxY = pt.y;
      }
    }
  }

  if (!Number.isFinite(minX)) {
    minX = -10;
    maxX = 10;
    minY = -10;
    maxY = 10;
  }

  const rawW = Math.max(maxX - minX, 1);
  const rawH = Math.max(maxY - minY, 1);
  const midX = (minX + maxX) * 0.5;
  const midY = (minY + maxY) * 0.5;

  const fitScale = Math.min(
    (VIEW_WIDTH - VIEW_PAD * 2) / rawW,
    (VIEW_HEIGHT - VIEW_PAD * 2) / rawH,
    MAX_FIT_SCALE,
  );

  const cx = VIEW_WIDTH * 0.5;
  const cy = VIEW_HEIGHT * 0.5;

  const transformPt = (pt: Point2D): Point2D => ({
    x: cx + (pt.x - midX) * fitScale,
    y: cy + (pt.y - midY) * fitScale,
  });

  const primitives: ProbeSvgPathPrimitive[] = raw.map((item) => {
    const d = item.points
      .map((sub, i) => pointsToPath(sub.map(transformPt), item.closed[i]))
      .filter(Boolean)
      .join(" ");

    return {
      id: item.id,
      role: item.role,
      d,
      stroke: item.stroke,
      strokeWidth: item.strokeWidth,
      strokeDasharray: item.strokeDasharray,
      strokeOpacity: item.strokeOpacity,
      fill: item.fill,
      fillOpacity: item.fillOpacity,
    };
  });

  return {
    viewBox: `0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`,
    width: VIEW_WIDTH,
    height: VIEW_HEIGHT,
    style,
    primitives,
  };
}
