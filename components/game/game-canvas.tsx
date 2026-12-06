"use client";

/**
 * components/game/game-canvas.tsx
 *
 * Canvas 2D game renderer and input listener.
 * Links keyboard events (arrows, WASD, Space, Esc/P to pause, Enter on game over)
 * and mobile TouchControls to the physics engine.
 *
 * Fixes & enhancements:
 *   - Uses gameStateRef as the single authoritative mutable simulation ref so
 *     keyboard handlers and rAF loops never capture stale GameState closures.
 *   - Syncs isPaused and isGameOver cleanly with React UI overlays.
 *   - Clears held inputs on pause and blurs HUD buttons on click so Space/Enter
 *     never accidentally re-triggers focused buttons.
 *   - Adds difficulty selector (CADET / STANDARD / ACE), prominent RESTART
 *     controls, and a dedicated HOME button (since QuasarAnchor & Nav are hidden).
 *   - Halts requestAnimationFrame loop completely when paused, gameOver, or unmounted.
 */

import { useEffect, useRef, useState, useCallback, useLayoutEffect } from "react";
import { TouchControls } from "./touch-controls";
import { Difficulty, GameState } from "./engine/types";
import {
  DIFFICULTY_CONFIGS,
  DIFFICULTY_ORDER,
  initGameState,
  updateGameFrame,
} from "./engine/loop";
import { drawShip } from "./engine/ship";
import { drawAsteroid } from "./engine/asteroid";
import { useSound } from "@/lib/audio";

interface GameCanvasProps {
  /** Dedicated exit-to-home callback (runs exit transition in parent) */
  onExitHome?: () => void;
}

