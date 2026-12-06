"use client";

/**
 * components/outer-rim/outer-rim-fx.tsx
 *
 * Outer Rim: Gravitational Drift & Signal Intercept (Fx / Canvas 2D Simulation layer).
 *
 * Loaded exclusively via next/dynamic(..., { ssr: false }) from app/outer-rim/page.tsx
 * when !reducedMotion OR after explicit LAUNCH SIMULATION opt-in.
 *
 * Features:
 *   - ObservatoryTransition enter/exit animation (`SECTOR_OUTER_RIM // GRAVITY_WELL_LOCK`).
 *   - Full-viewport Canvas 2D simulation with dynamically resolved CSS tokens
 *     (zero hardcoded hex colors).
 *   - gameStateRef authoritative mutable ref (no stale closures in keyboard or rAF handlers).
 *   - Held keys cleared on pause/blur; HUD buttons blur on click.
 *   - Strict cancelAnimationFrame teardown when paused, gameOver, or unmounted.
 */

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { ObservatoryTransition } from "@/components/console/observatory-transition";
import { useSound } from "@/lib/audio";
import { TouchControls } from "@/components/game/touch-controls";
import {
  Difficulty,
  OuterRimState,
  TokenColorKey,
} from "./engine/types";
import {
  DIFFICULTY_CONFIGS,
  DIFFICULTY_ORDER,
  initOuterRimState,
  updateOuterRimFrame,
} from "./engine/loop";

interface OuterRimFxProps {
  exitingHome?: boolean;
  onExitHome?: () => void;
  onExitComplete?: () => void;
}

interface PaletteTokens {
  voidBlack: string;
  deepNavy: string;
  amber: string;
  green: string;
  red: string;
  textPrimary: string;
  textMuted: string;
}

function getTokenColor(palette: PaletteTokens, key: TokenColorKey): string {
  switch (key) {
    case "amber":
      return palette.amber;
    case "green":
      return palette.green;
    case "red":
      return palette.red;
    case "primary":
      return palette.textPrimary;
    case "muted":
      return palette.textMuted;
  }
}

