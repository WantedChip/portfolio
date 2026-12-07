/**
 * components/solar-system/render-stage.ts
 *
 * Pure shared oblique orbital stage renderer and label-layout helper used by
 * BOTH SolarSystemScene (paint-once static frame) and SolarSystemFx (60fps ticker).
 *
 * Zero GSAP imports. All colors resolve dynamically through `PlanetTokens`
 * (readTokens()) — zero hardcoded hex values.
 */

import { drawPlanet2D } from "@/lib/planets/draw2d";
import {
  DEFAULT_ORBIT_SQUASH,
  DEFAULT_ORBIT_TILT_DEG,
  layoutProject,
  projectObliqueOrbit,
  type PlanetLayout,
} from "@/lib/planets/layout";
import {
  computePlanetStageRadius,
  makePlanetSpec,
  type PlanetSpec,
} from "@/lib/planets/spec";
import { withAlpha, type PlanetTokens } from "@/lib/planets/tokens";
import type { Project } from "@/lib/schemas";
import { SITE_CONFIG } from "@/lib/site-config";

const DEFAULT_LAYOUT_MAX_RADIUS = 340;
const HOVER_RETICLE_MULTIPLIER = 1.32;
const BEZIER_ARC_STEPS = 16;
const MAX_LEADER_TICK_PX = 14;
const TRAJECTORY_OFFSET_FACTORS = [0.25, 0.37, 0.5, 0.64] as const;
const TRAJECTORY_FLIP_FACTORS = [-0.25, -0.37] as const;
const SUPERSEDED_LABEL_W = 98;
const SUPERSEDED_LABEL_H = 16;

export interface StageProjectLayout {
  project: Project;
  spec: PlanetSpec;
  layout: PlanetLayout;
}

export interface StageBodyPosition {
  slug: string;
  x: number;
  y: number;
  radius: number;
  /** Outer visual extent (includes rings if present) for clean label clearance. */
  outerExtent?: number;
  depth: number;
  scale: number;
  alpha: number;
  orbitRadius: number;
}

export interface LabelBoxEstimate {
  width: number;
  height: number;
}

export interface StageLabelPlacement {
  slug: string;
  lx: number;
  ly: number;
  boxW: number;
  boxH: number;
  anchorX: number;
  anchorY: number;
}

export interface StageRenderResult {
  bodies: StageBodyPosition[];
  placements: Map<string, StageLabelPlacement>;
}

export interface RenderStageOptions {
  width: number;
  height: number;
  dpr: number;
  tokens: PlanetTokens;
  layouts: ReadonlyArray<StageProjectLayout>;
  /** Current orbital angle in radians keyed by project slug (defaults to layout.restAngle). */
  angles?: ReadonlyMap<string, number>;
  /** Elapsed time in seconds for surface/moon/accretion motion (0 in static mode). */
  time?: number;
  /** Currently hovered or keyboard-focused project slug. */
  hoveredSlug?: string | null;
  /** Operator handle displayed beside the central star. */
  operatorHandle?: string;
  /** Resolved monospace font family string for canvas labels. */
  monoFont?: string;
  /** Measured `<ol>` label pill dimensions for collision nudging + leader ticks. */
  labelSizes?: ReadonlyMap<string, LabelBoxEstimate>;
  /** Reveal progress [0, 1] for `supersedes` trajectory lines (1 = fully revealed). */
  trajectoryProgress?: number;
  /** Whether `<ol>` labels float over the canvas (true on >= sm) or dock below (false on mobile). */
  floatingLabels?: boolean;
}

/** Measures `<ol>` label pill dimensions once on mount/resize (never per frame). */
export function measureLabelSizes(
  itemRefs: ReadonlyMap<string, HTMLLIElement>,
): Map<string, LabelBoxEstimate> {
  const sizes = new Map<string, LabelBoxEstimate>();
  itemRefs.forEach((el, slug) => {
    const rect = el.getBoundingClientRect();
    sizes.set(slug, {
      width: Math.max(80, rect.width || el.offsetWidth || 156),
      height: Math.max(24, rect.height || el.offsetHeight || 34),
    });
  });
  return sizes;
}

/** Pre-computes deterministic planet specs and Keplerian orbital layouts. */
export function buildStageLayouts(
  projects: ReadonlyArray<Project>,
): StageProjectLayout[] {
  return projects.map((project) => ({
    project,
    spec: makePlanetSpec(project),
    layout: layoutProject(project, projects),
  }));
}

