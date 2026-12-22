// The yard's hits, as effects that watch the state from outside and never write
// to it. Each frame fx compares object identity with the last one: a shot that is
// new means the machine under its start point fired; a shot that has gone landed
// at tx, ty; a wagon whose hp has fallen was hit; a wagon that has left the rails
// was wrecked if its hp was gone, and leaked if it was not. A new run clears
// everything. The particles live in one fixed pool of 160, oldest reused, so a
// frame allocates nothing.
//
// `update.ts` is not touched: every event here is inferred from the state it
// leaves behind.

import { MACHINES, cellCentre } from './config.ts';
import { PATH_TILES, pointAt, shedsCentre } from './field.ts';
import { C, hash, paintShedFlash } from './paint.ts';
import { wagonInk } from './sprites.ts';
import type { GameState } from './state.ts';
import type { Machine, Shot, Vec, Wagon, WagonKey } from './types.ts';

/** Kept off the state, and out of the rules: only the drawing reads these. */
export interface Pen {
  /** A yard point as the board is drawn: turned on its side on a wide screen. */
  place(v: Vec): Vec;
  /** Note the area around a placed point that this frame drew over. */
  mark(p: Vec, r: number): void;
  /** Device pixels to a rule unit, for the widths the poster draws in pixels. */
  scale: number;
  wide: boolean;
}

const TAU = Math.PI * 2;
const POOL = 160;
const SAND_GRAINS = 60;
const GRAIN_EVERY = 0.08;

const SPARK_INK = '#F2B632';
const RING_INK = '#CFE6F7';
const BURST_EDGE = '#D2452F';
const PUFF_INK = '#F5E9CF';
const GOLD_INK = '#F6C445';
const SAND_INK = '#F1D9A0';

const KICK_LIFE = 0.14;
const HURT_LIFE = 0.12;
const GROW_LIFE = 0.18;
const SPARK_LIFE = 0.18;
const RING_LIFE = 0.16;
const BURST_GROW = 0.16;
const BURST_FADE = 0.26;
const WRECK_LIFE = 0.42;
const PUFF_LIFE = 0.38;
const DUST_LIFE = 0.3;
const GRAIN_LIFE = 0.5;
const SHAKE_LIFE = 0.22;
const FLASH_LIFE = 0.12;
const TINT_LIFE = 0.4;

/** How far the board shifts when a wagon leaks, in page pixels. */
const SHAKE_PX = 4;

type Kind = 'spark' | 'piece' | 'puff' | 'dust' | 'grain';

interface Particle {
  live: boolean;
  kind: Kind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  size: number;
  grow: number;
  life: number;
  max: number;
  ink: string;
}

interface Flare {
  live: boolean;
  kind: 'ring' | 'burst';
  x: number;
  y: number;
  r: number;
  life: number;
  max: number;
}

/** What fx remembers about a wagon it has seen, to notice when it goes. */
interface Track {
  hp: number;
  dist: number;
  key: WagonKey;
  golden: boolean;
}

const pool: Particle[] = Array.from({ length: POOL }, () => ({
  live: false, kind: 'spark' as Kind, x: 0, y: 0, vx: 0, vy: 0, angle: 0, spin: 0, size: 2, grow: 2, life: 0, max: 1, ink: SPARK_INK,
}));
const flares: Flare[] = Array.from({ length: 24 }, () => ({ live: false, kind: 'ring' as const, x: 0, y: 0, r: 4, life: 0, max: 1 }));
let cursor = 0;
let flareCursor = 0;
let roll = 2463534242;
/** A wobble of fx's own, so the scatter is not the rules' random numbers. */
const rnd = (): number => ((roll = (roll * 1664525 + 1013904223) >>> 0) / 4294967296);

let run = -1;
let reduced = false;
let lastShots: Shot[] = [];
let shake = 0;
let flash = 0;
let tint = 0;
/** Frames spent waiting to put back the last thing that was drawn. */
let linger = 0;
const kicks = new Map<number, number>();
const hurts = new Map<number, number>();
const grows = new Map<number, number>();
const levels = new Map<number, number>();
const tracks = new Map<number, Track>();
const timers = new Map<number, number>();
const sand = new Map<number, { level: number; pts: Vec[] }>();

// ---- taking a particle

function take(): Particle {
  const p = pool[cursor];
  cursor = (cursor + 1) % POOL;
  p.live = true;
  return p;
}

function flare(kind: 'ring' | 'burst', x: number, y: number, r: number, life: number): void {
  const f = flares[flareCursor];
  flareCursor = (flareCursor + 1) % flares.length;
  f.live = true;
  f.kind = kind;
  f.x = x;
  f.y = y;
  f.r = r;
  f.life = life;
  f.max = life;
}

