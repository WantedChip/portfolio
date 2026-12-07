"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  NEBULA_PRODUCTION_DEFAULTS,
  renderMilkyWayBackdrop,
} from "@/lib/nebula/paint";

interface NebulaPreset {
  id: string;
  label: string;
  seed: number;
  intensity: number;
  dustDepth: number;
  starDensity: number;
  filmLift: number;
}

const DEV_PRESETS: readonly NebulaPreset[] = [
  {
    id: "prod-home",
    label: "Prod Home (0.62)",
    seed: NEBULA_PRODUCTION_DEFAULTS.seed,
    intensity: NEBULA_PRODUCTION_DEFAULTS.homeIntensity,
    dustDepth: NEBULA_PRODUCTION_DEFAULTS.dustDepth,
    starDensity: NEBULA_PRODUCTION_DEFAULTS.starDensity,
    filmLift: NEBULA_PRODUCTION_DEFAULTS.filmLift,
  },
  {
    id: "prod-content",
    label: "Prod Content (0.40)",
    seed: NEBULA_PRODUCTION_DEFAULTS.seed,
    intensity: NEBULA_PRODUCTION_DEFAULTS.contentIntensity,
    dustDepth: NEBULA_PRODUCTION_DEFAULTS.dustDepth,
    starDensity: NEBULA_PRODUCTION_DEFAULTS.starDensity,
    filmLift: NEBULA_PRODUCTION_DEFAULTS.filmLift,
  },
  {
    id: "dreamy",
    label: "Dreamy (Dev Only)",
    seed: NEBULA_PRODUCTION_DEFAULTS.seed,
    intensity: 1.0,
    dustDepth: 0.82,
    starDensity: 1.0,
    filmLift: 0,
  },
  {
    id: "vintage",
    label: "Vintage Matte (Dev Only)",
    seed: NEBULA_PRODUCTION_DEFAULTS.seed,
    intensity: 0.9,
    dustDepth: 0.82,
    starDensity: 1.0,
    filmLift: 0.09,
  },
];

