"use client";

/**
 * app/not-found.tsx — 404 Page: NGC-404 / Mirach's Ghost
 *
 * Phase 12. Next.js built-in 404 convention for any unmatched coordinate.
 *
 * Implements the Scene/Fx split:
 *   - Ngc404Scene renders unconditionally as the complete Calm Mode experience.
 *   - Ngc404Fx is dynamically imported with ssr: false and mounted ONLY when
 *     experienceMode === "full", ensuring Calm Mode users never download the Fx chunk.
 */

import { useRef } from "react";
import dynamic from "next/dynamic";
import { useSiteMode } from "@/components/console/site-mode-context";
import { Ngc404Scene } from "@/components/errors/ngc404-scene";

const Ngc404Fx = dynamic(
  () => import("@/components/errors/ngc404-fx").then((mod) => mod.Ngc404Fx),
  { ssr: false },
);

export default function NotFound() {
  const { experienceMode } = useSiteMode();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLSpanElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);

  return (
    <Ngc404Scene
      stageRef={stageRef}
      glareRef={glareRef}
      titleRef={titleRef}
      fxLayer={
        experienceMode === "full" ? (
          <Ngc404Fx
            stageRef={stageRef}
            glareRef={glareRef}
            titleRef={titleRef}
          />
        ) : null
      }
    />
  );
}
