/**
 * app/dev/nebula/page.tsx — Dev-only Milky Way v2 Painter Workbench
 *
 * Guarded with `notFound()` in production builds.
 * Hosts interactive presets (including dev-only Dreamy & Vintage modes) and
 * live parameter sliders for `renderMilkyWayBackdrop` in `lib/nebula/paint.ts`.
 */

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NebulaWorkbench } from "./nebula-workbench";

export const metadata: Metadata = {
  title: "Dev — Milky Way v2 Workbench",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DevNebulaPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <NebulaWorkbench />;
}
