// Waves of pests in from the field edges, month by month.

import { MAX_PESTS, OPENING, PEST, SUMMER } from './config.ts';
import type { Rng } from './rng.ts';
import type { Pest, World } from './types.ts';

/** A point just off one of the four edges, so swarms walk in from the field. */
function edgePoint(w: World, rng: Rng): { x: number; y: number } {
  const side = Math.floor(rng.next() * 4);
  if (side === 0) return { x: rng.range(0, w.w), y: -10 };
  if (side === 1) return { x: w.w + 10, y: rng.range(0, w.h) };
  if (side === 2) return { x: rng.range(0, w.w), y: w.h + 10 };
  return { x: -10, y: rng.range(0, w.h) };
}

export function spawnPest(w: World, rng: Rng, kind: Pest['kind']): void {
  if (w.pests.length >= MAX_PESTS) return;
  const profile = PEST[kind];
  const at = edgePoint(w, rng);
  w.pests.push({
    id: w.nextId,
    kind,
    x: at.x,
    y: at.y,
    vx: 0,
    vy: 0,
    hp: profile.hp,
    maxHp: profile.hp,
    wobble: rng.range(0, Math.PI * 2),
    biting: false,
    lured: false,
    patience: profile.patience,
  });
  w.nextId += 1;
}

/** One pest of the month's mix. */
export function spawnMixed(w: World, rng: Rng): void {
  const month = SUMMER[w.month];
  const kind = rng.next() < month.aphidShare ? 'aphid' : 'beetle';
  spawnPest(w, rng, kind as Pest['kind']);
}

export function spawnSwell(w: World, rng: Rng, count: number): void {
  for (let i = 0; i < count; i += 1) spawnMixed(w, rng);
}

/** The month's steady trickle and its end-of-month swarm. */
export function stepSpawns(w: World, dt: number, rng: Rng): void {
  const month = SUMMER[w.month];
  if (!month) return;
  // June's first minute is damped: a slower trickle and a half-size first swell.
  const opening = w.month === 0 && w.monthT < OPENING.seconds;
  const rate = month.spawnPerSecond * (opening ? OPENING.spawnScale : 1);
  w.spawnAcc += rate * dt;
  while (w.spawnAcc >= 1) {
    w.spawnAcc -= 1;
    spawnMixed(w, rng);
  }
  w.swellT -= dt;
  if (w.swellT <= 0) {
    w.swellT = month.swellEvery;
    const count = opening ? Math.max(1, Math.round(month.swell * OPENING.swellScale)) : month.swell;
    spawnSwell(w, rng, count);
  }
}

/**
 * Move the summer calendar on. Returns true on the day August ends, which is
 * the day the run is won.
 */
export function stepCalendar(w: World, dt: number): boolean {
  const month = SUMMER[w.month];
  if (!month) return true;
  w.monthT += dt;
  w.summerT += dt;
  if (w.monthT < month.seconds) return false;
  w.monthT -= month.seconds;
  w.month += 1;
  if (w.month >= SUMMER.length) {
    w.month = SUMMER.length - 1;
    w.monthT = SUMMER[w.month].seconds;
    return true;
  }
  w.swellT = SUMMER[w.month].swellEvery;
  return false;
}

/** How far through the summer we are, 0 at the start of June and 1 at the end. */
export function summerFraction(w: World): number {
  const total = SUMMER.reduce((sum, m) => sum + m.seconds, 0);
  const before = SUMMER.slice(0, w.month).reduce((sum, m) => sum + m.seconds, 0);
  const now = before + Math.min(w.monthT, SUMMER[w.month].seconds);
  return Math.min(1, now / total);
}
