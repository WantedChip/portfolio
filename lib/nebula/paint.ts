/**
 * lib/nebula/paint.ts
 *
 * Pure TypeScript port of `.agents/references/nebula-painter-amber.reference.js`
 * (`renderMilkyWayBackdrop`), preserving the amber-retinted coefficients.
 *
 * - Reads the base `--void-black` color dynamically via `readTokens()`.
 * - All raw nebula/star RGB numbers live exclusively in `lib/tokens/nebula-palette.ts`.
 */

import { parseCssColor, readTokens } from "@/lib/planets/tokens";
import { NEBULA_PALETTE } from "@/lib/tokens/nebula-palette";

export interface MilkyWayPaintOptions {
  seed?: number;
  intensity?: number;
  dustDepth?: number;
  starDensity?: number;
  filmLift?: number;
  dprCap?: number;
  /** Optional explicit CSS dimensions when painting offscreen or before layout. */
  width?: number;
  height?: number;
}

export const NEBULA_PRODUCTION_DEFAULTS = {
  seed: 1986042,
  dustDepth: 0.84,
  starDensity: 0.85,
  filmLift: 0,
  homeIntensity: 0.62,
  contentIntensity: 0.4,
  dprCap: 2,
} as const;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createNoise2D(seed: number) {
  const rand = mulberry32(seed);
  const perm = new Uint8Array(512);
  const val = new Float32Array(256);

  for (let i = 0; i < 256; i++) {
    perm[i] = i;
    val[i] = rand();
  }
  for (let i = 255; i > 0; i--) {
    const j = (rand() * (i + 1)) | 0;
    const tmp = perm[i];
    perm[i] = perm[j];
    perm[j] = tmp;
  }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];

  function noise(x: number, y: number): number {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const X = xi & 255;
    const Y = yi & 255;
    const aa = val[perm[perm[X] + Y]];
    const ba = val[perm[perm[X + 1] + Y]];
    const ab = val[perm[perm[X] + Y + 1]];
    const bb = val[perm[perm[X + 1] + Y + 1]];
    const x1 = aa + u * (ba - aa);
    const x2 = ab + u * (bb - ab);
    return x1 + v * (x2 - x1);
  }

  function fbm(x: number, y: number, octaves = 4): number {
    let sum = 0;
    let amp = 0.5;
    let freq = 1.0;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      sum += amp * noise(x * freq, y * freq);
      norm += amp;
      freq *= 2.07;
      amp *= 0.5;
    }
    return sum / norm;
  }

  function ridged(x: number, y: number, octaves = 4): number {
    let sum = 0;
    let amp = 0.52;
    let freq = 1.0;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      const n = 1.0 - Math.abs(noise(x * freq, y * freq) * 2.0 - 1.0);
      sum += amp * n * n;
      norm += amp;
      freq *= 2.12;
      amp *= 0.48;
    }
    return sum / norm;
  }

  return { fbm, ridged };
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/**
 * Pure canvas painter rendering the amber-retinted domain-warped fBm Milky Way
 * filaments and razor-sharp 1px pinpoint starfield onto `canvas`.
 *
 * Returns elapsed paint duration in milliseconds.
 */
