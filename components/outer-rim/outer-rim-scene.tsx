"use client";

/**
 * components/outer-rim/outer-rim-scene.tsx
 *
 * Outer Rim: Gravitational Drift & Signal Intercept (Calm Mode Scene layer).
 *
 * Standing Scene/Fx pattern (Rule #9):
 *   - Pure static Calm Mode / briefing experience.
 *   - ZERO motion, ZERO <canvas>, ZERO GSAP imports.
 *   - NEVER reads reducedMotion or imports outer-rim-fx.tsx.
 *   - Uses CSS custom properties / Tailwind theme tokens only (zero hardcoded hex).
 */

import Link from "next/link";
import { NebulaWash } from "@/components/console/nebula-wash";
import { Plate, ScaleDivider } from "@/components/plate/plate";

export interface OuterRimSceneProps {
  onLaunchSimulation?: () => void;
}

export function OuterRimScene({ onLaunchSimulation }: OuterRimSceneProps) {
  return (
    <>
      <NebulaWash alwaysRender />
      <div
        className="flex min-h-dvh flex-col items-center justify-center px-4 py-12 sm:px-6"
        style={{ color: "var(--text-primary)" }}
      >
        <div className="w-full max-w-2xl">
          <Plate
            title="GRAVITATIONAL DRIFT"
            plateNumber="PLATE OR-01"
            code="OUTER_RIM"
            showDefaultScaleBar
            footerTitle="INTERCEPT"
            footerMeta={
              <>
                <span>SECTOR // OUTER_RIM</span>
                <span>GRAVITY SLINGSHOT &amp; PULSAR INTERCEPT</span>
              </>
            }
            contentClassName="p-4 sm:p-6 flex flex-col items-center"
          >
            <p
              className="mb-4 plate-label text-center"
              style={{ color: "var(--phosphor-amber)" }}
            >
              SECTOR // OUTER_RIM — GRAVITY SLINGSHOT &amp; PULSAR SIGNAL INTERCEPT
            </p>

            {/* Static Tactical Schematic Plate */}
            <div className="w-full border border-amber/20 bg-navy/30 p-3">
          <svg
            viewBox="0 0 520 260"
            className="block h-auto w-full"
            role="img"
            aria-label="Static tactical schematic showing a gravity well, curved slingshot probe trajectory, pulsar beacon target, and roaming void mine"
          >
            <defs>
              <radialGradient id="outer-rim-well-glow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="var(--signal-red)" stopOpacity="0.45" />
                <stop offset="35%" stopColor="var(--phosphor-amber)" stopOpacity="0.18" />
                <stop offset="100%" stopColor="var(--phosphor-amber)" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Draftsman coordinate grid */}
            <g stroke="var(--phosphor-amber)" strokeWidth="0.5" opacity="0.12">
              <line x1="0" y1="65" x2="520" y2="65" />
              <line x1="0" y1="130" x2="520" y2="130" />
              <line x1="0" y1="195" x2="520" y2="195" />
              <line x1="130" y1="0" x2="130" y2="260" />
              <line x1="260" y1="0" x2="260" y2="260" />
              <line x1="390" y1="0" x2="390" y2="260" />
            </g>

            {/* Gravity Well / Singularity */}
            <g transform="translate(245 136)">
              <circle cx="0" cy="0" r="96" fill="url(#outer-rim-well-glow)" />
              <circle
                cx="0"
                cy="0"
                r="94"
                fill="none"
                stroke="var(--phosphor-amber)"
                strokeWidth="0.9"
                strokeDasharray="4 6"
                opacity="0.45"
              />
              <circle
                cx="0"
                cy="0"
                r="62"
                fill="none"
                stroke="var(--phosphor-amber)"
                strokeWidth="0.8"
                strokeDasharray="3 4"
                opacity="0.6"
              />
              <circle
                cx="0"
                cy="0"
                r="24"
                fill="none"
                stroke="var(--signal-red)"
                strokeWidth="1.2"
                strokeDasharray="3 3"
                opacity="0.9"
              />
              <circle cx="0" cy="0" r="8" fill="var(--signal-red)" opacity="0.85" />
              <circle cx="0" cy="0" r="3" fill="var(--phosphor-amber)" />
            </g>

            {/* Slingshot Trajectory Arc */}
            <path
              d="M 68 206 Q 190 210 245 186 T 418 78"
              fill="none"
              stroke="var(--phosphor-amber)"
              strokeWidth="1.4"
              strokeDasharray="5 5"
              opacity="0.8"
            />

            {/* Reconnaissance Probe Silhouette along trajectory */}
            <g transform="translate(152 197) rotate(-14)">
              <circle
                cx="0"
                cy="0"
                r="18"
                fill="none"
                stroke="var(--phosphor-amber)"
                strokeWidth="0.7"
                strokeDasharray="2 3"
                opacity="0.5"
              />
              <polygon
                points="14,0 -9,-7 -5,0 -9,7"
                fill="none"
                stroke="var(--phosphor-amber)"
                strokeWidth="1.5"
              />
              <line
                x1="14"
                y1="0"
                x2="20"
                y2="0"
                stroke="var(--phosphor-amber)"
                strokeWidth="1.2"
              />
            </g>

            {/* Pulsar Beacon Target */}
            <g transform="translate(418 78)">
              <circle
                cx="0"
                cy="0"
                r="22"
                fill="none"
                stroke="var(--phosphor-green)"
                strokeWidth="0.8"
                strokeDasharray="3 3"
                opacity="0.55"
              />
              <polygon
                points="0,-12 12,0 0,12 -12,0"
                fill="none"
                stroke="var(--phosphor-green)"
                strokeWidth="1.5"
              />
              <polygon
                points="0,-5 5,0 0,5 -5,0"
                fill="var(--phosphor-green)"
                opacity="0.8"
              />
            </g>

            {/* Roaming Void Mine Hazard */}
            <g transform="translate(108 68)">
              <polygon
                points="0,-12 4,-4 12,0 4,4 0,12 -4,4 -12,0 -4,-4"
                fill="none"
                stroke="var(--signal-red)"
                strokeWidth="1.3"
              />
              <circle cx="0" cy="0" r="2.5" fill="var(--signal-red)" />
            </g>

            {/* Telemetry Labels */}
            <g
              fontFamily="var(--font-mono), monospace"
              fontSize="8.5"
              letterSpacing="0.08em"
            >
              <text x="245" y="246" textAnchor="middle" fill="var(--phosphor-amber)" opacity="0.85">
                SINGULARITY // INVERSE-DISTANCE PULL
              </text>
              <text x="152" y="232" textAnchor="middle" fill="var(--text-primary)" opacity="0.85">
                PROBE_VECTOR
              </text>
              <text x="418" y="44" textAnchor="middle" fill="var(--phosphor-green)">
                PULSAR_BEACON (+COMBO)
              </text>
              <text x="108" y="46" textAnchor="middle" fill="var(--signal-red)">
                VOID_MINE
              </text>
            </g>
          </svg>
        </div>

            {/* Controls & Briefing Grid */}
            <ScaleDivider className="my-5" />
            <div className="grid w-full grid-cols-1 gap-3 border border-amber/15 bg-navy/20 p-4 font-mono text-[11px] sm:grid-cols-2">
              <div className="space-y-1.5">
                <div
                  className="plate-label"
                  style={{ color: "var(--phosphor-amber)" }}
                >
                  [FLIGHT_CONTROLS]
                </div>
                <p style={{ color: "var(--text-muted)" }}>
                  <span style={{ color: "var(--text-primary)" }}>A / D</span> or{" "}
                  <span style={{ color: "var(--text-primary)" }}>◀ / ▶</span> — ROTATE PROBE
                </p>
                <p style={{ color: "var(--text-muted)" }}>
                  <span style={{ color: "var(--text-primary)" }}>W / ▲</span> — MAIN THRUSTER
                </p>
                <p style={{ color: "var(--text-muted)" }}>
                  <span style={{ color: "var(--text-primary)" }}>SPACE</span> — REPULSOR PULSE
                </p>
                <p style={{ color: "var(--text-muted)" }}>
                  <span style={{ color: "var(--text-primary)" }}>ESC / P</span> — PAUSE SIMULATION
                </p>
              </div>
              <div className="space-y-1.5">
                <div
                  className="plate-label"
                  style={{ color: "var(--phosphor-green)" }}
                >
                  [MISSION_PARAMETERS]
                </div>
                <p className="leading-relaxed" style={{ color: "var(--text-muted)" }}>
                  SLINGSHOT FAST PAST GRAVITY WELLS TO INTERCEPT PULSAR BEACONS AND
                  STACK MULTIPLIERS.
                </p>
                <p className="leading-relaxed" style={{ color: "var(--text-muted)" }}>
                  TRIGGER REPULSOR PULSE TO DEFLECT ROAMING VOID MINES AND BREAK
                  EVENT HORIZON LOCK.
                </p>
              </div>
            </div>

            {/* Action Controls */}
            <div className="mt-6 flex w-full flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={onLaunchSimulation}
                className="flex-1 border border-amber bg-amber/10 px-5 py-3 text-center font-mono text-xs uppercase tracking-[0.2em] text-amber transition-colors hover:bg-amber/20 focus:outline-none focus-visible:ring-1"
              >
                LAUNCH SIMULATION
              </button>
              <Link
                href="/"
                className="flex-1 border border-text-muted/30 px-5 py-3 text-center font-mono text-xs uppercase tracking-[0.2em] text-text-muted transition-colors hover:border-amber/40 hover:text-text-primary focus:outline-none focus-visible:ring-1"
              >
                RETURN HOME
              </Link>
            </div>
          </Plate>
        </div>
      </div>
    </>
  );
}