// ---- what the rules just did

/** The machine whose square a shot started from: that is the one that fired. */
function machineAt(state: GameState, x: number, y: number): Machine | undefined {
  return state.machines.find((m) => {
    const p = cellCentre(m.cell.col, m.cell.row);
    return Math.hypot(p.x - x, p.y - y) < 1.5;
  });
}

function fired(state: GameState, s: Shot): void {
  const m = machineAt(state, s.x, s.y);
  if (m) kicks.set(m.id, 1);
}

function landed(s: Shot): void {
  if (s.kind === 'chock') hit(s.tx, s.ty);
  else if (s.kind === 'magnet') flare('ring', s.tx, s.ty, 18, RING_LIFE);
  else if (s.kind === 'fog') flare('burst', s.tx, s.ty, s.splash > 0 ? s.splash : 84, BURST_GROW + BURST_FADE);
}

/** Four chock sparks, thrown out from where the shot stopped. */
function hit(x: number, y: number): void {
  for (let i = 0; i < 4; i += 1) {
    const p = take();
    const a = rnd() * TAU;
    const v = 90 + rnd() * 70;
    p.kind = 'spark';
    p.x = x;
    p.y = y;
    p.vx = Math.cos(a) * v;
    p.vy = Math.sin(a) * v;
    p.size = 2;
    p.grow = 2;
    p.angle = 0;
    p.spin = 0;
    p.life = SPARK_LIFE;
    p.max = SPARK_LIFE;
    p.ink = SPARK_INK;
  }
}

/** A wagon wrecked: its own two colours thrown out, and puffs of dust over it. */
function wreck(t: Track): void {
  const q = pointAt(t.dist);
  const { a, b } = wagonInk(t.key, t.golden);
  const pieces = t.golden ? 14 : 7;
  for (let i = 0; i < pieces; i += 1) {
    const p = take();
    const ang = rnd() * TAU;
    const v = 60 + rnd() * 80;
    p.kind = 'piece';
    p.x = q.x;
    p.y = q.y;
    p.vx = Math.cos(ang) * v;
    p.vy = Math.sin(ang) * v;
    p.size = 4 + rnd() * 5;
    p.grow = p.size;
    p.angle = rnd() * TAU;
    p.spin = (rnd() - 0.5) * 14;
    p.life = WRECK_LIFE;
    p.max = WRECK_LIFE;
    p.ink = t.golden ? GOLD_INK : i % 2 ? b : a;
  }
  for (let i = 0; i < 3; i += 1) {
    const p = take();
    p.kind = 'puff';
    p.x = q.x + (rnd() - 0.5) * 12;
    p.y = q.y + (rnd() - 0.5) * 12;
    p.vx = (rnd() - 0.5) * 14;
    p.vy = (rnd() - 0.5) * 14;
    p.size = 4;
    p.grow = 14;
    p.angle = 0;
    p.spin = 0;
    p.life = PUFF_LIFE;
    p.max = PUFF_LIFE;
    p.ink = PUFF_INK;
  }
}

/** A ring of dust thrown out from a machine the moment it is built. */
function dust(p: Vec): void {
  for (let i = 0; i < 12; i += 1) {
    const g = take();
    const a = (i / 12) * TAU + rnd() * 0.3;
    const v = 26 + rnd() * 16;
    g.kind = 'dust';
    g.x = p.x;
    g.y = p.y;
    g.vx = Math.cos(a) * v;
    g.vy = Math.sin(a) * v;
    g.size = 2;
    g.grow = 2;
    g.angle = 0;
    g.spin = 0;
    g.life = DUST_LIFE;
    g.max = DUST_LIFE;
    g.ink = SAND_INK;
  }
}

/** The grit a sand drag's rails leave on the wagons crawling through them. */
function grit(x: number, y: number): void {
  for (let i = 0; i < 2; i += 1) {
    const p = take();
    p.kind = 'grain';
    p.x = x + (rnd() - 0.5) * 8;
    p.y = y + (rnd() - 0.5) * 8;
    p.vx = 0;
    p.vy = 0;
    p.size = 1.5;
    p.grow = 1.5;
    p.angle = 0;
    p.spin = 0;
    p.life = GRAIN_LIFE;
    p.max = GRAIN_LIFE;
    p.ink = SAND_INK;
  }
}

function leak(): void {
  flash = 1;
  tint = 1;
  if (!reduced) shake = 1;
}

/** How far a sand drag reaches: the same figure update.ts slows wagons at. */
const reachOf = (m: Machine): number => MACHINES[m.key].range * (1 + 0.12 * (m.level - 1)) * 60;

