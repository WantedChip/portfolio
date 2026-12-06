/**
 * lib/planets/seed.ts
 *
 * Pure deterministic hashing, PRNG, and value-noise primitives for the
 * procedural planet engine (shared between Phase 14 2D and Phase 15 3D).
 *
 * Zero DOM dependencies — safe in Node/SSR, Workers, and GLSL uniform prep.
 */

const FNV_OFFSET_BASIS = 2166136261;
const FNV_PRIME = 16777619;

/**
 * 32-bit unsigned FNV-1a string hash.
 * Produces stable uint32 seeds from project slugs or custom seed strings.
 */
export function fnv1a(input: string): number {
  let hash = FNV_OFFSET_BASIS;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, FNV_PRIME);
  }
  return hash >>> 0;
}

/**
 * Mulberry32 — fast deterministic 32-bit PRNG returning floats in [0, 1).
 */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return function next(): number {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Convenience factory: hashes a string key via FNV-1a and returns a Mulberry32 PRNG.
 */
export function createSeededRng(key: string): () => number {
  return mulberry32(fnv1a(key));
}

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Deterministic integer hash returning a float in [0, 1).
 */
export function hash2D(ix: number, iy: number, seed: number): number {
  let h = (seed ^ Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Smooth 1D value noise in [0, 1].
 */
export function valueNoise1D(x: number, seed: number): number {
  const xi = Math.floor(x);
  const xf = x - xi;
  const u = smoothstep(xf);
  const a = hash2D(xi, 0, seed);
  const b = hash2D(xi + 1, 0, seed);
  return lerp(a, b, u);
}

/**
 * Smooth 2D value noise in [0, 1].
 */
export function valueNoise2D(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = smoothstep(xf);
  const v = smoothstep(yf);

  const n00 = hash2D(xi, yi, seed);
  const n10 = hash2D(xi + 1, yi, seed);
  const n01 = hash2D(xi, yi + 1, seed);
  const n11 = hash2D(xi + 1, yi + 1, seed);

  return lerp(lerp(n00, n10, u), lerp(n01, n11, u), v);
}

/**
 * Deterministic multi-octave 1D fractal Brownian motion in [0, 1].
 */
export function fbm1D(x: number, seed: number, octaves = 3): number {
  let total = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let maxAmplitude = 0;

  for (let i = 0; i < octaves; i++) {
    total += valueNoise1D(x * frequency, (seed + i * 1013) >>> 0) * amplitude;
    maxAmplitude += amplitude;
    amplitude *= 0.5;
    frequency *= 2.03;
  }

  return maxAmplitude > 0 ? total / maxAmplitude : 0;
}
