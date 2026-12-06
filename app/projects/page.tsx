/**
 * app/projects/page.tsx — Projects: The Solar System
 *
 * Server Component loading all project frontmatter via `getAllProjects()` and
 * rendering the numbered star-atlas `<ProjectsPlate>` (Phase 14C/14D).
 */

import type { Metadata } from "next";
import { getAllProjects } from "@/lib/content";
import { ProjectsPlate } from "@/components/solar-system/projects-plate";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Projects in orbit — each body's form reflects its lifecycle stage.",
};

export default function ProjectsPage() {
  const entries = getAllProjects();
  // ProjectsPlate / SolarSystem take Project[] (frontmatter only)
  const projects = entries.map((e) => e.frontmatter);

  return <ProjectsPlate projects={projects} />;
}