export function NebulaWorkbench() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [seed, setSeed] = useState<number>(NEBULA_PRODUCTION_DEFAULTS.seed);
  const [intensity, setIntensity] = useState<number>(
    NEBULA_PRODUCTION_DEFAULTS.homeIntensity,
  );
  const [dustDepth, setDustDepth] = useState<number>(
    NEBULA_PRODUCTION_DEFAULTS.dustDepth,
  );
  const [starDensity, setStarDensity] = useState<number>(
    NEBULA_PRODUCTION_DEFAULTS.starDensity,
  );
  const [filmLift, setFilmLift] = useState<number>(
    NEBULA_PRODUCTION_DEFAULTS.filmLift,
  );
  const [dprCap, setDprCap] = useState<number>(
    NEBULA_PRODUCTION_DEFAULTS.dprCap,
  );
  const [paintMs, setPaintMs] = useState<number | null>(null);
  const [panelCollapsed, setPanelCollapsed] = useState(false);

  const repaint = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const elapsed = renderMilkyWayBackdrop(canvas, {
      seed,
      intensity,
      dustDepth,
      starDensity,
      filmLift,
      dprCap,
      width: window.innerWidth,
      height: window.innerHeight,
    });
    setPaintMs(elapsed);
  }, [dprCap, dustDepth, filmLift, intensity, seed, starDensity]);

  useEffect(() => {
    repaint();
    let timer: number | null = null;
    const onResize = () => {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(repaint, 120);
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("resize", onResize);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [repaint]);

  const applyPreset = (preset: NebulaPreset) => {
    setSeed(preset.seed);
    setIntensity(preset.intensity);
    setDustDepth(preset.dustDepth);
    setStarDensity(preset.starDensity);
    setFilmLift(preset.filmLift);
  };

  return (
    <div className="relative min-h-dvh w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        aria-label="Milky Way v2 procedural preview canvas"
        className="fixed inset-0 h-full w-full block"
      />

      {/* Sample Plate scrim preview for checking muted text contrast over live settings */}
      <div className="relative z-10 flex min-h-dvh items-end justify-start p-6 pt-24 pb-20 pointer-events-none">
        <div className="pointer-events-auto max-w-sm border border-text-muted/25 bg-navy/85 p-4">
          <p className="plate-label text-amber">SCRIM TEST // BG-NAVY/85</p>
          <p className="mt-1.5 font-sans text-sm text-text-primary">
            Primary Plate body copy over active Milky Way preset.
          </p>
          <p className="mt-1 font-mono text-xs text-text-muted">
            Muted telemetry label (--text-muted on 85% --deep-navy scrim).
          </p>
        </div>
      </div>

      {/* Dev-only floating control panel */}
      <aside
        aria-label="Nebula v2 workbench controls"
        className="fixed right-6 top-20 z-30 w-80 max-w-[calc(100vw-3rem)] border border-text-muted/30 bg-navy/90 p-4 font-mono text-xs text-text-primary shadow-lg backdrop-blur-sm"
      >
        <div className="flex items-center justify-between gap-2 border-b border-text-muted/20 pb-2.5">
          <div>
            <span className="plate-label text-amber">DEV // NEBULA V2</span>
            <p className="text-[11px] text-text-muted mt-0.5">
              {paintMs !== null ? `PAINT: ${paintMs} MS` : "RENDERING..."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPanelCollapsed((v) => !v)}
            className="border border-text-muted/30 px-2 py-1 text-[11px] text-text-primary hover:border-amber/70"
          >
            {panelCollapsed ? "OPEN" : "HIDE"}
          </button>
        </div>

        {!panelCollapsed && (
          <div className="mt-3 space-y-3">
            {/* Presets */}
            <div>
              <span className="plate-label text-text-muted block mb-1.5">
                PRESETS
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {DEV_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="border border-text-muted/25 bg-void/60 px-2 py-1.5 text-left text-[11px] text-text-primary hover:border-amber/70 hover:text-amber transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sliders */}
            <label className="block space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-text-muted">INTENSITY</span>
                <span className="text-amber">{intensity.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={1.25}
                step={0.02}
                value={intensity}
                onChange={(e) => setIntensity(Number(e.target.value))}
                className="w-full accent-amber"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-text-muted">DUST DEPTH</span>
                <span className="text-amber">{dustDepth.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={dustDepth}
                onChange={(e) => setDustDepth(Number(e.target.value))}
                className="w-full accent-amber"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-text-muted">STAR DENSITY</span>
                <span className="text-amber">{starDensity.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={1.5}
                step={0.05}
                value={starDensity}
                onChange={(e) => setStarDensity(Number(e.target.value))}
                className="w-full accent-amber"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-text-muted">FILM LIFT</span>
                <span className="text-amber">{filmLift.toFixed(3)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={0.14}
                step={0.005}
                value={filmLift}
                onChange={(e) => setFilmLift(Number(e.target.value))}
                className="w-full accent-amber"
              />
            </label>

            <div className="flex items-center justify-between gap-2 pt-1">
              <label className="flex items-center gap-2 text-[11px]">
                <span className="text-text-muted">SEED</span>
                <input
                  type="number"
                  value={seed}
                  onChange={(e) =>
                    setSeed(Number.parseInt(e.target.value || "0", 10) || 0)
                  }
                  className="w-24 border border-text-muted/30 bg-void/80 px-2 py-1 text-text-primary"
                />
              </label>

              <label className="flex items-center gap-1.5 text-[11px]">
                <span className="text-text-muted">DPR</span>
                <select
                  value={dprCap}
                  onChange={(e) => setDprCap(Number(e.target.value))}
                  className="border border-text-muted/30 bg-void/80 px-1.5 py-1 text-text-primary"
                >
                  <option value={1}>1x</option>
                  <option value={1.5}>1.5x</option>
                  <option value={2}>2x</option>
                </select>
              </label>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
