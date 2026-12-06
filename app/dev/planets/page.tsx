import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlanetsPreview } from "./planets-preview";

export const metadata: Metadata = {
  title: "Dev — Planet Engine Matrix",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DevPlanetsPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <PlanetsPreview />;
}
