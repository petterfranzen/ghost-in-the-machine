// Shared shapes for Switchyard. Kept tiny; the data lives in config.ts and yards.ts.

export type MachineKey = 'shoe' | 'crane' | 'brake' | 'caps';
/** What a machine can become at its third mark. */
export type SpecKey = 'twin' | 'derail' | 'ball' | 'grab' | 'sand' | 'clasp' | 'charge' | 'row';
export type WagonKey = 'skate' | 'box' | 'plate' | 'well' | 'oil' | 'shop' | 'loco';
/** Which wagon in reach a machine goes for. */
export type Aim = 'first' | 'last' | 'heavy' | 'weak' | 'fast' | 'crowd' | 'helper';
export type YardKey = 'hairpin' | 'flyover' | 'tunnel' | 'points' | 'corners';
export type Phase = 'rest' | 'wave' | 'over';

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

/** A place on the rails: which route, and how many tiles along it. */
export interface Place {
  route: number;
  dist: number;
}

/** A yard is only data: where the rails run and where you may not build. */
export interface Yard {
  key: YardKey;
  name: string;
  /** The one thing to plan around, in a line. */
  idea: string;
  /** Corner cells of each way down, entry first. Every route ends at the sheds. */
  routes: Cell[][];
  sheds: Cell;
  /** Hills, as two opposite corners. Rails inside one run in a tunnel, where nothing
   *  can strike a wagon, and nothing can be built on one. */
  hills: [Cell, Cell][];
  /** Wagon strength here against the first yard, so all of them are about as hard. */
  hp: number;
}

/** What a machine does at one mark. Lengths are in tiles, times in seconds. */
export interface Stats {
  range: number;
  /** Strikes a second. */
  rate: number;
  dmg: number;
  /** Radius of a bang. */
  splash?: number;
  /** Speed left to a wagon in the brakes: 0.5 is half. */
  slow?: number;
  /** Share of a wagon's full strength a derail costs it, whatever its armour. */
  bite?: number;
  /** Wagons one throw goes to. */
  targets?: number;
  /** Armour a drop knocks off for good. */
  crack?: number;
  /** How far back up the rails a grab sets a wagon down, at most. */
  haul?: number;
  /** How long a clasp holds one wagon. */
  hold?: number;
  /** Caps that can lie waiting on the rail. */
  lay?: number;
}

/** Name and words for a machine or one of the things it can become. */
export interface Words {
  name: string;
  brief: string;
  role: string;
  /** What it can be told to go for, its own habit first. Empty when it does not choose. */
  aims: Aim[];
}

export interface MachineSpec extends Words {
  key: MachineKey;
  cost: number;
  /** Marks 1 and 2, and what reaching the second costs. */
  marks: [Stats, Stats];
  up: number;
  specs: [SpecKey, SpecKey];
}

export interface Evolution extends Words {
  key: SpecKey;
  from: MachineKey;
  /** Marks 3 and 4: the price of becoming this, and of its last mark. */
  marks: [Stats, Stats];
  costs: [number, number];
}

export interface WagonSpec {
  key: WagonKey;
  name: string;
  brief: string;
  role: string;
  hp: number;
  speed: number;
  reward: number;
  armor: number;
  leak: number;
  /** Length over the buffers, in tiles. */
  len: number;
  /** Skates riding on it, which roll off when it is wrecked. */
  carries: number;
}

/** A wagon rolling down the rails; `dist` is how far along it has come, in cells. */
export interface Wagon extends Place {
  id: number;
  key: WagonKey;
  wave: number;
  hp: number;
  maxHp: number;
  armor: number;
  /** Speed left to it this step, 1 when nothing brakes it. */
  slow: number;
  golden: boolean;
  /** Oil on its wheels: brakes slip. */
  oiled: boolean;
  heldUntil: number;
  /** Clasps that have held it; none holds the same wagon twice. */
  heldBy: number[];
  lifts: number;
  /** In a grab's claw, on its way back up the line. */
  lift: Lift | null;
  /** Who struck it last, so the wreck is counted to the right machine. */
  by: number;
}

export interface Lift {
  by: number;
  from: number;
  to: number;
  t: number;
}

export interface Machine {
  id: number;
  key: MachineKey;
  spec: SpecKey | null;
  aim: Aim | null;
  cell: Cell;
  level: number;
  cooldown: number;
  spent: number;
  /** Damage done and wagons wrecked this run. */
  work: number;
  wrecks: number;
}

/** Something thrown, slid or dropped at a wagon. */
export interface Shot {
  x: number;
  y: number;
  tx: number;
  ty: number;
  targetId: number;
  by: number;
  kind: MachineKey;
  spec: SpecKey | null;
  stats: Stats;
  /** Seconds until a crane's load lands; everything else flies. */
  fall: number;
}

/** A cap lying on the rail, waiting for a wheel. */
export interface Cap extends Place {
  id: number;
  by: number;
  stats: Stats;
}

/** Something that just happened at a place, for the drawing to show. */
export interface Mark {
  kind: 'spark' | 'thud' | 'bang' | 'derail' | 'wreck' | 'leak' | 'build' | 'set';
  x: number;
  y: number;
  /** Radius of a bang, in yard pixels. */
  r: number;
  wagon: WagonKey | null;
  golden: boolean;
  /** Seconds since it happened. */
  age: number;
}

/** One wagon waiting to roll on at a set time after its wave began. */
export interface Spawn {
  at: number;
  key: WagonKey;
  golden: boolean;
  route: number;
}

/** A wave on the rails. Several can be out at once. */
export interface Train {
  n: number;
  spawns: Spawn[];
  next: number;
  time: number;
}

/** A floating number or puff, drawn then faded out. */
export interface Pop {
  x: number;
  y: number;
  text: string;
  colour: string;
  life: number;
}
