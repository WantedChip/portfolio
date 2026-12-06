"use client";

/**
 * app/observatory/page.tsx — The Game: Vector Combat Simulation
 *
 * Phase 8 + Task 1 enhancements:
 *   - Checks SiteModeContext for Calm Mode calibration.
 *   - If Calm Mode: gates entry with an explicit opt-in warning screen.
 *   - Active simulation launches full-viewport GameCanvas (QuasarAnchor and Nav
 *     hamburger are hidden via lib/game-routes.ts) with dedicated ObservatoryTransition
 *     enter/exit animations and a dedicated Return Home control.
 */

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSiteMode } from "@/components/console/site-mode-context";
import { GameCanvas } from "@/components/game/game-canvas";
import { ObservatoryTransition } from "@/components/console/observatory-transition";

export default function ObservatoryPage() {
  const router = useRouter();
  const { experienceMode } = useSiteMode();
  const isCalm = experienceMode === "calm";
  const [playAnyway, setPlayAnyway] = useState(false);
  const [exitingHome, setExitingHome] = useState(false);

  const handleExitComplete = useCallback(() => {
    router.push("/");
  }, [router]);

  const handleExitHome = useCallback(() => {
    if (isCalm) {
      router.push("/");
      return;
    }
    setExitingHome(true);
  }, [isCalm, router]);

  // Sensory warning gate under Calm Mode calibration
  if (isCalm && !playAnyway) {
    return (
      <div
        className="min-h-dvh flex items-center justify-center p-6 bg-void"
        style={{ color: "var(--text-primary)" }}
      >
        <div
          className="border max-w-md w-full p-6 font-mono text-xs space-y-6"
          style={{
            borderColor: "rgba(255, 92, 92, 0.4)",
            backgroundColor: "rgba(11, 18, 38, 0.4)",
          }}
        >
          {/* Header alert */}
          <div
            className="flex items-center gap-2 border-b pb-2"
            style={{ borderColor: "rgba(255, 92, 92, 0.2)" }}
          >
            <span style={{ color: "var(--signal-red)" }}>▲ [SENSORY_ALERT]</span>
            <span
              className="ml-auto text-[9px]"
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
              THE OBSERVATORY VECTOR SIMULATION CONTAINS HIGH-VELOCITY MOTION
              VECTORS AND TRANSITIONS.
            </p>
            <p>WORKSPACE CALIBRATION IS CURRENTLY SET TO [CALM_MODE].</p>
          </div>

          {/* Gated choices */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => setPlayAnyway(true)}
              className="flex-1 border px-3 py-2 text-center transition-colors hover:bg-amber/5 focus:outline-none"
              style={{
                borderColor: "var(--phosphor-amber)",
                color: "var(--phosphor-amber)",
              }}
            >
              RUN SIMULATION ANYWAY
            </button>
            <Link
              href="/"
              className="flex-1 border px-3 py-2 text-center transition-colors hover:bg-white/5 focus:outline-none"
              style={{
                borderColor: "rgba(136, 144, 166, 0.3)",
                color: "var(--text-muted)",
              }}
            >
              RETURN TO HOME
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Active game canvas (full viewport — shell anchor & nav are hidden)
  return (
    <main className="w-full h-dvh relative">
      <ObservatoryTransition
        sectorLabel="OBS_00 // VECTOR_COMBAT_LOCK"
        exiting={exitingHome}
        onExitComplete={handleExitComplete}
      />
      <div className="absolute inset-0">
        <GameCanvas onExitHome={handleExitHome} />
      </div>
    </main>
  );
}
