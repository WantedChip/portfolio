import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Deep Field — 3D Sector",
  description:
    "Deep Field 3D cosmos sector staging route. Full WebGL Deep Field experience arrives in Phase 15.",
};

export default function CosmosStagingPage() {
  return (
    <div className="min-h-dvh flex items-center justify-center px-6 pt-24 pb-16 bg-void text-text-primary">
      <section className="w-full max-w-xl border border-amber/25 bg-navy/30 p-8 sm:p-10">
        <div className="mb-3 flex items-center gap-3 font-mono text-xs tracking-widest uppercase">
          <span className="text-amber">[3D_STAGING]</span>
          <span className="text-text-muted">SECTOR // DEEP_FIELD</span>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl leading-tight text-text-primary">
          DEEP FIELD // 3D SECTOR IN CONSTRUCTION
        </h1>

        <p className="mt-4 font-sans text-sm leading-relaxed text-text-muted">
          The interactive 3D Deep Field viewport is scheduled for Phase 15.
          All projects, tools, logs, and telemetry archives remain fully
          accessible in the 2D Star Atlas.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-3 border border-amber/40 bg-amber/10 px-5 py-2.5 font-mono text-xs tracking-widest uppercase text-amber transition-colors duration-150 hover:bg-amber/20 focus:outline-none focus-visible:ring-2"
            style={
              {
                "--tw-ring-color": "var(--phosphor-amber)",
              } as React.CSSProperties
            }
          >
            <span aria-hidden="true">~</span>
            <span>Return to 2D Atlas</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