export function GameCanvas({ onExitHome }: GameCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Authoritative mutable simulation state (prevents stale closures)
  const gameStateRef = useRef<GameState | null>(null);

  const [difficulty, setDifficulty] = useState<Difficulty>("standard");
  const [isPaused, setIsPaused] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [sessionId, setSessionId] = useState(0);

  // Resolved CSS variable colors for canvas context compatibility
  const voidColorRef = useRef("rgba(5, 6, 10, 1)");
  const amberColorRef = useRef("rgba(255, 180, 84, 1)");
  const greenColorRef = useRef("rgba(124, 255, 178, 1)");

  // Hook sound playbacks + keep stable refs for rAF loop
  const { play: playFire } = useSound("/audio/game-fire.mp3");
  const { play: playExplosion } = useSound("/audio/game-explosion.mp3");
  const { play: playGameOver } = useSound("/audio/calibrate-confirm.mp3");
  const soundRefs = useRef({ playFire, playExplosion, playGameOver });
  useLayoutEffect(() => {
    soundRefs.current = { playFire, playExplosion, playGameOver };
  });

  // Track active keys & touch inputs
  const keysRef = useRef({
    left: false,
    right: false,
    thrust: false,
    fire: false,
  });

  const touchStateRef = useRef({
    left: false,
    right: false,
    thrust: false,
    fire: false,
  });

  const animFrameRef = useRef<number | null>(null);

  const clearInputs = useCallback(() => {
    keysRef.current = { left: false, right: false, thrust: false, fire: false };
    touchStateRef.current = { left: false, right: false, thrust: false, fire: false };
  }, []);

  // Draw the current frame onto the canvas (shared by live rAF loop and static redraws)
  const renderScene = useCallback((ctx: CanvasRenderingContext2D, state: GameState) => {
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const amberColor = amberColorRef.current;
    const greenColor = greenColorRef.current;

    ctx.fillStyle = voidColorRef.current;
    ctx.fillRect(0, 0, state.width, state.height);

    // Oscilloscope grid
    ctx.strokeStyle = amberColor;
    ctx.globalAlpha = 0.03;
    ctx.lineWidth = 0.5;
    const step = 80;
    for (let x = 0; x < state.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, state.height);
      ctx.stroke();
    }
    for (let y = 0; y < state.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(state.width, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Bullets
    ctx.fillStyle = greenColor;
    state.bullets.forEach((b) => {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
    });

    // Asteroids
    state.asteroids.forEach((ast) => {
      drawAsteroid(ctx, ast, greenColor);
    });

    // Particles
    state.particles.forEach((p) => {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    });

    // Ship
    if (!state.gameOver) {
      drawShip(ctx, state.ship, amberColor);
    }

    // Monospace HUD
    ctx.fillStyle = amberColor;
    ctx.font = "10px var(--font-mono), Courier New, monospace";
    ctx.textAlign = "left";

    const hudLeftY = 74;
    ctx.fillText(`SCORE: ${state.score.toString().padStart(6, "0")}`, 20, hudLeftY);
    ctx.fillText(`WAVE:  ${state.level.toString().padStart(2, "0")}`, 20, hudLeftY + 15);

    ctx.fillText("LIVES: ", 20, hudLeftY + 30);
    ctx.lineWidth = 1;
    ctx.strokeStyle = amberColor;
    for (let i = 0; i < state.lives; i++) {
      ctx.save();
      ctx.translate(65 + i * 14, hudLeftY + 25);
      ctx.rotate(-Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(-4, -3);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-4, 3);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // HUD Right
    ctx.textAlign = "right";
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
    ctx.fillText(
      state.paused ? "SIMULATION: PAUSED" : state.gameOver ? "SIMULATION: HALTED" : "SIMULATION: RUNNING",
      state.width - 20,
      hudLeftY + 30,
    );
  }, []);

  // Sync canvas backing buffer with HiDPI devicePixelRatio while keeping logical CSS coordinates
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

  // Initialize / Restart Game (optionally changing difficulty)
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

      const fresh = initGameState(w, h, targetDifficulty);
      gameStateRef.current = fresh;
      clearInputs();
      setDifficulty(targetDifficulty);
      setIsPaused(false);
      setIsGameOver(false);
      setFinalScore(0);
      setSessionId((n) => n + 1);
    },
    [clearInputs, difficulty, syncCanvasResolution],
  );

  // Toggle Pause/Resume reliably
  const togglePause = useCallback(() => {
    const state = gameStateRef.current;
    if (!state || state.gameOver) return;

    const nextPaused = !state.paused;
    state.paused = nextPaused;
    clearInputs();
    setIsPaused(nextPaused);

    // Draw paused HUD status immediately onto the frozen frame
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

  // Initial mount: resolve CSS tokens, create initial state, bind global keyboard & resize listeners
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (typeof window !== "undefined") {
      const styles = window.getComputedStyle(document.documentElement);
      const voidBlack = styles.getPropertyValue("--void-black").trim();
      const amber = styles.getPropertyValue("--phosphor-amber").trim();
      const green = styles.getPropertyValue("--phosphor-green").trim();
      if (voidBlack) voidColorRef.current = voidBlack;
      if (amber) amberColorRef.current = amber;
      if (green) greenColorRef.current = green;
    }

    const { w, h } = syncCanvasResolution(canvas);

    gameStateRef.current = initGameState(w, h, "standard");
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
          keysRef.current.thrust = true;
          break;
        case "Space":
          e.preventDefault();
          keysRef.current.fire = true;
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
          keysRef.current.fire = false;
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

  // Main requestAnimationFrame loop — completely halted when paused or gameOver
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
        fire: keysRef.current.fire || touchStateRef.current.fire,
      };

      const events = updateGameFrame(
        current,
        activeControls,
        amberColorRef.current,
        greenColorRef.current,
        dtMs,
      );

      if (events.fired) {
        soundRefs.current.playFire();
      }
      if (events.asteroidDestroyed || events.shipDestroyed) {
        soundRefs.current.playExplosion();
      }
      if (events.gameOver) {
        soundRefs.current.playGameOver();
        renderScene(ctx, current);
        setFinalScore(current.score);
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
    <div ref={containerRef} className="relative w-full h-full select-none overflow-hidden bg-void">
      <h1 className="sr-only">Observatory Vector Combat Simulation</h1>
      <canvas ref={canvasRef} className="block w-full h-full" />

      {/* Top HUD Bar — Dedicated Home button (left), Sim Controls (center), Difficulty (right) */}
      <div className="absolute top-4 left-5 right-5 z-20 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
        {/* Dedicated Home Exit */}
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onExitHome?.();
          }}
          className="pointer-events-auto inline-flex items-center gap-2 border px-3 py-1.5 font-mono text-[10px] tracking-widest uppercase transition-colors hover:bg-amber/10 focus:outline-none focus-visible:ring-1"
          style={{
            borderColor: "rgba(255, 180, 84, 0.35)",
            color: "var(--phosphor-amber)",
            backgroundColor: "rgba(5, 6, 10, 0.75)",
          }}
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
            className="border px-3 py-1.5 font-mono text-[10px] tracking-widest uppercase transition-colors hover:bg-amber/10 disabled:opacity-40 focus:outline-none focus-visible:ring-1"
            style={{
              borderColor: "rgba(255, 180, 84, 0.35)",
              color: isPaused ? "var(--phosphor-green)" : "var(--phosphor-amber)",
              backgroundColor: "rgba(5, 6, 10, 0.75)",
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
            className="border px-3 py-1.5 font-mono text-[10px] tracking-widest uppercase transition-colors hover:bg-amber/10 focus:outline-none focus-visible:ring-1"
            style={{
              borderColor: "rgba(255, 180, 84, 0.35)",
              color: "var(--phosphor-amber)",
              backgroundColor: "rgba(5, 6, 10, 0.75)",
            }}
          >
            RESTART
          </button>
        </div>

        {/* Difficulty Selector */}
        <div
          className="pointer-events-auto flex items-center border"
          role="group"
          aria-label="Simulation difficulty"
          style={{
            borderColor: "rgba(255, 180, 84, 0.25)",
            backgroundColor: "rgba(5, 6, 10, 0.75)",
          }}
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
                className="px-2.5 py-1.5 font-mono text-[10px] tracking-wider uppercase transition-colors focus:outline-none"
                style={{
                  color: active ? "var(--void-black)" : "var(--text-muted)",
                  backgroundColor: active ? "var(--phosphor-amber)" : "transparent",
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
        <div className="absolute inset-0 bg-void/75 z-10 flex items-center justify-center p-4">
          <div
            className="border px-7 py-6 font-mono text-xs text-center space-y-4 max-w-xs w-full"
            style={{
              borderColor: "rgba(255, 180, 84, 0.35)",
              color: "var(--phosphor-amber)",
              backgroundColor: "var(--deep-navy)",
            }}
          >
            <div className="tracking-widest">[SYSTEM_PAUSED]</div>
            <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
              PRESS ESC OR P TO RESUME
            </p>
            <div className="flex gap-2 justify-center pt-1">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  togglePause();
                }}
                className="flex-1 border px-3 py-2 text-[10px] tracking-widest uppercase transition-colors hover:bg-green/10"
                style={{
                  borderColor: "var(--phosphor-green)",
                  color: "var(--phosphor-green)",
                }}
              >
                RESUME
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  startNewGame();
                }}
                className="flex-1 border px-3 py-2 text-[10px] tracking-widest uppercase transition-colors hover:bg-amber/10"
                style={{
                  borderColor: "var(--phosphor-amber)",
                  color: "var(--phosphor-amber)",
                }}
              >
                RESTART
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Game Over Overlay */}
      {isGameOver && (
        <div className="absolute inset-0 bg-void/80 z-10 flex items-center justify-center p-4">
          <div
            className="border px-7 py-6 font-mono text-xs text-center space-y-4 max-w-sm w-full"
            style={{
              borderColor: "var(--phosphor-amber)",
              color: "var(--phosphor-amber)",
              backgroundColor: "var(--deep-navy)",
            }}
          >
            <div className="text-sm tracking-widest">SIMULATION TERMINATED</div>
            <div className="text-[11px]" style={{ color: "var(--text-primary)" }}>
              FINAL REGISTERED SCORE: {finalScore}
            </div>
            <div className="text-[10px]" style={{ color: "var(--text-muted)" }}>
              DIFFICULTY: {DIFFICULTY_CONFIGS[difficulty].label} · PRESS ENTER OR RESTART
            </div>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  startNewGame();
                }}
                className="flex-1 border px-3 py-2 text-[10px] tracking-widest uppercase transition-colors hover:bg-amber/10"
                style={{
                  borderColor: "var(--phosphor-amber)",
                  color: "var(--phosphor-amber)",
                }}
              >
                RESTART
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onExitHome?.();
                }}
                className="flex-1 border px-3 py-2 text-[10px] tracking-widest uppercase transition-colors hover:bg-white/5"
                style={{
                  borderColor: "rgba(136, 144, 166, 0.35)",
                  color: "var(--text-muted)",
                }}
              >
                RETURN HOME
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Touch controls overlay for mobile */}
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
          touchStateRef.current.fire = active;
        }}
        actionLabel="FIRE"
      />
    </div>
  );
}
