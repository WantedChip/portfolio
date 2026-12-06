"use client";

/**
 * app/not-found.tsx — 404 Page: NGC-404 / Mirach's Ghost
 *
 * Phase 12 + Task 3. Next.js built-in 404 convention for any unmatched coordinate.
 *
 * Implements the Scene/Fx split:
 *   - Ngc404Scene renders unconditionally as the complete static/reduced-motion experience.
 *   - Ngc404Fx is dynamically imported with ssr: false and mounted ONLY when
 *     !reducedMotion, ensuring reduced-motion users never download the Fx chunk.
 *   - When motion is permitted, triggering Mirach's slingshot plays a gravitational throw
 *     animation across the cosmos and routes to `/outer-rim`.
 */

import { useCallback, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useSiteMode } from "@/components/console/site-mode-context";
import { Ngc404Scene } from "@/components/errors/ngc404-scene";

const Ngc404Fx = dynamic(
  () => import("@/components/errors/ngc404-fx").then((mod) => mod.Ngc404Fx),
  { ssr: false },
);

export default function NotFound() {
  const router = useRouter();
  const { reducedMotion } = useSiteMode();
  const fxEnabled = !reducedMotion;

  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLSpanElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);

  const [slingshotting, setSlingshotting] = useState(false);

  const handleSlingshot = useCallback(() => {
    setSlingshotting(true);
  }, []);

  const handleSlingshotComplete = useCallback(() => {
    router.push("/outer-rim");
  }, [router]);

  return (
    <Ngc404Scene
      rootRef={rootRef}
      stageRef={stageRef}
      glareRef={glareRef}
      titleRef={titleRef}
      onSlingshot={fxEnabled ? handleSlingshot : undefined}
      slingshotting={slingshotting}
      fxLayer={
        fxEnabled ? (
          <Ngc404Fx
            rootRef={rootRef}
            stageRef={stageRef}
            glareRef={glareRef}
            titleRef={titleRef}
            slingshotting={slingshotting}
            onSlingshotComplete={handleSlingshotComplete}
          />
        ) : null
      }
    />
  );
}
