"use client";

/**
 * components/console/view-mode-toggle.tsx
 *
 * Compact 2D | 3D sector view switcher mounted in the Nav console drawer.
 * Clicking 2D routes to `/`; clicking 3D routes to `/cosmos`.
 * Uses only design tokens from app/globals.css and optional sound cue via useSound.
 */

import { usePathname, useRouter } from "next/navigation";
import { useSiteMode } from "./site-mode-context";
import { useSound } from "@/lib/audio";

interface ViewModeToggleProps {
  tabIndex?: number;
}

export function ViewModeToggle({ tabIndex = 0 }: ViewModeToggleProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { viewMode } = useSiteMode();
  const { play: playBlip } = useSound("/audio/blip.mp3");

  const is2D = viewMode === "2d" && !pathname.startsWith("/cosmos");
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
      id="nav-view-mode-toggle"
      role="group"
      aria-label="View mode"
      className="inline-flex h-8 items-center border border-text-muted/30 bg-void/60 font-mono text-[11px] tracking-widest uppercase"
    >
      <button
        type="button"
        tabIndex={tabIndex}
        onClick={handleSelect2D}
        aria-pressed={is2D}
        aria-label="2D — Switch to 2D Atlas view"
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
        aria-label="3D — Switch to 3D Deep Field view"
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
