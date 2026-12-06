/**
 * components/instruments/category-group.tsx
 *
 * Phase 14E — Instrument Strip Category Group.
 *
 * Displays a crisp divider header bar with sector label and instrument count,
 * followed by a responsive multi-column strip on medium/wide screens (one column
 * per tool with hairline dividers) that stacks cleanly on narrow viewports.
 */

import React from "react";

interface CategoryGroupProps {
  category: string;
  count: number;
  children: React.ReactNode;
}

function getStripColumnsClass(count: number): string {
  if (count <= 1) return "grid-cols-1";
  if (count === 2) return "grid-cols-1 md:grid-cols-2";
  if (count === 3) return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";
  return "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";
}

export function CategoryGroup({ category, count, children }: CategoryGroupProps) {
  const gridColsClass = getStripColumnsClass(count);

  return (
    <section
      className="w-full border-t border-text-muted/25 first:border-t-0"
      aria-label={`Category: ${category}`}
    >
      {/* Crisp category divider bar */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-text-muted/25 bg-navy/85 px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="plate-label text-amber" aria-hidden="true">
            SECTOR
          </span>
          <span className="text-text-muted" aria-hidden="true">
            /
          </span>
          <h2 className="plate-label font-semibold text-text-primary">
            {category}
          </h2>
        </div>

        <span className="plate-label text-text-muted">
          UNITS: {count.toString().padStart(2, "0")}
        </span>
      </header>

      {/* Equal vertical spec columns with hairline grid dividers */}
      {count === 0 ? (
        <div className="px-4 py-8 text-center plate-label text-text-muted">
          NO ACTIVE INSTRUMENTS IN THIS SECTOR
        </div>
      ) : (
        <div className="overflow-hidden">
          <div className={`-mt-px -ml-px grid ${gridColsClass}`}>
            {children}
          </div>
        </div>
      )}
    </section>
  );
}
