"use client";

/**
 * components/console/audio-toggle.tsx
 *
 * Audio ON | OFF switcher mounted exclusively inside the Nav console drawer.
 * Reads and writes `soundEnabled` from SiteModeContext.
 */

import { useSiteMode } from "./site-mode-context";
import { playCalibrationConfirm } from "@/lib/audio";

interface AudioToggleProps {
  tabIndex?: number;
}

export function AudioToggle({ tabIndex = 0 }: AudioToggleProps) {
  const { soundEnabled, setSoundEnabled } = useSiteMode();

  const handleEnable = () => {
    if (soundEnabled) return;
    setSoundEnabled(true);
    playCalibrationConfirm();
  };

  const handleDisable = () => {
    if (!soundEnabled) return;
    setSoundEnabled(false);
  };

  return (
    <div
      id="nav-audio-toggle"
      role="group"
      aria-label="Audio toggle"
      className="inline-flex h-8 items-center border border-text-muted/30 bg-void/60 font-mono text-[11px] tracking-widest uppercase"
    >
      <button
        type="button"
        tabIndex={tabIndex}
        onClick={handleEnable}
        aria-pressed={soundEnabled}
        aria-label="On — Enable audio"
        className={`h-full px-2.5 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset ${
          soundEnabled
            ? "bg-amber/15 text-amber"
            : "text-text-muted hover:text-text-primary"
        }`}
        style={
          {
            "--tw-ring-color": "var(--phosphor-amber)",
          } as React.CSSProperties
        }
      >
        On
      </button>
      <span aria-hidden="true" className="h-4 w-px bg-text-muted/25" />
      <button
        type="button"
        tabIndex={tabIndex}
        onClick={handleDisable}
        aria-pressed={!soundEnabled}
        aria-label="Off — Mute audio"
        className={`h-full px-2.5 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset ${
          !soundEnabled
            ? "bg-amber/15 text-amber"
            : "text-text-muted hover:text-text-primary"
        }`}
        style={
          {
            "--tw-ring-color": "var(--phosphor-amber)",
          } as React.CSSProperties
        }
      >
        Off
      </button>
    </div>
  );
}