/** Computes responsive viewport-fitted stage geometry for the oblique solar system. */
export function computeStageGeometry(width: number, height: number) {
  const sunX = width * 0.5;
  const sunY = height * 0.52;
  const maxFitRadius = Math.max(
    48,
    Math.min(width * 0.42, (height * 0.37) / DEFAULT_ORBIT_SQUASH),
  );
  const orbitScale = maxFitRadius / DEFAULT_LAYOUT_MAX_RADIUS;
  const bodyScale = Math.max(0.62, Math.min(1.15, Math.min(width, height) / 760));

  return {
    sunX,
    sunY,
    maxFitRadius,
    orbitScale,
    bodyScale,
  };
}

interface PlacedRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function rectsOverlap(
  lx: number,
  ly: number,
  boxW: number,
  boxH: number,
  p: PlacedRect,
  pad: number,
): boolean {
  return (
    lx < p.right + pad &&
    lx + boxW + pad > p.left &&
    ly < p.bottom + pad &&
    ly + boxH + pad > p.top
  );
}

function resolveVerticalPlacement(
  lx: number,
  startLy: number,
  boxW: number,
  boxH: number,
  placed: ReadonlyArray<PlacedRect>,
  minY: number,
  maxY: number,
  pad: number,
): { ly: number; clean: boolean } {
  // 1. Try stepping downward cleanly
  let downY = startLy;
  let downClean = false;
  for (let step = 0; step < 12; step++) {
    let hit: PlacedRect | null = null;
    for (let j = 0; j < placed.length; j++) {
      if (rectsOverlap(lx, downY, boxW, boxH, placed[j], pad)) {
        hit = placed[j];
        break;
      }
    }
    if (!hit) {
      downClean = true;
      break;
    }
    const nextY = hit.bottom + pad;
    if (nextY > maxY) break;
    downY = nextY;
  }

  // 2. Try stepping upward cleanly
  let upY = startLy;
  let upClean = false;
  for (let step = 0; step < 12; step++) {
    let hit: PlacedRect | null = null;
    for (let j = 0; j < placed.length; j++) {
      if (rectsOverlap(lx, upY, boxW, boxH, placed[j], pad)) {
        hit = placed[j];
        break;
      }
    }
    if (!hit) {
      upClean = true;
      break;
    }
    const nextY = hit.top - boxH - pad;
    if (nextY < minY) break;
    upY = nextY;
  }

  if (downClean && upClean) {
    return Math.abs(upY - startLy) < Math.abs(downY - startLy)
      ? { ly: upY, clean: true }
      : { ly: downY, clean: true };
  }
  if (downClean) {
    return { ly: downY, clean: true };
  }
  if (upClean) {
    return { ly: upY, clean: true };
  }

  return { ly: startLy, clean: false };
}

interface TrajectoryCurveSpec {
  pair: TrajectoryPair;
  ctrlX: number;
  ctrlY: number;
  curveLength: number;
  arcMidX: number;
  arcMidY: number;
  angle: number;
  outwardSign: number;
  samples: Array<{ x: number; y: number }>;
  labelBox: { lx: number; ly: number; width: number; height: number } | null;
}

