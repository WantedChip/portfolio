/**
 * components/outer-rim/engine/physics.ts
 *
 * Physics helpers for Outer Rim:
 *   - Reconnaissance probe movement, inverse-distance clamped gravity,
 *     screen wrapping with clean trajectory trail breaks.
 *   - Repulsor Pulse radial shockwave & mine deflection.
 *   - Safe spawn coordinate search & circle collision checks.
 */

import {
  GravityWell,
  OuterRimControls,
  OuterRimState,
  Particle,
  Probe,
  TokenColorKey,
} from "./types";

const ROTATION_SPEED = 0.064;
const THRUST_ACCEL = 0.165;
const SPACE_DAMPING = 0.992;
const MAX_PROBE_SPEED = 8.8;
const MAX_GRAV_ACCEL_PER_WELL = 0.24;
const TOTAL_GRAV_ACCEL_CAP = 0.36;
const PULSE_COOLDOWN_FRAMES = 135;
const PULSE_RADIUS = 190;
const PULSE_KNOCKBACK = 7.5;
const TRAIL_MAX_LENGTH = 26;

export function createProbe(x: number, y: number): Probe {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    radius: 11,
    angle: -Math.PI / 2,
    thrusting: false,
    invulnFrames: 90,
    pulseCooldown: 0,
    pulseMaxCooldown: PULSE_COOLDOWN_FRAMES,
    trail: [],
  };
}

export function circleCollision(
  ax: number,
  ay: number,
  ar: number,
  bx: number,
  by: number,
  br: number,
): boolean {
  const dx = ax - bx;
  const dy = ay - by;
  const rSum = ar + br;
  return dx * dx + dy * dy < rSum * rSum;
}

export function isWithinGravityInfluence(
  x: number,
  y: number,
  wells: GravityWell[],
): boolean {
  for (const well of wells) {
    const dx = well.x - x;
    const dy = well.y - y;
    if (dx * dx + dy * dy <= well.influenceRadius * well.influenceRadius) {
      return true;
    }
  }
  return false;
}

/**
 * Computes net inverse-distance gravitational acceleration vector,
 * softened and clamped so slingshots stay fun and escapable.
 */
export function computeGravityPull(
  x: number,
  y: number,
  wells: GravityWell[],
  gravityScale: number,
): { ax: number; ay: number } {
  let ax = 0;
  let ay = 0;

  for (const well of wells) {
    const dx = well.x - x;
    const dy = well.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) continue;

    // Smooth falloff beyond 1.5x influenceRadius so distant wells don't clutter drift
    const maxPullRange = well.influenceRadius * 1.55;
    if (dist > maxPullRange) continue;

    const falloff = 1 - Math.max(0, (dist - well.influenceRadius) / (maxPullRange - well.influenceRadius));
    const softDist = Math.max(dist, well.radius + 16);
    const mag = Math.min(
      MAX_GRAV_ACCEL_PER_WELL,
      ((well.strength * gravityScale) / (softDist + 22)) * falloff,
    );

    ax += (dx / dist) * mag;
    ay += (dy / dist) * mag;
  }

  const totalMag = Math.hypot(ax, ay);
  if (totalMag > TOTAL_GRAV_ACCEL_CAP) {
    ax = (ax / totalMag) * TOTAL_GRAV_ACCEL_CAP;
    ay = (ay / totalMag) * TOTAL_GRAV_ACCEL_CAP;
  }

  return { ax, ay };
}

