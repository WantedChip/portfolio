"use client";

/**
 * components/console/view-mode-toggle.tsx
 *
 * Compact 2D | 3D sector view switcher.
 * - Mounted in the bottom-right corner controls beside AudioToggle (hidden on
 *   full-viewport game routes) and inside the Nav console drawer.
 * - Clicking 2D routes to `/` (when in 3D); clicking 3D routes to `/cosmos` (when in 2D).
 * - Uses only design tokens from app/globals.css and optional sound cue via useSound.
 */

import { usePathname, useRouter } from "next/navigation";
import { useSiteMode } from "./site-mode-context";
import { useSound } from "@/lib/audio";
import { isGameRoute } from "@/lib/game-routes";

interface ViewModeToggleProps {
  variant?: "corner" | "nav";
  tabIndex?: number;
}

export function ViewModeToggle({
  variant = "corner",
  tabIndex = 0,
}: ViewModeToggleProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { viewMode } = useSiteMode();
  const { play: playBlip } = useSound("/audio/blip.mp3");

  // Keep full-viewport simulation/game HUDs uncluttered
  if (variant === "corner" && isGameRoute(pathname)) {
    return null;
  }

  const is2D = viewMode === "2d";
  const is3D = viewMode === "3d";

  const handleSelect2D = () => {
    if (is2D) return;
    playBlip();
    router.push("/");
  };

  const handleSelect3D = () => {
    if (is3D) return;
    playBlip();
    router.push("/cosmos");
  };

  return (
    <div
      id={variant === "corner" ? "view-mode-toggle" : "nav-view-mode-toggle"}
      role="group"
      aria-label="View mode"
      className={
        variant === "corner"
          ? "inline-flex h-10 items-center border border-text-muted/30 bg-navy font-mono text-[11px] tracking-widest uppercase"
          : "inline-flex h-8 items-center border border-text-muted/30 bg-void/60 font-mono text-[11px] tracking-widest uppercase"
      }
    >
      <button
        type="button"
        tabIndex={tabIndex}
        onClick={handleSelect2D}
        aria-pressed={is2D}
        aria-label="Switch to 2D Atlas view"
        title="2D Atlas view"
        className={`h-full px-2.5 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset ${
          is2D
            ? "bg-amber/15 text-amber"
            : "text-text-muted hover:text-text-primary"
        }`}
        style={
          {
            "--tw-ring-color": "var(--phosphor-amber)",
          } as React.CSSProperties
        }
      >
        2D
      </button>
      <span
        aria-hidden="true"
        className="h-4 w-px bg-text-muted/25"
      />
      <button
        type="button"
        tabIndex={tabIndex}
        onClick={handleSelect3D}
        aria-pressed={is3D}
        aria-label="Switch to 3D Deep Field view"
        title="3D Deep Field view"
        className={`h-full px-2.5 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset ${
          is3D
            ? "bg-amber/15 text-amber"
            : "text-text-muted hover:text-text-primary"
        }`}
        style={
          {
            "--tw-ring-color": "var(--phosphor-amber)",
          } as React.CSSProperties
        }
      >
        3D
      </button>
    </div>
  );
}
