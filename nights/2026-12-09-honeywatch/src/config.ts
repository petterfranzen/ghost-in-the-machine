// Every number a summer is tuned with lives here, as tables rather than
// branches: the pest kinds, the three months and the six upgrades.

import type { PestKind } from './types.ts';

export const KEEPER = {
  speed: 215,
  radius: 9,
};

/** How near the keeper a pest will follow instead of walking on to a hive. */
export const LURE = {
  radius: 105,
  settle: 24,
  boredRate: 2.6,
};

export const BEE = {
  count: 3,
  max: 10,
  orbit: 46,
  orbitStep: 12,
  orbitMax: 3,
  speed: 2.1,
  range: 40,
  cooldown: 0.3,
  damage: 1,
  damageMax: 4,
};

export interface PestProfile {
  name: string;
  hp: number;
  speed: number;
  radius: number;
  drain: number;
  wobble: number;
  body: number;
  trim: number;
  patience: number;
}

export const PEST: Record<PestKind, PestProfile> = {
  aphid: {
    name: 'aphid cloud',
    hp: 2,
    speed: 56,
    radius: 5,
    drain: 0.85,
    wobble: 1.5,
    body: 0x5b6b30,
    trim: 0x93a755,
    patience: 3.5,

  },
  beetle: {
    name: 'beetle',
    hp: 8,
    speed: 33,
    radius: 8,
    drain: 2.6,
    wobble: 0.5,
    body: 0x6f4a34,
    trim: 0x452e20,
    patience: 5,

  },
};

export const HIVE = {
  radius: 26,
  honey: 125,
  max: 190,
  mend: 0.8,
};

export const FIELD = {
  // [fewest, most] buds, scaled by the size of the field.
  flowers: [36, 96],
  bloomRadius: 34,
  regrow: 30,
  motes: 1,
  moteValue: 5,
  moteLife: 13,
  collect: 18,
  pull: 130,
  clover: 62,
  cloverStep: 22,
};

export const JAR = {
  start: 60,
  growth: 1.25,
  max: 240,
};

/** How fast nectar becomes an upgrade: one mote is FIELD.moteValue. */

export interface MonthProfile {
  name: string;
  seconds: number;
  spawnPerSecond: number;
  aphidShare: number;
  swell: number;
  swellEvery: number;
}

export const SUMMER: MonthProfile[] = [
  { name: 'June', seconds: 220, spawnPerSecond: 0.6, aphidShare: 1, swell: 5, swellEvery: 22 },
  { name: 'July', seconds: 240, spawnPerSecond: 1.0, aphidShare: 0.62, swell: 10, swellEvery: 18 },
  { name: 'August', seconds: 260, spawnPerSecond: 1.5, aphidShare: 0.45, swell: 16, swellEvery: 16 },
];

/** June opens gently: the first minute's waves are damped, so a new thumb can walk it. */
export const OPENING = {
  seconds: 60,
  spawnScale: 0.3,
  swellScale: 0.5,
};

export const MAX_PESTS = 120;

/** On a narrow screen a pest or a bee is drawn bigger, so a swarm reads. */
export const VIEW = {
  narrow: 600,
  phoneScale: 1.6,
};

export const SMOKER = { radius: 110, radiusStep: 30, slow: 0.45, max: 2 };

export const COLOURS = {
  meadow: 0xc8dc9d,
  mown: 0xc1d592,
  tuft: 0xb2ca80,
  clover: 0x93b96c,
  stem: 0x7d9a55,
  petal: [0xfffdf6, 0xf7d6e2, 0xffe69b],
  heart: 0xefa93a,
  hive: 0xd8a75e,
  hiveEdge: 0xb07d38,
  entrance: 0x4b3418,
  keeper: 0x7e8fae,
  hat: 0xf2ead7,
  veil: 0xe7e4f0,
  skin: 0xe3b189,
  bee: 0xf6c552,
  beeTrim: 0x3b3226,
  wing: 0xf4f6ff,
  nectar: 0xffd97a,
  puff: 0xfff3c9,
  hurt: 0xd4553f,
  pestOutline: 0x3b3a2a,
};
