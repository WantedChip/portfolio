/**
 * lib/planets/layout.ts
 *
 * Pure orbital layout and oblique ellipse projection math shared between
 * Phase 14 (2D Canvas Solar System) and Phase 15 (3D Deep Field).
 *
 * Zero DOM dependencies — Phase 15 imports `layoutProject` verbatim.
 */

import type { Project } from "@/lib/schemas";
import { dateToOrbitRadius } from "@/lib/orbit-math";
import { fnv1a, mulberry32 } from "./seed";

export interface PlanetLayout {
  /** Orbit semi-major radius in solar-system units (newer closer in, older further out). */
  radius: number;
  /** Keplerian orbital period in seconds (T ∝ r^1.5). */
  period: number;
  /** Deterministic seeded rest angle in radians [0, 2π). */
  restAngle: number;
  /** Parsed startDate timestamp in ms (0 if unparseable). */
  startTimestamp: number;
}

export interface LayoutOptions {
  /** Innermost orbit radius (default 80, matching lib/orbit-math.ts). */
  minRadius?: number;
  /** Outermost orbit radius (default 340, matching lib/orbit-math.ts). */
  maxRadius?: number;
  /** Orbital period in seconds at `baseRadius` (default 240s for inner orbit). */
  basePeriodSeconds?: number;
  /** Reference radius for `basePeriodSeconds` (defaults to `minRadius`). */
  baseRadius?: number;
}

export interface ObliqueOrbitPoint {
  /** Projected local x relative to system center. */
  x: number;
  /** Projected local y relative to system center. */
  y: number;
  /** Depth term `sin(angle)` in [-1, 1] (-1 = far side behind sun, +1 = near side). */
  depth: number;
  /** Perspective-like depth scale factor in [0.78, 1.18]. */
  scale: number;
  /** Far-side dimming alpha in [0.75, 1.0]. */
  alpha: number;
}

/** Default oblique orbit parameters for the 1986 poster solar system (Phase 14C). */
export const DEFAULT_ORBIT_SQUASH = 0.42;
export const DEFAULT_ORBIT_TILT_DEG = -12;

/**
 * Computes orbital radius, Keplerian period (T ∝ r^1.5), seeded rest angle,
 * and start timestamp for a project within `allProjects`.
 */
export function layoutProject(
  project: Pick<Project, "slug" | "startDate">,
  allProjects: ReadonlyArray<Pick<Project, "startDate">>,
  options?: LayoutOptions,
): PlanetLayout {
  const minRadius = options?.minRadius ?? 80;
  const maxRadius = options?.maxRadius ?? 340;
  const basePeriodSeconds = options?.basePeriodSeconds ?? 240;
  const baseRadius = Math.max(options?.baseRadius ?? minRadius, 1);

  const allDates = allProjects.map((p) => p.startDate);
  const parsedMs = new Date(project.startDate).getTime();
  const startTimestamp = Number.isFinite(parsedMs) ? parsedMs : 0;

  // Safeguard invalid project date alongside 0/1-project and min===max cases
  const validDates = allDates.filter((d) => Number.isFinite(new Date(d).getTime()));
  const radius =
    !Number.isFinite(parsedMs) || validDates.length <= 1
      ? (minRadius + maxRadius) / 2
      : dateToOrbitRadius(project.startDate, validDates, minRadius, maxRadius);

  // Kepler's third law: T ∝ r^1.5
  const safeRadius = Math.max(radius, 1);
  const period = basePeriodSeconds * Math.pow(safeRadius / baseRadius, 1.5);

  // Deterministic seeded rest angle per slug
  const rng = mulberry32(fnv1a(project.slug));
  const restAngle = rng() * Math.PI * 2;

  return {
    radius,
    period,
    restAngle,
    startTimestamp,
  };
}

/**
 * Projects a polar orbital point (radius, angle) onto a tilted oblique ellipse.
 * Useful for both Phase 14C 2D painter's-order sorting and trajectory arcs.
 */
