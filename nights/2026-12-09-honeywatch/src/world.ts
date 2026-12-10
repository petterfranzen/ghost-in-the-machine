// A fresh summer, and the hive triangle the whole run is played around.

import { BEE, HIVE, JAR, SUMMER } from './config.ts';
import { SpatialGrid } from './grid.ts';
import { scatterFlowers } from './meadow.ts';
import { makeRng, seedFrom } from './rng.ts';
import type { Bee, Hive, World } from './types.ts';

export const TRIANGLE = [Math.PI / 2, Math.PI * (7 / 6), Math.PI * (11 / 6)];

/** Where the three hives sit for a field of this size. */
export function hiveSpots(w: number, h: number): { x: number; y: number }[] {
  // The hives sit in the upper half, well clear of the field's middle, so a
  // first-run card or an upgrade offer never hides them.
  const cx = w / 2;
  const cy = h * 0.34;
  const r = Math.max(56, Math.min(w, h) * 0.17);
  return TRIANGLE.map((a) => ({ x: cx + Math.cos(a) * r, y: cy - Math.sin(a) * r }));
}

/** Move everything back inside a resized field, keeping what it held. */
export function fitToSize(w: World, nextW: number, nextH: number): void {
  const spots = hiveSpots(nextW, nextH);
  w.hives.forEach((hive, i) => {
    hive.x = spots[i].x;
    hive.y = spots[i].y;
  });
  const clamp = (p: { x: number; y: number }) => {
    p.x = Math.min(nextW - 12, Math.max(12, p.x));
    p.y = Math.min(nextH - 12, Math.max(12, p.y));
  };
  w.flowers.forEach(clamp);
  w.pests.forEach(clamp);
  w.motes.forEach(clamp);
  clamp(w.keeper);
  w.keeper.x = Math.min(nextW - 20, Math.max(20, w.keeper.x));
  w.keeper.y = Math.min(nextH - 20, Math.max(20, w.keeper.y));
  w.w = nextW;
  w.h = nextH;
}

export function makeBee(angle: number, hive: number, speed: number): Bee {
  return { angle, hive, speed, cooldown: 0 };
}

export function createWorld(seed: number, w: number, h: number): World {
  const rng = makeRng(seed);
  const spots = hiveSpots(w, h);
  const hives: Hive[] = spots.map((p) => ({ x: p.x, y: p.y, honey: HIVE.honey, max: HIVE.max, bitten: false }));
  const world: World = {
    seed,
    w,
    h,
    t: 0,
    keeper: { x: w / 2, y: h * 0.46 },
    move: { x: w / 2, y: h * 0.46, active: false },
    bees: [],
    pests: [],
    motes: [],
    flowers: scatterFlowers(rng, w, h, spots),
    hives,
    puffs: [],
    grid: new SpatialGrid(44),
    rng,
    nextId: 1,
    jar: 0,
    jarMax: JAR.start,
    nectarSaved: 0,
    upgrades: {},
    month: 0,
    monthT: 0,
    summerT: 0,
    spawnAcc: 0,
    swellT: SUMMER[0].swellEvery,
    over: false,
    won: false,
    paused: false,
    offer: [],
    stats: { stung: 0, bloomed: 0, jars: 0, motes: 0 },
  };
  world.bees = Array.from({ length: BEE.count }, (_, i) => makeBee((i / BEE.count) * Math.PI * 2, -1, BEE.speed));
  return world;
}

export function newSummer(w: number, h: number, salt = ""): World {
    return createWorld(seedFrom(`honeywatch-${salt}-${Date.now()}`), w, h);
}
