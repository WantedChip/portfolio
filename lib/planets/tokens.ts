/**
 * lib/planets/tokens.ts
 *
 * Runtime CSS custom property reader for Canvas 2D and WebGL renderers.
 * Ensures zero raw hex strings exist outside `app/globals.css` and
 * `lib/planets/planet-palettes.ts` (Phase 14 D3).
 */

export interface PlanetTokens {
  voidBlack: string;
  deepNavy: string;
  phosphorAmber: string;
  phosphorGreen: string;
  parchment: string;
  signalRed: string;
  textPrimary: string;
  textMuted: string;
  nebulaBlue: string;
  nebulaBlueHi: string;
  starCore: string;
  trajectory: string;
}

export interface RgbTuple {
  r: number;
  g: number;
  b: number;
}

const EMPTY_TOKENS: PlanetTokens = {
  voidBlack: "",
  deepNavy: "",
  phosphorAmber: "",
  phosphorGreen: "",
  parchment: "",
  signalRed: "",
  textPrimary: "",
  textMuted: "",
  nebulaBlue: "",
  nebulaBlueHi: "",
  starCore: "",
  trajectory: "",
};

function resolveCssVar(styles: CSSStyleDeclaration, name: string): string {
  return styles.getPropertyValue(name).trim();
}

/**
 * Resolves all portfolio design tokens from CSS custom properties on `el`
 * (defaults to `document.documentElement`). Safe to call in SSR (returns empty strings).
 */
export function readTokens(el?: Element | null): PlanetTokens {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return { ...EMPTY_TOKENS };
  }

  const target = el ?? document.documentElement;
  if (!target) {
    return { ...EMPTY_TOKENS };
  }

  const styles = window.getComputedStyle(target);
  const parchment = resolveCssVar(styles, "--parchment");
  const rawTrajectory = resolveCssVar(styles, "--trajectory");
  const trajectory =
    rawTrajectory && !rawTrajectory.startsWith("var(")
      ? rawTrajectory
      : parchment;

  return {
    voidBlack: resolveCssVar(styles, "--void-black"),
    deepNavy: resolveCssVar(styles, "--deep-navy"),
    phosphorAmber: resolveCssVar(styles, "--phosphor-amber"),
    phosphorGreen: resolveCssVar(styles, "--phosphor-green"),
    parchment,
    signalRed: resolveCssVar(styles, "--signal-red"),
    textPrimary: resolveCssVar(styles, "--text-primary"),
    textMuted: resolveCssVar(styles, "--text-muted"),
    nebulaBlue: resolveCssVar(styles, "--nebula-blue"),
    nebulaBlueHi: resolveCssVar(styles, "--nebula-blue-hi"),
    starCore: resolveCssVar(styles, "--star-core"),
    trajectory,
  };
}

/**
 * Parses a resolved CSS color string (hex or rgb/rgba) into 0–255 RGB channels.
 */
export function parseCssColor(color: string): RgbTuple | null {
  const trimmed = color.trim();
  if (!trimmed) return null;

  if (trimmed.charCodeAt(0) === 35 /* '#' */) {
    const body = trimmed.slice(1);
    if (body.length === 3 || body.length === 4) {
      const r = parseInt(body[0] + body[0], 16);
      const g = parseInt(body[1] + body[1], 16);
      const b = parseInt(body[2] + body[2], 16);
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
        return { r, g, b };
      }
    }
    if (body.length === 6 || body.length === 8) {
      const r = parseInt(body.slice(0, 2), 16);
      const g = parseInt(body.slice(2, 4), 16);
      const b = parseInt(body.slice(4, 6), 16);
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
        return { r, g, b };
      }
    }
    return null;
  }

  const rgbMatch = trimmed.match(
    /^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/i,
  );
  if (rgbMatch) {
    return {
      r: Number(rgbMatch[1]),
      g: Number(rgbMatch[2]),
      b: Number(rgbMatch[3]),
    };
  }

  return null;
}

/**
 * Applies an explicit alpha [0, 1] to any resolved CSS color token without
 * embedding raw hex fallbacks in code.
 */
export function withAlpha(color: string, alpha: number): string {
  const clamped = Math.max(0, Math.min(1, alpha));
  const parsed = parseCssColor(color);
  if (parsed) {
    return `rgba(${parsed.r}, ${parsed.g}, ${parsed.b}, ${clamped})`;
  }
  if (!color) {
    return `rgba(255, 255, 255, ${clamped})`;
  }
  return `color-mix(in srgb, ${color} ${Math.round(clamped * 100)}%, transparent)`;
}
