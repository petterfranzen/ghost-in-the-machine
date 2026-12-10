// The field itself: flowers and grass tufts, scattered from the seed.

import { FIELD } from './config.ts';
import type { Rng } from './rng.ts';
import type { Flower } from './types.ts';

const EDGE = 26;

/** How many buds a meadow of this size wants: the nectar stays a walk away. */
export function flowerCount(w: number, h: number): number {
  return Math.max(FIELD.flowers[0], Math.min(FIELD.flowers[1], Math.round((w * h) / 9000)));
}

/** Flower buds across the meadow, kept off the hives and the very edge. */
export function scatterFlowers(rng: Rng, w: number, h: number, hives: { x: number; y: number }[]): Flower[] {
  const flowers: Flower[] = [];
  const wanted = flowerCount(w, h);
  const tries = wanted * 12;
  for (let i = 0; i < tries && flowers.length < wanted; i += 1) {
    const x = rng.range(EDGE, w - EDGE);
    const y = rng.range(EDGE, h - EDGE);
    if (hives.some((c) => Math.hypot(c.x - x, c.y - y) < 62)) continue;
    const near = flowers.some((f) => Math.hypot(f.x - x, f.y - y) < 26);
    if (near) continue;
    flowers.push({ x, y, kind: Math.floor(rng.next() * 3), open: 0, pulse: 0, cool: 0, ready: false });
  }
  return flowers;
}

/** Grass tufts, for the mown texture. Returned once and drawn as a field. */
export function scatterTufts(rng: Rng, w: number, h: number, count: number): { x: number; y: number; len: number }[] {
  const tufts: { x: number; y: number; len: number }[] = [];
  for (let i = 0; i < count; i += 1) {
    tufts.push({ x: rng.range(0, w), y: rng.range(0, h), len: rng.range(3, 7) });
  }
  return tufts;
}
