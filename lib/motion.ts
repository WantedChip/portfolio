"use client";

/**
 * lib/motion.ts
 *
 * Central GSAP registration point for the entire site.
 *
 * Rules:
 *   - Call registerGsap() exactly once — in the GsapProvider client wrapper
 *     that lives in app/layout.tsx. No other file should call it.
 *   - Every animation in the app that needs to respect Calm Mode goes through
 *     safeTo() instead of calling gsap.to() directly.
 *   - Only import specific plugins per file where tree-shaking matters.
 *     This file handles registration; import individual exports as needed.
 *
 * Guard against double-registration under Next.js Strict Mode / HMR:
 *   The `registered` flag ensures registerPlugin is called at most once
 *   per browser session, even if this module is evaluated multiple times.
 */

import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import { Flip } from "gsap/Flip";

let registered = false;

export function registerGsap() {
  if (registered) return;
  gsap.registerPlugin(
    useGSAP,
    ScrollTrigger,
    MotionPathPlugin,
    DrawSVGPlugin,
    MorphSVGPlugin,
    Flip,
  );
  registered = true;
}

/**
 * Calm-Mode-aware wrapper for gsap.to().
 *
 * In Calm Mode, applies vars immediately via gsap.set() (duration: 0).
 * In Full Experience, runs a normal tween.
 *
 * Use this instead of gsap.to() for any animation that moves, fades, or
 * otherwise visually changes an element the user can see.
 */
export function safeTo(
  experienceMode: "full" | "calm",
  target: gsap.TweenTarget,
  vars: gsap.TweenVars,
): gsap.core.Tween {
  if (experienceMode === "calm") {
    return gsap.set(target, { ...vars, duration: 0 }) as gsap.core.Tween;
  }
  return gsap.to(target, vars);
}

// Re-export everything needed by components so they import from one place
export { useGSAP, gsap, ScrollTrigger, MotionPathPlugin, DrawSVGPlugin, MorphSVGPlugin, Flip };
