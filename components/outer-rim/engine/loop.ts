/**
 * components/outer-rim/engine/loop.ts
 *
 * Core Outer Rim simulation loop, sector generation, scoring & combo multiplier,
 * and localStorage high score persistence.
 */

import {
  Difficulty,
  DifficultyConfig,
  FrameEvents,
  GravityWell,
  OuterRimControls,
  OuterRimState,
  PulsarBeacon,
  VoidMine,
} from "./types";
import {
  circleCollision,
  createProbe,
  findSafeSpawnPoint,
  isWithinGravityInfluence,
  spawnParticles,
  triggerRepulsorPulse,
  updateProbe,
} from "./physics";

export const HIGH_SCORE_STORAGE_KEY = "outer_rim_high_score";

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  cadet: {
    id: "cadet",
    label: "CADET",
    initialLives: 4,
    maxLives: 5,
    gravityStrength: 18,
    baseWellCount: 1,
    maxWellCount: 2,
    mineCountBase: 3,
    maxMines: 7,
    mineSpeed: 1.05,
    beaconsPerSector: 5,
    scoreMultiplier: 1,
  },
  standard: {
    id: "standard",
    label: "STANDARD",
    initialLives: 3,
    maxLives: 5,
    gravityStrength: 24,
    baseWellCount: 2,
    maxWellCount: 3,
    mineCountBase: 4,
    maxMines: 9,
    mineSpeed: 1.45,
    beaconsPerSector: 6,
    scoreMultiplier: 1,
  },
  ace: {
    id: "ace",
    label: "ACE",
    initialLives: 2,
    maxLives: 4,
    gravityStrength: 30,
    baseWellCount: 2,
    maxWellCount: 3,
    mineCountBase: 6,
    maxMines: 12,
    mineSpeed: 1.95,
    beaconsPerSector: 7,
    scoreMultiplier: 1.5,
  },
};

export const DIFFICULTY_ORDER: Difficulty[] = ["cadet", "standard", "ace"];

const COMBO_WINDOW_FRAMES = 280; // ~4.6 seconds at 60fps

function wrapEntity(
  entity: { x: number; y: number; radius: number },
  width: number,
  height: number,
) {
  const r = entity.radius;
  if (entity.x < -r) entity.x = width + r;
  else if (entity.x > width + r) entity.x = -r;
  if (entity.y < -r) entity.y = height + r;
  else if (entity.y > height + r) entity.y = -r;
}

/**
 * Keeps beacons and mines from sinking inside a singularity's event horizon.
 */
function deflectFromEventHorizons(
  entity: { x: number; y: number; vx: number; vy: number; radius: number },
  wells: GravityWell[],
  extraPad: number,
) {
  for (const well of wells) {
    const dx = entity.x - well.x;
    const dy = entity.y - well.y;
    const dist = Math.hypot(dx, dy);
    const minDist = well.radius + entity.radius + extraPad;
    if (dist < minDist && dist > 0.001) {
      const nx = dx / dist;
      const ny = dy / dist;
      entity.x = well.x + nx * minDist;
      entity.y = well.y + ny * minDist;

      const dot = entity.vx * nx + entity.vy * ny;
      if (dot < 0) {
        entity.vx -= 2 * dot * nx;
        entity.vy -= 2 * dot * ny;
      }
    }
  }
}

function createSectorWells(state: OuterRimState): GravityWell[] {
  const cfg = DIFFICULTY_CONFIGS[state.difficulty];
  const desiredCount = Math.min(
    cfg.maxWellCount,
    cfg.baseWellCount + Math.floor((state.sector - 1) / 2),
  );

  const wells: GravityWell[] = [];
  const minDim = Math.min(state.width, state.height);
  const padX = Math.max(110, state.width * 0.18);
  const padY = Math.max(110, state.height * 0.22);
  const influenceRadius = Math.max(135, Math.min(200, minDim * 0.28));

  for (let i = 0; i < desiredCount; i++) {
    let placed: GravityWell | null = null;

    for (let attempt = 0; attempt < 40; attempt++) {
      const x = padX + Math.random() * Math.max(40, state.width - padX * 2);
      const y = padY + Math.random() * Math.max(40, state.height - padY * 2);
      const radius = 19 + Math.random() * 5;

      const distToProbe = Math.hypot(x - state.probe.x, y - state.probe.y);
      if (distToProbe < radius + 110) continue;

      const tooCloseToOther = wells.some(
        (other) => Math.hypot(x - other.x, y - other.y) < 210,
      );
      if (tooCloseToOther) continue;

      placed = {
        x,
        y,
        radius,
        influenceRadius,
        strength: cfg.gravityStrength * (0.92 + Math.random() * 0.16),
        phase: Math.random() * Math.PI * 2,
      };
      break;
    }

    if (!placed) {
      const offsetRatio = desiredCount === 1 ? 0.5 : (i + 1) / (desiredCount + 1);
      const fallbackX = state.width * offsetRatio;
      const fallbackY = state.height * (i % 2 === 0 ? 0.36 : 0.64);
      placed = {
        x: fallbackX,
        y: fallbackY,
        radius: 20,
        influenceRadius,
        strength: cfg.gravityStrength,
        phase: i * 1.4,
      };
    }

    wells.push(placed);
  }

  return wells;
}

