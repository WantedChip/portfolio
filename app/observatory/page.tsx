/**
 * app/observatory/page.tsx — The Game: Vector Combat Simulation (Server Component)
 *
 * Exports route-specific metadata and renders `ObservatoryClient`.
 */

import type { Metadata } from "next";
import { ObservatoryClient } from "@/components/game/observatory-client";

export const metadata: Metadata = {
  title: "Observatory — Vector Combat Simulation",
  description:
    "Hidden Observatory sector: classic vector combat simulation with progressive asteroid waves and difficulty presets.",
};

export default function ObservatoryPage() {
  return <ObservatoryClient />;
}
