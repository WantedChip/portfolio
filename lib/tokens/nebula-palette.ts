/**
 * lib/tokens/nebula-palette.ts
 *
 * Scoped Rule #1 palette carve-out for the procedural v2 Milky Way painter
 * (`lib/nebula/paint.ts`), parallel to `lib/planets/planet-palettes.ts` (Phase 14 D3).
 *
 * Raw color numbers for the amber-retinted Milky Way filaments, star tints,
 * and film-lift scalars live exclusively here — `lib/nebula/paint.ts` reads the
 * base `--void-black` color dynamically from CSS custom properties via `readTokens()`.
 */

export type RgbTriple = readonly [number, number, number];

export interface NebulaPalette {
  /** Fallback RGB only if `--void-black` cannot be resolved from DOM styles. */
  readonly fallbackVoidRgb: RgbTriple;
  /** RGB multipliers applied when `filmLift > 0` (used in dev `/dev/nebula` only). */
  readonly filmLiftRgb: RgbTriple;
  /** Galactic spine base color channels. */
  readonly spineBaseRgb: RgbTriple;
  /** Galactic spine mid-core boost channels. */
  readonly spineMidBoostRgb: RgbTriple;
  /** Narrow mottled core highlight channels. */
  readonly spineNarrowRgb: RgbTriple;
  /** Amber-retinted lower-left primary filament channels. */
  readonly amberMainRgb: RgbTriple;
  /** Amber-retinted upper-left parallel wisp channels. */
  readonly amberWispRgb: RgbTriple;
  /** Warm amber core-knot halo channels. */
  readonly knotHaloRgb: RgbTriple;
  /** Bright warm parchment-amber knot center channels. */
  readonly knotCoreRgb: RgbTriple;
  /** Cool deep-cobalt lower-mid streamer channels (amber/cobalt palette). */
  readonly cobaltStreamerRgb: RgbTriple;
  /** Cerulean-cyan filament base channels. */
  readonly cyanBaseRgb: RgbTriple;
  /** Peak highlight boosts for dense cyan filament ridges. */
  readonly cyanPeakBoostRgb: RgbTriple;
  /** Pinpoint RGB strings for galactic-spine micro-star clouds. */
  readonly spineStarTints: {
    readonly cool: string;
    readonly warm: string;
    readonly neutral: string;
  };
  /** Pinpoint RGB strings for deep-field background stars. */
  readonly bgStarTints: {
    readonly cool: string;
    readonly warm: string;
    readonly neutral: string;
  };
}

export const NEBULA_PALETTE: NebulaPalette = {
  fallbackVoidRgb: [5, 6, 10],
  filmLiftRgb: [215, 218, 225],
  spineBaseRgb: [22, 26, 46],
  spineMidBoostRgb: [22, 24, 38],
  spineNarrowRgb: [20, 24, 38],
  amberMainRgb: [96, 58, 22],
  amberWispRgb: [70, 42, 16],
  knotHaloRgb: [112, 60, 30],
  knotCoreRgb: [220, 168, 104],
  cobaltStreamerRgb: [18, 40, 104],
  cyanBaseRgb: [9, 102, 192],
  cyanPeakBoostRgb: [32, 92, 112],
  spineStarTints: {
    cool: "182, 214, 255",
    warm: "255, 224, 190",
    neutral: "242, 245, 255",
  },
  bgStarTints: {
    cool: "188, 220, 255",
    warm: "255, 228, 194",
    neutral: "244, 247, 255",
  },
};
