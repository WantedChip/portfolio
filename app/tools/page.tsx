/**
 * app/tools/page.tsx — Tools Index: Instrument Strip (Phase 14E)
 *
 * Server Component loading all tool entries via `getAllTools()` and framing
 * `<InstrumentCatalog>` inside `<Plate title="INSTRUMENTS" plateNumber="PLATE 03" code="INST-CAT">`.
 */

import type { Metadata } from "next";
import { getAllTools } from "@/lib/content";
import { Plate } from "@/components/plate/plate";
import { InstrumentCatalog } from "@/components/instruments/instrument-catalog";
import { LifecycleBadge } from "@/components/solar-system/lifecycle-badge";
import type { LifecycleStage } from "@/lib/schemas";

export const metadata: Metadata = {
  title: "Instruments",
  description:
    "System instruments and tools catalog — a strip ledger of custom modules, utilities, and MCP servers.",
};

const LIFECYCLE_LEGEND: readonly LifecycleStage[] = [
  "in-drift",
  "nebula",
  "forming",
  "active",
  "remnant",
];

export default function ToolsPage() {
  const entries = getAllTools();
  const tools = entries.map((e) => e.frontmatter);

  return (
    <div className="min-h-dvh flex flex-col px-4 pt-20 pb-20 sm:px-6">
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col">
        <Plate
          title="INSTRUMENTS"
          plateNumber="PLATE 03"
          code="INST-CAT"
          showDefaultScaleBar
          footerTitle="TELEMETRY"
          footerMeta={
            <>
              <div
                className="flex flex-wrap items-center gap-x-5 gap-y-1.5"
                role="list"
                aria-label="Lifecycle stages"
              >
                {LIFECYCLE_LEGEND.map((stage) => (
                  <div key={stage} role="listitem">
                    <LifecycleBadge stage={stage} />
                  </div>
                ))}
              </div>
              <span className="plate-label text-text-muted">
                {tools.length} {tools.length === 1 ? "INSTRUMENT" : "INSTRUMENTS"} REGISTERED
              </span>
            </>
          }
          className="flex flex-1 flex-col"
          contentClassName="relative flex-1"
        >
          <InstrumentCatalog tools={tools} />
        </Plate>
      </div>
    </div>
  );
}
