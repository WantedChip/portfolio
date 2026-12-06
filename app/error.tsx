"use client";

/**
 * app/error.tsx — Route Segment Error Boundary
 *
 * Catches unexpected runtime errors within route segments and offers
 * a recovery retry action alongside a safe link back to the root Star Atlas.
 */

import { useEffect } from "react";
import Link from "next/link";

interface ErrorBoundaryProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalSegmentError({ error, reset }: ErrorBoundaryProps) {
  useEffect(() => {
    console.error("[route-error]", error.message);
  }, [error]);

  return (
    <div className="min-h-dvh flex items-center justify-center bg-void px-6 pt-24 pb-16 text-text-primary">
      <section className="w-full max-w-lg border border-signal/35 bg-navy/35 p-8 font-mono text-xs">
        <div className="mb-3 flex items-center justify-between border-b border-signal/20 pb-2 uppercase tracking-widest">
          <span className="text-signal">ERR_SIGNAL // FAULT_DETECTED</span>
          {error.digest && (
            <span className="text-text-muted">REF: {error.digest}</span>
          )}
        </div>

        <h1 className="font-display text-2xl sm:text-3xl leading-tight text-text-primary">
          Telemetry Stream Interrupted
        </h1>

        <p className="mt-3 font-sans text-sm leading-relaxed text-text-muted">
          An unexpected anomaly interrupted rendering for this sector. You can
          re-initialize the segment or return to the root Star Atlas.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="border border-amber bg-amber/10 px-4 py-2 text-xs uppercase tracking-widest text-amber transition-colors hover:bg-amber/20 focus:outline-none focus-visible:ring-1"
            style={
              {
                "--tw-ring-color": "var(--phosphor-amber)",
              } as React.CSSProperties
            }
          >
            Re-Initialize Sector
          </button>

          <Link
            href="/"
            className="border border-text-muted/35 px-4 py-2 text-xs uppercase tracking-widest text-text-primary transition-colors hover:border-amber/40 hover:text-amber focus:outline-none focus-visible:ring-1"
            style={
              {
                "--tw-ring-color": "var(--phosphor-amber)",
              } as React.CSSProperties
            }
          >
            Return Home
          </Link>
        </div>
      </section>
    </div>
  );
}
