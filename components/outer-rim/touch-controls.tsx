"use client";

/**
 * components/outer-rim/touch-controls.tsx
 *
 * Mobile overlay controller pads for Outer Rim. Renders on-screen touch buttons
 * for probe rotation (Left/Right), Thrust, and Repulsor Pulse.
 * Hidden on desktop viewports (md:hidden).
 */

import React from "react";

interface TouchControlsProps {
  onRotateLeft: (active: boolean) => void;
  onRotateRight: (active: boolean) => void;
  onThrust: (active: boolean) => void;
  onPulse: (active: boolean) => void;
}

export function TouchControls({
  onRotateLeft,
  onRotateRight,
  onThrust,
  onPulse,
}: TouchControlsProps) {
  const preventScroll = (e: React.TouchEvent) => {
    if (e.cancelable) e.preventDefault();
  };

  return (
    <div
      className="pointer-events-none absolute right-0 bottom-6 left-0 z-30 flex justify-between gap-4 px-6 md:hidden"
      aria-hidden="true"
    >
      {/* Rotation inputs — bottom left */}
      <div className="pointer-events-auto flex gap-2">
        <button
          type="button"
          onTouchStart={(e) => {
            preventScroll(e);
            onRotateLeft(true);
          }}
          onTouchEnd={() => onRotateLeft(false)}
          onTouchCancel={() => onRotateLeft(false)}
          onMouseDown={() => onRotateLeft(true)}
          onMouseUp={() => onRotateLeft(false)}
          onMouseLeave={() => onRotateLeft(false)}
          className="flex h-14 w-14 select-none items-center justify-center rounded border border-amber/40 bg-void/65 font-mono text-lg font-bold text-amber focus:outline-none"
        >
          ◀
        </button>
        <button
          type="button"
          onTouchStart={(e) => {
            preventScroll(e);
            onRotateRight(true);
          }}
          onTouchEnd={() => onRotateRight(false)}
          onTouchCancel={() => onRotateRight(false)}
          onMouseDown={() => onRotateRight(true)}
          onMouseUp={() => onRotateRight(false)}
          onMouseLeave={() => onRotateRight(false)}
          className="flex h-14 w-14 select-none items-center justify-center rounded border border-amber/40 bg-void/65 font-mono text-lg font-bold text-amber focus:outline-none"
        >
          ▶
        </button>
      </div>

      {/* Action inputs — bottom right */}
      <div className="pointer-events-auto flex gap-2">
        <button
          type="button"
          onTouchStart={(e) => {
            preventScroll(e);
            onThrust(true);
          }}
          onTouchEnd={() => onThrust(false)}
          onTouchCancel={() => onThrust(false)}
          onMouseDown={() => onThrust(true)}
          onMouseUp={() => onThrust(false)}
          onMouseLeave={() => onThrust(false)}
          className="flex h-14 w-14 select-none items-center justify-center rounded border border-amber/40 bg-void/65 font-mono text-[9px] font-bold tracking-wider text-amber focus:outline-none"
        >
          THRUST
        </button>
        <button
          type="button"
          onTouchStart={(e) => {
            preventScroll(e);
            onPulse(true);
          }}
          onTouchEnd={() => onPulse(false)}
          onTouchCancel={() => onPulse(false)}
          onMouseDown={() => onPulse(true)}
          onMouseUp={() => onPulse(false)}
          onMouseLeave={() => onPulse(false)}
          className="flex h-14 w-14 select-none items-center justify-center rounded border border-green/45 bg-void/65 font-mono text-[10px] font-bold tracking-wider text-green focus:outline-none"
        >
          PULSE
        </button>
      </div>
    </div>
  );
}
