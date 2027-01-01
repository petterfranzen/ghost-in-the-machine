// Shared shapes for Switchyard. Kept tiny; the data lives in config.ts and yards.ts.

export type MachineKey = 'shoe' | 'crane' | 'brake' | 'caps';
/** What a machine can become at its third mark. */
export type SpecKey = 'twin' | 'derail' | 'ball' | 'grab' | 'sand' | 'clasp' | 'charge' | 'row';
export type WagonKey = 'skate' | 'box' | 'plate' | 'well' | 'oil' | 'shop' | 'loco' | RareKey;
/** The kinds that only come late, and seldom. */
export type RareKey = 'mail' | 'straw' | 'powder' | 'plough' | 'ghost';
/** Which wagon in reach a machine goes for. */
export type Aim = 'first' | 'last' | 'heavy' | 'weak' | 'fast' | 'crowd' | 'helper';
export type YardKey = 'hairpin' | 'flyover' | 'tunnel' | 'points' | 'corners' | 'roads';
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
  /** Wagon strength here, set so that all the yards are about as hard. */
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
  /** The lever that all of this bang is the doing of. */
  from?: string;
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
  /** What to do about it, said where a run was lost to it. */
  answer: string;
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
  /** Close behind a snow plough: it takes half of every hit. */
  sheltered: boolean;
  heldUntil: number;
  /** Clasps that have held it; none holds the same wagon twice. */
  heldBy: number[];
  lifts: number;
  /** In a grab's claw, on its way back up the line. */
  lift: Lift | null;
  /** Who struck it last, so the wreck is counted to the right machine. */
  by: number;
  /** Damage done to it by each kind of machine, for what the crews learn. */
  dealt: Partial<Record<MachineKey, number>>;
  /** Heat left in its wheels: damage still to come, whatever its plate. */
  heat: number;
  /** Pressed against another wagon's buffers. */
  pressed: boolean;
  /** Still slow from brakes or smoke it has left, until then. */
  dragUntil: number;
  /** How far back it has been shoved so far, in tiles. */
  shoved: number;
  /** The last blow was a bang; a crane's; or worth more brass than usual. */
  last: 'bang' | 'crane' | null;
  bounty: number;
  /** Brakes have had hold of it, and how often a shoe has stopped it dead. */
  squeezed: boolean;
  stops: number;
  /** When a bang last touched it, by the yard's clock. */
  bangedAt: number;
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
  /** Turns taken, for what happens every fourth time. */
  turns: number;
  /** Seconds until a brake's bell rings again. */
  bell: number;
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
  /** Set on a shoe that has already skipped, and on every fourth one. */
  skipped?: boolean;
  fourth?: boolean;
  /** The cap a shoe carries, and goes off with. */
  cap?: Stats;
}

/** A bang that will go off again. */
export interface Echo {
  at: number;
  x: number;
  y: number;
  by: number;
  stats: Stats;
}

/** A cap lying on the rail, waiting for a wheel. */
export interface Cap extends Place {
  id: number;
  by: number;
  stats: Stats;
}

/** What a blow did to one wagon, for the drawing and the sound. */
export interface Hit {
  /** The wagon. */
  id: number;
  /** 0 to 1: how much of the wagon's whole strength it took. A wreck is always 1. */
  power: number;
  /** Most of it slid off: plate, a plough ahead, or a ghost no brake has hold of. */
  glance: boolean;
  /** It broke some plate off. */
  cracked: boolean;
}

/** Something that just happened at a place, for the drawing to show. */
export interface Mark {
  kind: 'spark' | 'thud' | 'bang' | 'derail' | 'wreck' | 'leak' | 'build' | 'set' | 'stop' | 'halt' | 'boost' | 'lay';
  x: number;
  y: number;
  /** Radius of a bang, in yard pixels. */
  r: number;
  wagon: WagonKey | null;
  golden: boolean;
  /** Seconds since it happened. */
  age: number;
  /** The machine that did it, what it is, and where the blow came from. Only the
   *  drawing and the sound read these: no rule does. */
  by: number;
  look: MachineKey | SpecKey | null;
  from: Vec | null;
  hits: Hit[];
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
  /** Brass still to come for sending it early, if nothing gets through before it is cleared. */
  stake: number;
  /** Did the player send it? If not, it came by itself. */
  sent: boolean;
}

/** A floating number or puff, drawn then faded out. */
export interface Pop {
  x: number;
  y: number;
  text: string;
  colour: string;
  life: number;
  /** A lever's name: it stands still, over the machine it helps. */
  name?: boolean;
}