function buildCurveCandidate(
  pair: TrajectoryPair,
  sunX: number,
  sunY: number,
  factor: number,
): TrajectoryCurveSpec {
  const px = pair.predPos.x;
  const py = pair.predPos.y;
  const sx = pair.succPos.x;
  const sy = pair.succPos.y;

  const dx = sx - px;
  const dy = sy - py;
  const chordDist = Math.hypot(dx, dy) || 1;
  const midX = (px + sx) * 0.5;
  const midY = (py + sy) * 0.5;

  // Unit perpendicular to the chord, oriented away from the central sun
  let perpX = -dy / chordDist;
  let perpY = dx / chordDist;
  const awayDot = (midX - sunX) * perpX + (midY - sunY) * perpY;
  if (awayDot < 0) {
    perpX = -perpX;
    perpY = -perpY;
  }

  const offset = chordDist * factor;
  const ctrlX = midX + perpX * offset;
  const ctrlY = midY + perpY * offset;

  let curveLength = 0;
  let prevX = px;
  let prevY = py;
  const samples: Array<{ x: number; y: number }> = [];

  for (let s = 1; s <= BEZIER_ARC_STEPS; s++) {
    const t = s / BEZIER_ARC_STEPS;
    const omt = 1 - t;
    const qx = omt * omt * px + 2 * omt * t * ctrlX + t * t * sx;
    const qy = omt * omt * py + 2 * omt * t * ctrlY + t * t * sy;
    curveLength += Math.hypot(qx - prevX, qy - prevY);
    prevX = qx;
    prevY = qy;
    if (s >= 2 && s <= BEZIER_ARC_STEPS - 1) {
      samples.push({ x: qx, y: qy });
    }
  }

  const arcMidX = 0.25 * px + 0.5 * ctrlX + 0.25 * sx;
  const arcMidY = 0.25 * py + 0.5 * ctrlY + 0.25 * sy;

  let angle = Math.atan2(dy, dx);
  if (angle > Math.PI / 2) angle -= Math.PI;
  if (angle < -Math.PI / 2) angle += Math.PI;

  const dirSign = factor >= 0 ? 1 : -1;
  const outwardDot = -Math.sin(angle) * (perpX * dirSign) + Math.cos(angle) * (perpY * dirSign);
  const outwardSign = outwardDot >= 0 ? 1 : -1;

  return {
    pair,
    ctrlX,
    ctrlY,
    curveLength,
    arcMidX,
    arcMidY,
    angle,
    outwardSign,
    samples,
    labelBox: null,
  };
}

function countCurveLabelCrossings(
  samples: ReadonlyArray<{ x: number; y: number }>,
  labelRects: ReadonlyArray<PlacedRect>,
): number {
  let hits = 0;
  for (let r = 0; r < labelRects.length; r++) {
    const rect = labelRects[r];
    for (let s = 0; s < samples.length; s++) {
      const pt = samples[s];
      if (
        pt.x >= rect.left - 3 &&
        pt.x <= rect.right + 3 &&
        pt.y >= rect.top - 3 &&
        pt.y <= rect.bottom + 3
      ) {
        hits++;
        break;
      }
    }
  }
  return hits;
}

/**
 * Computes collision-free label positions for project bodies AND `SUPERSEDED BY`
 * trajectory readouts in one unified greedy collision pass against other labels,
 * trajectory paths, the central sun, and other planet bodies.
 *
 * Anchors each project label right of its body on the right half of the stage,
 * and left of its body on the left half.
 */
