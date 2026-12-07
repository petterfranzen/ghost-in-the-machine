// Shared shapes for Switchyard. Kept tiny; the data lives in config.ts.

export type MachineKey = 'chock' | 'magnet' | 'sander' | 'fog';
export type WagonKey = 'skate' | 'box' | 'plate' | 'bogie';
export type Phase = 'rest' | 'wave';

/** A grid cell, integer column and row. */
export interface Cell {
  col: number;
  row: number;
}

/** A point in yard pixels. */
export interface Vec {
  x: number;
  y: number;
}

export interface MachineSpec {
  key: MachineKey;
  name: string;
  cost: number;
  range: number;
  rate: number;
  dmg: number;
  splash: number;
  slow: number;
  colour: string;
  brief: string;
  role: string;
}

export interface WagonSpec {
  key: WagonKey;
  name: string;
  hp: number;
  speed: number;
  reward: number;
  armor: number;
  leak: number;
  colour: string;
  brief: string;
  role: string;
}

/** A wagon rolling down the rails; `dist` is how far along it has come, in cells. */
export interface Wagon {
  id: number;
  key: WagonKey;
  dist: number;
  hp: number;
  maxHp: number;
  slowUntil: number;
  slowMul: number;
  golden: boolean;
}

export interface Machine {
  id: number;
  key: MachineKey;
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
  kind: MachineKey;
}

/** One wagon waiting to roll on at a set time after the wave began. */
export interface Spawn {
  at: number;
  key: WagonKey;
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
