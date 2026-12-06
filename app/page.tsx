/**
 * app/page.tsx — Homepage: The Galaxy Map
 *
 * Phase 3 implementation. Full-screen galaxy map with two clickable
 * clusters (Projects, Tools) that zoom-navigate to their sections.
 *
 * The quasar anchor and nav from Phase 2 are rendered at layout level —
 * they persist through all routes and don't need to be added here.
 */

import type { Metadata } from "next";
import Link from "next/link";
import { GalaxyMap } from "@/components/galaxy/galaxy-map";
import { CurrentOrbitStrip } from "@/components/galaxy/current-orbit-strip";
import { SITE_CONFIG } from "@/lib/site-config";

export const metadata: Metadata = {
  title: SITE_CONFIG.title,
  description: SITE_CONFIG.homeDescription,
};

export default function HomePage() {
  return (
    /*
     * Full-viewport layout:
     *   - GalaxyMap fills the available space (flex-1 from layout <main>)
     *   - CurrentOrbitStrip is anchored bottom-left, above the audio toggle
     */
    <div className="relative flex flex-col" style={{ minHeight: "100dvh" }}>
      <h1 className="sr-only">Portfolio Cosmos — Galaxy Map</h1>
      {/* Galaxy map fills the viewport */}
      <div className="absolute inset-0">
        <GalaxyMap />
      </div>

      {/* Overlay content — positioned relative to the page */}
      <div className="relative z-10 flex flex-col justify-between h-dvh px-6 py-6 pointer-events-none">
        {/* Top area — reserved for quasar anchor (rendered in layout) */}
        <div className="h-12" aria-hidden="true" />

        {/* Bottom strip */}
        <div className="flex items-end justify-between gap-4">
          {/* Current Orbit status — bottom-left */}
          <div className="pointer-events-auto">
            <CurrentOrbitStrip />
          </div>

          {/* Bottom-right — 3D Deep Field portal cue above reserved corner toggles */}
          <div className="flex flex-col items-end gap-3">
            <Link
              href="/cosmos"
              className="pointer-events-auto group relative inline-flex items-center gap-3 border border-text-muted/30 bg-void/85 px-4 py-2.5 transition-colors duration-150 hover:border-amber/65 hover:bg-navy/70 focus:outline-none focus-visible:ring-2"
              style={
                {
                  "--tw-ring-color": "var(--phosphor-amber)",
                } as React.CSSProperties
              }
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0.5 left-0.5 h-1.5 w-1.5 border-t border-l border-amber/60"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0.5 right-0.5 h-1.5 w-1.5 border-t border-r border-amber/60"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0.5 left-0.5 h-1.5 w-1.5 border-b border-l border-amber/60"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0.5 right-0.5 h-1.5 w-1.5 border-b border-r border-amber/60"
              />
              <span className="font-sans text-[11px] font-medium uppercase tracking-[0.28em] text-text-primary transition-colors group-hover:text-amber">
                Enter Deep Field
              </span>
              <span className="plate-label text-amber">[3D]</span>
            </Link>

            {/* Reserved for ViewModeToggle + AudioToggle (rendered in layout) */}
            <div className="w-32 h-9" aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  );
}
