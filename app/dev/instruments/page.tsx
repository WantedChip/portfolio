/**
 * app/dev/instruments/page.tsx — Dev-only Probe Glyph Matrix (Phase 14B/14E)
 *
 * Guarded with `notFound()` in production builds.
 * Renders 12 seeded probe glyphs × all 5 lifecycle stages (60 cells) over the
 * 24px `--grid-amber` ruled drafting grid so every primitive combination and
 * stage styling mode can be inspected side by side.
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Plate } from "@/components/plate/plate";
import { ProbeGlyph } from "@/components/instruments/probe-glyph";
import { makeProbeGlyphSpec } from "@/lib/glyphs/probe-glyph";
import type { LifecycleStage } from "@/lib/schemas";

export const metadata: Metadata = {
  title: "Dev — Probe Glyph Matrix",
  robots: {
    index: false,
    follow: false,
  },
};

const STAGES: readonly LifecycleStage[] = [
  "in-drift",
  "nebula",
  "forming",
  "active",
  "remnant",
];

interface ProbeSeedFixture {
  slug: string;
  label: string;
}

const PROBE_FIXTURES: readonly ProbeSeedFixture[] = [
  { slug: "mock-mcp-router", label: "MCP Router" },
  { slug: "mock-mcp-sandbox", label: "MCP Sandbox" },
  { slug: "mock-ast-ledger", label: "AST Ledger" },
  { slug: "mock-legacy-scaffold", label: "Legacy Scaffold" },
  { slug: "mock-stm32-probe", label: "STM32 Probe" },
  { slug: "voyager-telemetry", label: "Voyager Telemetry" },
  { slug: "cassini-magnetometer", label: "Cassini Magnetometer" },
  { slug: "galileo-relay", label: "Galileo Relay" },
  { slug: "pioneer-plasma", label: "Pioneer Plasma" },
  { slug: "magellan-radar", label: "Magellan Radar" },
  { slug: "ulysses-helios", label: "Ulysses Helios" },
  { slug: "rosetta-spectrometer", label: "Rosetta Spectrometer" },
];

export default function DevInstrumentsPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const rows = PROBE_FIXTURES.map((fixture) => ({
    fixture,
    spec: makeProbeGlyphSpec(fixture.slug, "active"),
  }));

  return (
    <div className="min-h-dvh px-4 pt-20 pb-20 sm:px-8 bg-void text-text-primary">
      <div className="mx-auto max-w-6xl">
        <Plate
          title="INSTRUMENT GLYPHS"
          plateNumber="DEV-02"
          code="PHASE 14E"
          showDefaultScaleBar
          footerTitle="PROBE MATRIX"
          footerMeta={
            <>
              <span>12 SEEDED SPECIMENS × 5 LIFECYCLE STAGES (60 CELLS)</span>
              <span>PURE SVG PRIMITIVES · ZERO HARDCODED HEX</span>
            </>
          }
        >
          <div
            className="w-full"
            style={{
              backgroundImage:
                "linear-gradient(to right, var(--grid-amber) 1px, transparent 1px), linear-gradient(to bottom, var(--grid-amber) 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          >
            {/* Matrix column header */}
            <div className="hidden lg:grid lg:grid-cols-[240px_1fr] items-center border-b border-text-muted/25 bg-navy/85">
              <div className="px-3 py-2.5 plate-label text-text-muted border-r border-text-muted/20">
                SPECIMEN / GRAMMAR
              </div>
              <div className="grid grid-cols-5 text-center plate-label text-amber py-2.5">
                {STAGES.map((stage) => (
                  <span key={stage}>{stage}</span>
                ))}
              </div>
            </div>

            {/* 12 seeded probes × 5 lifecycle stages */}
            <div>
              {rows.map(({ fixture, spec }) => (
                <div
                  key={fixture.slug}
                  className="grid grid-cols-1 lg:grid-cols-[240px_1fr] items-stretch border-b border-text-muted/20 last:border-b-0"
                >
                  {/* Spec summary column */}
                  <div className="px-3 py-3 flex flex-col justify-center gap-1 border-b lg:border-b-0 lg:border-r border-text-muted/20 bg-navy/45">
                    <div className="flex items-center justify-between gap-2">
                      <span className="plate-label text-text-primary font-semibold truncate">
                        {fixture.label}
                      </span>
                      <span className="plate-label text-amber shrink-0">
                        {spec.body.kind}
                      </span>
                    </div>
                    <div className="plate-label text-text-muted flex flex-wrap gap-x-2 gap-y-0.5">
                      <span>{spec.solarPanelPairs.count}P</span>
                      <span>·</span>
                      <span>{spec.dish.present ? "DISH" : "NO-DISH"}</span>
                      <span>·</span>
                      <span>{spec.boom.present ? "BOOM" : "NO-BOOM"}</span>
                      <span>·</span>
                      <span>{spec.thrusters.count}T</span>
                      <span>·</span>
                      <span>{spec.sensorEye.present ? "EYE" : "NO-EYE"}</span>
                    </div>
                    <div className="font-mono text-[11px] text-text-muted truncate">
                      {fixture.slug}
                    </div>
                  </div>

                  {/* 5 lifecycle stage cells */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-text-muted/15">
                    {STAGES.map((stage) => (
                      <div
                        key={stage}
                        className="flex flex-col items-center justify-center p-2 gap-1"
                      >
                        <span className="lg:hidden plate-label text-amber">
                          {stage}
                        </span>
                        <ProbeGlyph
                          slug={fixture.slug}
                          stage={stage}
                          spec={spec}
                          decorative={false}
                          label={`${fixture.label} — ${stage}`}
                          className="w-full max-w-[164px] h-auto"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Plate>
      </div>
    </div>
  );
}