function spawnBeaconSafe(state: OuterRimState): PulsarBeacon {
  const pad = 54;
  for (let attempt = 0; attempt < 40; attempt++) {
    const x = pad + Math.random() * Math.max(40, state.width - pad * 2);
    const y = pad + Math.random() * Math.max(40, state.height - pad * 2);

    const inWell = state.wells.some(
      (w) => Math.hypot(x - w.x, y - w.y) < w.radius + 36,
    );
    const nearProbe =
      Math.hypot(x - state.probe.x, y - state.probe.y) < 70;
    if (!inWell && !nearProbe) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.55 + Math.random() * 0.65;
      return {
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 14,
        phase: Math.random() * Math.PI * 2,
        basePoints: 150,
      };
    }
  }

  const angle = Math.random() * Math.PI * 2;
  return {
    x: state.width * 0.25,
    y: state.height * 0.25,
    vx: Math.cos(angle) * 0.7,
    vy: Math.sin(angle) * 0.7,
    radius: 14,
    phase: 0,
    basePoints: 150,
  };
}

function spawnMineSafe(state: OuterRimState): VoidMine {
  const cfg = DIFFICULTY_CONFIGS[state.difficulty];
  const speedScale = cfg.mineSpeed * (1 + (state.sector - 1) * 0.08);
  const edge = Math.floor(Math.random() * 4);

  let x = 20;
  let y = 20;
  for (let attempt = 0; attempt < 30; attempt++) {
    if (edge === 0) {
      x = Math.random() * state.width;
      y = 24;
    } else if (edge === 1) {
      x = state.width - 24;
      y = Math.random() * state.height;
    } else if (edge === 2) {
      x = Math.random() * state.width;
      y = state.height - 24;
    } else {
      x = 24;
      y = Math.random() * state.height;
    }

    const clearProbe = Math.hypot(x - state.probe.x, y - state.probe.y) > 130;
    const clearWells = state.wells.every(
      (w) => Math.hypot(x - w.x, y - w.y) > w.radius + 45,
    );
    if (clearProbe && clearWells) break;
  }

  const angle = Math.random() * Math.PI * 2;
  const speed = (0.75 + Math.random() * 0.85) * speedScale;
  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius: 11,
    angle: Math.random() * Math.PI * 2,
    spinSpeed: (Math.random() > 0.5 ? 1 : -1) * (0.025 + Math.random() * 0.03),
    repelledFrames: 0,
  };
}

export function spawnSector(state: OuterRimState) {
  const cfg = DIFFICULTY_CONFIGS[state.difficulty];
  state.wells = createSectorWells(state);

  // Ensure probe isn't parked inside a new well's event horizon
  const unsafe = state.wells.some(
    (w) => Math.hypot(state.probe.x - w.x, state.probe.y - w.y) < w.radius + 55,
  );
  if (unsafe) {
    const safe = findSafeSpawnPoint(state);
    state.probe.x = safe.x;
    state.probe.y = safe.y;
    state.probe.vx = 0;
    state.probe.vy = 0;
    state.probe.trail = [];
  }
  state.probe.invulnFrames = Math.max(state.probe.invulnFrames, 75);

  state.beacons = [];
  for (let i = 0; i < cfg.beaconsPerSector; i++) {
    state.beacons.push(spawnBeaconSafe(state));
  }

  state.mines = [];
  const mineTotal = Math.min(
    cfg.maxMines,
    cfg.mineCountBase + (state.sector - 1),
  );
  for (let i = 0; i < mineTotal; i++) {
    state.mines.push(spawnMineSafe(state));
  }
}

