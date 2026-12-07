"use client";

/**
 * components/solar-system/projects-plate.tsx
 *
 * Phase 14D — Client Plate coordinator for `/projects`.
 *
 * Connects `<SolarSystem>` hover/focus telemetry with `<ScaleBar>` inside
 * a numbered `<Plate title="PROJECTS">` frame (never rendering a second `<main>`).
 */

import { useState } from "react";
import { Plate } from "@/components/plate/plate";
import type { LifecycleStage, Project } from "@/lib/schemas";
import { LifecycleBadge } from "./lifecycle-badge";
import { ScaleBar } from "./scale-bar";
import { SolarSystem } from "./solar-system";

const LIFECYCLE_LEGEND: readonly LifecycleStage[] = [
  "in-drift",
  "nebula",
  "forming",
  "active",
  "remnant",
];

export interface ProjectsPlateProps {
  projects: Project[];
}

export function ProjectsPlate({ projects }: ProjectsPlateProps) {
  const [hoveredProject, setHoveredProject] = useState<Project | null>(null);

  return (
    <div className="min-h-dvh flex flex-col px-4 pt-20 pb-20 sm:px-6">
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col">
        <Plate
          title="PROJECTS"
          plateNumber="PLATE 02"
          code="SOL-SYS"
          stageBackdrop="clear"
          scaleBar={
            <ScaleBar projects={projects} hoveredProject={hoveredProject} />
          }
          footerTitle="EXPLORATION"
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
                {projects.length} {projects.length === 1 ? "BODY" : "BODIES"} IN ORBIT
              </span>
            </>
          }
          className="flex flex-1 flex-col"
          contentClassName="relative flex flex-1 flex-col sm:block sm:min-h-[540px]"
        >
          <SolarSystem
            projects={projects}
            onHoverProject={setHoveredProject}
            className="sm:absolute sm:inset-0"
          />
        </Plate>
      </div>
    </div>
  );
}
