/**
 * lib/planets/planet-palettes.ts
 *
 * Canonical procedural planet color palettes (Phase 14 D3).
 *
 * SCOPED RULE #1 EXCEPTION:
 * This is the ONLY file outside `app/globals.css` permitted to contain raw hex
 * color literals. Each color exports both `hex` (for Canvas 2D) and normalized
 * 0–1 `rgb` triples (for Phase 15 GLSL shaders) so 2D and 3D share identical colors.
 */

import type { PlanetKind } from "@/lib/schemas";

export type PlanetPaletteName =
  | "ochre"
  | "teal-gold"
  | "ice"
  | "rust"
  | "slate"
  | "ember"
  | "sand"
  | "teal"
  | "deep-indigo";

export interface PaletteColor {
  readonly hex: string;
  readonly rgb: readonly [number, number, number];
}

export interface PlanetPalette {
  readonly name: PlanetPaletteName;
  readonly colors: readonly [
    PaletteColor,
    PaletteColor,
    PaletteColor,
    ...PaletteColor[],
  ];
  /** Index into `colors` used for the thin atmospheric rim tint. */
  readonly atmosphereIndex: number;
}

function hexToRgb01(hex: string): readonly [number, number, number] {
  const clean = hex.startsWith("#") ? hex.slice(1) : hex;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return [
    Math.round(r * 10000) / 10000,
    Math.round(g * 10000) / 10000,
    Math.round(b * 10000) / 10000,
  ] as const;
}

function swatch(hex: string): PaletteColor {
  return { hex, rgb: hexToRgb01(hex) };
}

export const PLANET_PALETTES: Record<PlanetPaletteName, PlanetPalette> = {
  ochre: {
    name: "ochre",
    colors: [
      swatch("#D8A860"),
      swatch("#B87A3E"),
      swatch("#EFE0C0"),
      swatch("#6E4628"),
    ],
    atmosphereIndex: 2,
  },
  "teal-gold": {
    name: "teal-gold",
    colors: [
      swatch("#489698"),
      swatch("#2A5C6B"),
      swatch("#D4B475"),
      swatch("#8BC4BC"),
    ],
    atmosphereIndex: 3,
  },
  ice: {
    name: "ice",
    colors: [
      swatch("#B8D4E8"),
      swatch("#6C98C4"),
      swatch("#3C5E8A"),
      swatch("#E4EFF8"),
    ],
    atmosphereIndex: 0,
  },
  rust: {
    name: "rust",
    colors: [
      swatch("#C45A3B"),
      swatch("#8E3622"),
      swatch("#E09668"),
      swatch("#4A231E"),
    ],
    atmosphereIndex: 2,
  },
  slate: {
    name: "slate",
    colors: [
      swatch("#9AA6B8"),
      swatch("#626E82"),
      swatch("#CED6E2"),
      swatch("#384152"),
    ],
    atmosphereIndex: 2,
  },
  ember: {
    name: "ember",
    colors: [
      swatch("#E68A3E"),
      swatch("#B8442C"),
      swatch("#F2C478"),
      swatch("#522620"),
    ],
    atmosphereIndex: 2,
  },
  sand: {
    name: "sand",
    colors: [
      swatch("#E4C998"),
      swatch("#B89662"),
      swatch("#F4E4C4"),
      swatch("#6E5636"),
    ],
    atmosphereIndex: 2,
  },
  teal: {
    name: "teal",
    colors: [
      swatch("#3A9B9E"),
      swatch("#1F5E68"),
      swatch("#8FD4CE"),
      swatch("#133A42"),
    ],
    atmosphereIndex: 2,
  },
  "deep-indigo": {
    name: "deep-indigo",
    colors: [
      swatch("#5C74B8"),
      swatch("#31447E"),
      swatch("#9EB2E0"),
      swatch("#1A244A"),
    ],
    atmosphereIndex: 2,
  },
};

export const PLANET_PALETTE_NAMES: readonly PlanetPaletteName[] = [
  "ochre",
  "teal-gold",
  "ice",
  "rust",
  "slate",
  "ember",
  "sand",
  "teal",
  "deep-indigo",
];

/**
 * Look up a canonical palette by name or deterministic numeric index.
 */
export function getPlanetPalette(
  nameOrIndex: PlanetPaletteName | number,
): PlanetPalette {
  if (typeof nameOrIndex === "number") {
    const idx =
      ((Math.floor(nameOrIndex) % PLANET_PALETTE_NAMES.length) +
        PLANET_PALETTE_NAMES.length) %
      PLANET_PALETTE_NAMES.length;
    return PLANET_PALETTES[PLANET_PALETTE_NAMES[idx]];
  }
  return PLANET_PALETTES[nameOrIndex];
}

const KIND_PALETTE_POOL: Record<PlanetKind, readonly PlanetPaletteName[]> = {
  gas: ["ochre", "teal-gold", "ember", "rust", "slate", "sand", "teal", "deep-indigo"],
  ringed: ["ochre", "teal-gold", "ice", "slate", "ember", "sand", "teal", "deep-indigo"],
  rocky: ["rust", "slate", "ochre", "ember", "teal-gold", "sand", "deep-indigo"],
  ice: ["ice", "slate", "teal-gold", "teal", "deep-indigo"],
};

/**
 * Pick a canonical palette deterministically from a seeded PRNG and optional planet kind.
 */
export function pickPlanetPalette(
  rng: () => number,
  kind?: PlanetKind,
): PlanetPalette {
  const pool = kind ? KIND_PALETTE_POOL[kind] : PLANET_PALETTE_NAMES;
  const idx = Math.floor(rng() * pool.length) % pool.length;
  return PLANET_PALETTES[pool[idx]];
}
