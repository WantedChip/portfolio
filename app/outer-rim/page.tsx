"use client";

/**
 * app/outer-rim/page.tsx — Outer Rim: Gravitational Drift & Signal Intercept
 *
 * Implements the Rule #9 Scene/Fx split:
 *   - Calm Mode (default until opted in): renders static OuterRimScene with
 *     briefing schematic and an explicit LAUNCH SIMULATION opt-in button.
 *   - Full Experience OR post-opt-in: dynamically loads OuterRimFx via
 *     next/dynamic(..., { ssr: false }) so Calm Mode users never download the
 *     Canvas simulation chunk unless they opt in.
 */

import { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useSiteMode } from "@/components/console/site-mode-context";
import { OuterRimScene } from "@/components/outer-rim/outer-rim-scene";

const OuterRimFx = dynamic(
  () =>
    import("@/components/outer-rim/outer-rim-fx").then(
      (mod) => mod.OuterRimFx,
    ),
  { ssr: false },
);

export default function OuterRimPage() {
  const router = useRouter();
  const { experienceMode } = useSiteMode();
  const isCalm = experienceMode === "calm";
  const [launched, setLaunched] = useState(false);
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

  if (isCalm && !launched) {
    return <OuterRimScene onLaunchSimulation={() => setLaunched(true)} />;
  }

  return (
    <OuterRimFx
      exitingHome={exitingHome}
      onExitHome={handleExitHome}
      onExitComplete={handleExitComplete}
    />
  );
}
