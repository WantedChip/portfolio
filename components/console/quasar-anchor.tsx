"use client";

/**
 * components/console/quasar-anchor.tsx
 *
 * The one deliberately static element site-wide.
 * Fixed position — does not move or animate with scroll or orbit motion.
 * Acts as the site's "home base" / logo mark.
 *
 * Design intent (00-overview.md): engraved atlas-plate quality.
 * Rendered as text + a subtle SVG crosshair mark — no image dependency.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isGameRoute } from "@/lib/game-routes";
import { SITE_CONFIG } from "@/lib/site-config";

const CORNER_MARKS = [
  "top-0.5 left-0.5 border-t border-l",
  "top-0.5 right-0.5 border-t border-r",
  "bottom-0.5 left-0.5 border-b border-l",
  "bottom-0.5 right-0.5 border-b border-r",
] as const;

export function QuasarAnchor() {
  const pathname = usePathname();
  if (isGameRoute(pathname)) return null;

  return (
    <header className="fixed left-6 top-6 z-40">
      <Link
        href="/"
        aria-label={`${SITE_CONFIG.operatorHandle} — Home`}
        className="group relative flex items-center gap-2.5 border border-text-muted/25 bg-void/85 px-3 py-1.5 select-none transition-colors duration-150 hover:border-amber/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
        style={
          {
            "--tw-ring-color": "var(--phosphor-amber)",
            "--tw-ring-offset-color": "var(--void-black)",
          } as React.CSSProperties
        }
      >
        {CORNER_MARKS.map((pos) => (
          <span
            key={pos}
            aria-hidden="true"
            className={`pointer-events-none absolute h-1.5 w-1.5 border-amber/60 ${pos}`}
          />
        ))}

        {/* SVG orbital "S" monogram */}
        <svg
          width="22"
          height="22"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="shrink-0 transition-opacity duration-200 group-hover:opacity-85"
        >
          <circle
            cx="32"
            cy="32"
            r="26"
            stroke="var(--phosphor-amber)"
            strokeWidth="2"
            strokeDasharray="6 4"
            opacity="0.55"
          />
          <circle cx="50" cy="14" r="3" fill="var(--star-core)" />
          <path
            d="M41.5 20.5H26.5C21.8 20.5 19.5 23 19.5 26.5C19.5 29.8 22 31.6 26.8 32H37.2C42 32.4 44.5 34.4 44.5 38C44.5 41.4 41.8 43.5 37.2 43.5H20.5"
            stroke="var(--phosphor-amber)"
            strokeWidth="6.5"
            strokeLinecap="square"
            strokeLinejoin="round"
          />
        </svg>

        {/* Name / wordmark — tracked Inter caps (Phase 14 D4) */}
        <span
          className="plate-title text-xs transition-opacity duration-200 group-hover:opacity-80"
          style={{ color: "var(--text-primary)" }}
        >
          {SITE_CONFIG.operatorHandle}
        </span>
      </Link>
    </header>
  );
}
