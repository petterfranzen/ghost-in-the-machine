import type { Rng } from './rng.js';

export type Dir = 'up' | 'down' | 'left' | 'right';

export interface Point {
  x: number;
  y: number;
}

export type CreatureKind = 'beetle' | 'bee' | 'ladybird' | 'thorn';

export type CreatureAi = 'chase' | 'patrol' | 'wander' | 'still';

export interface CreatureSpec {
  name: string;
  ai: CreatureAi;
  hp: number;
  damage: number;
  sight: number;
  friendly: boolean;
  blurb: string;
}

export interface Creature {
  id: number;
  kind: CreatureKind;
  x: number;
  y: number;
  hp: number;
  dir: Dir;
}

export type ItemKind = 'berry' | 'dew' | 'sunstone';

export interface Item {
  id: number;
  kind: ItemKind;
  x: number;
  y: number;
}

export interface Floor {
  w: number;
  h: number;
  tiles: Uint8Array;
  entry: Point;
  gate: Point;
  items: Item[];
  creatures: Creature[];
}

export interface Game {
  seed: number;
  depth: number;
  hearts: number;
  maxHearts: number;
  player: Point;
  floor: Floor;
  turn: number;
  collected: number;
  goal: number;
  gateOpen: boolean;
  over: boolean;
  endedDepth: number;
  rng: Rng;
  message: string;
  peek: boolean;
  facing: Dir;
}