export function computeStageLabelPlacements(
  bodies: ReadonlyArray<StageBodyPosition>,
  labelSizes: ReadonlyMap<string, LabelBoxEstimate> | undefined,
  width: number,
  height: number,
  sunPos?: { x: number; y: number },
  trajectories?: TrajectoryCurveSpec[],
): Map<string, StageLabelPlacement> {
  const placements = new Map<string, StageLabelPlacement>();
  if (width <= 0 || height <= 0 || bodies.length === 0) return placements;

  const sunX = sunPos?.x ?? width * 0.5;
  const sunY = sunPos?.y ?? height * 0.52;
  const margin = 10;
  const pad = 5;

  // Base static obstacles: central Sun (+ SOHAM text) and every body disc/ring
  const baseObstacles: PlacedRect[] = [
    {
      left: sunX - 38,
      right: sunX + 38,
      top: sunY - 26,
      bottom: sunY + 34,
    },
  ];
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    const ext = (b.outerExtent ?? b.radius) + 4;
    baseObstacles.push({
      left: b.x - ext,
      right: b.x + ext,
      top: b.y - ext,
      bottom: b.y + ext,
    });
  }

  const runPass = (activeCurves: TrajectoryCurveSpec[]) => {
    const nextPlacements = new Map<string, StageLabelPlacement>();
    const placed: PlacedRect[] = [...baseObstacles];
    const projectLabelRects: PlacedRect[] = [];

    // Include interior curve samples as path obstacles so labels steer clear of trajectories
    for (let c = 0; c < activeCurves.length; c++) {
      const samples = activeCurves[c].samples;
      for (let s = 0; s < samples.length; s++) {
        const pt = samples[s];
        placed.push({
          left: pt.x - 4,
          right: pt.x + 4,
          top: pt.y - 4,
          bottom: pt.y + 4,
        });
      }
    }

    const sorted = [...bodies].sort((a, b) => a.y - b.y);
    for (let i = 0; i < sorted.length; i++) {
      const body = sorted[i];
      const est = labelSizes?.get(body.slug);
      const boxW = est?.width ?? 156;
      const boxH = est?.height ?? 34;
      const visualExtent = body.outerExtent ?? body.radius;
      const gap = 9; // keeps un-nudged leader tick <= 14px

      const rightX = body.x + visualExtent + gap;
      const leftX = body.x - visualExtent - gap - boxW;

      // Anchor right of body on right half of stage, left on left half
      const preferRight =
        body.x >= sunX
          ? rightX + boxW <= width - margin
          : leftX < margin;

      const primaryLx = Math.max(
        margin,
        Math.min(width - boxW - margin, preferRight ? rightX : leftX),
      );
      const alternateLx = Math.max(
        margin,
        Math.min(width - boxW - margin, preferRight ? leftX : rightX),
      );

      const minY = margin;
      const maxY = Math.max(margin, height - boxH - margin);
      const startLy = Math.max(minY, Math.min(maxY, body.y - boxH * 0.5));

      let chosenLx = primaryLx;
      let resolved = resolveVerticalPlacement(
        primaryLx,
        startLy,
        boxW,
        boxH,
        placed,
        minY,
        maxY,
        pad,
      );

      const primaryDisp = Math.abs(resolved.ly - startLy);
      if ((!resolved.clean || primaryDisp > 18) && Math.abs(alternateLx - primaryLx) > 4) {
        const altResolved = resolveVerticalPlacement(
          alternateLx,
          startLy,
          boxW,
          boxH,
          placed,
          minY,
          maxY,
          pad,
        );
        const altDisp = Math.abs(altResolved.ly - startLy);
        if (
          altResolved.clean &&
          (!resolved.clean || altDisp + 8 < primaryDisp)
        ) {
          chosenLx = alternateLx;
          resolved = altResolved;
        }
      }

      const ly = resolved.ly;
      const labelRect: PlacedRect = {
        left: chosenLx,
        right: chosenLx + boxW,
        top: ly,
        bottom: ly + boxH,
      };
      placed.push(labelRect);
      projectLabelRects.push(labelRect);

      const anchorY = ly + boxH * 0.5;
      let anchorX: number;
      if (body.x <= chosenLx) {
        anchorX = chosenLx - 3;
      } else if (body.x >= chosenLx + boxW) {
        anchorX = chosenLx + boxW + 3;
      } else {
        anchorX = chosenLx + boxW * 0.5;
      }

      nextPlacements.set(body.slug, {
        slug: body.slug,
        lx: chosenLx,
        ly,
        boxW,
        boxH,
        anchorX,
        anchorY,
      });
    }

    // Place each "SUPERSEDED BY" label in the exact same collision pass
    for (let c = 0; c < activeCurves.length; c++) {
      const curve = activeCurves[c];
      const targetCenterX = curve.arcMidX;
      const targetCenterY = curve.arcMidY + curve.outwardSign * 10;
      const lx = Math.max(
        margin,
        Math.min(width - SUPERSEDED_LABEL_W - margin, targetCenterX - SUPERSEDED_LABEL_W * 0.5),
      );
      const startLy = Math.max(
        margin,
        Math.min(height - SUPERSEDED_LABEL_H - margin, targetCenterY - SUPERSEDED_LABEL_H * 0.5),
      );

      const resolved = resolveVerticalPlacement(
        lx,
        startLy,
        SUPERSEDED_LABEL_W,
        SUPERSEDED_LABEL_H,
        placed,
        margin,
        Math.max(margin, height - SUPERSEDED_LABEL_H - margin),
        4,
      );

      const box = {
        lx,
        ly: resolved.ly,
        width: SUPERSEDED_LABEL_W,
        height: SUPERSEDED_LABEL_H,
      };
      curve.labelBox = box;
      placed.push({
        left: box.lx,
        right: box.lx + box.width,
        top: box.ly,
        bottom: box.ly + box.height,
      });
    }

    return { nextPlacements, projectLabelRects };
  };

  if (!trajectories || trajectories.length === 0) {
    return runPass([]).nextPlacements;
  }

  // Initial pass with 0.25x perpendicular curves, then retry offset up to 3x and flip sides if crossed
  const initialPass = runPass(trajectories);
  let nextPlacements = initialPass.nextPlacements;
  const { projectLabelRects } = initialPass;
  let curvesAdjusted = false;

  for (let i = 0; i < trajectories.length; i++) {
    const current = trajectories[i];
    if (countCurveLabelCrossings(current.samples, projectLabelRects) === 0) {
      continue;
    }

    const candidates = [
      ...TRAJECTORY_OFFSET_FACTORS.slice(1), // 3 offset retries: 0.37, 0.50, 0.64
      ...TRAJECTORY_FLIP_FACTORS,           // flip sides: -0.25, -0.37
    ];

    let bestCurve = current;
    let bestCrossings = countCurveLabelCrossings(current.samples, projectLabelRects);

    for (let k = 0; k < candidates.length; k++) {
      const candidate = buildCurveCandidate(current.pair, sunX, sunY, candidates[k]);
      const crossings = countCurveLabelCrossings(candidate.samples, projectLabelRects);
      if (crossings < bestCrossings) {
        bestCrossings = crossings;
        bestCurve = candidate;
      }
      if (crossings === 0) break;
    }

    if (bestCurve !== current) {
      trajectories[i] = bestCurve;
      curvesAdjusted = true;
    }
  }

  if (curvesAdjusted) {
    nextPlacements = runPass(trajectories).nextPlacements;
  }

  return nextPlacements;
}