export function OuterRimFx({
  exitingHome = false,
  onExitHome,
  onExitComplete,
}: OuterRimFxProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const gameStateRef = useRef<OuterRimState | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const [difficulty, setDifficulty] = useState<Difficulty>("standard");
  const [isPaused, setIsPaused] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [finalHighScore, setFinalHighScore] = useState(0);
  const [finalSector, setFinalSector] = useState(1);
  const [sessionId, setSessionId] = useState(0);

  // Dynamically resolved CSS custom properties (no hardcoded hex literals)
  const paletteRef = useRef<PaletteTokens>({
    voidBlack: "Canvas",
    deepNavy: "Canvas",
    amber: "CanvasText",
    green: "CanvasText",
    red: "CanvasText",
    textPrimary: "CanvasText",
    textMuted: "GrayText",
  });

  // Procedural Web Audio hooks
  const { play: playPulse } = useSound("/audio/game-fire.mp3");
  const { play: playBeacon } = useSound("/audio/blip.mp3");
  const { play: playHit } = useSound("/audio/game-explosion.mp3");
  const { play: playGameOver } = useSound("/audio/calibrate-confirm.mp3");

  const soundRefs = useRef({ playPulse, playBeacon, playHit, playGameOver });
  useLayoutEffect(() => {
    soundRefs.current = { playPulse, playBeacon, playHit, playGameOver };
  });

  const keysRef = useRef({
    left: false,
    right: false,
    thrust: false,
    pulse: false,
  });

  const touchStateRef = useRef({
    left: false,
    right: false,
    thrust: false,
    pulse: false,
  });

  const clearInputs = useCallback(() => {
    keysRef.current = { left: false, right: false, thrust: false, pulse: false };
    touchStateRef.current = { left: false, right: false, thrust: false, pulse: false };
  }, []);

  const renderScene = useCallback(
    (ctx: CanvasRenderingContext2D, state: OuterRimState) => {
      const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const p = paletteRef.current;

      // Background void fill
      ctx.fillStyle = p.voidBlack;
      ctx.fillRect(0, 0, state.width, state.height);

      // Oscilloscope sector grid
      ctx.strokeStyle = p.amber;
      ctx.globalAlpha = 0.04;
      ctx.lineWidth = 0.5;
      const gridStep = 80;
      for (let x = 0; x < state.width; x += gridStep) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, state.height);
        ctx.stroke();
      }
      for (let y = 0; y < state.height; y += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(state.width, y);
        ctx.stroke();
      }

      // Faint deterministic coordinate starfield markers
      ctx.fillStyle = p.textMuted;
      ctx.globalAlpha = 0.18;
      for (let i = 0; i < 36; i++) {
        const sx = ((i * 197 + 53) % 997) / 997 * state.width;
        const sy = ((i * 313 + 97) % 991) / 991 * state.height;
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }
      ctx.globalAlpha = 1;

      // 1. Gravity Wells / Singularities
      for (const well of state.wells) {
        const pulseScale = 1 + Math.sin(well.phase) * 0.04;

        // Outer influence boundary (dashed amber ring)
        ctx.save();
        ctx.translate(well.x, well.y);
        ctx.rotate(well.phase * 0.25);
        ctx.strokeStyle = p.amber;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 1;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, well.influenceRadius * pulseScale, 0, Math.PI * 2);
        ctx.stroke();

        // Mid gravity contour ring
        ctx.rotate(-well.phase * 0.55);
        ctx.globalAlpha = 0.35;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, well.influenceRadius * 0.58, 0, Math.PI * 2);
        ctx.stroke();

        // Inner gravity contour ring
        ctx.rotate(well.phase * 0.8);
        ctx.globalAlpha = 0.5;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, well.radius * 1.9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Event horizon danger boundary (signal red)
        ctx.strokeStyle = p.red;
        ctx.globalAlpha = 0.88;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(0, 0, well.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Pulsing singularity core (amber + signal red)
        const coreRadius = 5 + Math.sin(well.phase * 2) * 1.6;
        ctx.fillStyle = p.red;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(0, 0, coreRadius + 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = p.amber;
        ctx.globalAlpha = 0.95;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(2, coreRadius * 0.55), 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // 2. Shockwave Rings
      for (const sw of state.shockwaves) {
        const ratio = sw.life / sw.maxLife;
        ctx.strokeStyle = getTokenColor(p, sw.colorKey);
        ctx.globalAlpha = Math.max(0, ratio * 0.8);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 3. Drifting Pulsar Beacons (phosphor green diamond + outer target ring)
      for (const beacon of state.beacons) {
        const pingRadius = beacon.radius + 4 + ((beacon.phase * 4) % 10);
        const pingAlpha = Math.max(0.08, 0.55 - (((beacon.phase * 4) % 10) / 10) * 0.5);

        ctx.save();
        ctx.translate(beacon.x, beacon.y);

        // Signal ping ring
        ctx.strokeStyle = p.green;
        ctx.globalAlpha = pingAlpha;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, pingRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Outer rotating diamond
        ctx.rotate(beacon.phase * 0.5);
        ctx.globalAlpha = 0.95;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -beacon.radius);
        ctx.lineTo(beacon.radius, 0);
        ctx.lineTo(0, beacon.radius);
        ctx.lineTo(-beacon.radius, 0);
        ctx.closePath();
        ctx.stroke();

        // Inner pulsar core diamond
        ctx.rotate(-beacon.phase);
        ctx.fillStyle = p.green;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.lineTo(5, 0);
        ctx.lineTo(0, 5);
        ctx.lineTo(-5, 0);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // 4. Roaming Void Mines (signal red spiked diamonds)
      for (const mine of state.mines) {
        ctx.save();
        ctx.translate(mine.x, mine.y);
        ctx.rotate(mine.angle);

        ctx.strokeStyle = mine.repelledFrames > 0 ? p.amber : p.red;
        ctx.lineWidth = 1.4;
        ctx.globalAlpha = 0.92;

        const outer = mine.radius + 2;
        const inner = mine.radius * 0.38;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          const rad = k % 2 === 0 ? outer : inner;
          const vx = Math.cos(a) * rad;
          const vy = Math.sin(a) * rad;
          if (k === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.stroke();

        ctx.fillStyle = p.red;
        ctx.beginPath();
        ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // 5. Particles
      for (const pt of state.particles) {
        ctx.fillStyle = getTokenColor(p, pt.colorKey);
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 6. Reconnaissance Probe & Trajectory Ribbon
      if (!state.gameOver) {
        const { probe } = state;

        // Trajectory ribbon
        if (probe.trail.length > 1) {
          ctx.lineWidth = 1.2;
          for (let i = 1; i < probe.trail.length; i++) {
            const prev = probe.trail[i - 1];
            const curr = probe.trail[i];
            if (curr.breakSegment) continue;
            ctx.strokeStyle = state.inSlingshotZone ? p.green : p.amber;
            ctx.globalAlpha = (i / probe.trail.length) * 0.42;
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(curr.x, curr.y);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }

        // Blink during spawn invulnerability
        const blinkHide =
          probe.invulnFrames > 0 && Math.floor(probe.invulnFrames / 5) % 2 === 1;

        if (!blinkHide) {
          ctx.save();
          ctx.translate(probe.x, probe.y);

          // Invulnerability ring
          if (probe.invulnFrames > 0) {
            ctx.strokeStyle = p.green;
            ctx.globalAlpha = 0.55;
            ctx.lineWidth = 1;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.arc(0, 0, probe.radius + 7, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.globalAlpha = 1;
          }

          // Repulsor Pulse charge arc around probe while cooling down
          if (probe.pulseCooldown > 0) {
            const pct = 1 - probe.pulseCooldown / probe.pulseMaxCooldown;
            ctx.strokeStyle = p.amber;
            ctx.globalAlpha = 0.4;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(
              0,
              0,
              probe.radius + 5,
              -Math.PI / 2,
              -Math.PI / 2 + pct * Math.PI * 2,
            );
            ctx.stroke();
            ctx.globalAlpha = 1;
          }

          ctx.rotate(probe.angle);

          // Reconnaissance probe vector silhouette (distinct from Asteroids ship)
          ctx.strokeStyle = p.amber;
          ctx.lineWidth = 1.5;

          // Main delta hull
          ctx.beginPath();
          ctx.moveTo(13, 0);
          ctx.lineTo(-7, -8);
          ctx.lineTo(-4, -3);
          ctx.lineTo(-10, -5);
          ctx.lineTo(-6, 0);
          ctx.lineTo(-10, 5);
          ctx.lineTo(-4, 3);
          ctx.lineTo(-7, 8);
          ctx.closePath();
          ctx.stroke();

          // Forward telemetry sensor needle
          ctx.beginPath();
          ctx.moveTo(13, 0);
          ctx.lineTo(18, 0);
          ctx.stroke();

          // Sensor dish / core
          ctx.strokeStyle = state.inSlingshotZone ? p.green : p.textPrimary;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(1, 0, 2.5, 0, Math.PI * 2);
          ctx.stroke();

          // Thruster exhaust
          if (probe.thrusting && Math.random() > 0.25) {
            ctx.strokeStyle = p.amber;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(-6, -2.5);
            ctx.lineTo(-16 - Math.random() * 8, 0);
            ctx.lineTo(-6, 2.5);
            ctx.closePath();
            ctx.stroke();
          }

          ctx.restore();
        }
      }

      // 7. Floating Callouts
      ctx.font = "10px var(--font-mono), Courier New, monospace";
      ctx.textAlign = "center";
      for (const callout of state.callouts) {
        ctx.fillStyle = getTokenColor(p, callout.colorKey);
        ctx.globalAlpha = Math.max(0, callout.life / callout.maxLife);
        ctx.fillText(callout.text, callout.x, callout.y);
      }
      ctx.globalAlpha = 1;

      // 8. Monospace Canvas Telemetry HUD (positioned below top bar)
      const hudLeftY = 74;
      ctx.font = "10px var(--font-mono), Courier New, monospace";
      ctx.textAlign = "left";
      ctx.fillStyle = p.amber;

      ctx.fillText(
        `SCORE:  ${state.score.toString().padStart(6, "0")}`,
        20,
        hudLeftY,
      );
      ctx.fillText(
        `SECTOR: ${state.sector.toString().padStart(2, "0")} (${state.beacons.length} LEFT)`,
        20,
        hudLeftY + 15,
      );

      ctx.fillText("LIVES:  ", 20, hudLeftY + 30);
      ctx.strokeStyle = p.amber;
      ctx.lineWidth = 1;
      for (let i = 0; i < state.lives; i++) {
        ctx.save();
        ctx.translate(72 + i * 14, hudLeftY + 26);
        ctx.rotate(-Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(5.5, 0);
        ctx.lineTo(-4, -3.5);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-4, 3.5);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // Combo / Slingshot indicator
      if (state.comboStreak > 0 || state.inSlingshotZone) {
        ctx.fillStyle = p.green;
        const streakLabel =
          state.comboStreak > 0
            ? `STREAK: ${state.comboStreak}x · MULT ${state.lastMultiplier.toFixed(1)}x`
            : "SLINGSHOT_ASSIST: LOCKED";
        ctx.fillText(streakLabel, 20, hudLeftY + 46);
      }

      // Right HUD column
      ctx.textAlign = "right";
      ctx.fillStyle = p.amber;
      ctx.fillText(
        `HIGH_SCORE: ${state.highScore.toString().padStart(6, "0")}`,
        state.width - 20,
        hudLeftY,
      );
      ctx.fillText(
        `MODE: ${DIFFICULTY_CONFIGS[state.difficulty].label}`,
        state.width - 20,
        hudLeftY + 15,
      );

      const pulseReady = state.probe.pulseCooldown <= 0;
      const pulsePct = Math.round(
        (1 - state.probe.pulseCooldown / state.probe.pulseMaxCooldown) * 100,
      );
      ctx.fillStyle = pulseReady ? p.green : p.amber;
      ctx.fillText(
        pulseReady ? "PULSE: READY [SPACE]" : `PULSE: CHARGING ${pulsePct}%`,
        state.width - 20,
        hudLeftY + 30,
      );

      ctx.fillStyle = state.paused
        ? p.amber
        : state.gameOver
          ? p.red
          : p.textMuted;
      ctx.fillText(
        state.paused
          ? "SIMULATION: PAUSED"
          : state.gameOver
            ? "SIMULATION: HALTED"
            : "SIMULATION: RUNNING",
        state.width - 20,
        hudLeftY + 45,
      );
    },
    [],
  );

  const syncCanvasResolution = useCallback(
    (canvas: HTMLCanvasElement): { w: number; h: number } => {
      const w = containerRef.current?.clientWidth || canvas.clientWidth || 800;
      const h = containerRef.current?.clientHeight || canvas.clientHeight || 600;
      const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      return { w, h };
    },
    [],
  );

  const startNewGame = useCallback(
    (nextDifficulty?: Difficulty) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const targetDifficulty = nextDifficulty ?? difficulty;
      const { w, h } = syncCanvasResolution(canvas);

      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }

      const fresh = initOuterRimState(w, h, targetDifficulty);
      gameStateRef.current = fresh;
      clearInputs();
      setDifficulty(targetDifficulty);
      setIsPaused(false);
      setIsGameOver(false);
      setFinalScore(0);
      setFinalHighScore(fresh.highScore);
      setFinalSector(1);
      setSessionId((n) => n + 1);
    },
    [clearInputs, difficulty, syncCanvasResolution],
  );

  const togglePause = useCallback(() => {
    const state = gameStateRef.current;
    if (!state || state.gameOver) return;

    const nextPaused = !state.paused;
    state.paused = nextPaused;
    clearInputs();
    setIsPaused(nextPaused);

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (nextPaused && ctx) {
      renderScene(ctx, state);
    }
  }, [clearInputs, renderScene]);

  const togglePauseRef = useRef(togglePause);
  const startNewGameRef = useRef(startNewGame);
  useLayoutEffect(() => {
    togglePauseRef.current = togglePause;
    startNewGameRef.current = startNewGame;
  });

  // Mount: resolve CSS custom properties, init simulation, bind keyboard & resize listeners
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (typeof window !== "undefined") {
      const styles = window.getComputedStyle(document.documentElement);
      const resolve = (name: string, fallback: string) =>
        styles.getPropertyValue(name).trim() || fallback;

      paletteRef.current = {
        voidBlack: resolve("--void-black", paletteRef.current.voidBlack),
        deepNavy: resolve("--deep-navy", paletteRef.current.deepNavy),
        amber: resolve("--phosphor-amber", paletteRef.current.amber),
        green: resolve("--phosphor-green", paletteRef.current.green),
        red: resolve("--signal-red", paletteRef.current.red),
        textPrimary: resolve("--text-primary", paletteRef.current.textPrimary),
        textMuted: resolve("--text-muted", paletteRef.current.textMuted),
      };
    }

    const { w, h } = syncCanvasResolution(canvas);

    gameStateRef.current = initOuterRimState(w, h, "standard");
    setSessionId(1);

    const handleKeyDown = (e: KeyboardEvent) => {
      const state = gameStateRef.current;
      if (!state) return;

      if (e.code === "Escape" || e.code === "KeyP") {
        if (!state.gameOver) {
          e.preventDefault();
          togglePauseRef.current();
        }
        return;
      }

      if (e.code === "Enter" && state.gameOver) {
        e.preventDefault();
        startNewGameRef.current();
        return;
      }

      if (state.gameOver || state.paused) return;

      switch (e.code) {
        case "ArrowLeft":
        case "KeyA":
          keysRef.current.left = true;
          break;
        case "ArrowRight":
        case "KeyD":
          keysRef.current.right = true;
          break;
        case "ArrowUp":
        case "KeyW":
          e.preventDefault();
          keysRef.current.thrust = true;
          break;
        case "Space":
          e.preventDefault();
          keysRef.current.pulse = true;
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case "ArrowLeft":
        case "KeyA":
          keysRef.current.left = false;
          break;
        case "ArrowRight":
        case "KeyD":
          keysRef.current.right = false;
          break;
        case "ArrowUp":
        case "KeyW":
          keysRef.current.thrust = false;
          break;
        case "Space":
          keysRef.current.pulse = false;
          break;
      }
    };

    const handleWindowBlur = () => {
      clearInputs();
    };

    const handleResize = () => {
      const currentCanvas = canvasRef.current;
      const state = gameStateRef.current;
      if (!currentCanvas || !state) return;
      const { w: nw, h: nh } = syncCanvasResolution(currentCanvas);
      state.width = nw;
      state.height = nh;

      if (state.paused || state.gameOver) {
        const ctx = currentCanvas.getContext("2d");
        if (ctx) renderScene(ctx, state);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("resize", handleResize);
    };
  }, [clearInputs, renderScene, syncCanvasResolution]);

  // Main requestAnimationFrame loop — strictly cancelled when paused, gameOver, or unmounted
  useEffect(() => {
    const state = gameStateRef.current;
    if (!state || sessionId === 0 || isPaused || isGameOver) {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
      return;
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let active = true;
    let lastTime = performance.now();

    const tick = (now: number) => {
      if (!active) return;

      const dtMs = now - lastTime;
      lastTime = now;

      const current = gameStateRef.current;
      if (!current || current.paused || current.gameOver) {
        animFrameRef.current = null;
        return;
      }

      const activeControls = {
        left: keysRef.current.left || touchStateRef.current.left,
        right: keysRef.current.right || touchStateRef.current.right,
        thrust: keysRef.current.thrust || touchStateRef.current.thrust,
        pulse: keysRef.current.pulse || touchStateRef.current.pulse,
      };

      const events = updateOuterRimFrame(current, activeControls, dtMs);

      if (events.pulsed) soundRefs.current.playPulse();
      if (events.captured) soundRefs.current.playBeacon();
      if (events.hit) soundRefs.current.playHit();

      if (events.gameOver) {
        soundRefs.current.playGameOver();
        renderScene(ctx, current);
        setFinalScore(current.score);
        setFinalHighScore(current.highScore);
        setFinalSector(current.sector);
        setIsGameOver(true);
        animFrameRef.current = null;
        return;
      }

      renderScene(ctx, current);
      animFrameRef.current = requestAnimationFrame(tick);
    };

    animFrameRef.current = requestAnimationFrame(tick);

    return () => {
      active = false;
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
  }, [isPaused, isGameOver, sessionId, renderScene]);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-void">
      <h1 className="sr-only">Outer Rim — Gravitational Drift Simulation</h1>
      <ObservatoryTransition
        sectorLabel="SECTOR_OUTER_RIM // GRAVITY_WELL_LOCK"
        exiting={exitingHome}
        onExitComplete={onExitComplete}
      />

      <div
        ref={containerRef}
        className="relative h-full w-full select-none overflow-hidden bg-void"
      >
        <canvas ref={canvasRef} className="block h-full w-full" />

        {/* Top HUD Bar */}
        <div className="pointer-events-none absolute top-4 right-5 left-5 z-20 flex flex-wrap items-center justify-between gap-3">
          {/* Dedicated Home Exit */}
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onExitHome?.();
            }}
            className="pointer-events-auto inline-flex items-center gap-2 border border-amber/35 bg-void/75 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-amber transition-colors hover:bg-amber/10 focus:outline-none focus-visible:ring-1"
          >
            <span>←</span>
            <span>HOME</span>
          </button>

          {/* Pause / Resume & Restart */}
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                togglePause();
              }}
              disabled={isGameOver}
              className="border border-amber/35 bg-void/75 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest transition-colors hover:bg-amber/10 focus:outline-none focus-visible:ring-1 disabled:opacity-40"
              style={{
                color: isPaused
                  ? "var(--phosphor-green)"
                  : "var(--phosphor-amber)",
              }}
            >
              {isPaused ? "RESUME" : "PAUSE"}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                startNewGame();
              }}
              className="border border-amber/35 bg-void/75 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-amber transition-colors hover:bg-amber/10 focus:outline-none focus-visible:ring-1"
            >
              RESTART
            </button>
          </div>

          {/* Difficulty Selector */}
          <div
            className="pointer-events-auto flex items-center border border-amber/25 bg-void/75"
            role="group"
            aria-label="Simulation difficulty"
          >
            {DIFFICULTY_ORDER.map((diff) => {
              const active = difficulty === diff;
              return (
                <button
                  key={diff}
                  type="button"
                  aria-pressed={active}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    startNewGame(diff);
                  }}
                  className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider transition-colors focus:outline-none"
                  style={{
                    color: active ? "var(--void-black)" : "var(--text-muted)",
                    backgroundColor: active
                      ? "var(--phosphor-amber)"
                      : "transparent",
                  }}
                >
                  {DIFFICULTY_CONFIGS[diff].label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Pause Overlay */}
        {isPaused && !isGameOver && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-void/75 p-4">
            <div className="w-full max-w-xs space-y-4 border border-amber/35 bg-navy px-7 py-6 text-center font-mono text-xs text-amber">
              <div className="tracking-widest">[SIMULATION_PAUSED]</div>
              <p className="text-[11px] text-text-muted">
                PRESS ESC OR P TO RESUME
              </p>
              <div className="flex justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    togglePause();
                  }}
                  className="flex-1 border border-green px-3 py-2 text-[10px] uppercase tracking-widest text-green transition-colors hover:bg-green/10"
                >
                  RESUME
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    startNewGame();
                  }}
                  className="flex-1 border border-amber px-3 py-2 text-[10px] uppercase tracking-widest text-amber transition-colors hover:bg-amber/10"
                >
                  RESTART
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Interactive Game Over Overlay */}
        {isGameOver && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-void/80 p-4">
            <div className="w-full max-w-sm space-y-4 border border-amber bg-navy px-7 py-6 text-center font-mono text-xs text-amber">
              <div className="text-sm tracking-widest text-signal">
                SIGNAL LOST // PROBE DESTROYED
              </div>
              <div className="space-y-1 text-[11px] text-text-primary">
                <div>FINAL REGISTERED SCORE: {finalScore}</div>
                <div className="text-amber">HIGH SCORE: {finalHighScore}</div>
              </div>
              <div className="text-[10px] text-text-muted">
                SECTOR {finalSector.toString().padStart(2, "0")} ·{" "}
                {DIFFICULTY_CONFIGS[difficulty].label} · PRESS ENTER OR RESTART
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    startNewGame();
                  }}
                  className="flex-1 border border-amber px-3 py-2 text-[10px] uppercase tracking-widest text-amber transition-colors hover:bg-amber/10"
                >
                  RESTART
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onExitHome?.();
                  }}
                  className="flex-1 border border-text-muted/35 px-3 py-2 text-[10px] uppercase tracking-widest text-text-muted transition-colors hover:bg-amber/5"
                >
                  RETURN HOME
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Touch Controls */}
        <TouchControls
          onRotateLeft={(active) => {
            touchStateRef.current.left = active;
          }}
          onRotateRight={(active) => {
            touchStateRef.current.right = active;
          }}
          onThrust={(active) => {
            touchStateRef.current.thrust = active;
          }}
          onAction={(active) => {
            touchStateRef.current.pulse = active;
          }}
          actionLabel="PULSE"
        />
      </div>
    </div>
  );
}
