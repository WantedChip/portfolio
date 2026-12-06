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
import { makePlanetSpec, type PlanetSpec } from "@/lib/planets/spec";
import { withAlpha, type PlanetTokens } from "@/lib/planets/tokens";
import type { Project } from "@/lib/schemas";
import { SITE_CONFIG } from "@/lib/site-config";

const DEFAULT_LAYOUT_MAX_RADIUS = 340;
const BASE_BODY_RADIUS = 15;
const HOVER_RETICLE_MULTIPLIER = 1.32;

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
  depth: number;
  scale: number;
  alpha: number;
  orbitRadius: number;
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
}

export interface LabelBoxEstimate {
  width: number;
  height: number;
}

/** Measures `<ol>` label pill dimensions once on mount/resize (never per frame). */
export function measureLabelSizes(
  itemRefs: ReadonlyMap<string, HTMLLIElement>,
): Map<string, LabelBoxEstimate> {
  const sizes = new Map<string, LabelBoxEstimate>();
  itemRefs.forEach((el, slug) => {
    const rect = el.getBoundingClientRect();
    sizes.set(slug, {
      width: Math.max(80, rect.width || el.offsetWidth || 150),
      height: Math.max(20, rect.height || el.offsetHeight || 24),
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
  const baseBodyRadius = BASE_BODY_RADIUS * bodyScale;

  return {
    sunX,
    sunY,
    maxFitRadius,
    orbitScale,
    bodyScale,
    baseBodyRadius,
  };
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

/**
 * Renders one full oblique solar-system frame in strict painter's order:
 *   1. Orbit ellipses (--parchment: far arc ~0.2, near arc ~0.45)
 *   2. Far-half bodies (depth < 0), sorted by screen y ascending
 *   3. Central Sun (--star-core into --phosphor-amber) + operator handle
 *   4. Near-half bodies (depth >= 0), sorted by screen y ascending
 *
 * Returns computed screen coordinates in draw order (back-to-front).
 */
export function renderObliqueStage(
  ctx: CanvasRenderingContext2D,
  options: RenderStageOptions,
): StageBodyPosition[] {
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
  } = options;

  if (width <= 0 || height <= 0) return [];

  ctx.clearRect(0, 0, width, height);

  const { sunX, sunY, orbitScale, bodyScale, baseBodyRadius } =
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
  for (let i = 0; i < layouts.length; i++) {
    const item = layouts[i];
    const { project, layout } = item;
    const angle = angles?.get(project.slug) ?? layout.restAngle;
    const scaledOrbitRadius = layout.radius * orbitScale;
    const pt = projectObliqueOrbit(scaledOrbitRadius, angle);
    const x = sunX + pt.x;
    const y = sunY + pt.y;
    const radius =
      baseBodyRadius *
      (project.scale ?? 1) *
      (project.featured ? 1.18 : 1) *
      pt.scale;

    projected[i] = {
      item,
      pos: {
        slug: project.slug,
        x,
        y,
        radius,
        depth: pt.depth,
        scale: pt.scale,
        alpha: pt.alpha,
        orbitRadius: scaledOrbitRadius,
      },
    };
  }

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

  // 2. Far-half bodies
  for (let i = 0; i < farBodies.length; i++) {
    drawBody(farBodies[i]);
  }

  // 3. Central Sun + operator handle
  drawSun(ctx, sunX, sunY, bodyScale, tokens, operatorHandle, monoFont);

  // 4. Near-half bodies
  for (let i = 0; i < nearBodies.length; i++) {
    drawBody(nearBodies[i]);
  }

  // Return in back-to-front draw order so reverse traversal checks frontmost body first
  const ordered: StageBodyPosition[] = new Array(projected.length);
  let idx = 0;
  for (let i = 0; i < farBodies.length; i++) ordered[idx++] = farBodies[i].pos;
  for (let i = 0; i < nearBodies.length; i++) ordered[idx++] = nearBodies[i].pos;
  return ordered;
}

/**
 * Positions `<ol>` project link items adjacent to their canvas bodies using
 * direct `style.transform` mutation (zero React setState, zero DOM reads per frame).
 */
export function positionStageLabels(
  bodies: ReadonlyArray<StageBodyPosition>,
  itemRefs: ReadonlyMap<string, HTMLLIElement>,
  labelSizes: ReadonlyMap<string, LabelBoxEstimate>,
  width: number,
  height: number,
): void {
  if (width <= 0 || height <= 0 || bodies.length === 0) return;

  const sorted = [...bodies].sort((a, b) => a.y - b.y);
  const placed: Array<{ left: number; right: number; top: number; bottom: number }> =
    [];

  for (let i = 0; i < sorted.length; i++) {
    const body = sorted[i];
    const el = itemRefs.get(body.slug);
    if (!el) continue;

    const est = labelSizes.get(body.slug);
    const boxW = est?.width ?? 150;
    const boxH = est?.height ?? 24;
    const clearance = body.radius * 1.35 + 8;

    const placeRight = body.x + clearance + boxW <= width - 10;
    const rawX = placeRight
      ? body.x + clearance
      : Math.max(10, body.x - clearance - boxW);
    const lx = Math.max(10, Math.min(width - boxW - 10, rawX));

    let ly = Math.max(10, Math.min(height - boxH - 10, body.y - boxH * 0.5));

    // Greedy vertical nudge to prevent label-on-label overlap
    const pad = 4;
    for (let attempt = 0; attempt < 6; attempt++) {
      let collides = false;
      for (let j = 0; j < placed.length; j++) {
        const p = placed[j];
        if (
          lx < p.right + pad &&
          lx + boxW + pad > p.left &&
          ly < p.bottom + pad &&
          ly + boxH + pad > p.top
        ) {
          collides = true;
          const nextDown = p.bottom + pad;
          const nextUp = p.top - boxH - pad;
          ly =
            nextDown + boxH <= height - 10
              ? nextDown
              : Math.max(10, nextUp);
          break;
        }
      }
      if (!collides) break;
    }

    placed.push({
      left: lx,
      right: lx + boxW,
      top: ly,
      bottom: ly + boxH,
    });

    el.style.transform = `translate3d(${Math.round(lx)}px, ${Math.round(ly)}px, 0)`;
  }
}
