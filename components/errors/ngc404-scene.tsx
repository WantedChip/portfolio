/**
 * components/errors/ngc404-scene.tsx
 *
 * Phase 12 + Task 3 — 404 Page: NGC-404 / Mirach's Ghost (Scene layer).
 *
 * Standing Scene/Fx pattern (Rule #9):
 *   - Complete, standalone, static Calm Mode experience.
 *   - ZERO motion, ZERO canvas, ZERO GSAP imports.
 *   - NEVER imports ngc404-fx.tsx or reads experienceMode.
 *   - Accepts optional refs & slingshot trigger so Ngc404Fx can animate and
 *     throw the visitor to the distant Outer Rim cosmos sector (/outer-rim).
 */

import type { ReactNode, RefObject } from "react";
import Link from "next/link";

export interface Ngc404SceneProps {
  rootRef?: RefObject<HTMLDivElement | null>;
  stageRef?: RefObject<HTMLDivElement | null>;
  glareRef?: RefObject<HTMLSpanElement | null>;
  titleRef?: RefObject<HTMLHeadingElement | null>;
  fxLayer?: ReactNode;
  onSlingshot?: () => void;
  slingshotting?: boolean;
}

export function Ngc404Scene({
  rootRef,
  stageRef,
  glareRef,
  titleRef,
  fxLayer,
  onSlingshot,
  slingshotting = false,
}: Ngc404SceneProps) {
  return (
    <div
      ref={rootRef}
      className="min-h-dvh flex flex-col items-center justify-center px-6 pt-24 pb-16 bg-void"
      style={{ color: "var(--text-primary)" }}
    >
      <div className="w-full max-w-xl flex flex-col items-center text-center">
        {/* Catalog Header */}
        <header className="mb-6 flex flex-col items-center">
          <span
            className="font-mono text-xs tracking-widest uppercase"
            style={{ color: "var(--phosphor-amber)", opacity: 0.7 }}
          >
            ERR_COORDINATE // 404
          </span>

          <h1
            ref={titleRef}
            className="font-display text-4xl md:text-5xl leading-tight mt-2"
            style={{ color: "var(--text-primary)" }}
          >
            NGC-404
          </h1>

          <p
            className="mt-1.5 font-mono text-xs tracking-[0.25em] uppercase"
            style={{ color: "var(--phosphor-amber)" }}
          >
            MIRACH&apos;S GHOST
          </p>
        </header>

        {/* Visual Stage: Static SVG star-atlas plate + optional Fx canvas overlay */}
        <div
          ref={stageRef}
          className="relative w-full max-w-[440px] aspect-[4/3] my-2 border border-amber/15 bg-navy/25 overflow-hidden"
        >
          {/* Static SVG — obscured galaxy behind Mirach's glare + distant Outer Rim slingshot vector */}
          <svg
            viewBox="0 0 400 300"
            className="block w-full h-full"
            role="img"
            aria-label="Star atlas diagram of Mirach's bright glare partially obscuring the faint NGC-404 galaxy behind it, with a gravitational slingshot vector plotted toward Outer Rim"
          >
            <defs>
              {/* Soft radial gradient for NGC-404 ("Mirach's Ghost") */}
              <radialGradient
                id="ngc404-ghost-grad"
                cx="50%"
                cy="50%"
                r="50%"
              >
                <stop
                  offset="0%"
                  stopColor="var(--text-primary)"
                  stopOpacity="0.28"
                />
                <stop
                  offset="38%"
                  stopColor="var(--text-muted)"
                  stopOpacity="0.16"
                />
                <stop
                  offset="75%"
                  stopColor="var(--phosphor-amber)"
                  stopOpacity="0.06"
                />
                <stop
                  offset="100%"
                  stopColor="var(--phosphor-amber)"
                  stopOpacity="0"
                />
              </radialGradient>

              {/* Brighter radial glare bloom for the star Mirach */}
              <radialGradient
                id="ngc404-mirach-glare"
                cx="50%"
                cy="50%"
                r="50%"
              >
                <stop
                  offset="0%"
                  stopColor="var(--text-primary)"
                  stopOpacity="0.95"
                />
                <stop
                  offset="18%"
                  stopColor="var(--phosphor-amber)"
                  stopOpacity="0.72"
                />
                <stop
                  offset="48%"
                  stopColor="var(--phosphor-amber)"
                  stopOpacity="0.2"
                />
                <stop
                  offset="100%"
                  stopColor="var(--phosphor-amber)"
                  stopOpacity="0"
                />
              </radialGradient>
            </defs>

            {/* Draftsman atlas reticle & coordinate guides */}
            <g opacity="0.18" stroke="var(--phosphor-amber)" fill="none">
              <line x1="20" y1="150" x2="380" y2="150" strokeWidth="0.5" strokeDasharray="2 5" />
              <line x1="200" y1="20" x2="200" y2="280" strokeWidth="0.5" strokeDasharray="2 5" />
              <circle cx="212" cy="156" r="108" strokeWidth="0.5" strokeDasharray="3 4" />
              <circle cx="212" cy="156" r="64" strokeWidth="0.5" strokeDasharray="1 4" />
            </g>

            {/* Static hyperbolic slingshot vector toward Outer Rim */}
            <path
              d="M 102 238 Q 218 194 238 148 T 356 46"
              fill="none"
              stroke="var(--phosphor-green)"
              strokeWidth="0.8"
              strokeDasharray="3 4"
              opacity="0.38"
            />
            <g transform="translate(356 46)">
              <circle
                cx="0"
                cy="0"
                r="6"
                fill="none"
                stroke="var(--phosphor-green)"
                strokeWidth="0.7"
                strokeDasharray="2 2"
                opacity="0.65"
              />
              <circle cx="0" cy="0" r="1.8" fill="var(--phosphor-green)" opacity="0.85" />
            </g>

            {/* NGC-404 ("Mirach's Ghost") — soft diffuse galaxy partially behind glare */}
            <g transform="translate(172 132)">
              {/* Outer diffuse lenticular glow */}
              <ellipse
                cx="0"
                cy="0"
                rx="46"
                ry="38"
                transform="rotate(-22)"
                fill="url(#ngc404-ghost-grad)"
              />
              {/* Faint catalog outline ring */}
              <ellipse
                cx="0"
                cy="0"
                rx="22"
                ry="18"
                transform="rotate(-22)"
                fill="none"
                stroke="var(--text-muted)"
                strokeWidth="0.6"
                strokeDasharray="2 3"
                opacity="0.35"
              />
              {/* Soft inner galactic core */}
              <circle
                cx="0"
                cy="0"
                r="6"
                fill="var(--text-primary)"
                opacity="0.2"
              />
            </g>

            {/* Mirach (Beta Andromedae) — bright foreground star glare overlapping NGC-404 */}
            <g transform="translate(212 156)">
              {/* Wide glare halo */}
              <circle cx="0" cy="0" r="82" fill="url(#ngc404-mirach-glare)" />

              {/* Subtle 4-point diffraction spikes */}
              <line
                x1="-52"
                y1="0"
                x2="52"
                y2="0"
                stroke="var(--phosphor-amber)"
                strokeWidth="0.7"
                opacity="0.32"
              />
              <line
                x1="0"
                y1="-52"
                x2="0"
                y2="52"
                stroke="var(--phosphor-amber)"
                strokeWidth="0.7"
                opacity="0.32"
              />

              {/* Bright circular glare core */}
              <circle
                cx="0"
                cy="0"
                r="9"
                fill="var(--phosphor-amber)"
                opacity="0.9"
              />
              <circle
                cx="0"
                cy="0"
                r="4.2"
                fill="var(--text-primary)"
                opacity="0.98"
              />
            </g>

            {/* Atlas telemetry labels */}
            <g
              fontFamily="var(--font-mono), monospace"
              fontSize="8"
              fill="var(--text-muted)"
              opacity="0.65"
            >
              <text x="118" y="96" textAnchor="end">
                NGC-404
              </text>
              <line
                x1="122"
                y1="94"
                x2="150"
                y2="114"
                stroke="var(--text-muted)"
                strokeWidth="0.5"
                opacity="0.45"
              />
              <text x="274" y="210" fill="var(--phosphor-amber)">
                MIRACH
              </text>
              <line
                x1="270"
                y1="206"
                x2="230"
                y2="172"
                stroke="var(--phosphor-amber)"
                strokeWidth="0.5"
                opacity="0.5"
              />
              <text x="344" y="42" textAnchor="end" fill="var(--phosphor-green)" opacity="0.85">
                OUTER_RIM
              </text>
            </g>
          </svg>

          {/* Glare anchor marker (aligned to 212/400 = 53%, 156/300 = 52%) for Fx */}
          <span
            ref={glareRef}
            aria-hidden="true"
            className="pointer-events-none absolute h-1 w-1 -translate-x-1/2 -translate-y-1/2"
            style={{ left: "53%", top: "52%" }}
          />

          {/* Full Experience Fx enhancement slot (null in Calm Mode) */}
          {fxLayer}
        </div>

        {/* Plain, in-voice copy */}
        <p
          className="mt-6 max-w-md font-sans text-sm md:text-base leading-relaxed"
          style={{ color: "var(--text-muted)" }}
        >
          NGC-404 — the coordinate you&apos;re looking for exists, it&apos;s just
          lost in the glare.
        </p>

        {/* Actions: Return Home + Gravitational Slingshot to Outer Rim */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/"
            className="group inline-flex items-center gap-4 border border-amber/20 px-5 py-3 transition-colors duration-150 hover:bg-amber/[0.04] focus:outline-none focus-visible:ring-1"
            style={
              {
                "--tw-ring-color": "var(--phosphor-amber)",
              } as React.CSSProperties
            }
          >
            <span
              className="font-mono text-xs"
              style={{ color: "var(--phosphor-amber)" }}
            >
              ~
            </span>
            <span
              className="font-sans text-sm tracking-wide"
              style={{ color: "var(--text-primary)" }}
            >
              Return Home
            </span>
            <span
              className="h-1 w-1 rounded-full opacity-75 transition-opacity group-hover:opacity-100"
              style={{ backgroundColor: "var(--phosphor-amber)" }}
              aria-hidden="true"
            />
          </Link>

          {onSlingshot ? (
            <button
              type="button"
              onClick={onSlingshot}
              disabled={slingshotting}
              className="group inline-flex items-center gap-4 border border-green/30 px-5 py-3 transition-colors duration-150 hover:bg-green/[0.06] disabled:opacity-60 focus:outline-none focus-visible:ring-1"
              style={
                {
                  "--tw-ring-color": "var(--phosphor-green)",
                } as React.CSSProperties
              }
            >
              <span
                className="font-mono text-xs"
                style={{ color: "var(--phosphor-green)" }}
              >
                ↗
              </span>
              <span
                className="font-sans text-sm tracking-wide"
                style={{ color: "var(--text-primary)" }}
              >
                {slingshotting ? "Ejecting..." : "Slingshot to Outer Rim"}
              </span>
              <span
                className="h-1 w-1 rounded-full opacity-75 transition-opacity group-hover:opacity-100"
                style={{ backgroundColor: "var(--phosphor-green)" }}
                aria-hidden="true"
              />
            </button>
          ) : (
            <Link
              href="/outer-rim"
              className="group inline-flex items-center gap-4 border border-green/30 px-5 py-3 transition-colors duration-150 hover:bg-green/[0.06] focus:outline-none focus-visible:ring-1"
              style={
                {
                  "--tw-ring-color": "var(--phosphor-green)",
                } as React.CSSProperties
              }
            >
              <span
                className="font-mono text-xs"
                style={{ color: "var(--phosphor-green)" }}
              >
                ↗
              </span>
              <span
                className="font-sans text-sm tracking-wide"
                style={{ color: "var(--text-primary)" }}
              >
                Jump to Outer Rim
              </span>
              <span
                className="h-1 w-1 rounded-full opacity-75 transition-opacity group-hover:opacity-100"
                style={{ backgroundColor: "var(--phosphor-green)" }}
                aria-hidden="true"
              />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