export function updateProbe(
  probe: Probe,
  controls: OuterRimControls,
  wells: GravityWell[],
  gravityScale: number,
  width: number,
  height: number,
  dtScale = 1,
) {
  if (controls.left) probe.angle -= ROTATION_SPEED * dtScale;
  if (controls.right) probe.angle += ROTATION_SPEED * dtScale;

  probe.thrusting = controls.thrust;
  if (controls.thrust) {
    probe.vx += Math.cos(probe.angle) * THRUST_ACCEL * dtScale;
    probe.vy += Math.sin(probe.angle) * THRUST_ACCEL * dtScale;
  }

  const grav = computeGravityPull(probe.x, probe.y, wells, gravityScale);
  probe.vx += grav.ax * dtScale;
  probe.vy += grav.ay * dtScale;

  const damping = Math.pow(SPACE_DAMPING, dtScale);
  probe.vx *= damping;
  probe.vy *= damping;

  const speed = Math.hypot(probe.vx, probe.vy);
  if (speed > MAX_PROBE_SPEED) {
    probe.vx = (probe.vx / speed) * MAX_PROBE_SPEED;
    probe.vy = (probe.vy / speed) * MAX_PROBE_SPEED;
  }

  probe.x += probe.vx * dtScale;
  probe.y += probe.vy * dtScale;

  let wrapped = false;
  const r = probe.radius;
  if (probe.x < -r) {
    probe.x = width + r;
    wrapped = true;
  } else if (probe.x > width + r) {
    probe.x = -r;
    wrapped = true;
  }
  if (probe.y < -r) {
    probe.y = height + r;
    wrapped = true;
  } else if (probe.y > height + r) {
    probe.y = -r;
    wrapped = true;
  }

  probe.trail.push({ x: probe.x, y: probe.y, breakSegment: wrapped });
  if (probe.trail.length > TRAIL_MAX_LENGTH) {
    probe.trail.shift();
  }

  if (probe.invulnFrames > 0) {
    probe.invulnFrames = Math.max(0, probe.invulnFrames - dtScale);
  }
  if (probe.pulseCooldown > 0) {
    probe.pulseCooldown = Math.max(0, probe.pulseCooldown - dtScale);
  }
}

export function spawnParticles(
  x: number,
  y: number,
  colorKey: TokenColorKey,
  count: number,
  speedScale = 1,
): Particle[] {
  const out: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (0.6 + Math.random() * 2.4) * speedScale;
    const life = 18 + Math.floor(Math.random() * 24);
    out.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 0.9 + Math.random() * 1.1,
      life,
      maxLife: life,
      colorKey,
    });
  }
  return out;
}

/**
 * Fires the probe's radial Repulsor Pulse:
 *   - Expands a shockwave ring
 *   - Pushes nearby void mines strongly outward
 *   - Gives the probe a crisp directional boost along its heading
 */
export function triggerRepulsorPulse(state: OuterRimState): boolean {
  const { probe } = state;
  if (probe.pulseCooldown > 0) return false;

  probe.pulseCooldown = probe.pulseMaxCooldown;

  // Give the probe an emergency micro-boost along its facing vector
  probe.vx += Math.cos(probe.angle) * 2.1;
  probe.vy += Math.sin(probe.angle) * 2.1;

  state.shockwaves.push({
    x: probe.x,
    y: probe.y,
    radius: probe.radius + 4,
    maxRadius: PULSE_RADIUS,
    life: 24,
    maxLife: 24,
    colorKey: "amber",
  });

  state.particles.push(...spawnParticles(probe.x, probe.y, "amber", 14, 1.25));

  for (const mine of state.mines) {
    const dx = mine.x - probe.x;
    const dy = mine.y - probe.y;
    const dist = Math.hypot(dx, dy);
    if (dist < PULSE_RADIUS && dist > 0.01) {
      const proximity = 1 - dist / PULSE_RADIUS;
      const force = PULSE_KNOCKBACK * (0.45 + proximity * 0.85);
      mine.vx += (dx / dist) * force;
      mine.vy += (dy / dist) * force;
      mine.repelledFrames = 28;
    }
  }

  return true;
}

/**
 * Searches for safe respawn coordinates clear of gravity well horizons and void mines.
 */
export function findSafeSpawnPoint(state: OuterRimState): { x: number; y: number } {
  const marginX = Math.min(90, state.width * 0.16);
  const marginY = Math.min(90, state.height * 0.18);
  const candidates: Array<{ x: number; y: number }> = [
    { x: state.width / 2, y: state.height / 2 },
  ];

  const cols = 4;
  const rows = 3;
  for (let cx = 0; cx < cols; cx++) {
    for (let cy = 0; cy < rows; cy++) {
      const x =
        marginX +
        ((state.width - marginX * 2) * (cx + 0.5)) / cols;
      const y =
        marginY +
        ((state.height - marginY * 2) * (cy + 0.5)) / rows;
      candidates.push({ x, y });
    }
  }

  let best = candidates[0];
  let bestScore = -Infinity;

  for (const pt of candidates) {
    let minClearance = Infinity;
    for (const well of state.wells) {
      const d = Math.hypot(pt.x - well.x, pt.y - well.y) - well.radius - 42;
      if (d < minClearance) minClearance = d;
    }
    for (const mine of state.mines) {
      const d = Math.hypot(pt.x - mine.x, pt.y - mine.y) - mine.radius - 35;
      if (d < minClearance) minClearance = d;
    }
    if (minClearance > bestScore) {
      bestScore = minClearance;
      best = pt;
    }
  }

  return best;
}
