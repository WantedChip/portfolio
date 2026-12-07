/**
 * lib/planets/draw2d.ts
 *
 * Procedural Canvas 2D planet renderer (Phase 14B, shared vocabulary with Phase 15).
 *
 * Architecture:
 *   - Caches unlit albedo sprites per `(cacheKey, stage, sizeBucket, dpr)` on
 *     offscreen canvases (radial base + turbulent bands + ring back/body/front).
 *   - Per frame (`drawPlanet2D`): composites the cached sprite, overlays a
 *     directional sun-shading terminator oriented toward `sunAngle`, then renders
 *     atmosphere rim, stage-specific accretion/cloud/debris effects, and moons.
 *   - All 5 lifecycle stages (`in-drift`, `nebula`, `forming`, `active`, `remnant`)
 *     are strictly handled here (Phase 14 D6 / Rule #7).
 *   - Zero raw hex literals — all UI/scene colors resolve through `readTokens()`.
 */

import type { LifecycleStage } from "@/lib/schemas";
import { createSeededRng, fbm1D } from "./seed";
import type { PlanetSpec } from "./spec";
import {
  parseCssColor,
  readTokens,
  withAlpha,
  type PlanetTokens,
} from "./tokens";

export { readTokens, type PlanetTokens };

export interface DrawPlanet2DOptions {
  spec: PlanetSpec;
  stage: LifecycleStage;
  x: number;
  y: number;
  radius: number;
  /** Direction toward the sun in radians (lit hemisphere faces this angle). */
  sunAngle: number;
  /** Elapsed time in seconds (pass 0 for static / reduced-motion renders). */
  time?: number;
  featured?: boolean;
  dpr?: number;
  tokens: PlanetTokens;
  /** Optional composite opacity multiplier (e.g., far-half orbital dimming). */
  alpha?: number;
}

type OffscreenSurface = HTMLCanvasElement | OffscreenCanvas;

interface CachedAlbedoSprite {
  canvas: OffscreenSurface;
  logicalHalfSize: number;
  bucketRadius: number;
}

const MAX_CACHE_ENTRIES = 256;
const spriteCache = new Map<string, CachedAlbedoSprite>();

/** Clears the offscreen planet albedo sprite cache. */
export function clearPlanetSpriteCache(): void {
  spriteCache.clear();
}

function quantizeRadius(radius: number): number {
  const safe = Math.max(6, radius);
  if (safe <= 24) return Math.ceil(safe / 2) * 2;
  if (safe <= 64) return Math.ceil(safe / 4) * 4;
  return Math.ceil(safe / 8) * 8;
}

function createOffscreenSurface(
  pixelWidth: number,
  pixelHeight: number,
): OffscreenSurface | null {
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
    return canvas;
  }
  if (typeof OffscreenCanvas !== "undefined") {
    return new OffscreenCanvas(pixelWidth, pixelHeight);
  }
  return null;
}

function get2DContext(
  surface: OffscreenSurface,
): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null {
  return surface.getContext("2d") as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null;
}

function drawRingHalf(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  spec: PlanetSpec,
  radius: number,
  half: "back" | "front",
  opacityScale = 1,
): void {
  const ring = spec.ring;
  if (!ring) return;

  const inner = ring.innerRadius * radius;
  const outer = ring.outerRadius * radius;
  const span = outer - inner;
  const startAngle = half === "back" ? Math.PI : 0;
  const endAngle = half === "back" ? Math.PI * 2 : Math.PI;

  ctx.save();
  for (const sub of ring.subBands) {
    const midNorm = (sub.start + sub.end) * 0.5;
    const widthNorm = Math.max(0.02, sub.end - sub.start);
    const rx = inner + midNorm * span;
    const ry = rx * ring.ellipseRatio;
    const strokeW = Math.max(0.75, widthNorm * span);
    const color = spec.palette.colors[sub.colorIndex] ?? spec.palette.colors[0];

    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, startAngle, endAngle);
    ctx.strokeStyle = withAlpha(color.hex, sub.alpha * opacityScale);
    ctx.lineWidth = strokeW;
    ctx.lineCap = "butt";
    ctx.stroke();
  }
  ctx.restore();
}

