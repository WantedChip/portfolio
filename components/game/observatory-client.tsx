"use client";

/**
 * components/game/observatory-client.tsx
 *
 * Client interactive shell for The Observatory vector combat simulation.
 *   - Checks SiteModeContext for OS reducedMotion preference.
 *   - If reducedMotion: gates entry with an explicit opt-in warning screen.
 *   - Active simulation launches full-viewport GameCanvas with ObservatoryTransition
 *     enter/exit animations and a dedicated Return Home control.
 */

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSiteMode } from "@/components/console/site-mode-context";
import { NebulaWash } from "@/components/console/nebula-wash";
import { Plate, ScaleDivider } from "@/components/plate/plate";
import { GameCanvas } from "@/components/game/game-canvas";
import { ObservatoryTransition } from "@/components/console/observatory-transition";

export function ObservatoryClient() {
  const router = useRouter();
  const { reducedMotion } = useSiteMode();
  const [playAnyway, setPlayAnyway] = useState(false);
  const [exitingHome, setExitingHome] = useState(false);

  const handleExitComplete = useCallback(() => {
    router.push("/");
  }, [router]);

  const handleExitHome = useCallback(() => {
    if (reducedMotion) {
      router.push("/");
      return;
    }
    setExitingHome(true);
  }, [reducedMotion, router]);

  // Sensory warning gate / static briefing plate when reducedMotion is active
  if (reducedMotion && !playAnyway) {
    return (
      <>
        <NebulaWash alwaysRender />
        <div
          className="min-h-dvh flex items-center justify-center px-4 py-12 sm:px-6"
          style={{ color: "var(--text-primary)" }}
        >
          <div className="w-full max-w-lg">
            <Plate
              title="OBSERVATORY"
              plateNumber="PLATE OBS-00"
              code="SENSORY_GATE"
              showDefaultScaleBar
              footerTitle="SIMULATION"
              footerMeta={
                <>
                  <span>ID_OBS_GATE</span>
                  <span>OS_REDUCED_MOTION_ACTIVE</span>
                </>
              }
              contentClassName="p-6 font-mono text-xs space-y-5"
            >
              {/* Header alert */}
              <div
                className="flex items-center gap-2 border-b pb-2"
                style={{ borderColor: "rgba(255, 92, 92, 0.25)" }}
              >
                <span style={{ color: "var(--signal-red)" }}>
                  ▲ [SENSORY_ALERT]
                </span>
                <span
                  className="ml-auto text-[11px]"
                  style={{ color: "var(--text-muted)" }}
                >
                  ID_OBS_GATE
                </span>
              </div>

              {/* Warning copy */}
              <div
                className="space-y-3 leading-relaxed"
                style={{ color: "var(--text-muted)" }}
              >
                <p>
                  THE OBSERVATORY VECTOR SIMULATION CONTAINS HIGH-VELOCITY
                  MOTION VECTORS AND TRANSITIONS.
                </p>
                <p>OS REDUCED MOTION PREFERENCE IS CURRENTLY ACTIVE.</p>
              </div>

              <ScaleDivider />

              {/* Gated choices */}
              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setPlayAnyway(true)}
                  className="flex-1 border px-3 py-2 text-center transition-colors hover:bg-amber/5 focus:outline-none focus-visible:ring-1"
                  style={{
                    borderColor: "var(--phosphor-amber)",
                    color: "var(--phosphor-amber)",
                  }}
                >
                  RUN SIMULATION ANYWAY
                </button>
                <Link
                  href="/"
                  className="flex-1 border border-text-muted/30 px-3 py-2 text-center text-text-muted transition-colors hover:border-amber/40 hover:text-text-primary focus:outline-none focus-visible:ring-1"
                >
                  RETURN TO HOME
                </Link>
              </div>
            </Plate>
          </div>
        </div>
      </>
    );
  }

  // Active game canvas (full viewport — shell anchor & nav are hidden)
  return (
    <div className="w-full h-dvh relative">
      <ObservatoryTransition
        sectorLabel="OBS_00 // VECTOR_COMBAT_LOCK"
        exiting={exitingHome}
        onExitComplete={handleExitComplete}
      />
      <div className="absolute inset-0">
        <GameCanvas onExitHome={handleExitHome} />
      </div>
    </div>
  );
}