function underSand(state: GameState, w: Wagon): boolean {
  const q = pointAt(w.dist);
  return state.machines.some((m) => m.key === 'sander' && Math.hypot(cellCentre(m.cell.col, m.cell.row).x - q.x, cellCentre(m.cell.col, m.cell.row).y - q.y) <= reachOf(m));
}

// ---- the three things fx watches

function watchShots(state: GameState): void {
  for (const s of state.shots) if (!lastShots.includes(s)) fired(state, s);
  for (const s of lastShots) if (!state.shots.includes(s)) landed(s);
  lastShots = state.shots;
}

function watchWagons(state: GameState, dt: number): void {
  for (const w of state.wagons) {
    const held = tracks.get(w.id) ?? { hp: w.hp, dist: w.dist, key: w.key, golden: w.golden };
    if (w.hp < held.hp && !reduced) hurts.set(w.id, 1);
    held.hp = w.hp;
    held.dist = w.dist;
    held.key = w.key;
    held.golden = w.golden;
    tracks.set(w.id, held);

    if (reduced || !underSand(state, w)) continue;
    const waited = (timers.get(w.id) ?? 0) + dt;
    if (waited >= GRAIN_EVERY) {
      const q = pointAt(w.dist);
      grit(q.x, q.y);
    }
    timers.set(w.id, waited >= GRAIN_EVERY ? waited - GRAIN_EVERY : waited);
  }
  for (const [id, held] of tracks) {
    if (state.wagons.some((w) => w.id === id)) continue;
    tracks.delete(id);
    timers.delete(id);
    hurts.delete(id);
    if (held.hp <= 0) {
      if (!reduced) wreck(held);
    } else leak();
  }
}

function watchMachines(state: GameState, dt: number): void {
  void dt;
  for (const m of state.machines) {
    const level = levels.get(m.id);
    if (level === undefined || m.level > level) {
      if (!reduced) {
        grows.set(m.id, 1);
        dust(cellCentre(m.cell.col, m.cell.row));
      }
    }
    levels.set(m.id, m.level);
  }
  for (const id of [...levels.keys()]) {
    if (state.machines.some((m) => m.id === id)) continue;
    levels.delete(id);
    kicks.delete(id);
    grows.delete(id);
  }
}

// ---- the clock

function fall(map: Map<number, number>, by: number): void {
  for (const [id, v] of map) {
    const next = v - by;
    if (next <= 0) map.delete(id);
    else map.set(id, next);
  }
}

function age(dt: number): void {
  const drag = Math.exp(-3.2 * dt);
  for (const p of pool) {
    if (!p.live) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.live = false;
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'piece') {
      p.vx *= drag;
      p.vy *= drag;
    }
    p.angle += p.spin * dt;
  }
  for (const f of flares) {
    if (!f.live) continue;
    f.life -= dt;
    if (f.life <= 0) f.live = false;
  }
  shake = Math.max(0, shake - dt / SHAKE_LIFE);
  flash = Math.max(0, flash - dt / FLASH_LIFE);
  tint = Math.max(0, tint - dt / TINT_LIFE);
  fall(kicks, dt / KICK_LIFE);
  fall(hurts, dt / HURT_LIFE);
  fall(grows, dt / GROW_LIFE);
}

function live(): boolean {
  if (shake > 0 || flash > 0) return true;
  if (kicks.size || hurts.size || grows.size) return true;
  for (const p of pool) if (p.live) return true;
  for (const f of flares) if (f.live) return true;
  return false;
}

/**
 * Read one frame of the state. Called once a frame, before the board is drawn;
 * `dt` is how much world time that frame held. It never writes to the state.
 */
export function update(state: GameState, dt: number, soft: boolean): void {
  reduced = soft;
  if (state.run !== run) {
    run = state.run;
    for (const p of pool) p.live = false;
    for (const f of flares) f.live = false;
    kicks.clear();
    hurts.clear();
    grows.clear();
    levels.clear();
    tracks.clear();
    timers.clear();
    sand.clear();
    lastShots = [];
    shake = 0;
    flash = 0;
    tint = 0;
  }
  age(dt);
  watchShots(state);
  watchWagons(state, dt);
  watchMachines(state, dt);
  linger = live() ? 2 : Math.max(0, linger - 1);
}

/** True when there is nothing left to draw: the board may rest between waves. */
export const idle = (): boolean => linger === 0;

/** How the board is shifting from a leak, 1 down to 0 in 220 ms. */
export const quake = (): number => (reduced ? 0 : shake * SHAKE_PX);
/** How red the Sheds number is, from a leak: 1 down to 0 in 400 ms. */
export const stain = (): number => tint;
/** A machine losing its recoil, for render.ts to lay it back along its aim. */
export const kick = (id: number): number => kicks.get(id) ?? 0;
/** A wagon taking a hit, for render.ts to flash its body. */
export const hurt = (id: number): number => hurts.get(id) ?? 0;
/** A machine built or upgraded, 1 down to 0 in 180 ms. */
export const grow = (id: number): number => grows.get(id) ?? 0;

