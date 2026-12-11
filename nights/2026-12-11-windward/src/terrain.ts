// The land: a single sunlit island, quiet hills rising from a shallow sea.
// heightAt() is the one source of truth — the mesh, the ring placements and
// the touchdown test all read it, so a ring never floats inside a hill.

import { fbm } from './rng.ts';

export const ISLAND_RADIUS = 1500;
export const SEA_LEVEL = 0;

export const clampHeight = (v: number, lo: number, hi: number): number =>
  v < lo ? lo : v > hi ? hi : v;

export function heightAt(x: number, z: number, seed: number): number {
  const d = Math.hypot(x, z) / ISLAND_RADIUS;
  const land = Math.max(0, 1 - d * d);
  const hills = fbm(x * 0.0017, z * 0.0017, seed, 4);
  const ridge = fbm(x * 0.00062, z * 0.00062, seed + 7, 3);
  return land * (13 + hills * 42) + land * ridge * 30 - (1 - land) * 70;
}

// Colour by height: sand at the waterline, warm grass, darker slopes, stone.
export function groundColour(x: number, z: number, h: number, seed: number): [number, number, number] {
  const dry = fbm(x * 0.004, z * 0.004, seed + 31, 3);
  if (h < 1.6) return [0.90, 0.84, 0.65];
  if (h < 10) return dry > 0.6 ? [0.72, 0.78, 0.44] : [0.52, 0.72, 0.38];
  if (h < 52) return dry > 0.62 ? [0.42, 0.62, 0.32] : [0.28, 0.53, 0.27];
  if (h < 72) return [0.38, 0.45, 0.33];
  return [0.56, 0.56, 0.57];
}
