"use client";

/**
 * components/console/calibration-modal.tsx
 *
 * First-visit experience selector shown once per browser session (not on OS
 * reduced-motion, game routes, or dev harness routes).
 *
 * - Full Experience: ambient motion, deep-field FX, and audio ON (synchronously
 *   resumes Web Audio + chimes on click).
 * - 2D / Reduced Experience: static 2D star atlas, reduced motion, and silent.
 */

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSiteMode, type ExperienceMode } from "./site-mode-context";
import { playCalibrationConfirm } from "@/lib/audio";
import { useGSAP, gsap } from "@/lib/motion";
import { isGameRoute } from "@/lib/game-routes";

export function CalibrationModal() {
  const { calibrated, calibrate, reducedMotion } = useSiteMode();
  const pathname = usePathname();
  const router = useRouter();
  const fullBtnRef = useRef<HTMLButtonElement>(null);
  const calmBtnRef = useRef<HTMLButtonElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const isSuppressedRoute =
    isGameRoute(pathname) || pathname.startsWith("/dev");
  const isOpen = !calibrated && !isSuppressedRoute;

  useGSAP(
    () => {
      if (!isOpen || !backdropRef.current || !panelRef.current) return;

      if (reducedMotion) {
        gsap.set(backdropRef.current, { opacity: 1 });
        gsap.set(panelRef.current, { opacity: 1, scale: 1 });
        return;
      }

      gsap.set(backdropRef.current, { opacity: 0 });
      gsap.set(panelRef.current, { opacity: 0, scale: 0.96 });

      const tl = gsap.timeline();
      tl.to(backdropRef.current, {
        opacity: 1,
        duration: 0.28,
        ease: "power2.out",
      }).to(
        panelRef.current,
        { opacity: 1, scale: 1, duration: 0.32, ease: "power2.out" },
        "-=0.14",
      );
    },
    { dependencies: [isOpen, reducedMotion] },
  );

  useEffect(() => {
    if (!isOpen) return;
    const id = setTimeout(() => fullBtnRef.current?.focus(), 60);
    return () => clearTimeout(id);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        const focusable = [fullBtnRef.current, calmBtnRef.current].filter(
          Boolean,
        ) as HTMLButtonElement[];
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        calmBtnRef.current?.focus();
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        fullBtnRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleChoice = (mode: ExperienceMode) => {
    const sound = mode === "full";
    calibrate(mode, sound);

    if (sound) {
      playCalibrationConfirm();
    } else if (pathname.startsWith("/cosmos")) {
      router.push("/");
    }
  };

  if (!isOpen) return null;

  return (
    <div
      ref={backdropRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-void/90 backdrop-blur-xs"
      aria-hidden="false"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="calibration-title"
        aria-describedby="calibration-desc"
        className="relative mx-4 w-full max-w-lg border border-amber/30 bg-navy p-8 sm:p-10"
      >
        <div className="mb-3 flex items-center gap-3">
          <span aria-hidden="true" className="font-mono text-xs text-amber">
            [INIT]
          </span>
          <span className="plate-label text-text-muted">
            Observatory Calibration
          </span>
        </div>

        <h2
          id="calibration-title"
          className="mb-3 plate-title text-lg sm:text-xl text-text-primary"
        >
          Select Experience Mode
        </h2>

        <p
          id="calibration-desc"
          className="mb-8 font-sans text-sm leading-relaxed text-text-muted"
        >
          Choose Full Experience for ambient motion, deep-field FX, and live
          audio, or 2D / Reduced Experience for a calm static atlas. You can
          switch 2D/3D and audio anytime in the navigation menu.
        </p>

        <div className="flex flex-col gap-4 sm:flex-row">
          <button
            ref={fullBtnRef}
            id="calibration-full"
            type="button"
            onClick={() => handleChoice("full")}
            className="group flex-1 border border-amber/40 bg-void/40 px-5 py-4 text-left transition-colors duration-150 hover:border-amber hover:bg-amber/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            style={
              {
                "--tw-ring-color": "var(--phosphor-amber)",
                "--tw-ring-offset-color": "var(--deep-navy)",
              } as React.CSSProperties
            }
          >
            <div className="mb-1 font-mono text-[11px] tracking-widest uppercase text-amber">
              [3D · AUDIO ON]
            </div>
            <div className="mb-1.5 font-mono text-xs tracking-widest uppercase text-text-primary">
              Full Experience
            </div>
            <div className="font-sans text-sm text-text-muted">
              Ambient motion, deep-field FX &amp; active sound
            </div>
          </button>

          <button
            ref={calmBtnRef}
            id="calibration-calm"
            type="button"
            onClick={() => handleChoice("calm")}
            className="group flex-1 border border-text-muted/30 bg-void/30 px-5 py-4 text-left transition-colors duration-150 hover:border-text-primary/50 hover:bg-text-muted/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
            style={
              {
                "--tw-ring-color": "var(--text-muted)",
                "--tw-ring-offset-color": "var(--deep-navy)",
              } as React.CSSProperties
            }
          >
            <div className="mb-1 font-mono text-[11px] tracking-widest uppercase text-text-muted">
              [2D · SILENT]
            </div>
            <div className="mb-1.5 font-mono text-xs tracking-widest uppercase text-text-primary">
              2D / Reduced
            </div>
            <div className="font-sans text-sm text-text-muted">
              Static 2D star atlas, reduced motion &amp; muted
            </div>
          </button>
        </div>

        <p className="mt-6 font-mono text-xs text-text-muted" aria-hidden="true">
          ← → arrow keys to navigate · Enter to select
        </p>
      </div>
    </div>
  );
}
