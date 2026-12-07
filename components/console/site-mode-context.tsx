"use client";

/**
 * components/console/site-mode-context.tsx
 *
 * Global context for calibration state, experience mode, reduced motion,
 * audio state, and 2D/3D sector view mode.
 *
 * - experienceMode: "full" | "calm" (set via CalibrationModal; defaults to "full" until calm is chosen)
 * - reducedMotion: boolean (`prefers-reduced-motion: reduce` OR experienceMode === "calm")
 * - soundEnabled: boolean (mapped ON when Full Experience is selected; mutable in Nav)
 * - calibrated: boolean (SSR safe `true`, synced on mount with `sessionStorage`)
 * - viewMode: "2d" | "3d" (derived from pathname)
 */

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";

// ── Types ─────────────────────────────────────────────────────────────────────

export type ExperienceMode = "full" | "calm";
export type ViewMode = "2d" | "3d";

interface SiteModeState {
  experienceMode: ExperienceMode;
  reducedMotion: boolean;
  soundEnabled: boolean;
  viewMode: ViewMode;
  calibrated: boolean;
  calibrate: (mode: ExperienceMode, sound: boolean) => void;
  setExperienceMode: (mode: ExperienceMode) => void;
  setSoundEnabled: (enabled: boolean) => void;
}

// ── Context ───────────────────────────────────────────────────────────────────

const SiteModeContext = createContext<SiteModeState | null>(null);

// ── Constants ─────────────────────────────────────────────────────────────────

const SESSION_KEY = "calibrated";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(callback: () => void): () => void {
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getReducedMotionServerSnapshot(): boolean {
  return false;
}

// ── Provider ──────────────────────────────────────────────────────────────────

export function SiteModeProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const osReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
  const [experienceMode, setExperienceModeState] =
    useState<ExperienceMode>("full");
  const [soundEnabled, setSoundEnabledState] = useState(false);
  const [calibrated, setCalibratedState] = useState(true);

  useEffect(() => {
    const prefersReduced = window.matchMedia(REDUCED_MOTION_QUERY).matches;
    if (prefersReduced) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setExperienceModeState("calm");
      setSoundEnabledState(false);
      setCalibratedState(true);
      return;
    }

    try {
      const stored = sessionStorage.getItem(SESSION_KEY);
      if (!stored) {
        setCalibratedState(false);
        return;
      }
      const parsed = JSON.parse(stored) as {
        mode?: unknown;
        sound?: unknown;
      };
      if (parsed.mode === "full" || parsed.mode === "calm") {
        setExperienceModeState(parsed.mode);
        setSoundEnabledState(Boolean(parsed.sound));
        setCalibratedState(true);
      } else {
        setCalibratedState(false);
      }
    } catch {
      setCalibratedState(false);
    }
  }, []);

  const calibrate = useCallback((mode: ExperienceMode, sound: boolean) => {
    setExperienceModeState(mode);
    setSoundEnabledState(sound);
    setCalibratedState(true);
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ mode, sound }));
    } catch {
      // sessionStorage unavailable — keep in-memory state
    }
  }, []);

  const setExperienceMode = useCallback(
    (mode: ExperienceMode) => {
      setExperienceModeState(mode);
      try {
        sessionStorage.setItem(
          SESSION_KEY,
          JSON.stringify({ mode, sound: soundEnabled }),
        );
      } catch {
        // ignore
      }
    },
    [soundEnabled],
  );

  const setSoundEnabled = useCallback(
    (enabled: boolean) => {
      setSoundEnabledState(enabled);
      try {
        sessionStorage.setItem(
          SESSION_KEY,
          JSON.stringify({ mode: experienceMode, sound: enabled }),
        );
      } catch {
        // ignore
      }
    },
    [experienceMode],
  );

  const reducedMotion = osReducedMotion || experienceMode === "calm";
  const viewMode: ViewMode = pathname?.startsWith("/cosmos") ? "3d" : "2d";

  return (
    <SiteModeContext.Provider
      value={{
        experienceMode,
        reducedMotion,
        soundEnabled,
        viewMode,
        calibrated,
        calibrate,
        setExperienceMode,
        setSoundEnabled,
      }}
    >
      {children}
    </SiteModeContext.Provider>
  );
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useSiteMode(): SiteModeState {
  const ctx = useContext(SiteModeContext);
  if (!ctx) {
    throw new Error("useSiteMode must be used inside <SiteModeProvider>");
  }
  return ctx;
}
