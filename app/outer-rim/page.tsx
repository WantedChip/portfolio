/**
 * app/outer-rim/page.tsx — Outer Rim: Gravitational Drift & Signal Intercept (Server Component)
 *
 * Exports route-specific metadata and renders `OuterRimClient`.
 */

import type { Metadata } from "next";
import { OuterRimClient } from "@/components/outer-rim/outer-rim-client";

export const metadata: Metadata = {
  title: "Outer Rim — Gravitational Drift",
  description:
    "Outer Rim sector: gravitational slingshot and signal intercept vector simulation beyond NGC-404.",
};

export default function OuterRimPage() {
  return <OuterRimClient />;
}
