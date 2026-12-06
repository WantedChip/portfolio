"use client";

/**
 * components/instruments/instrument-catalog.tsx
 *
 * Phase 14E — Instrument Strip Catalog.
 *
 * Groups tools by category (sorted alphabetically), sorts tools within each
 * category alphabetically by title, and renders them over a 24px `--grid-amber`
 * ruled drafting grid.
 */

import { useMemo } from "react";
import { CategoryGroup } from "./category-group";
import { InstrumentRow } from "./instrument-row";
import type { Tool } from "@/lib/schemas";

interface InstrumentCatalogProps {
  tools: Tool[];
}

export function InstrumentCatalog({ tools }: InstrumentCatalogProps) {
  const groupedCategories = useMemo(() => {
    const groups: Record<string, Tool[]> = {};

    tools.forEach((tool) => {
      const cat = tool.category || "Unassigned";
      if (!groups[cat]) {
        groups[cat] = [];
      }
      groups[cat].push(tool);
    });

    const sortedCatNames = Object.keys(groups).sort((a, b) =>
      a.localeCompare(b),
    );

    sortedCatNames.forEach((catName) => {
      groups[catName].sort((a, b) => a.title.localeCompare(b.title));
    });

    return sortedCatNames.map((catName) => ({
      name: catName,
      items: groups[catName],
    }));
  }, [tools]);

  return (
    <div
      className="w-full min-h-[360px]"
      style={{
        backgroundImage:
          "linear-gradient(to right, var(--grid-amber) 1px, transparent 1px), linear-gradient(to bottom, var(--grid-amber) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      {groupedCategories.map((group) => (
        <CategoryGroup
          key={group.name}
          category={group.name}
          count={group.items.length}
        >
          {group.items.map((tool) => (
            <InstrumentRow key={tool.slug} tool={tool} />
          ))}
        </CategoryGroup>
      ))}

      {groupedCategories.length === 0 && (
        <div className="flex min-h-[360px] flex-col items-center justify-center gap-2 px-6 py-16 text-center">
          <p className="plate-label text-amber">NO INSTRUMENTS DEPLOYED</p>
          <p className="font-mono text-xs text-text-muted">
            Add tool manifests under content/tools/*.md to populate this strip.
          </p>
        </div>
      )}
    </div>
  );
}
