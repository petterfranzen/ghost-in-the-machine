// What a summer is made of. Pure data — nothing here knows about the browser.

import type { SpatialGrid } from './grid.ts';
import type { Rng } from './rng.ts';

export type PestKind = 'aphid' | 'beetle';

export interface Pest {
  id: number;
  kind: PestKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  wobble: number;
  biting: boolean;
  /** False once it has given up on the keeper and gone back for the honey. */
  lured: boolean;
  /** Seconds it will follow the keeper before boredom wins. */
  patience: number;
}

/** A bee rides the keeper's orbit, or (guard bees) a hive's. */
export interface Bee {
  angle: number;
  cooldown: number;
  hive: number;
  speed: number;
}

export interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  taken: boolean;
}

export interface Flower {
  x: number;
  y: number;
  kind: number;
  /** 0 is a closed bud, 1 a flower in full. */
  open: number;
  /** A 1-to-0 pop, for the moment it opens. */
  pulse: number;
  /** Counts down to the next bud, so a meadow can be walked twice. */
  cool: number;
  ready: boolean;
}

export interface Hive {
  x: number;
  y: number;
  honey: number;
  max: number;
  bitten: boolean;
}

export interface Puff {
  x: number;
  y: number;
  age: number;
  life: number;
  r: number;
  kind: number;
}

export interface Keeper {
  x: number;
  y: number;
}

export interface Stats {
  stung: number;
  bloomed: number;
  jars: number;
  motes: number;
}

export interface World {
  seed: number;
  w: number;
  h: number;
  t: number;
  keeper: Keeper;
  move: { x: number; y: number; active: boolean };
  bees: Bee[];
  pests: Pest[];
  motes: Mote[];
  flowers: Flower[];
  hives: Hive[];
  puffs: Puff[];
  grid: SpatialGrid;
  rng: Rng;
  nextId: number;
  jar: number;
  jarMax: number;
  nectarSaved: number;
  upgrades: Record<string, number>;
  month: number;
  monthT: number;
  summerT: number;
  spawnAcc: number;
  swellT: number;
  over: boolean;
  won: boolean;
  paused: boolean;
  offer: string[];
  stats: Stats;
}