/**
 * Applies pre-computed label placements to `<ol>` `<li>` nodes using direct
 * `style.transform` mutation (zero React setState, zero DOM reads per frame).
 */
export function positionStageLabels(
  placements: ReadonlyMap<string, StageLabelPlacement>,
  itemRefs: ReadonlyMap<string, HTMLLIElement>,
): void {
  if (placements.size === 0) {
    itemRefs.forEach((el) => {
      if (el.style.transform) {
        el.style.transform = "";
      }
    });
    return;
  }
  placements.forEach((p, slug) => {
    const el = itemRefs.get(slug);
    if (!el) return;
    el.style.transform = `translate3d(${Math.round(p.lx)}px, ${Math.round(p.ly)}px, 0)`;
  });
}

function drawSun(
  ctx: CanvasRenderingContext2D,
  sunX: number,
  sunY: number,
  bodyScale: number,
  tokens: PlanetTokens,
  operatorHandle: string,
  monoFont: string,
): void {
  const glowR = Math.max(22, 34 * bodyScale);
  const coreR = Math.max(5, 8.5 * bodyScale);

  ctx.save();

  // Corona wash
  const corona = ctx.createRadialGradient(sunX, sunY, 1, sunX, sunY, glowR);
  corona.addColorStop(0, tokens.starCore || tokens.phosphorAmber);
  corona.addColorStop(0.28, withAlpha(tokens.starCore || tokens.phosphorAmber, 0.85));
  corona.addColorStop(0.58, withAlpha(tokens.phosphorAmber, 0.4));
  corona.addColorStop(1, withAlpha(tokens.phosphorAmber, 0));

  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(sunX, sunY, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Crisp solar disc
  const disc = ctx.createRadialGradient(
    sunX - coreR * 0.2,
    sunY - coreR * 0.2,
    coreR * 0.1,
    sunX,
    sunY,
    coreR,
  );
  disc.addColorStop(0, tokens.starCore || tokens.parchment);
  disc.addColorStop(0.7, tokens.phosphorAmber);
  disc.addColorStop(1, withAlpha(tokens.phosphorAmber, 0.9));

  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(sunX, sunY, coreR, 0, Math.PI * 2);
  ctx.fill();

  // Operator handle readout
  ctx.font = `500 11px ${monoFont}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = withAlpha(tokens.phosphorAmber, 0.9);
  ctx.fillText(operatorHandle.toUpperCase(), sunX, sunY + coreR + 8);

  ctx.restore();
}

interface TrajectoryPair {
  predecessor: StageProjectLayout;
  successor: StageProjectLayout;
  predPos: StageBodyPosition;
  succPos: StageBodyPosition;
}

function resolveTrajectoryPairs(
  layouts: ReadonlyArray<StageProjectLayout>,
  posBySlug: ReadonlyMap<string, StageBodyPosition>,
): TrajectoryPair[] {
  const layoutBySlug = new Map<string, StageProjectLayout>();
  for (let i = 0; i < layouts.length; i++) {
    layoutBySlug.set(layouts[i].project.slug, layouts[i]);
  }

  const seen = new Set<string>();
  const pairs: TrajectoryPair[] = [];

  for (let i = 0; i < layouts.length; i++) {
    const a = layouts[i];
    const targetSlug = a.project.supersedes;
    if (!targetSlug || targetSlug === a.project.slug) continue;

    const b = layoutBySlug.get(targetSlug);
    if (!b) continue;

    // Orient predecessor -> successor cleanly across both fixture conventions:
    // - mock-remnant-vault (remnant, 2023) carries `supersedes: "sovereign"` (active, 2026)
    // - schema convention: newer project carries `supersedes: "<older-remnant-slug>"`
    let predecessor: StageProjectLayout;
    let successor: StageProjectLayout;

    if (
      a.project.lifecycleStage === "remnant" &&
      b.project.lifecycleStage !== "remnant"
    ) {
      predecessor = a;
      successor = b;
    } else if (
      b.project.lifecycleStage === "remnant" &&
      a.project.lifecycleStage !== "remnant"
    ) {
      predecessor = b;
      successor = a;
    } else if (
      a.layout.startTimestamp > 0 &&
      b.layout.startTimestamp > 0 &&
      a.layout.startTimestamp < b.layout.startTimestamp
    ) {
      predecessor = a;
      successor = b;
    } else {
      predecessor = b;
      successor = a;
    }

    const key = `${predecessor.project.slug}->${successor.project.slug}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const predPos = posBySlug.get(predecessor.project.slug);
    const succPos = posBySlug.get(successor.project.slug);
    if (!predPos || !succPos) continue;

    pairs.push({ predecessor, successor, predPos, succPos });
  }

  return pairs;
}

