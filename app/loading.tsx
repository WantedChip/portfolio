/**
 * app/loading.tsx — Route Segment Loading Fallback
 *
 * Displays a restrained console telemetry state while route segments stream.
 */

export default function Loading() {
  return (
    <div
      className="min-h-dvh flex items-center justify-center bg-void px-6 py-16 text-text-primary"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-3 border border-amber/20 bg-navy/25 px-8 py-6 font-mono text-xs">
        <span className="tracking-widest uppercase text-amber">
          SYS_SYNC // ACQUIRING_COORDINATES
        </span>
        <span className="text-text-muted">
          Initializing sector telemetry...
        </span>
      </div>
    </div>
  );
}
