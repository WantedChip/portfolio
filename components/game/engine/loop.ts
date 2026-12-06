/**
 * components/game/engine/loop.ts
 *
 * Core timestep updates and game rules manager.
 * Drives entity ticks, bullet life limits, collisions, scoring, splits,
 * level waves, and progressive difficulty scaling (preset + wave scaling).
 */

import { Difficulty, DifficultyConfig, GameState } from "./types";
import { createShip, updateShip } from "./ship";
import { createAsteroid, updateAsteroid, spawnAsteroidAtEdge } from "./asteroid";
import { checkCollision, spawnExplosion } from "./collision";

const BULLET_SPEED = 8.5;
const BULLET_LIFETIME = 55; // frames (approx 0.9 seconds)
const FIRE_COOLDOWN = 11;   // frames between fires

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  cadet: {
    id: "cadet",
    label: "CADET",
    initialLives: 4,
    maxLives: 6,
    speedMultiplier: 0.72,
    spawnBaseFrames: 380,
    spawnMinFrames: 180,
    initialWaveOffset: 2, // level 1 = 3 asteroids
    maxAsteroids: 14,
    scoreMultiplier: 1,
  },
  standard: {
    id: "standard",
    label: "STANDARD",
    initialLives: 3,
    maxLives: 5,
    speedMultiplier: 1.0,
    spawnBaseFrames: 300,
    spawnMinFrames: 120,
    initialWaveOffset: 3, // level 1 = 4 asteroids
    maxAsteroids: 18,
    scoreMultiplier: 1,
  },
  ace: {
    id: "ace",
    label: "ACE",
    initialLives: 2,
    maxLives: 4,
    speedMultiplier: 1.42,
    spawnBaseFrames: 210,
    spawnMinFrames: 75,
    initialWaveOffset: 5, // level 1 = 6 asteroids
    maxAsteroids: 24,
    scoreMultiplier: 1.5,
  },
};

export const DIFFICULTY_ORDER: Difficulty[] = ["cadet", "standard", "ace"];

export function initGameState(
  width: number,
  height: number,
  difficulty: Difficulty = "standard",
): GameState {
  const cfg = DIFFICULTY_CONFIGS[difficulty];

  // Load local high score safely
  let storedHighScore = 0;
  if (typeof window !== "undefined") {
    try {
      const val = localStorage.getItem("observatory_high_score");
      if (val) storedHighScore = parseInt(val, 10) || 0;
    } catch {
      // ignore storage access errors
    }
  }

  const state: GameState = {
    width,
    height,
    difficulty,
    ship: createShip(width / 2, height / 2),
    asteroids: [],
    bullets: [],
    particles: [],
    score: 0,
    lives: cfg.initialLives,
    gameOver: false,
    highScore: storedHighScore,
    paused: false,
    level: 1,
    spawnTimer: 0,
  };

  spawnWave(state);

  return state;
}

function spawnWave(state: GameState) {
  const cfg = DIFFICULTY_CONFIGS[state.difficulty];
  const count = cfg.initialWaveOffset + state.level;
  const waveSpeed = cfg.speedMultiplier * (1 + (state.level - 1) * 0.06);
  for (let i = 0; i < count; i++) {
    const seed = Date.now() + i * 17;
    state.asteroids.push(
      spawnAsteroidAtEdge(state.width, state.height, 3, seed, waveSpeed),
    );
  }
}

/**
 * Executes a single physics frame update.
 */