function traceTurbulentBandPath(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  spec: PlanetSpec,
  radius: number,
  centerNorm: number,
  thicknessNorm: number,
  bandIndex: number,
): void {
  const { amplitude, frequency, seed, phase, harmonics } = spec.bandNoise;
  const halfSpan = radius * 1.15;
  const steps = 28;
  const centerY = centerNorm * radius;
  const halfH = thicknessNorm * radius * 0.5;
  const ampPx = amplitude * radius;
  const bandSeed = (seed + bandIndex * 7919) >>> 0;

  ctx.beginPath();
  // Top edge left -> right
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const px = -halfSpan + u * halfSpan * 2;
    const nx = u * frequency + phase * 0.35;
    const wave =
      (fbm1D(nx, bandSeed, 3) - 0.5) * 2 * harmonics[0] +
      Math.sin(nx * Math.PI * 2 + phase + bandIndex) * 0.35 * harmonics[1] +
      Math.cos(nx * Math.PI * 3.7 - phase) * 0.2 * harmonics[2];
    const py = centerY - halfH + wave * ampPx;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }

  // Bottom edge right -> left
  for (let i = steps; i >= 0; i--) {
    const u = i / steps;
    const px = -halfSpan + u * halfSpan * 2;
    const nx = u * frequency + phase * 0.35 + 4.1;
    const wave =
      (fbm1D(nx, (bandSeed + 3571) >>> 0, 3) - 0.5) * 2 * harmonics[0] +
      Math.sin(nx * Math.PI * 2.3 - phase + bandIndex) * 0.35 * harmonics[1] +
      Math.cos(nx * Math.PI * 4.1 + phase) * 0.2 * harmonics[2];
    const py = centerY + halfH + wave * ampPx;
    ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawPlanetBodyAlbedo(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  spec: PlanetSpec,
  radius: number,
): void {
  const colors = spec.palette.colors;
  const cPrimary = colors[0].hex;
  const cMid = colors[1].hex;
  const cLight = colors[2].hex;
  const cDeep = (colors[3] ?? colors[1]).hex;

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.clip();

  // Radial base albedo gradient
  const baseGrad = ctx.createRadialGradient(
    -radius * 0.18,
    -radius * 0.2,
    radius * 0.08,
    0,
    0,
    radius * 1.05,
  );
  baseGrad.addColorStop(0, cLight);
  baseGrad.addColorStop(0.45, cPrimary);
  baseGrad.addColorStop(0.85, cMid);
  baseGrad.addColorStop(1, cDeep);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(-radius - 2, -radius - 2, radius * 2 + 4, radius * 2 + 4);

  // Banded atmospheric / geological stripes (+20% contrast boost)
  for (let i = 0; i < spec.bands.length; i++) {
    const band = spec.bands[i];
    const bandColor = colors[band.colorIndex] ?? colors[0];
    traceTurbulentBandPath(ctx, spec, radius, band.center, band.thickness, i);
    const boostedOpacity = Math.min(0.98, band.opacity * 1.2);
    ctx.fillStyle = withAlpha(bandColor.hex, boostedOpacity);
    ctx.fill();
  }

  // Kind-specific surface character (purely albedo, unlit)
  const detailRng = createSeededRng(`${spec.seedKey}:surface`);
  if (spec.kind === "rocky") {
    const patchCount = 7;
    for (let i = 0; i < patchCount; i++) {
      const ang = detailRng() * Math.PI * 2;
      const dist = Math.sqrt(detailRng()) * radius * 0.72;
      const rx = radius * (0.12 + detailRng() * 0.18);
      const ry = rx * (0.55 + detailRng() * 0.4);
      const rot = detailRng() * Math.PI;
      const col = colors[Math.floor(detailRng() * colors.length)] ?? colors[1];

      ctx.save();
      ctx.translate(Math.cos(ang) * dist, Math.sin(ang) * dist);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = withAlpha(col.hex, 0.28 + detailRng() * 0.22);
      ctx.fill();
      ctx.restore();
    }
  } else if (spec.kind === "ice") {
    ctx.lineWidth = Math.max(0.6, radius * 0.035);
    ctx.strokeStyle = withAlpha(cLight, 0.45);
    for (let i = 0; i < 5; i++) {
      const y0 = (detailRng() * 1.4 - 0.7) * radius;
      const y1 = y0 + (detailRng() - 0.5) * radius * 0.45;
      ctx.beginPath();
      ctx.moveTo(-radius * 0.95, y0);
      ctx.quadraticCurveTo(0, (y0 + y1) * 0.5 + (detailRng() - 0.5) * radius * 0.2, radius * 0.95, y1);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function applyFormingAccretionMask(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  spec: PlanetSpec,
  radius: number,
  surfaceSize: number,
): void {
  const rng = createSeededRng(`${spec.seedKey}:forming-mask`);
  ctx.save();
  ctx.globalCompositeOperation = "destination-in";

  const maskGrad = ctx.createRadialGradient(0, 0, radius * 0.12, 0, 0, radius * 1.02);
  maskGrad.addColorStop(0, withAlpha(spec.palette.colors[0].hex, 0.96));
  maskGrad.addColorStop(0.55, withAlpha(spec.palette.colors[0].hex, 0.78));
  maskGrad.addColorStop(0.84, withAlpha(spec.palette.colors[0].hex, 0.34));
  maskGrad.addColorStop(1, withAlpha(spec.palette.colors[0].hex, 0.0));

  ctx.fillStyle = maskGrad;
  ctx.fillRect(-surfaceSize * 0.5, -surfaceSize * 0.5, surfaceSize, surfaceSize);

  // Add coalescing gaps around the outer limb
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 6; i++) {
    const ang = rng() * Math.PI * 2;
    const dist = radius * (0.72 + rng() * 0.28);
    const holeR = radius * (0.18 + rng() * 0.16);
    const holeGrad = ctx.createRadialGradient(
      Math.cos(ang) * dist,
      Math.sin(ang) * dist,
      0,
      Math.cos(ang) * dist,
      Math.sin(ang) * dist,
      holeR,
    );
    holeGrad.addColorStop(0, withAlpha(spec.palette.colors[0].hex, 0.7));
    holeGrad.addColorStop(1, withAlpha(spec.palette.colors[0].hex, 0));
    ctx.fillStyle = holeGrad;
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * dist, Math.sin(ang) * dist, holeR, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function desaturateSurface(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  pixelSize: number,
  mutedColor: string,
): void {
  const img = ctx.getImageData(0, 0, pixelSize, pixelSize);
  const data = img.data;
  const muted = parseCssColor(mutedColor);
  const tintR = muted ? muted.r / 255 : 0.55;
  const tintG = muted ? muted.g / 255 : 0.58;
  const tintB = muted ? muted.b / 255 : 0.65;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 0) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    // Cool monochrome slate-ash look
    data[i] = Math.round(lum * (0.68 + tintR * 0.24));
    data[i + 1] = Math.round(lum * (0.7 + tintG * 0.24));
    data[i + 2] = Math.round(lum * (0.74 + tintB * 0.26));
  }
  ctx.putImageData(img, 0, 0);
}

function getOrBuildAlbedoSprite(
  spec: PlanetSpec,
  stage: LifecycleStage,
  radius: number,
  dpr: number,
  tokens: PlanetTokens,
): CachedAlbedoSprite | null {
  const bucketRadius = quantizeRadius(radius);
  const safeDpr = Math.max(1, Math.min(2, dpr));
  const key = `${spec.seedKey}:${spec.kind}:${spec.palette.name}:${stage}:${bucketRadius}:${safeDpr}`;

  const existing = spriteCache.get(key);
  if (existing) {
    // Refresh LRU order
    spriteCache.delete(key);
    spriteCache.set(key, existing);
    return existing;
  }

  const extentFactor = spec.ring ? spec.ring.outerRadius + 0.16 : 1.12;
  const logicalHalfSize = Math.ceil(bucketRadius * extentFactor);
  const logicalSize = logicalHalfSize * 2;
  const pixelSize = Math.max(8, Math.ceil(logicalSize * safeDpr));

  const surface = createOffscreenSurface(pixelSize, pixelSize);
  if (!surface) return null;

  const ctx = get2DContext(surface);
  if (!ctx) return null;

  ctx.setTransform(safeDpr, 0, 0, safeDpr, logicalHalfSize * safeDpr, logicalHalfSize * safeDpr);
  ctx.rotate(spec.tilt);

  const ringOpacityScale = stage === "remnant" ? 0.45 : stage === "forming" ? 0.55 : 1;

  if (spec.ring && stage !== "forming") {
    drawRingHalf(ctx, spec, bucketRadius, "back", ringOpacityScale);
  }

  drawPlanetBodyAlbedo(ctx, spec, bucketRadius);

  if (spec.ring && stage !== "forming") {
    drawRingHalf(ctx, spec, bucketRadius, "front", ringOpacityScale);
  }

  if (stage === "forming") {
    applyFormingAccretionMask(ctx, spec, bucketRadius, logicalSize);
  } else if (stage === "remnant") {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    desaturateSurface(ctx, pixelSize, tokens.textMuted);
  }

  if (spriteCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = spriteCache.keys().next().value;
    if (oldestKey !== undefined) {
      spriteCache.delete(oldestKey);
    }
  }

  const entry: CachedAlbedoSprite = {
    canvas: surface,
    logicalHalfSize,
    bucketRadius,
  };
  spriteCache.set(key, entry);
  return entry;
}

function drawSunShadingOverlay(
  ctx: CanvasRenderingContext2D,
  radius: number,
  sunAngle: number,
  tokens: PlanetTokens,
  shadowAlpha: number,
  litHighlightAlpha: number,
): void {
  const cosA = Math.cos(sunAngle);
  const sinA = Math.sin(sunAngle);

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.clip();

  // Spherical directional shading anchored toward the sun
  const lightX = cosA * radius * 0.44;
  const lightY = sinA * radius * 0.44;
  const grad = ctx.createRadialGradient(
    lightX,
    lightY,
    radius * 0.08,
    -cosA * radius * 0.25,
    -sinA * radius * 0.25,
    radius * 1.38,
  );
  grad.addColorStop(0, withAlpha(tokens.starCore || tokens.parchment, litHighlightAlpha));
  grad.addColorStop(0.32, withAlpha(tokens.voidBlack, 0));
  grad.addColorStop(0.68, withAlpha(tokens.voidBlack, shadowAlpha * 0.55));
  grad.addColorStop(1, withAlpha(tokens.voidBlack, shadowAlpha));

  ctx.fillStyle = grad;
  ctx.fillRect(-radius - 2, -radius - 2, radius * 2 + 4, radius * 2 + 4);
  ctx.restore();
}

function drawAtmosphereRim(
  ctx: CanvasRenderingContext2D,
  spec: PlanetSpec,
  radius: number,
  sunAngle: number,
  tokens: PlanetTokens,
  featured: boolean,
): void {
  if (spec.atmosphere <= 0.02) return;

  const atmoColor =
    spec.palette.colors[spec.palette.atmosphereIndex] ?? spec.palette.colors[0];
  const strength = Math.min(1, spec.atmosphere * (featured ? 1.2 : 1));

  ctx.save();
  // Subtle full-limb atmospheric scatter
  const haloGrad = ctx.createRadialGradient(0, 0, radius * 0.88, 0, 0, radius * 1.18);
  haloGrad.addColorStop(0, withAlpha(atmoColor.hex, 0));
  haloGrad.addColorStop(0.55, withAlpha(atmoColor.hex, 0.22 * strength));
  haloGrad.addColorStop(1, withAlpha(atmoColor.hex, 0));
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.18, 0, Math.PI * 2);
  ctx.fill();

  // Bright sunward crescent rim
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.99, sunAngle - 0.95, sunAngle + 0.95);
  ctx.strokeStyle = withAlpha(
    tokens.starCore || atmoColor.hex,
    0.45 * strength + (featured ? 0.12 : 0),
  );
  ctx.lineWidth = Math.max(0.8, radius * 0.075);
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.restore();
}

function drawMoonsPass(
  ctx: CanvasRenderingContext2D,
  spec: PlanetSpec,
  radius: number,
  sunAngle: number,
  time: number,
  tokens: PlanetTokens,
  pass: "back" | "front",
): void {
  if (spec.moons.length === 0) return;

  const moonBaseColor = tokens.parchment || tokens.textPrimary;
  const cosTilt = Math.cos(spec.tilt);
  const sinTilt = Math.sin(spec.tilt);

  for (const moon of spec.moons) {
    const angle = moon.phase + time * moon.speed;
    const depth = Math.sin(angle);
    if (pass === "back" && depth >= 0) continue;
    if (pass === "front" && depth < 0) continue;

    const ex = Math.cos(angle) * moon.orbitRadius * radius;
    const ey = Math.sin(angle) * moon.orbitRadius * radius * 0.36;
    const mx = ex * cosTilt - ey * sinTilt;
    const my = ex * sinTilt + ey * cosTilt;
    const mr = Math.max(1.2, moon.size * radius);

    ctx.save();
    ctx.translate(mx, my);
    ctx.beginPath();
    ctx.arc(0, 0, mr, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha(moonBaseColor, depth < 0 ? 0.68 : 0.92);
    ctx.fill();

    // Mini sun-facing crescent shading
    const lx = Math.cos(sunAngle) * mr * 0.4;
    const ly = Math.sin(sunAngle) * mr * 0.4;
    const mGrad = ctx.createRadialGradient(lx, ly, mr * 0.1, -lx, -ly, mr * 1.2);
    mGrad.addColorStop(0, withAlpha(tokens.starCore || moonBaseColor, 0.25));
    mGrad.addColorStop(0.55, withAlpha(tokens.voidBlack, 0));
    mGrad.addColorStop(1, withAlpha(tokens.voidBlack, 0.78));
    ctx.fillStyle = mGrad;
    ctx.beginPath();
    ctx.arc(0, 0, mr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawInDriftStage(
  ctx: CanvasRenderingContext2D,
  spec: PlanetSpec,
  radius: number,
  time: number,
  featured: boolean,
  tokens: PlanetTokens,
): void {
  const rng = createSeededRng(`${spec.seedKey}:in-drift`);
  const count = featured ? 22 : 16;
  const dustColor = tokens.textMuted || tokens.parchment;
  const sparkColor = tokens.phosphorAmber || tokens.parchment;

  ctx.save();
  // Subtle ambient dust haze (no solid planet disc)
  const haze = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.25);
  haze.addColorStop(0, withAlpha(dustColor, 0.12));
  haze.addColorStop(1, withAlpha(dustColor, 0));
  ctx.fillStyle = haze;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.25, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < count; i++) {
    const baseAngle = rng() * Math.PI * 2;
    const dist = (0.18 + Math.pow(rng(), 0.7) * 0.95) * radius;
    const driftSpeed = (rng() - 0.5) * 0.35;
    const ang = baseAngle + time * driftSpeed;
    const px = Math.cos(ang) * dist;
    const py = Math.sin(ang) * dist * 0.78;
    const dotR = Math.max(0.7, radius * (0.04 + rng() * 0.065));
    const isWarm = rng() > 0.72;
    const alpha = 0.2 + rng() * 0.42;

    ctx.beginPath();
    ctx.arc(px, py, dotR, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha(isWarm ? sparkColor : dustColor, alpha);
    ctx.fill();
  }

  if (featured) {
    ctx.setLineDash([2, 4]);
    ctx.strokeStyle = withAlpha(sparkColor, 0.25);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.08, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawNebulaStage(
  ctx: CanvasRenderingContext2D,
  spec: PlanetSpec,
  radius: number,
  time: number,
  featured: boolean,
  tokens: PlanetTokens,
): void {
  const rng = createSeededRng(`${spec.seedKey}:nebula`);
  const baseBlue = tokens.nebulaBlue || tokens.deepNavy;
  const hiBlue = tokens.nebulaBlueHi || tokens.nebulaBlue;
  const coreLight = tokens.parchment || tokens.textPrimary;

  ctx.save();
  // Diffuse layered nebula lobes
  const lobeCount = 5;
  for (let i = 0; i < lobeCount; i++) {
    const baseAng = rng() * Math.PI * 2;
    const offset = radius * (0.15 + rng() * 0.38);
    const lx = Math.cos(baseAng + time * 0.08) * offset;
    const ly = Math.sin(baseAng + time * 0.08) * offset * 0.72;
    const lobeR = radius * (0.8 + rng() * 0.55);

    const grad = ctx.createRadialGradient(lx, ly, 0, lx, ly, lobeR);
    grad.addColorStop(0, withAlpha(i % 2 === 0 ? hiBlue : baseBlue, featured ? 0.45 : 0.36));
    grad.addColorStop(0.55, withAlpha(baseBlue, 0.22));
    grad.addColorStop(1, withAlpha(baseBlue, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(lx, ly, lobeR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Luminous stellar knots inside cloud
  for (let i = 0; i < 6; i++) {
    const ang = rng() * Math.PI * 2;
    const dist = rng() * radius * 0.65;
    const kr = Math.max(0.8, radius * (0.04 + rng() * 0.05));
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * dist, Math.sin(ang) * dist * 0.8, kr, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha(coreLight, 0.35 + rng() * 0.35);
    ctx.fill();
  }

  // Dashed ghost ring
  ctx.rotate(spec.tilt);
  ctx.setLineDash([3, 4]);
  ctx.lineDashOffset = -time * 6;
  ctx.strokeStyle = withAlpha(hiBlue, 0.55);
  ctx.lineWidth = Math.max(0.9, radius * 0.05);
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 1.28, radius * 0.46, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([2, 6]);
  ctx.strokeStyle = withAlpha(tokens.textMuted || hiBlue, 0.35);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawFormingAccretionRing(
  ctx: CanvasRenderingContext2D,
  spec: PlanetSpec,
  radius: number,
  time: number,
  tokens: PlanetTokens,
): void {
  const rng = createSeededRng(`${spec.seedKey}:accretion`);
  const diskColor = tokens.phosphorAmber || spec.palette.colors[0].hex;
  const speckColor = tokens.parchment || diskColor;

  ctx.save();
  ctx.rotate(spec.tilt);

  // Dashed debris disk
  ctx.setLineDash([4, 4]);
  ctx.lineDashOffset = -time * 10;
  ctx.strokeStyle = withAlpha(diskColor, 0.6);
  ctx.lineWidth = Math.max(1, radius * 0.08);
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 1.48, radius * 0.46, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([2, 6]);
  ctx.lineDashOffset = time * 6;
  ctx.strokeStyle = withAlpha(speckColor, 0.36);
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 1.8, radius * 0.56, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Accretion flecks orbiting in the protoplanetary disk
  ctx.setLineDash([]);
  for (let i = 0; i < 12; i++) {
    const baseAng = rng() * Math.PI * 2;
    const speed = 0.45 + rng() * 0.55;
    const ang = baseAng + time * speed;
    const rScale = 1.18 + rng() * 0.65;
    const fx = Math.cos(ang) * radius * rScale;
    const fy = Math.sin(ang) * radius * rScale * 0.31;
    const fr = Math.max(0.8, radius * (0.04 + rng() * 0.045));
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha(i % 3 === 0 ? speckColor : diskColor, 0.55 + rng() * 0.35);
    ctx.fill();
  }
  ctx.restore();
}

function drawRemnantDebris(
  ctx: CanvasRenderingContext2D,
  spec: PlanetSpec,
  radius: number,
  tokens: PlanetTokens,
  featured: boolean,
): void {
  const rng = createSeededRng(`${spec.seedKey}:remnant-debris`);
  const ashColor = tokens.textMuted || tokens.parchment;

  ctx.save();
  ctx.rotate(spec.tilt);

  // Sparse static asteroid / debris arc
  for (let i = 0; i < 10; i++) {
    const ang = rng() * Math.PI * 2;
    const rScale = 1.32 + rng() * 0.45;
    const px = Math.cos(ang) * radius * rScale;
    const py = Math.sin(ang) * radius * rScale * 0.34;
    const pr = Math.max(0.7, radius * (0.035 + rng() * 0.04));

    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fillStyle = withAlpha(ashColor, 0.35 + rng() * 0.25);
    ctx.fill();
  }

  // Faint remnant tick mark (signal-red reserved for remnant markers)
  if (featured && tokens.signalRed) {
    ctx.strokeStyle = withAlpha(tokens.signalRed, 0.45);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(radius * 1.15, -radius * 0.15);
    ctx.lineTo(radius * 1.32, -radius * 0.32);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draws a procedural planet at `(x, y)` for any of the 5 closed lifecycle stages.
 * This is the sole 2D canvas lifecycle branching point (Phase 14 D6 / Rule #7).
 */
export function drawPlanet2D(
  ctx: CanvasRenderingContext2D,
  options: DrawPlanet2DOptions,
): void {
  const {
    spec,
    stage,
    x,
    y,
    radius,
    sunAngle,
    time = 0,
    featured = false,
    dpr = 1,
    tokens,
    alpha = 1,
  } = options;

  if (radius <= 0 || alpha <= 0) return;

  ctx.save();
  ctx.translate(x, y);
  if (alpha < 1) {
    ctx.globalAlpha *= alpha;
  }

  switch (stage) {
    case "in-drift": {
      drawInDriftStage(ctx, spec, radius, time, featured, tokens);
      break;
    }

    case "nebula": {
      drawNebulaStage(ctx, spec, radius, time, featured, tokens);
      break;
    }

    case "forming": {
      const sprite = getOrBuildAlbedoSprite(spec, "forming", radius, dpr, tokens);
      if (sprite) {
        const scale = radius / sprite.bucketRadius;
        const half = sprite.logicalHalfSize * scale;
        ctx.drawImage(sprite.canvas, -half, -half, half * 2, half * 2);
      }
      drawSunShadingOverlay(ctx, radius * 0.92, sunAngle, tokens, 0.68, 0.22);
      drawFormingAccretionRing(ctx, spec, radius, time, tokens);
      break;
    }

    case "active": {
      drawMoonsPass(ctx, spec, radius, sunAngle, time, tokens, "back");

      const sprite = getOrBuildAlbedoSprite(spec, "active", radius, dpr, tokens);
      if (sprite) {
        const scale = radius / sprite.bucketRadius;
        const half = sprite.logicalHalfSize * scale;
        ctx.drawImage(sprite.canvas, -half, -half, half * 2, half * 2);
      }

      drawSunShadingOverlay(ctx, radius, sunAngle, tokens, 0.8, 0.22);
      drawAtmosphereRim(ctx, spec, radius, sunAngle, tokens, featured);
      drawMoonsPass(ctx, spec, radius, sunAngle, time, tokens, "front");
      break;
    }

    case "remnant": {
      const sprite = getOrBuildAlbedoSprite(spec, "remnant", radius, dpr, tokens);
      if (sprite) {
        const scale = radius / sprite.bucketRadius;
        const half = sprite.logicalHalfSize * scale;
        ctx.drawImage(sprite.canvas, -half, -half, half * 2, half * 2);
      }
      // Stark dark terminator, zero atmosphere, zero active moons
      drawSunShadingOverlay(ctx, radius, sunAngle, tokens, 0.9, 0.06);
      drawRemnantDebris(ctx, spec, radius, tokens, featured);
      break;
    }
  }

  ctx.restore();
}