export function projectObliqueOrbit(
  radius: number,
  angle: number,
  tiltDeg = DEFAULT_ORBIT_TILT_DEG,
  squash = DEFAULT_ORBIT_SQUASH,
): ObliqueOrbitPoint {
  const ex = radius * Math.cos(angle);
  const ey = radius * squash * Math.sin(angle);

  const tiltRad = (tiltDeg * Math.PI) / 180;
  const cosT = Math.cos(tiltRad);
  const sinT = Math.sin(tiltRad);

  const x = ex * cosT - ey * sinT;
  const y = ex * sinT + ey * cosT;

  const depth = Math.sin(angle); // -1 (far) .. +1 (near)
  const depthT = (depth + 1) / 2; // 0 .. 1
  const scale = 0.78 + (1.18 - 0.78) * depthT;
  const alpha = 0.75 + (1 - 0.75) * depthT;

  return { x, y, depth, scale, alpha };
}

const MONTH_ABBR = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
] as const;

export interface ParsedUtcDate {
  year: number;
  month: number; // 0-11
  day: number; // 1-31
  timestamp: number;
}

/**
 * Parses an ISO or date-like string in UTC so calendar dates never shift
 * across local timezones. Returns null if unparseable.
 */
export function parseUtcDate(dateStr: string): ParsedUtcDate | null {
  const trimmed = dateStr.trim();
  if (!trimmed) return null;

  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = isoMatch[3] ? Number(isoMatch[3]) : 1;
    if (
      Number.isInteger(year) &&
      month >= 0 &&
      month <= 11 &&
      day >= 1 &&
      day <= 31
    ) {
      const d = new Date(Date.UTC(year, month, day));
      if (
        d.getUTCFullYear() === year &&
        d.getUTCMonth() === month &&
        d.getUTCDate() === day
      ) {
        return { year, month, day, timestamp: d.getTime() };
      }
    }
  }

  const parsed = new Date(trimmed);
  const ts = parsed.getTime();
  if (!Number.isFinite(ts)) return null;

  return {
    year: parsed.getUTCFullYear(),
    month: parsed.getUTCMonth(),
    day: parsed.getUTCDate(),
    timestamp: ts,
  };
}

/**
 * Formats a project date as `{MON YY}` in UTC (e.g., "JAN 26").
 * Falls back gracefully to "--- --" when unparseable.
 */
export function formatCatalogMonthYear(dateStr: string): string {
  const parsed = parseUtcDate(dateStr);
  if (!parsed) return "--- --";
  const mon = MONTH_ABBR[parsed.month];
  const yy = String(Math.abs(parsed.year) % 100).padStart(2, "0");
  return `${mon} ${yy}`;
}

/**
 * Converts a date string to a UTC fractional year (e.g. "2026-07-02" -> ~2026.5)
 * for accurate positioning along year-tick scale bars.
 */
export function getUtcYearFraction(dateStr: string): number | null {
  const parsed = parseUtcDate(dateStr);
  if (!parsed) return null;

  const startOfYear = Date.UTC(parsed.year, 0, 1);
  const startOfNextYear = Date.UTC(parsed.year + 1, 0, 1);
  const yearDuration = Math.max(1, startOfNextYear - startOfYear);
  return parsed.year + (parsed.timestamp - startOfYear) / yearDuration;
}

/**
 * Computes safe min/max year bounds for scale bars across projects.
 * Falls back cleanly when 0–1 projects or minYear === maxYear.
 */
export function getProjectYearRange(
  projects: ReadonlyArray<Pick<Project, "startDate">>,
  currentYear = new Date().getUTCFullYear(),
): { minYear: number; maxYear: number } {
  const parsedDates = projects
    .map((p) => parseUtcDate(p.startDate))
    .filter((d): d is ParsedUtcDate => d !== null);

  if (parsedDates.length === 0) {
    return { minYear: currentYear - 1, maxYear: currentYear };
  }

  let minY = Infinity;
  let maxCeilingY = -Infinity;
  for (let i = 0; i < parsedDates.length; i++) {
    const d = parsedDates[i];
    if (d.year < minY) minY = d.year;
    // If a project starts after Jan 1 of its year, extend the ceiling to year + 1
    // so the scale bar covers the full calendar year without clamping markers.
    const ceilY = d.month > 0 || d.day > 1 ? d.year + 1 : d.year;
    if (ceilY > maxCeilingY) maxCeilingY = ceilY;
  }

  if (parsedDates.length <= 1 || minY >= maxCeilingY) {
    const safeMin = minY - 1;
    const safeMax = Math.max(currentYear + 1, minY + 1);
    return { minYear: safeMin, maxYear: safeMax };
  }

  return { minYear: minY, maxYear: maxCeilingY };
}