export function updateGameFrame(
  state: GameState,
  keys: { left: boolean; right: boolean; thrust: boolean; fire: boolean },
  amberColor: string,
  greenColor: string,
) {
  if (state.gameOver || state.paused) return;

  const cfg = DIFFICULTY_CONFIGS[state.difficulty];
  const waveSpeed = cfg.speedMultiplier * (1 + (state.level - 1) * 0.06);

  // 1. Update player ship
  updateShip(state.ship, keys, state.width, state.height);

  // 2. Fire weapon bullet if requested and cooled down
  if (keys.fire && state.ship.cooldown === 0) {
    const angle = state.ship.angle;
    const noseDist = state.ship.radius + 3;
    const bx = state.ship.x + Math.cos(angle) * noseDist;
    const by = state.ship.y + Math.sin(angle) * noseDist;

    const bvx = state.ship.vx * 0.4 + Math.cos(angle) * BULLET_SPEED;
    const bvy = state.ship.vy * 0.4 + Math.sin(angle) * BULLET_SPEED;

    state.bullets.push({
      x: bx,
      y: by,
      vx: bvx,
      vy: bvy,
      radius: 1.5,
      life: BULLET_LIFETIME,
    });

    state.ship.cooldown = FIRE_COOLDOWN;
  }

  // 3. Update bullets
  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const b = state.bullets[i];
    b.x += b.vx;
    b.y += b.vy;
    b.life--;

    if (
      b.life <= 0 ||
      b.x < 0 ||
      b.x > state.width ||
      b.y < 0 ||
      b.y > state.height
    ) {
      state.bullets.splice(i, 1);
    }
  }

  // 4. Update asteroids
  state.asteroids.forEach((ast) => {
    updateAsteroid(ast, state.width, state.height);
  });

  // 5. Update debris particles
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life--;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
    }
  }

  // 6. Spawn occasional extra edge asteroids based on time (difficulty scaling)
  state.spawnTimer++;
  const spawnFrequency = Math.max(
    cfg.spawnBaseFrames - state.level * 25,
    cfg.spawnMinFrames,
  );
  if (state.spawnTimer > spawnFrequency) {
    state.spawnTimer = 0;
    if (state.asteroids.length < cfg.maxAsteroids) {
      state.asteroids.push(
        spawnAsteroidAtEdge(
          state.width,
          state.height,
          Math.random() > 0.6 ? 2 : 3,
          Date.now() + 99,
          waveSpeed,
        ),
      );
    }
  }

  // 7. Check Collisions: Bullet-to-Asteroid
  bulletCheck: for (let i = state.bullets.length - 1; i >= 0; i--) {
    const b = state.bullets[i];

    for (let j = state.asteroids.length - 1; j >= 0; j--) {
      const ast = state.asteroids[j];

      if (checkCollision(b, ast)) {
        state.bullets.splice(i, 1);
        state.asteroids.splice(j, 1);

        const basePts = ast.stage === 3 ? 100 : ast.stage === 2 ? 150 : 200;
        state.score += Math.round(basePts * cfg.scoreMultiplier);

        state.particles.push(
          ...spawnExplosion(ast.x, ast.y, greenColor, ast.stage * 6),
        );

        if (ast.stage > 1) {
          const nextStage = ast.stage - 1;
          const seedBase = ast.seed + Date.now();
          state.asteroids.push(
            createAsteroid(ast.x, ast.y, nextStage, seedBase + 10, waveSpeed),
            createAsteroid(ast.x, ast.y, nextStage, seedBase + 20, waveSpeed),
          );
        }

        continue bulletCheck;
      }
    }
  }

  // 8. Check Collisions: Ship-to-Asteroid
  for (let i = state.asteroids.length - 1; i >= 0; i--) {
    const ast = state.asteroids[i];
    if (checkCollision(state.ship, ast)) {
      state.lives--;

      state.particles.push(
        ...spawnExplosion(state.ship.x, state.ship.y, amberColor, 20),
      );

      state.asteroids.splice(i, 1);

      if (state.lives <= 0) {
        state.gameOver = true;
        if (state.score > state.highScore) {
          state.highScore = state.score;
          if (typeof window !== "undefined") {
            try {
              localStorage.setItem(
                "observatory_high_score",
                state.score.toString(),
              );
            } catch {
              // ignore storage errors
            }
          }
        }
      } else {
        state.ship.x = state.width / 2;
        state.ship.y = state.height / 2;
        state.ship.vx = 0;
        state.ship.vy = 0;
        state.ship.angle = -Math.PI / 2;
      }
      break;
    }
  }

  // 9. Progress Wave Levels if all asteroids are destroyed
  if (state.asteroids.length === 0) {
    state.level++;
    if (state.lives < cfg.maxLives) state.lives++;
    spawnWave(state);
  }
}
