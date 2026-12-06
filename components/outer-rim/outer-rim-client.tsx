"use client";

/**
 * components/outer-rim/outer-rim-client.tsx
 *
 * Client controller for Outer Rim: Gravitational Drift & Signal Intercept.
 * Implements the Rule #9 Scene/Fx split:
 *   - Reduced motion (until opted in): renders static OuterRimScene with
 *     briefing schematic and an explicit LAUNCH SIMULATION opt-in button.
 *   - Motion permitted OR post-opt-in: dynamically loads OuterRimFx via
 *     next/dynamic(..., { ssr: false }) so reduced-motion users never download
 *     the Canvas simulation chunk unless they opt in.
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

export function OuterRimClient() {
  const router = useRouter();
  const { reducedMotion } = useSiteMode();
  const [launched, setLaunched] = useState(false);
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

  if (reducedMotion && !launched) {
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
