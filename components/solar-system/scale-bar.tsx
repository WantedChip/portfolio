"use client";

import { useMemo } from "react";
import {
  formatCatalogMonthYear,
  getProjectYearRange,
  getUtcYearFraction,
} from "@/lib/planets/layout";
import type { Project } from "@/lib/schemas";

export interface ScaleBarProps {
  projects: ReadonlyArray<Project>;
  hoveredProject: Project | null;
  className?: string;
}

interface YearTick {
  year: number;
  pct: number;
}

function buildYearTicks(minYear: number, maxYear: number): YearTick[] {
  const span = Math.max(1, maxYear - minYear);
  if (span <= 6) {
    const ticks: YearTick[] = [];
    for (let y = minYear; y <= maxYear; y++) {
      ticks.push({
        year: y,
        pct: ((y - minYear) / span) * 100,
      });
    }
    return ticks;
  }

  const targetCount = 5;
  const ticks: YearTick[] = [];
  const seen = new Set<number>();
  for (let i = 0; i < targetCount; i++) {
    const y = Math.round(minYear + (i / (targetCount - 1)) * span);
    if (!seen.has(y)) {
      seen.add(y);
      ticks.push({
        year: y,
        pct: ((y - minYear) / span) * 100,
      });
    }
  }
  return ticks;
}

/**
 * Gradient epoch scale bar mounted beneath the "PROJECTS" Plate title.
 *
 * Uses `--scale-bar`, renders evenly spaced year ticks across `[minYear, maxYear]`,
 * and displays a live marker + `{catalogNumber} · {MON YY}` readout when a
 * project is hovered or keyboard-focused.
 */
export function ScaleBar({
  projects,
  hoveredProject,
  className = "",
}: ScaleBarProps) {
  const { minYear, maxYear, ticks, projectPips } = useMemo(() => {
    const range = getProjectYearRange(projects);
    const span = Math.max(1, range.maxYear - range.minYear);
    const computedTicks = buildYearTicks(range.minYear, range.maxYear);

    const pips = projects
      .map((p) => {
        const frac = getUtcYearFraction(p.startDate);
        if (frac === null) return null;
        const pct = Math.max(0, Math.min(100, ((frac - range.minYear) / span) * 100));
        return { slug: p.slug, pct };
      })
      .filter((pip): pip is { slug: string; pct: number } => pip !== null);

    return {
      minYear: range.minYear,
      maxYear: range.maxYear,
      ticks: computedTicks,
      projectPips: pips,
    };
  }, [projects]);

  const span = Math.max(1, maxYear - minYear);
  const hoveredFrac = hoveredProject
    ? getUtcYearFraction(hoveredProject.startDate)
    : null;
  const hoveredPct =
    hoveredFrac !== null
      ? Math.max(0, Math.min(100, ((hoveredFrac - minYear) / span) * 100))
      : null;

  const hoveredReadout = hoveredProject
    ? `${hoveredProject.catalogNumber} · ${formatCatalogMonthYear(hoveredProject.startDate)}`
    : null;

  return (
    <div
      className={`w-full select-none ${className}`}
      role="region"
      aria-label="Orbital epoch scale bar"
    >
      {/* Top telemetry row */}
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <span className="plate-label text-text-muted">EPOCH SCALE</span>
        {hoveredReadout ? (
          <span className="plate-label text-amber">{hoveredReadout}</span>
        ) : (
          <span className="plate-label text-text-muted">
            {minYear} — {maxYear}
          </span>
        )}
      </div>

      {/* --scale-bar gradient strip with tick notches and hovered marker */}
      <div
        className="relative h-2.5 w-full border border-text-muted/30"
        style={{ backgroundImage: "var(--scale-bar)" }}
      >
        {/* Year tick notches */}
        {ticks.map((tick) => (
          <span
            key={tick.year}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 bottom-0 w-px bg-parchment/35"
            style={{ left: `${tick.pct}%` }}
          />
        ))}

        {/* Project distribution pips */}
        {projectPips.map((pip) => {
          const isActive = hoveredProject?.slug === pip.slug;
          return (
            <span
              key={pip.slug}
              aria-hidden="true"
              className={`pointer-events-none absolute top-0 bottom-0 w-px transition-opacity duration-150 ${
                isActive ? "opacity-0" : "bg-parchment/60"
              }`}
              style={{ left: `${pip.pct}%` }}
            />
          );
        })}

        {/* Hovered project marker */}
        {hoveredPct !== null && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 -bottom-1 -translate-x-1/2 flex flex-col items-center justify-between"
            style={{ left: `${hoveredPct}%` }}
          >
            <span className="h-1.5 w-1.5 rotate-45 bg-amber" />
            <span className="w-0.5 flex-1 bg-amber" />
          </div>
        )}
      </div>

      {/* Evenly spaced year ticks */}
      <div className="relative mt-1.5 h-4 w-full" aria-hidden="true">
        {ticks.map((tick, index) => {
          const isFirst = index === 0;
          const isLast = index === ticks.length - 1;
          const alignClass = isFirst
            ? "translate-x-0"
            : isLast
              ? "-translate-x-full"
              : "-translate-x-1/2";

          return (
            <span
              key={tick.year}
              className={`plate-label text-text-muted absolute top-0 leading-none ${alignClass}`}
              style={{ left: `${tick.pct}%` }}
            >
              {tick.year}
            </span>
          );
        })}
      </div>
    </div>
  );
}