export function renderMilkyWayBackdrop(
  canvas: HTMLCanvasElement,
  options: MilkyWayPaintOptions = {},
): number {
  const t0 = performance.now();
  const {
    seed = NEBULA_PRODUCTION_DEFAULTS.seed,
    intensity = NEBULA_PRODUCTION_DEFAULTS.contentIntensity,
    dustDepth = NEBULA_PRODUCTION_DEFAULTS.dustDepth,
    starDensity = NEBULA_PRODUCTION_DEFAULTS.starDensity,
    filmLift = NEBULA_PRODUCTION_DEFAULTS.filmLift,
    dprCap = NEBULA_PRODUCTION_DEFAULTS.dprCap,
  } = options;

  const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
  const cssW = Math.max(
    1,
    Math.round(options.width ?? (canvas.clientWidth || window.innerWidth)),
  );
  const cssH = Math.max(
    1,
    Math.round(options.height ?? (canvas.clientHeight || window.innerHeight)),
  );

  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);

  const ctx = canvas.getContext("2d");
  if (!ctx) return 0;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Resolve base void color dynamically from CSS custom properties via readTokens()
  const tokens = readTokens(canvas);
  const voidRgb = parseCssColor(tokens.voidBlack);
  const voidR = voidRgb?.r ?? NEBULA_PALETTE.fallbackVoidRgb[0];
  const voidG = voidRgb?.g ?? NEBULA_PALETTE.fallbackVoidRgb[1];
  const voidB = voidRgb?.b ?? NEBULA_PALETTE.fallbackVoidRgb[2];

  // 1. Paint domain-warped nebula filaments into a fast ~0.45x offscreen buffer
  const bufScale = 0.45;
  const bw = Math.max(360, Math.min(720, Math.round(cssW * bufScale)));
  const bh = Math.max(200, Math.min(450, Math.round(cssH * bufScale)));

  const off = document.createElement("canvas");
  off.width = bw;
  off.height = bh;
  const octx = off.getContext("2d");
  if (!octx) return 0;

  const img = octx.createImageData(bw, bh);
  const data = img.data;

  const { fbm, ridged } = createNoise2D(seed);

  // Positive angle (+0.55 rad ~ +31.5 deg) sweeps bottom-left -> top-right in screen space
  const angle = 0.55;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  const [liftR, liftG, liftB] = NEBULA_PALETTE.filmLiftRgb;
  const baseR = voidR + filmLift * liftR;
  const baseG = voidG + filmLift * liftG;
  const baseB = voidB + filmLift * liftB;

  const [spineR, spineG, spineB] = NEBULA_PALETTE.spineBaseRgb;
  const [spineMidR, spineMidG, spineMidB] = NEBULA_PALETTE.spineMidBoostRgb;
  const [spineNarrowR, spineNarrowG, spineNarrowB] = NEBULA_PALETTE.spineNarrowRgb;
  const [amberMainR, amberMainG, amberMainB] = NEBULA_PALETTE.amberMainRgb;
  const [amberWispR, amberWispG, amberWispB] = NEBULA_PALETTE.amberWispRgb;
  const [knotHaloR, knotHaloG, knotHaloB] = NEBULA_PALETTE.knotHaloRgb;
  const [knotCoreR, knotCoreG, knotCoreB] = NEBULA_PALETTE.knotCoreRgb;
  const [cobaltR, cobaltG, cobaltB] = NEBULA_PALETTE.cobaltStreamerRgb;
  const [cyanR, cyanG, cyanB] = NEBULA_PALETTE.cyanBaseRgb;
  const [cyanPeakR, cyanPeakG, cyanPeakB] = NEBULA_PALETTE.cyanPeakBoostRgb;

  for (let py = 0; py < bh; py++) {
    const gy = (py / bh - 0.5) * 2.0;
    for (let px = 0; px < bw; px++) {
      const gx = (px / bw - 0.5) * 2.0;

      // Rotate into galactic coordinates (u = along band, v = perpendicular)
      const u = gx * cosA - gy * sinA;
      const v = gx * sinA + gy * cosA;

      // Anisotropic domain warp stretched along u for fibrous diagonal wisps
      const wx = fbm(u * 2.1 + 4.1, v * 5.4 + 1.3, 4) - 0.5;
      const wy = fbm(u * 2.1 + 12.7, v * 5.4 + 9.4, 4) - 0.5;
      const wu = u + wx * 0.3;
      const wv = v + wy * 0.14;

      const fil = ridged(wu * 2.5 + 3.2, wv * 9.0 + 2.1, 4);
      const fil2 = ridged(wu * 5.0 + 17.1, wv * 15.5 + 7.4, 3);
      const cloud = fbm(wu * 2.3 + 8.3, wv * 6.2 + 1.7, 4);
      const mottle = smoothstep(0.3, 0.76, fbm(wu * 4.6 + 21.0, wv * 9.5 + 4.5, 4));

      // Dark dust absorption lanes cutting through the galactic core
      const riftN = fbm(wu * 4.5 + 19.3, wv * 14.0 + 5.7, 4);
      const rift = Math.exp(-Math.pow((wv - 0.01) / 0.12, 2)) * smoothstep(0.44, 0.72, riftN);
      const dustAtten = 1.0 - rift * dustDepth;

      // 1. Main galactic spine (mottled dusty core)
      const spineEnv = Math.exp(-Math.pow((wv - 0.02) / 0.2, 2));
      const spineNarrow = Math.exp(-Math.pow((wv - 0.01) / 0.08, 2));
      const spine = spineEnv * (0.16 + 0.85 * fil * fil) * (0.3 + 0.85 * mottle) * dustAtten;

      // 2. Upper-left amber parallel wisp
      const amberWisp =
        Math.exp(-Math.pow((wv + 0.24) / 0.062, 2)) *
        smoothstep(-0.28, -0.92, u) *
        (0.28 + 0.9 * fil * cloud);

      // 3. Lower-left amber main band + compact warm knot
      const amberMain =
        Math.exp(-Math.pow((wv - 0.01) / 0.105, 2)) *
        smoothstep(0.02, -0.78, u) *
        (0.25 + 0.92 * fil * (0.4 + 0.75 * cloud)) *
        (1.0 - rift * 0.5);

      const dxk = (u + 0.76) * 4.2;
      const dyk = (v - 0.02) * 8.5;
      const knotD2 = dxk * dxk + dyk * dyk;
      const knotCore = Math.exp(-knotD2 * 10.0);
      const knotHalo = Math.exp(-knotD2 * 0.95) * (0.4 + 0.8 * cloud);

      // 4. Lower-mid dusty cobalt diagonal streamer
      const cobaltBand =
        Math.exp(-Math.pow((wv - 0.29) / 0.068, 2)) *
        Math.exp(-Math.pow((u + 0.22) / 0.55, 2)) *
        (0.18 + 1.05 * fil * fil) *
        (0.35 + 0.85 * mottle);

      // 5. Upper-right vivid cerulean-cyan filaments (3 parallel ribbons)
      const cyanTop =
        Math.exp(-Math.pow((wv + 0.17) / 0.048, 2)) *
        smoothstep(0.05, 0.75, u) *
        (0.22 + 1.25 * Math.pow(fil, 1.55) * (0.4 + 0.8 * mottle));

      const cyanMain =
        Math.exp(-Math.pow((wv + 0.03) / 0.06, 2)) *
        smoothstep(-0.1, 0.65, u) *
        (0.25 + 1.3 * Math.pow(fil, 1.45) * (0.45 + 0.75 * fil2));

      const cyanMidLow =
        Math.exp(-Math.pow((wv - 0.11) / 0.042, 2)) *
        smoothstep(0.18, 0.88, u) *
        (0.16 + 1.15 * Math.pow(fil, 1.65) * mottle);

      // 6. Lower-right detached electric blue twin streaks
      const cyanDet1 =
        Math.exp(-Math.pow((wv - 0.44) / 0.038, 2)) *
        smoothstep(0.15, 0.82, u) *
        (0.16 + 1.25 * Math.pow(fil, 1.7) * mottle);

      const cyanDet2 =
        Math.exp(-Math.pow((wv - 0.6) / 0.048, 2)) *
        smoothstep(0.12, 0.75, u) *
        (0.22 + 1.3 * Math.pow(fil, 1.55) * (0.4 + 0.8 * fil2));

      // Accumulate RGB using amber-retinted palette coefficients
      let r = 0;
      let g = 0;
      let b = 0;

      const midMask = Math.exp(-Math.pow((u + 0.02) / 0.55, 2));
      r += spine * (spineR + spineMidR * midMask) + spineNarrow * mottle * dustAtten * spineNarrowR;
      g += spine * (spineG + spineMidG * midMask) + spineNarrow * mottle * dustAtten * spineNarrowG;
      b += spine * (spineB + spineMidB * midMask) + spineNarrow * mottle * dustAtten * spineNarrowB;

      r += amberMain * amberMainR + amberWisp * amberWispR;
      g += amberMain * amberMainG + amberWisp * amberWispG;
      b += amberMain * amberMainB + amberWisp * amberWispB;

      r += knotHalo * knotHaloR + knotCore * knotCoreR;
      g += knotHalo * knotHaloG + knotCore * knotCoreG;
      b += knotHalo * knotHaloB + knotCore * knotCoreB;

      r += cobaltBand * cobaltR;
      g += cobaltBand * cobaltG;
      b += cobaltBand * cobaltB;

      const cAll =
        cyanMain * 1.02 +
        cyanTop * 0.68 +
        cyanMidLow * 0.52 +
        cyanDet1 * 0.55 +
        cyanDet2 * 0.92;
      const cPeak1 = Math.max(0, cAll - 0.55);
      const cPeak2 = Math.max(0, cAll - 0.45);
      r += cAll * cyanR + cPeak1 * cyanPeakR;
      g += cAll * cyanG + cPeak2 * cyanPeakG;
      b += cAll * cyanB + cPeak2 * cyanPeakB;

      const idx = (py * bw + px) * 4;
      data[idx] = Math.min(255, Math.max(0, baseR + r * intensity)) | 0;
      data[idx + 1] = Math.min(255, Math.max(0, baseG + g * intensity)) | 0;
      data[idx + 2] = Math.min(255, Math.max(0, baseB + b * intensity)) | 0;
      data[idx + 3] = 255;
    }
  }

  octx.putImageData(img, 0, 0);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(off, 0, 0, cssW, cssH);

  // 2. Razor-sharp 1px pinpoint starfield ONLY (no blurry foreground bokeh orbs)
  const rand = mulberry32(seed ^ 0x9e3779b9);

  function galToScreen(uVal: number, vVal: number): [number, number] {
    const nx = uVal * cosA + vVal * sinA;
    const ny = -uVal * sinA + vVal * cosA;
    return [(nx * 0.5 + 0.5) * cssW, (ny * 0.5 + 0.5) * cssH];
  }

  // 2A. Dense galactic-spine micro-star clouds (clustered in mottled patches, cut by dust rifts)
  const spineStars = Math.round(14500 * starDensity);
  const { cool: spineCool, warm: spineWarm, neutral: spineNeutral } =
    NEBULA_PALETTE.spineStarTints;

  for (let i = 0; i < spineStars; i++) {
    const uVal = rand() * 2.8 - 1.4;
    // Gaussian spread across v via 3-sample CLT approximation
    const vVal = 0.01 + (rand() + rand() + rand() - 1.5) * 0.22;

    const sMottle = fbm(uVal * 4.6 + 21.0, vVal * 9.5 + 4.5, 3);
    if (rand() > Math.min(1.0, Math.max(0.1, sMottle * 1.45))) continue;

    const sRift = fbm(uVal * 4.5 + 19.3, vVal * 14.0 + 5.7, 3);
    if (Math.abs(vVal) < 0.085 && sRift > 0.58 && rand() < dustDepth * 0.92) continue;

    const [sx, sy] = galToScreen(uVal, vVal);
    if (sx < 0 || sx >= cssW || sy < 0 || sy >= cssH) continue;

    const bPow = Math.pow(rand(), 2.5);
    const alpha = (0.12 + bPow * 0.84) * Math.min(1.1, 0.55 + intensity * 0.5);
    const tint = rand();
    const rgbStr = tint < 0.25 ? spineCool : tint < 0.42 ? spineWarm : spineNeutral;
    ctx.fillStyle = `rgba(${rgbStr}, ${alpha.toFixed(3)})`;
    ctx.fillRect(sx, sy, 0.95, 0.95);
  }

  // 2B. Crisp uniform deep-field 1px pinpoints
  const bgStars = Math.round(4200 * starDensity);
  const { cool: bgCool, warm: bgWarm, neutral: bgNeutral } =
    NEBULA_PALETTE.bgStarTints;
  const brightPinpoints: Array<[number, number, string, number]> = [];

  for (let i = 0; i < bgStars; i++) {
    const sx = rand() * cssW;
    const sy = rand() * cssH;
    const bPow = Math.pow(rand(), 3.3);
    const alpha = 0.1 + bPow * 0.88;
    const tint = rand();
    const rgbStr = tint < 0.28 ? bgCool : tint < 0.48 ? bgWarm : bgNeutral;
    ctx.fillStyle = `rgba(${rgbStr}, ${alpha.toFixed(3)})`;
    ctx.fillRect(sx, sy, 1.0, 1.0);

    // Keep only the top ~20 sharpest stars for a subtle 1px cross glint (no orbs)
    if (bPow > 0.82 && brightPinpoints.length < 22) {
      brightPinpoints.push([sx, sy, rgbStr, alpha * 0.36]);
    }
  }

  for (let i = 0; i < brightPinpoints.length; i++) {
    const [sx, sy, rgbStr, a] = brightPinpoints[i];
    ctx.fillStyle = `rgba(${rgbStr}, ${a.toFixed(3)})`;
    ctx.fillRect(sx - 1, sy, 3, 1);
    ctx.fillRect(sx, sy - 1, 1, 3);
  }

  return Math.round(performance.now() - t0);
}
