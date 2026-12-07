"use client";

/**
 * components/console/audio-toggle.tsx
 *
 * Persistent, always-visible audio mute/unmute control.
 * Mounted in the bottom-right corner controls container alongside ViewModeToggle.
 *
 * Reads and writes `soundEnabled` from SiteModeContext.
 */

import { useSiteMode } from "./site-mode-context";

export function AudioToggle() {
  const { soundEnabled, setSoundEnabled } = useSiteMode();

  const label = soundEnabled ? "Mute audio" : "Unmute audio";

  return (
    <button
      id="audio-toggle"
      type="button"
      onClick={() => setSoundEnabled(!soundEnabled)}
      aria-label={label}
      aria-pressed={soundEnabled}
      title={label}
      className="flex h-10 w-10 items-center justify-center border bg-navy transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 hover:border-amber"
      style={
        {
          borderColor: soundEnabled
            ? "color-mix(in srgb, var(--phosphor-amber) 45%, transparent)"
            : "color-mix(in srgb, var(--text-muted) 30%, transparent)",
          "--tw-ring-color": "var(--phosphor-amber)",
          "--tw-ring-offset-color": "var(--void-black)",
        } as React.CSSProperties
      }
    >
      {soundEnabled ? (
        /* Sound ON icon */
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M2 5.5H4.5L8 2V14L4.5 10.5H2V5.5Z"
            stroke="var(--phosphor-amber)"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path
            d="M10.5 5.5C11.5 6.2 12 7 12 8C12 9 11.5 9.8 10.5 10.5"
            stroke="var(--phosphor-amber)"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <path
            d="M12.5 3.5C14 4.8 14.8 6.3 14.8 8C14.8 9.7 14 11.2 12.5 12.5"
            stroke="var(--phosphor-amber)"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.5"
          />
        </svg>
      ) : (
        /* Sound OFF icon */
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M2 5.5H4.5L8 2V14L4.5 10.5H2V5.5Z"
            stroke="var(--text-muted)"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* X strike */}
          <line
            x1="10.5"
            y1="5.5"
            x2="14.5"
            y2="10.5"
            stroke="var(--text-muted)"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <line
            x1="14.5"
            y1="5.5"
            x2="10.5"
            y2="10.5"
            stroke="var(--text-muted)"
            strokeWidth="1"
            strokeLinecap="round"
          />
        </svg>
      )}
    </button>
  );
}