export function initOuterRimState(
  width: number,
  height: number,
  difficulty: Difficulty = "standard",
): OuterRimState {
  const cfg = DIFFICULTY_CONFIGS[difficulty];

  let storedHighScore = 0;
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(HIGH_SCORE_STORAGE_KEY);
      if (raw) storedHighScore = parseInt(raw, 10) || 0;
    } catch {
      // Ignore storage access errors
    }
  }

  const state: OuterRimState = {
    width,
    height,
    difficulty,
    probe: createProbe(width / 2, height / 2),
    wells: [],
    beacons: [],
    mines: [],
    shockwaves: [],
    particles: [],
    callouts: [],
    score: 0,
    highScore: storedHighScore,
    lives: cfg.initialLives,
    sector: 1,
    comboStreak: 0,
    comboTimer: 0,
    comboMaxTimer: COMBO_WINDOW_FRAMES,
    lastMultiplier: 1,
    inSlingshotZone: false,
    paused: false,
    gameOver: false,
    frameCount: 0,
  };

  spawnSector(state);
  return state;
}

function persistHighScore(state: OuterRimState) {
  if (state.score > state.highScore) {
    state.highScore = state.score;
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(HIGH_SCORE_STORAGE_KEY, state.score.toString());
      } catch {
        // Ignore storage errors
      }
    }
  }
}

