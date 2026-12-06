/**
 * components/outer-rim/engine/types.ts
 *
 * Shared TypeScript types for the Outer Rim: Gravitational Drift & Signal Intercept
 * Canvas 2D physics engine.
 */

export type Difficulty = "cadet" | "standard" | "ace";

export type TokenColorKey = "amber" | "green" | "red" | "primary" | "muted";

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  initialLives: number;
  maxLives: number;
  gravityStrength: number;
  baseWellCount: number;
  maxWellCount: number;
  mineCountBase: number;
  maxMines: number;
  mineSpeed: number;
  beaconsPerSector: number;
  scoreMultiplier: number;
}

export interface TrailNode {
  x: number;
  y: number;
  breakSegment?: boolean;
}

export interface Probe {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  thrusting: boolean;
  invulnFrames: number;
  pulseCooldown: number;
  pulseMaxCooldown: number;
  trail: TrailNode[];
}

export interface GravityWell {
  x: number;
  y: number;
  radius: number;          // Event horizon collision radius
  influenceRadius: number; // Gravitational capture & slingshot zone radius
  strength: number;        // Gravitational pull constant
  phase: number;           // Ring oscillation phase
}

export interface PulsarBeacon {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  basePoints: number;
}

export interface VoidMine {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  spinSpeed: number;
  repelledFrames: number;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  colorKey: TokenColorKey;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  colorKey: TokenColorKey;
}

export interface FloatingCallout {
  x: number;
  y: number;
  vy: number;
  text: string;
  life: number;
  maxLife: number;
  colorKey: TokenColorKey;
}

export interface OuterRimControls {
  left: boolean;
  right: boolean;
  thrust: boolean;
  pulse: boolean;
}

export interface FrameEvents {
  pulsed: boolean;
  captured: boolean;
  hit: boolean;
  sectorCleared: boolean;
  gameOver: boolean;
}

export interface OuterRimState {
  width: number;
  height: number;
  difficulty: Difficulty;
  probe: Probe;
  wells: GravityWell[];
  beacons: PulsarBeacon[];
  mines: VoidMine[];
  shockwaves: ShockwaveRing[];
  particles: Particle[];
  callouts: FloatingCallout[];
  score: number;
  highScore: number;
  lives: number;
  sector: number;
  comboStreak: number;
  comboTimer: number;
  comboMaxTimer: number;
  lastMultiplier: number;
  inSlingshotZone: boolean;
  paused: boolean;
  gameOver: boolean;
  frameCount: number;
}
