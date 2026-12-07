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
  if (downClean) {
    return { ly: downY, clean: true };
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
  if (upClean) {
    return { ly: upY, clean: true };
  }

  return { ly: startLy, clean: false };
}

/**
 * Computes collision-free label positions and canvas leader anchor coordinates
 * for all projected bodies.
 */
export function computeStageLabelPlacements(
  bodies: ReadonlyArray<StageBodyPosition>,
  labelSizes: ReadonlyMap<string, LabelBoxEstimate> | undefined,
  width: number,
  height: number,
  sunPos?: { x: number; y: number },
): Map<string, StageLabelPlacement> {
  const placements = new Map<string, StageLabelPlacement>();
  if (width <= 0 || height <= 0 || bodies.length === 0) return placements;

  const sorted = [...bodies].sort((a, b) => a.y - b.y);
  const placed: PlacedRect[] = [];
  if (sunPos) {
    placed.push({
      left: sunPos.x - 36,
      right: sunPos.x + 36,
      top: sunPos.y - 24,
      bottom: sunPos.y + 30,
    });
  }
  const margin = 10;
  const pad = 5;

  for (let i = 0; i < sorted.length; i++) {
    const body = sorted[i];
    const est = labelSizes?.get(body.slug);
    const boxW = est?.width ?? 156;
    const boxH = est?.height ?? 34;
    const visualExtent = body.outerExtent ?? body.radius;
    const clearance = visualExtent * 1.15 + 10;

    const rightX = body.x + clearance;
    const leftX = body.x - clearance - boxW;
    const preferRight = rightX + boxW <= width - margin;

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

    if (!resolved.clean && Math.abs(alternateLx - primaryLx) > 4) {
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
      if (altResolved.clean) {
        chosenLx = alternateLx;
        resolved = altResolved;
      }
    }

    const ly = resolved.ly;
    placed.push({
      left: chosenLx,
      right: chosenLx + boxW,
      top: ly,
      bottom: ly + boxH,
    });

    const anchorY = ly + boxH * 0.5;
    let anchorX: number;
    if (body.x <= chosenLx) {
      anchorX = chosenLx - 4;
    } else if (body.x >= chosenLx + boxW) {
      anchorX = chosenLx + boxW + 4;
    } else {
      anchorX = chosenLx + boxW * 0.5;
    }

    placements.set(body.slug, {
      slug: body.slug,
      lx: chosenLx,
      ly,
      boxW,
      boxH,
      anchorX,
      anchorY,
    });
  }

  return placements;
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
  pairs: ReadonlyArray<TrajectoryPair>,
  sunX: number,
  sunY: number,
  tokens: PlanetTokens,
  hoveredSlug: string | null,
  monoFont: string,
  trajectoryProgress: number,
): void {
  const progress = Math.max(0, Math.min(1, trajectoryProgress));
  if (pairs.length === 0 || progress <= 0.001) return;

  for (let i = 0; i < pairs.length; i++) {
    const { predecessor, successor, predPos, succPos } = pairs[i];
    const px = predPos.x;
    const py = predPos.y;
    const sx = succPos.x;
    const sy = succPos.y;

    const chordDist = Math.hypot(sx - px, sy - py);
    if (chordDist < 4) continue;

    const midX = (px + sx) * 0.5;
    const midY = (py + sy) * 0.5;

    const awayX = midX - sunX;
    const awayY = midY - sunY;
    const awayLen = Math.hypot(awayX, awayY);

    let nx: number;
    let ny: number;
    if (awayLen > 1e-3) {
      nx = awayX / awayLen;
      ny = awayY / awayLen;
    } else {
      nx = -(sy - py) / chordDist;
      ny = (sx - px) / chordDist;
    }

    // Arc outward away from the sun proportional to chord distance
    const sunClearanceBoost = awayLen < 56 ? 56 - awayLen : 0;
    const arcLift = Math.max(32, Math.min(150, chordDist * 0.36)) + sunClearanceBoost;
    const ctrlX = midX + nx * arcLift;
    const ctrlY = midY + ny * arcLift;

    // Approximate quadratic Bézier arc length for smooth setLineDash reveal
    let curveLength = 0;
    let prevX = px;
    let prevY = py;
    for (let s = 1; s <= BEZIER_ARC_STEPS; s++) {
      const t = s / BEZIER_ARC_STEPS;
      const omt = 1 - t;
      const qx = omt * omt * px + 2 * omt * t * ctrlX + t * t * sx;
      const qy = omt * omt * py + 2 * omt * t * ctrlY + t * t * sy;
      curveLength += Math.hypot(qx - prevX, qy - prevY);
      prevX = qx;
      prevY = qy;
    }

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
      const dashLen = Math.max(1, curveLength);
      ctx.setLineDash([dashLen, dashLen]);
      ctx.lineDashOffset = dashLen * (1 - progress);
    } else {
      ctx.setLineDash([]);
    }

    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(ctrlX, ctrlY, sx, sy);
    ctx.stroke();

    // Always reset line dash after drawing
    ctx.setLineDash([]);

    // Tiny JetBrains Mono "SUPERSEDED BY" label along the curve midpoint
    const labelReveal =
      progress >= 0.999 ? 1 : Math.max(0, Math.min(1, (progress - 0.35) / 0.5));
    if (labelReveal > 0.02) {
      const arcMidX = 0.25 * px + 0.5 * ctrlX + 0.25 * sx;
      const arcMidY = 0.25 * py + 0.5 * ctrlY + 0.25 * sy;

      let angle = Math.atan2(sy - py, sx - px);
      if (angle > Math.PI / 2) angle -= Math.PI;
      if (angle < -Math.PI / 2) angle += Math.PI;

      // Choose the local y sign that pushes the label toward the outside of the arc
      const outwardDot = -Math.sin(angle) * nx + Math.cos(angle) * ny;
      const offsetY = outwardDot >= 0 ? 9 : -9;

      ctx.translate(arcMidX, arcMidY);
      ctx.rotate(angle);
      ctx.font = `500 11px ${monoFont}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = withAlpha(
        tokens.trajectory,
        (isPairHovered ? 0.96 : 0.85) * labelReveal,
      );
      ctx.fillText("SUPERSEDED BY", 0, offsetY);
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

    const dx = p.anchorX - body.x;
    const dy = p.anchorY - body.y;
    const dist = Math.hypot(dx, dy);
    const visualExtent = body.outerExtent ?? body.radius;
    const outerOffset = Math.min(dist - 4, visualExtent + 4);
    if (dist <= body.radius + 5 || outerOffset <= body.radius + 1) continue;

    const startX = body.x + (dx / dist) * outerOffset;
    const startY = body.y + (dy / dist) * outerOffset;
    const isHovered = body.slug === hoveredSlug;

    ctx.strokeStyle = isHovered
      ? withAlpha(tokens.phosphorAmber, 0.9)
      : withAlpha(tokens.parchment, 0.36);
    ctx.lineWidth = isHovered ? 1.15 : 0.85;

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(p.anchorX, p.anchorY);
    ctx.stroke();

    // Small crisp registration dot at the label anchor
    ctx.fillStyle = isHovered
      ? tokens.phosphorAmber
      : withAlpha(tokens.textMuted, 0.75);
    ctx.beginPath();
    ctx.arc(p.anchorX, p.anchorY, isHovered ? 1.8 : 1.3, 0, Math.PI * 2);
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

  // 2. `supersedes` trajectories behind planets so bodies cleanly cap endpoints
  const trajectoryPairs = resolveTrajectoryPairs(layouts, posBySlug);
  drawSupersedesTrajectories(
    ctx,
    trajectoryPairs,
    sunX,
    sunY,
    tokens,
    hoveredSlug,
    monoFont,
    trajectoryProgress,
  );

  const farBodies = projected
    .filter((entry) => entry.pos.depth < 0)
    .sort((a, b) => a.pos.y - b.pos.y);

  const nearBodies = projected
    .filter((entry) => entry.pos.depth >= 0)
    .sort((a, b) => a.pos.y - b.pos.y);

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

  // Return in back-to-front draw order so reverse traversal checks frontmost body first
  const bodies: StageBodyPosition[] = new Array(projected.length);
  let idx = 0;
  for (let i = 0; i < farBodies.length; i++) bodies[idx++] = farBodies[i].pos;
  for (let i = 0; i < nearBodies.length; i++) bodies[idx++] = nearBodies[i].pos;

  // 6. Compute nudged label placements & draw crisp leader ticks (desktop floating mode only)
  const placements = floatingLabels
    ? computeStageLabelPlacements(bodies, labelSizes, width, height, {
        x: sunX,
        y: sunY,
      })
    : new Map<string, StageLabelPlacement>();
  if (floatingLabels) {
    drawLeaderTicks(ctx, bodies, placements, tokens, hoveredSlug);
  }

  return { bodies, placements };
}
