import { WORLD, GRAVITY, MOTE_REST_SPEED } from './world.js';
import type { Bough, Leaf, Mote, Segment, Blossom } from './types.js';

export interface Hit {
  blossom: Blossom | null;
  leaf: Leaf | null;
  segment: Segment | null;
}

function reflect(mote: Mote, nx: number, ny: number, restitution: number): void {
  const dot = mote.vx * nx + mote.vy * ny;
  if (dot > 0) return;
  mote.vx -= (1 + restitution) * dot * nx;
  mote.vy -= (1 + restitution) * dot * ny;
  // A little tangential drag so bounces lose energy and never skate.
  mote.vx *= 0.985;
  mote.vy *= 0.985;
}

function circles(mote: Mote, list: readonly (Blossom | Leaf)[], out: Hit[]): void {
  for (const body of list) {
    const dx = mote.x - body.x;
    const dy = mote.y - body.y;
    const rr = mote.r + body.r;
    const d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr || d2 === 0) continue;
    const d = Math.sqrt(d2);
    const nx = dx / d;
    const ny = dy / d;
    mote.x = body.x + nx * rr;
    mote.y = body.y + ny * rr;
    reflect(mote, nx, ny, 0.82);
    out.push({ blossom: isBlossom(body) ? body : null, leaf: isBlossom(body) ? null : body, segment: null });
  }
}

function isBlossom(body: Blossom | Leaf): body is Blossom {
  return 'kind' in body;
}

function closestOnSegment(mote: Mote, s: Segment): { x: number; y: number; d: number } {
  const ex = s.bx - s.ax;
  const ey = s.by - s.ay;
  const len2 = ex * ex + ey * ey || 1;
  let t = ((mote.x - s.ax) * ex + (mote.y - s.ay) * ey) / len2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const x = s.ax + ex * t;
  const y = s.ay + ey * t;
  const d = Math.hypot(mote.x - x, mote.y - y);
  return { x, y, d };
}

function segments(mote: Mote, list: readonly Segment[], out: Hit[]): void {
  for (const s of list) {
    const c = closestOnSegment(mote, s);
    const rr = mote.r + s.thick * 0.5;
    if (c.d >= rr || c.d === 0) continue;
    const nx = (mote.x - c.x) / c.d;
    const ny = (mote.y - c.y) / c.d;
    mote.x = c.x + nx * rr;
    mote.y = c.y + ny * rr;
    reflect(mote, nx, ny, 0.66);
    out.push({ blossom: null, leaf: null, segment: s });
  }
}

function walls(mote: Mote): void {
  const w = WORLD.w;
  if (mote.x < mote.r) { mote.x = mote.r; reflect(mote, 1, 0, 0.8); }
  if (mote.x > w - mote.r) { mote.x = w - mote.r; reflect(mote, -1, 0, 0.8); }
  if (mote.y < mote.r) { mote.y = mote.r; reflect(mote, 0, 1, 0.7); }
}

// A blossom already in bloom no longer stops the pollen, so opening the bough
// clears fresh lanes through it.
export function solid(b: Blossom): boolean {
  return !(b.kind === 'petal' && b.open);
}

export function stepMote(mote: Mote, bough: Bough, wind: number, dt: number): Hit[] {
  const out: Hit[] = [];
  mote.vy += GRAVITY * dt;
  mote.vx += wind * dt;
  mote.x += mote.vx * dt;
  mote.y += mote.vy * dt;
  walls(mote);
  circles(mote, bough.blossoms.filter(solid), out);
  circles(mote, bough.leaves, out);
  segments(mote, bough.segments, out);
  return out;
}

export function speed(mote: Mote): number {
  return Math.hypot(mote.vx, mote.vy);
}

export function resting(mote: Mote): boolean {
  return mote.y > WORLD.h + 40 || (mote.age > 1.0 && mote.y > WORLD.h * 0.34 && speed(mote) < MOTE_REST_SPEED);
}

export function pushTrail(mote: Mote): void {
  const last = mote.trail[mote.trail.length - 1];
  if (last === undefined || Math.hypot(mote.x - last.x, mote.y - last.y) > 7) {
    mote.trail.push({ x: mote.x, y: mote.y });
    if (mote.trail.length > 22) mote.trail.shift();
  }
}