export function updateOuterRimFrame(
  state: OuterRimState,
  controls: OuterRimControls,
  dtMs = 1000 / 60,
): FrameEvents {
  const events: FrameEvents = {
    pulsed: false,
    captured: false,
    hit: false,
    sectorCleared: false,
    gameOver: false,
  };

  if (state.paused || state.gameOver) return events;

  const dtScale = Math.min(Math.max(dtMs, 0), 50) / (1000 / 60);
  const cfg = DIFFICULTY_CONFIGS[state.difficulty];
  const gravityScale = 1 + (state.sector - 1) * 0.05;
  state.frameCount++;

  // 1. Update Gravity Wells animation phase
  for (const well of state.wells) {
    well.phase += 0.035 * dtScale;
  }

  // 2. Update Probe (rotation, thrust, inverse-distance gravity pull)
  updateProbe(
    state.probe,
    controls,
    state.wells,
    gravityScale,
    state.width,
    state.height,
    dtScale,
  );
  state.inSlingshotZone = isWithinGravityInfluence(
    state.probe.x,
    state.probe.y,
    state.wells,
  );

  // 3. Repulsor Pulse activation
  if (controls.pulse && triggerRepulsorPulse(state)) {
    events.pulsed = true;
  }

  // 4. Update Pulsar Beacons
  for (const beacon of state.beacons) {
    beacon.x += beacon.vx * dtScale;
    beacon.y += beacon.vy * dtScale;
    beacon.phase += 0.055 * dtScale;
    deflectFromEventHorizons(beacon, state.wells, 14);
    wrapEntity(beacon, state.width, state.height);
  }

  // 5. Update Void Mines (patrol + gentle damping back to cruising speed after pulse)
  const cruiseSpeed = cfg.mineSpeed * (1 + (state.sector - 1) * 0.08) * 1.45;
  const mineDamping = Math.pow(0.965, dtScale);
  for (const mine of state.mines) {
    mine.x += mine.vx * dtScale;
    mine.y += mine.vy * dtScale;
    mine.angle += mine.spinSpeed * dtScale;
    if (mine.repelledFrames > 0) {
      mine.repelledFrames = Math.max(0, mine.repelledFrames - dtScale);
    }
    const speed = Math.hypot(mine.vx, mine.vy);
    if (speed > cruiseSpeed * 1.4) {
      mine.vx *= mineDamping;
      mine.vy *= mineDamping;
    }
    deflectFromEventHorizons(mine, state.wells, 8);
    wrapEntity(mine, state.width, state.height);
  }

  // 6. Update Shockwaves, Particles, Callouts
  for (let i = state.shockwaves.length - 1; i >= 0; i--) {
    const sw = state.shockwaves[i];
    sw.life -= dtScale;
    const progress = Math.min(1, Math.max(0, 1 - sw.life / sw.maxLife));
    sw.radius = sw.maxRadius * (0.15 + 0.85 * (1 - (1 - progress) * (1 - progress)));
    if (sw.life <= 0) state.shockwaves.splice(i, 1);
  }

  const particleDamping = Math.pow(0.97, dtScale);
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dtScale;
    p.y += p.vy * dtScale;
    p.vx *= particleDamping;
    p.vy *= particleDamping;
    p.life -= dtScale;
    if (p.life <= 0) state.particles.splice(i, 1);
  }

  for (let i = state.callouts.length - 1; i >= 0; i--) {
    const c = state.callouts[i];
    c.y += c.vy * dtScale;
    c.life -= dtScale;
    if (c.life <= 0) state.callouts.splice(i, 1);
  }

  // 7. Combo Timer Decay
  if (state.comboTimer > 0) {
    state.comboTimer = Math.max(0, state.comboTimer - dtScale);
    if (state.comboTimer <= 0) {
      state.comboStreak = 0;
      state.lastMultiplier = 1;
    }
  }

  // 8. Check Beacon Intercepts
  const probeSpeed = Math.hypot(state.probe.vx, state.probe.vy);
  for (let i = state.beacons.length - 1; i >= 0; i--) {
    const beacon = state.beacons[i];
    if (
      circleCollision(
        state.probe.x,
        state.probe.y,
        state.probe.radius + 3,
        beacon.x,
        beacon.y,
        beacon.radius,
      )
    ) {
      state.beacons.splice(i, 1);
      state.comboStreak = Math.min(8, state.comboStreak + 1);
      state.comboTimer = state.comboMaxTimer;

      const speedBonus = Math.min(1.5, Math.max(0, (probeSpeed - 2.2) * 0.28));
      const slingshotBonus = state.inSlingshotZone ? 0.5 : 0;
      const streakBonus = (state.comboStreak - 1) * 0.35;
      const multiplier = Math.min(
        5,
        Number((1 + streakBonus + speedBonus + slingshotBonus).toFixed(1)),
      );
      state.lastMultiplier = multiplier;

      const points = Math.round(
        beacon.basePoints * multiplier * cfg.scoreMultiplier,
      );
      state.score += points;
      persistHighScore(state);

      state.shockwaves.push({
        x: beacon.x,
        y: beacon.y,
        radius: 6,
        maxRadius: 56,
        life: 18,
        maxLife: 18,
        colorKey: "green",
      });
      state.particles.push(...spawnParticles(beacon.x, beacon.y, "green", 14, 1.1));
      state.callouts.push({
        x: beacon.x,
        y: beacon.y - 12,
        vy: -0.55,
        text:
          state.inSlingshotZone || speedBonus > 0.4
            ? `+${points} SLING x${multiplier.toFixed(1)}`
            : `+${points} x${multiplier.toFixed(1)}`,
        life: 48,
        maxLife: 48,
        colorKey: "green",
      });

      events.captured = true;
    }
  }

  // 9. Check Hazards: Singularity Event Horizons & Void Mines
  if (state.probe.invulnFrames <= 0) {
    let hitHazard = false;

    for (const well of state.wells) {
      if (
        circleCollision(
          state.probe.x,
          state.probe.y,
          state.probe.radius * 0.85,
          well.x,
          well.y,
          well.radius,
        )
      ) {
        hitHazard = true;
        break;
      }
    }

    if (!hitHazard) {
      for (let i = state.mines.length - 1; i >= 0; i--) {
        const mine = state.mines[i];
        if (
          circleCollision(
            state.probe.x,
            state.probe.y,
            state.probe.radius * 0.88,
            mine.x,
            mine.y,
            mine.radius,
          )
        ) {
          hitHazard = true;
          state.mines.splice(i, 1);
          state.mines.push(spawnMineSafe(state));
          break;
        }
      }
    }

    if (hitHazard) {
      state.lives--;
      state.comboStreak = 0;
      state.comboTimer = 0;
      state.lastMultiplier = 1;
      events.hit = true;

      state.particles.push(
        ...spawnParticles(state.probe.x, state.probe.y, "red", 24, 1.4),
      );
      state.shockwaves.push({
        x: state.probe.x,
        y: state.probe.y,
        radius: 8,
        maxRadius: 72,
        life: 22,
        maxLife: 22,
        colorKey: "red",
      });

      if (state.lives <= 0) {
        state.gameOver = true;
        persistHighScore(state);
        events.gameOver = true;
      } else {
        const safe = findSafeSpawnPoint(state);
        state.probe.x = safe.x;
        state.probe.y = safe.y;
        state.probe.vx = 0;
        state.probe.vy = 0;
        state.probe.angle = -Math.PI / 2;
        state.probe.invulnFrames = 115;
        state.probe.trail = [];
      }
    }
  }

  // 10. Advance Sector when all beacons are intercepted
  if (!state.gameOver && state.beacons.length === 0) {
    state.sector++;
    const sectorBonus = Math.round(250 * state.sector * cfg.scoreMultiplier);
    state.score += sectorBonus;
    persistHighScore(state);

    if (state.lives < cfg.maxLives) {
      state.lives++;
    }

    state.callouts.push({
      x: state.width / 2,
      y: state.height / 2 - 36,
      vy: -0.35,
      text: `SECTOR ${state.sector.toString().padStart(2, "0")} LOCKED +${sectorBonus}`,
      life: 70,
      maxLife: 70,
      colorKey: "amber",
    });

    spawnSector(state);
    events.sectorCleared = true;
  }

  return events;
}
