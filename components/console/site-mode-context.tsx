"use client";

/**
 * components/console/site-mode-context.tsx
 *
 * Global context for reduced motion, audio, and 2D/3D view mode state.
 * Every component that adds motion or audio MUST consume this context —
 * never decide independently whether to animate (agent-guidelines.md Rule 6).
 *
 * reducedMotion: boolean
 *   - Safe SSR default (`false` on server), synced on mount via
 *     `window.matchMedia("(prefers-reduced-motion: reduce)")` with a live
 *     `change` listener and cleanup.
 *
 * soundEnabled: boolean
 *   - Default `false`; persisted safely in `sessionStorage` with `try/catch`.
 *
 * viewMode: "2d" | "3d"
 *   - Derived from the active route via `usePathname()` (`/cosmos` -> "3d", else "2d").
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

export type ViewMode = "2d" | "3d";

interface SiteModeState {
  reducedMotion: boolean;
  soundEnabled: boolean;
  viewMode: ViewMode;
  setSoundEnabled: (enabled: boolean) => void;
}

// ── Context ───────────────────────────────────────────────────────────────────

const SiteModeContext = createContext<SiteModeState | null>(null);

// ── Constants ─────────────────────────────────────────────────────────────────

const SESSION_KEY = "site_mode_sound";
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
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
  const [soundEnabled, setSoundEnabledState] = useState(false);

  // Restore session audio preference safely after mount
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(SESSION_KEY);
      if (!stored) return;
      const parsed = JSON.parse(stored) as { sound?: unknown };
      if (typeof parsed?.sound === "boolean") {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSoundEnabledState(parsed.sound);
      }
    } catch {
      // Corrupted or unavailable sessionStorage — keep default false
    }
  }, []);

  const setSoundEnabled = useCallback((enabled: boolean) => {
    setSoundEnabledState(enabled);
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ sound: enabled }));
    } catch {
      // sessionStorage unavailable (private browsing extreme settings) — ignore
    }
  }, []);

  const viewMode: ViewMode = pathname?.startsWith("/cosmos") ? "3d" : "2d";

  return (
    <SiteModeContext.Provider
      value={{
        reducedMotion,
        soundEnabled,
        viewMode,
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
