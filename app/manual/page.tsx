/**
 * app/manual/page.tsx — Field Manual Page
 *
 * Phase 7D. Explain site navigation, calibration settings (modes), audio mechanics,
 * lifecycle definitions, and provide an accessibility text-forward fallback explaining
 * all interactive mechanics in detail. Simple, legibility focused page.
 *
 * Phase 11: sections wrapped in ScrollReveal for GSAP scroll-triggered reveals.
 */

import type { Metadata } from "next";
import { ScrollReveal } from "@/components/console/scroll-reveal";
import { Plate, ScaleDivider } from "@/components/plate/plate";

export const metadata: Metadata = {
  title: "Field Manual",
  description:
    "Systems Field Manual — guide to navigational coordinates and workspace settings.",
};

export default function ManualPage() {
  return (
    <div
      className="min-h-dvh px-4 pt-20 pb-20 sm:px-6"
      style={{ color: "var(--text-primary)" }}
    >
      <div className="mx-auto w-full max-w-3xl">
        <Plate
          title="FIELD MANUAL"
          plateNumber="PLATE 08"
          code="MANUAL"
          showDefaultScaleBar
          footerTitle="PROTOCOLS"
          footerMeta={
            <>
              <span>SYS_DOC // FIELD_MANUAL</span>
              <span>ACCESSIBILITY &amp; SITE INTERACTIONS</span>
            </>
          }
          contentClassName="p-6 sm:p-8"
        >
          {/* Document header banner */}
          <header className="font-mono text-xs">
            <span className="plate-label text-amber">
              SYS_DOC // FIELD_MANUAL
            </span>
            <p className="mt-2 plate-label text-text-muted">
              OPERATIONAL INSTRUCTIONS FOR ACCESSIBILITY AND SITE INTERACTIONS
            </p>
          </header>

          <ScaleDivider className="my-6" />

          {/* Manual sections */}
          <div
            className="space-y-6 font-sans text-sm md:text-base leading-relaxed"
            style={{ color: "var(--text-muted)" }}
          >
            {/* Navigation guides */}
            <ScrollReveal>
              <section className="space-y-3">
                <h2
                  className="font-sans text-xs font-medium uppercase tracking-[0.24em]"
                  style={{ color: "var(--phosphor-amber)" }}
                >
                  01. Cosmic Coordinates &amp; Navigation
                </h2>
                <p>
                  The landing viewport renders a <strong>Galaxy Map</strong>{" "}
                  displaying primary workspace coordinates. Clicking or focusing
                  a galaxy cluster (Projects or Tools) triggers a focused vector
                  zoom towards that coordinate sector before loading the
                  corresponding route.
                </p>
                <p>
                  The top-left crosshair (the <strong>Quasar Anchor</strong>) is
                  fixed across all pages. Clicking it returns you directly to
                  the center coordinates (the home Galaxy Map).
                </p>
              </section>
            </ScrollReveal>

            <ScaleDivider />

            {/* Motion & View Modes */}
            <ScrollReveal delay={0.05}>
              <section className="space-y-3">
                <h2
                  className="font-sans text-xs font-medium uppercase tracking-[0.24em]"
                  style={{ color: "var(--phosphor-amber)" }}
                >
                  02. Motion &amp; View Modes
                </h2>
                <p>
                  Motion density adapts automatically to your Operating
                  System&apos;s <em>Reduced Motion</em> setting without
                  requiring manual setup:
                </p>
                <ul
                  className="list-disc pl-5 space-y-2 font-mono text-xs"
                  style={{ color: "var(--text-muted)" }}
                >
                  <li>
                    <strong style={{ color: "var(--text-primary)" }}>
                      Standard Motion:
                    </strong>{" "}
                    Enables orbital motion, coordinate transitions, hover
                    scanlines, and optional canvas FX layers.
                  </li>
                  <li>
                    <strong style={{ color: "var(--text-primary)" }}>
                      OS Reduced Motion:
                    </strong>{" "}
                    Automatically pauses orbital loops, skips heavy FX layers,
                    and snaps transitions immediately.
                  </li>
                  <li>
                    <strong style={{ color: "var(--text-primary)" }}>
                      2D | 3D Switcher:
                    </strong>{" "}
                    Available in the bottom-right corner controls and the
                    navigation drawer to toggle between the 2D Star Atlas (
                    <code>/</code>) and the 3D Deep Field sector (
                    <code>/cosmos</code>).
                  </li>
                </ul>
              </section>
            </ScrollReveal>

            <ScaleDivider />

            {/* Audio control mechanics */}
            <ScrollReveal delay={0.05}>
              <section className="space-y-3">
                <h2
                  className="font-sans text-xs font-medium uppercase tracking-[0.24em]"
                  style={{ color: "var(--phosphor-amber)" }}
                >
                  03. Auditory Feedback Control
                </h2>
                <p>
                  The persistent audio controller sits fixed in the bottom-right
                  corner beside the 2D | 3D switcher. It lets you mute or unmute
                  synthesized telemetry audio at any time during your session.
                </p>
              </section>
            </ScrollReveal>

            <ScaleDivider />

            {/* Component lifecycles */}
            <ScrollReveal delay={0.05}>
              <section className="space-y-3">
                <h2
                  className="font-sans text-xs font-medium uppercase tracking-[0.24em]"
                  style={{ color: "var(--phosphor-amber)" }}
                >
                  04. System Component Lifecycles
                </h2>
                <p>
                  All projects and tools carry a telemetry badge reflecting
                  their active lifecycle state. Their visual representation
                  inside the solar system or ledger changes accordingly:
                </p>
                <ul
                  className="space-y-2 font-mono text-xs"
                  style={{ color: "var(--text-muted)" }}
                >
                  <li>
                    <span style={{ color: "var(--text-muted)" }}>
                      • [In Drift]
                    </span>{" "}
                    — Conceptual idea only. Statically rendered as a loose dot
                    cluster with no defined boundaries.
                  </li>
                  <li>
                    <span style={{ color: "var(--phosphor-amber)" }}>
                      • [Nebula]
                    </span>{" "}
                    — Concept defined but not started. Diffuse radial gradient
                    glow core.
                  </li>
                  <li>
                    <span style={{ color: "var(--phosphor-amber)" }}>
                      • [Forming]
                    </span>{" "}
                    — In active development. Rendered with an accretion ring
                    drawing particles inward.
                  </li>
                  <li>
                    <span style={{ color: "var(--phosphor-green)" }}>
                      • [Active]
                    </span>{" "}
                    — Live system, actively operating. Full opacity solid body.
                  </li>
                  <li>
                    <span style={{ color: "var(--text-muted)" }}>
                      • [Remnant]
                    </span>{" "}
                    — Archived or superseded. Desaturated, cracked body. Orbit
                    motion is fully frozen.
                  </li>
                </ul>
              </section>
            </ScrollReveal>

            <ScaleDivider />

            {/* Hints */}
            <ScrollReveal delay={0.05}>
              <section className="space-y-3">
                <h2
                  className="font-sans text-xs font-medium uppercase tracking-[0.24em]"
                  style={{ color: "var(--phosphor-amber)" }}
                >
                  05. Hidden Signals (Remnants)
                </h2>
                <p>
                  The telemetry registers indicate a faint uncharted
                  micro-signal drifted to the lower-right void of the Galaxy
                  Map. Following that phantom coordinate routes to the{" "}
                  <strong>Observatory</strong>, where vector system diagnostic
                  simulations are active.
                </p>
              </section>
            </ScrollReveal>
          </div>
        </Plate>
      </div>
    </div>
  );
}