function drawSupersedesTrajectories(
  ctx: CanvasRenderingContext2D,
  curves: ReadonlyArray<TrajectoryCurveSpec>,
  tokens: PlanetTokens,
  hoveredSlug: string | null,
  monoFont: string,
  trajectoryProgress: number,
): void {
  const progress = Math.max(0, Math.min(1, trajectoryProgress));
  if (curves.length === 0 || progress <= 0.001) return;

  for (let i = 0; i < curves.length; i++) {
    const curve = curves[i];
    const { predecessor, successor, predPos, succPos } = curve.pair;
    const px = predPos.x;
    const py = predPos.y;
    const sx = succPos.x;
    const sy = succPos.y;

    if (Math.hypot(sx - px, sy - py) < 4) continue;

    const isPairHovered =
      hoveredSlug === predecessor.project.slug ||
      hoveredSlug === successor.project.slug;

    ctx.save();
    ctx.strokeStyle = withAlpha(
      tokens.trajectory,
      isPairHovered ? 0.92 : 0.65,
    );
    ctx.lineWidth = isPairHovered ? 1.45 : 1.05;

    if (progress < 0.999) {
      const dashLen = Math.max(1, curve.curveLength);
      ctx.setLineDash([dashLen, dashLen]);
      ctx.lineDashOffset = dashLen * (1 - progress);
    } else {
      ctx.setLineDash([]);
    }

    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(curve.ctrlX, curve.ctrlY, sx, sy);
    ctx.stroke();

    // Always reset line dash after drawing
    ctx.setLineDash([]);

    // JetBrains Mono "SUPERSEDED BY" placed via the unified collision pass
    const labelReveal =
      progress >= 0.999 ? 1 : Math.max(0, Math.min(1, (progress - 0.35) / 0.5));
    if (labelReveal > 0.02) {
      ctx.font = `500 11px ${monoFont}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = withAlpha(
        tokens.trajectory,
        (isPairHovered ? 0.96 : 0.88) * labelReveal,
      );

      if (curve.labelBox) {
        const cx = curve.labelBox.lx + curve.labelBox.width * 0.5;
        const cy = curve.labelBox.ly + curve.labelBox.height * 0.5;
        ctx.fillText("SUPERSEDED BY", cx, cy);
      } else {
        ctx.translate(curve.arcMidX, curve.arcMidY);
        ctx.rotate(curve.angle);
        ctx.fillText("SUPERSEDED BY", 0, curve.outwardSign * 9);
      }
    }

    ctx.restore();
  }
}

function drawLeaderTicks(
  ctx: CanvasRenderingContext2D,
  bodies: ReadonlyArray<StageBodyPosition>,
  placements: ReadonlyMap<string, StageLabelPlacement>,
  tokens: PlanetTokens,
  hoveredSlug: string | null,
): void {
  if (placements.size === 0) return;

  ctx.save();
  ctx.setLineDash([]);

  for (let i = 0; i < bodies.length; i++) {
    const body = bodies[i];
    const p = placements.get(body.slug);
    if (!p) continue;

    const dx = body.x - p.anchorX;
    const dy = body.y - p.anchorY;
    const dist = Math.hypot(dx, dy);
    const visualExtent = body.outerExtent ?? body.radius;
    const available = dist - (visualExtent + 3);
    if (dist < 1 || available <= 2) continue;

    // Short tick of at most 14px attached to the label anchor pointing toward the body
    const tickLen = Math.min(MAX_LEADER_TICK_PX, available);
    const ux = dx / dist;
    const uy = dy / dist;
    const startX = p.anchorX;
    const startY = p.anchorY;
    const endX = startX + ux * tickLen;
    const endY = startY + uy * tickLen;
    const isHovered = body.slug === hoveredSlug;

    ctx.strokeStyle = isHovered
      ? withAlpha(tokens.phosphorAmber, 0.9)
      : withAlpha(tokens.parchment, 0.42);
    ctx.lineWidth = isHovered ? 1.15 : 0.85;

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Small crisp registration dot at the label anchor
    ctx.fillStyle = isHovered
      ? tokens.phosphorAmber
      : withAlpha(tokens.textMuted, 0.78);
    ctx.beginPath();
    ctx.arc(startX, startY, isHovered ? 1.7 : 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Renders one full oblique solar-system frame in strict painter's order:
 *   1. Orbit ellipses (--parchment: far arc ~0.2, near arc ~0.45)
 *   2. `supersedes` trajectory curves (--trajectory, arcing away from the sun)
 *   3. Far-half bodies (depth < 0), sorted by screen y ascending
 *   4. Central Sun (--star-core into --phosphor-amber) + operator handle
 *   5. Near-half bodies (depth >= 0), sorted by screen y ascending
 *   6. Leader ticks from each body's outer edge to its nudged `<ol>` label anchor
 *
 * Returns computed screen coordinates (back-to-front) and nudged label placements.
 */
export function renderObliqueStage(
  ctx: CanvasRenderingContext2D,
  options: RenderStageOptions,
): StageRenderResult {
  const {
    width,
    height,
    dpr,
    tokens,
    layouts,
    angles,
    time = 0,
    hoveredSlug = null,
    operatorHandle = SITE_CONFIG.operatorHandle,
    monoFont = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
    labelSizes,
    trajectoryProgress = 1,
    floatingLabels = true,
  } = options;

  if (width <= 0 || height <= 0) {
    return { bodies: [], placements: new Map() };
  }

  ctx.clearRect(0, 0, width, height);

  const { sunX, sunY, orbitScale, bodyScale } =
    computeStageGeometry(width, height);
  const tiltRad = (DEFAULT_ORBIT_TILT_DEG * Math.PI) / 180;

  // 1. Orbit ellipses in --parchment (far half dimmer than near half)
  ctx.save();
  ctx.translate(sunX, sunY);
  ctx.rotate(tiltRad);

  for (let i = 0; i < layouts.length; i++) {
    const { project, layout } = layouts[i];
    const a = layout.radius * orbitScale;
    const b = a * DEFAULT_ORBIT_SQUASH;
    const isHovered = hoveredSlug === project.slug;

    // Far arc (sin θ < 0, θ in [π, 2π])
    ctx.beginPath();
    ctx.ellipse(0, 0, a, b, 0, Math.PI, Math.PI * 2);
    ctx.strokeStyle = withAlpha(tokens.parchment, isHovered ? 0.52 : 0.2);
    ctx.lineWidth = isHovered ? 1.4 : 0.9;
    ctx.stroke();

    // Near arc (sin θ >= 0, θ in [0, π])
    ctx.beginPath();
    ctx.ellipse(0, 0, a, b, 0, 0, Math.PI);
    ctx.strokeStyle = withAlpha(tokens.parchment, isHovered ? 0.9 : 0.45);
    ctx.lineWidth = isHovered ? 1.6 : 1.05;
    ctx.stroke();
  }
  ctx.restore();

  // Compute projected positions for all bodies
  interface ProjectedEntry {
    item: StageProjectLayout;
    pos: StageBodyPosition;
  }

  const projected: ProjectedEntry[] = new Array(layouts.length);
  const posBySlug = new Map<string, StageBodyPosition>();

  for (let i = 0; i < layouts.length; i++) {
    const item = layouts[i];
    const { project, spec, layout } = item;
    const angle = angles?.get(project.slug) ?? layout.restAngle;
    const scaledOrbitRadius = layout.radius * orbitScale;
    const pt = projectObliqueOrbit(scaledOrbitRadius, angle);
    const x = sunX + pt.x;
    const y = sunY + pt.y;
    const preDepthRadius = computePlanetStageRadius(spec, project, width);
    const radius = preDepthRadius * pt.scale;
    const outerExtent = spec.ring ? radius * spec.ring.outerRadius : radius;

    const pos: StageBodyPosition = {
      slug: project.slug,
      x,
      y,
      radius,
      outerExtent,
      depth: pt.depth,
      scale: pt.scale,
      alpha: pt.alpha,
      orbitRadius: scaledOrbitRadius,
    };

    projected[i] = { item, pos };
    posBySlug.set(project.slug, pos);
  }

  const farBodies = projected
    .filter((entry) => entry.pos.depth < 0)
    .sort((a, b) => a.pos.y - b.pos.y);

  const nearBodies = projected
    .filter((entry) => entry.pos.depth >= 0)
    .sort((a, b) => a.pos.y - b.pos.y);

  // Back-to-front draw order for pointer reverse traversal and unified label placement
  const bodies: StageBodyPosition[] = new Array(projected.length);
  let idx = 0;
  for (let i = 0; i < farBodies.length; i++) bodies[idx++] = farBodies[i].pos;
  for (let i = 0; i < nearBodies.length; i++) bodies[idx++] = nearBodies[i].pos;

  // Build initial 0.25x perpendicular trajectories and solve unified label + trajectory collisions
  const trajectoryPairs = resolveTrajectoryPairs(layouts, posBySlug);
  const trajectoryCurves: TrajectoryCurveSpec[] = trajectoryPairs.map((pair) =>
    buildCurveCandidate(pair, sunX, sunY, TRAJECTORY_OFFSET_FACTORS[0]),
  );

  const placements = floatingLabels
    ? computeStageLabelPlacements(
        bodies,
        labelSizes,
        width,
        height,
        { x: sunX, y: sunY },
        trajectoryCurves,
      )
    : new Map<string, StageLabelPlacement>();

  // 2. `supersedes` trajectories behind planets so bodies cleanly cap endpoints
  drawSupersedesTrajectories(
    ctx,
    trajectoryCurves,
    tokens,
    hoveredSlug,
    monoFont,
    trajectoryProgress,
  );

  const drawBody = (entry: ProjectedEntry) => {
    const { project, spec } = entry.item;
    const { x, y, radius, alpha } = entry.pos;
    const sunAngle = Math.atan2(sunY - y, sunX - x);

    drawPlanet2D(ctx, {
      spec,
      stage: project.lifecycleStage,
      x,
      y,
      radius,
      sunAngle,
      time,
      featured: project.featured,
      dpr,
      tokens,
      alpha,
    });

    if (project.slug === hoveredSlug) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, radius * HOVER_RETICLE_MULTIPLIER, 0, Math.PI * 2);
      ctx.strokeStyle = withAlpha(tokens.phosphorAmber, 0.85);
      ctx.lineWidth = 1.1;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.restore();
    }
  };

  // 3. Far-half bodies
  for (let i = 0; i < farBodies.length; i++) {
    drawBody(farBodies[i]);
  }

  // 4. Central Sun + operator handle
  drawSun(ctx, sunX, sunY, bodyScale, tokens, operatorHandle, monoFont);

  // 5. Near-half bodies
  for (let i = 0; i < nearBodies.length; i++) {
    drawBody(nearBodies[i]);
  }

  // 6. Crisp short leader ticks (<= 14px, desktop floating mode only)
  if (floatingLabels) {
    drawLeaderTicks(ctx, bodies, placements, tokens, hoveredSlug);
  }

  return { bodies, placements };
}