// ---- drawing

/** The 60 grains a sand drag scatters on the rails inside its reach, fixed until it is upgraded. */
function sandPoints(m: Machine): Vec[] {
  const held = sand.get(m.id);
  if (held && held.level === m.level) return held.pts;
  const centre = cellCentre(m.cell.col, m.cell.row);
  const r = reachOf(m);
  const on: Vec[] = [];
  for (let d = 0; d <= PATH_TILES; d += 0.05) {
    const q = pointAt(d);
    if (Math.hypot(q.x - centre.x, q.y - centre.y) <= r) on.push(q);
  }
  const pts: Vec[] = [];
  const n = Math.max(1, on.length);
  for (let i = 0; i < SAND_GRAINS; i += 1) {
    const q = on[Math.min(on.length - 1, Math.floor((i * n) / SAND_GRAINS))] ?? centre;
    pts.push({ x: q.x + (hash(m.id, i) - 0.5) * 22, y: q.y + (hash(m.id + 7, i) - 0.5) * 4 });
  }
  sand.set(m.id, { level: m.level, pts });
  return pts;
}

function dot(ctx: CanvasRenderingContext2D, pen: Pen, p: Particle, q: Vec): void {
  const r = p.kind === 'puff' ? p.size + (p.grow - p.size) * (1 - p.life / p.max) : p.size;
  pen.mark(q, r + 3);
  if (p.kind === 'piece') {
    const w = p.size;
    const h = p.size * 0.62;
    ctx.save();
    ctx.translate(q.x, q.y);
    ctx.rotate(p.angle);
    ctx.fillStyle = C.shadow;
    ctx.fillRect(-w / 2 + 2, -h / 2 + 2, w, h);
    ctx.fillStyle = p.ink;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
    return;
  }
  if (p.kind === 'puff') {
    ctx.globalAlpha = 0.5 * (p.life / p.max);
    ctx.fillStyle = p.ink;
    ctx.beginPath();
    ctx.arc(q.x, q.y, r, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  ctx.globalAlpha = Math.min(1, p.life / (p.kind === 'spark' ? p.max : 0.18));
  ctx.fillStyle = p.ink;
  ctx.fillRect(q.x - p.size / 2, q.y - p.size / 2, p.size, p.size);
  ctx.globalAlpha = 1;
}

function shape(ctx: CanvasRenderingContext2D, pen: Pen, f: Flare): void {
  const q = pen.place({ x: f.x, y: f.y });
  const age = f.max - f.life;
  if (f.kind === 'ring') {
    const r = 4 + (f.r - 4) * (1 - f.life / f.max);
    pen.mark(q, r + 5);
    ctx.globalAlpha = 1 - f.life / f.max;
    ctx.strokeStyle = RING_INK;
    ctx.lineWidth = 3 / pen.scale;
    ctx.beginPath();
    ctx.arc(q.x, q.y, r, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
    return;
  }
  // The fog signal's burst: out to the radius it really splashed at, then away.
  const r = f.r * Math.min(1, age / BURST_GROW);
  const fade = age <= BURST_GROW ? 1 : Math.max(0, 1 - (age - BURST_GROW) / BURST_FADE);
  pen.mark(q, r + 6);
  ctx.beginPath();
  ctx.arc(q.x, q.y, r, 0, TAU);
  ctx.globalAlpha = 0.55 * fade;
  ctx.fillStyle = '#F5E9CF';
  ctx.fill();
  ctx.globalAlpha = fade;
  ctx.strokeStyle = BURST_EDGE;
  ctx.lineWidth = 3 / pen.scale;
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** Everything the effects add to this frame, on top of the yard. */
export function draw(ctx: CanvasRenderingContext2D, pen: Pen, state: GameState): void {
  if (!reduced) {
    ctx.fillStyle = SAND_INK;
    ctx.globalAlpha = 0.8;
    for (const m of state.machines) {
      if (m.key !== 'sander') continue;
      for (const v of sandPoints(m)) {
        const q = pen.place(v);
        pen.mark(q, 3);
        ctx.fillRect(q.x - 0.75, q.y - 0.75, 1.5, 1.5);
      }
    }
    ctx.globalAlpha = 1;
    for (const p of pool) if (p.live) dot(ctx, pen, p, pen.place({ x: p.x, y: p.y }));
    for (const f of flares) if (f.live) shape(ctx, pen, f);
  }
  if (flash > 0) {
    const p = pen.place(shedsCentre);
    pen.mark(p, 40);
    paintShedFlash(ctx, p, pen.wide, flash);
  }
}
