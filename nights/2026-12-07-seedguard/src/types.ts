// Shared shapes for Seedguard. Kept tiny; the data lives in config.ts.

export type TowerKey = 'thorn' | 'sundew' | 'bramble' | 'wasp';
export type EnemyKey = 'aphid' | 'caterpillar' | 'beetle' | 'snail';
export type Phase = 'rest' | 'wave' | 'lost';

/** A grid cell, integer column and row. */
export interface Cell {
  col: number;
  row: number;
}

/** A point in field pixels. */
export interface Vec {
  x: number;
  y: number;
}

export interface TowerSpec {
  key: TowerKey;
  name: string;
  cost: number;
  range: number;
  rate: number;
  dmg: number;
  splash: number;
  slow: number;
  role: string;
}

export interface EnemySpec {
  key: EnemyKey;
  name: string;
  hp: number;
  speed: number;
  reward: number;
  armor: number;
  leak: number;
  colour: string;
}

/** An enemy walking the path; `dist` is how far along it has come, in tiles. */
export interface Enemy {
  id: number;
  key: EnemyKey;
  dist: number;
  hp: number;
  maxHp: number;
  slowUntil: number;
  slowMul: number;
  golden: boolean;
}

export interface Tower {
  id: number;
  key: TowerKey;
  cell: Cell;
  level: number;
  cooldown: number;
  spent: number;
}

export interface Shot {
  x: number;
  y: number;
  tx: number;
  ty: number;
  targetId: number;
  dmg: number;
  splash: number;
  colour: string;
}

/** A seed pod that falls on a plot; tap it for nectar. */
export interface Pod {
  id: number;
  cell: Cell;
  life: number;
}

/** One enemy waiting to walk on at a set time after the wave began. */
export interface Spawn {
  at: number;
  key: EnemyKey;
  golden: boolean;
}

/** A floating number or puff, drawn then faded out. */
export interface Pop {
  x: number;
  y: number;
  text: string;
  colour: string;
  life: number;
}
