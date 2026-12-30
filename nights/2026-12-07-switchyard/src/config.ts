// Every number in the yard. Tuning this file is the whole balance of the game:
// `npm run sim` plays it with a dozen different habits and prints the table.

import type { Aim, Evolution, MachineKey, MachineSpec, SpecKey, Vec, RareKey, WagonKey, WagonSpec } from './types.ts';

export const GRID = { cols: 7, rows: 11, tile: 60 } as const;

export const START_BRASS = 180;
/** Endless: how strong wagons are next to the long count. */
export const ENDLESS_HP = 0.9;
/** Endless has to end. A derail and powder take a share of a wagon's strength and a brake a share
 *  of its speed, so stronger wagons alone never beat a full yard. After this wave each of them does
 *  this much of what it did the wave before. */
export const HEAVY_AFTER = 25;
export const HEAVY_STEP = 0.75;
export const HEAVY_SAY = `From wave ${HEAVY_AFTER + 1} the wagons get heavier every wave. Brakes, clasps, derails and powder work less and less on them.`;
export const heavyFor = (wave: number): number => HEAVY_STEP ** Math.max(0, wave - HEAVY_AFTER);
export const SHED_CONDITION = 100;
export const MAX_LEVEL = 4;
/** A machine picks what to become when it reaches this mark. */
export const EVOLVE_AT = 3;
export const SELL_REFUND = 0.6;
/** Each machine of a kind already in the yard makes the next one this much dearer.
 *  Cranes most: a yard full of them would answer everything. */
export const CROWD: Record<MachineKey, number> = { shoe: 0.2, crane: 0.35, brake: 0.2, caps: 0.2 };
export const WAVE_BONUS_BASE = 14;
export const WAVE_BONUS_PER = 1;
/** A little more in a yard played by itself, where no lever or ticket pays: a new player who
 *  lets every wave come by itself earns nothing early, and should still get to wave 10 or so. */
export const WAVE_BONUS_SINGLE = 5;

/** Sending the next wave early: the most it pays. */
export const EARLY_BASE = 8;
export const EARLY_PER = 2.5;
/** Seconds from the last wagon of a wave until the next wave comes by itself, and until sending it pays nothing. */
export const EARLY_SECONDS = 30;
/** With the rails empty nobody waits for all of that: the wave after wave `n` comes this soon. The
 *  first waves of a yard are small and soon looked over, so the gaps after them are the shortest. */
export const gapAfter = (n: number): number => Math.min(8, 2 + n);
/** The same two in a shift. Its yards have many waves and some of them are small, so the
 *  next one comes sooner and the rails are seldom empty. */
export const LEG_SECONDS = 15;
export const LEG_LULL = 0.7;
export const legGapAfter = (n: number): number => Math.min(5, 2 + n);
/** The first yard waits for its first machine, and then this long for a few more. */
export const FIRST_SECONDS = 15;
/** Every later yard of a shift starts its clock as it opens: time to look and to build. */
export const OPEN_SECONDS = 25;
/** How long the machines are hurried after an early wave, once a lever or a ticket does that. */
export const RUSH_SECONDS = 12;

/** What each aim is called on its button. */
export const AIMS: Record<Aim, { label: string; says: string }> = {
  first: { label: 'First', says: 'the wagon furthest along' },
  last: { label: 'Last', says: 'the wagon furthest back' },
  heavy: { label: 'Heavy', says: 'the wagon with the most strength left' },
  weak: { label: 'Weak', says: 'the wagon with the least strength left' },
  fast: { label: 'Fast', says: 'the fastest wagon' },
  crowd: { label: 'Crowd', says: 'where most wagons are close together' },
  helper: { label: 'Vans', says: 'vans of every kind and oil tanks, then the first wagon' },
};

/** What you can build on the ballast beside the rails. */
export const MACHINES: Record<MachineKey, MachineSpec> = {
  shoe: {
    key: 'shoe', name: 'Drag shoe', cost: 25, up: 20, specs: ['twin', 'derail'], aims: ['first', 'weak', 'fast', 'helper'],
    marks: [{ range: 1.9, rate: 0.85, dmg: 10 }, { range: 2, rate: 1, dmg: 15 }],
    brief: 'Quick and cheap. Throws an iron shoe under a wheel.',
    role: 'Throws an iron shoe under a wagon in reach. Cheap and quick, but armour stops most of the damage.',
  },
  crane: {
    key: 'crane', name: 'Yard crane', cost: 60, up: 40, specs: ['ball', 'grab'], aims: ['heavy', 'first', 'last', 'helper'],
    marks: [{ range: 2.6, rate: 0.42, dmg: 44 }, { range: 2.7, rate: 0.46, dmg: 68 }],
    brief: 'Drops an iron weight. Goes through armour.',
    role: 'Swings over a wagon and drops an iron weight on its roof. Slow, but it goes through armour.',
  },
  brake: {
    key: 'brake', name: 'Rail brake', cost: 45, up: 30, specs: ['sand', 'clasp'], aims: [],
    marks: [{ range: 1.15, rate: 0, dmg: 0, slow: 0.6 }, { range: 1.15, rate: 0, dmg: 0, slow: 0.5 }],
    brief: 'Slows the wagons on the rails beside it.',
    role: 'Squeezes the wheels of passing wagons to slow them. It does no damage itself, but your other machines get more time to hit. Oily wheels slip through.',
  },
  caps: {
    key: 'caps', name: 'Rail caps', cost: 55, up: 40, specs: ['charge', 'row'], aims: ['crowd', 'first', 'last'],
    marks: [{ range: 2.1, rate: 0.52, dmg: 21, splash: 1.1 }, { range: 2.2, rate: 0.58, dmg: 32, splash: 1.15 }],
    brief: 'Lays small explosives on the rail. Good against groups.',
    role: 'Lays a cap, a small explosive, on the rail. A wheel sets it off, and the blast hits every wagon close by.',
  },
};

export const MACHINE_ORDER: MachineKey[] = ['shoe', 'crane', 'brake', 'caps'];

/** What a machine becomes at mark 3. One of two, for good. */
export const EVOLUTIONS: Record<SpecKey, Evolution> = {
  twin: {
    key: 'twin', from: 'shoe', name: 'Shoe rack', costs: [45,130], aims: ['first', 'weak', 'fast', 'helper'],
    marks: [{ range: 2.2, rate: 1.25, dmg: 20, targets: 2 }, { range: 2.3, rate: 1.3, dmg: 28, targets: 3 }],
    brief: 'Shoes for two wagons at once, and faster.',
    role: 'Every throw goes to two wagons, or three at the top level. Good against groups, weak against armour.',
  },
  derail: {
    key: 'derail', from: 'shoe', name: 'Derail', costs: [50,150], aims: ['heavy', 'first', 'helper'],
    marks: [{ range: 2, rate: 0.36, dmg: 24, bite: 0.08 }, { range: 2.1, rate: 0.42, dmg: 34, bite: 0.1 }],
    brief: 'Tips wheels off the rail. Best against heavy wagons.',
    role: 'Lifts a wheel off the rail. It also takes a share of the wagon\u2019s full strength, whatever its armour, so it is best against heavy wagons. An engine loses only a third as much.',
  },
  ball: {
    key: 'ball', from: 'crane', name: 'Drop ball', costs: [80,230], aims: ['heavy', 'first', 'last', 'helper'],
    marks: [{ range: 2.8, rate: 0.36, dmg: 130, crack: 2 }, { range: 2.9, rate: 0.4, dmg: 200, crack: 4 }],
    brief: 'A far heavier ball. It breaks armour for good.',
    role: 'An iron ball on a long cable. It hits slowly and very hard, and every hit takes off some of the wagon\u2019s armour for good. Too much for a small skate.',
  },
  grab: {
    key: 'grab', from: 'crane', name: 'Grab crane', costs: [75,200], aims: ['first', 'heavy', 'fast', 'helper'],
    marks: [{ range: 2.8, rate: 0.4, dmg: 125, haul: 9 }, { range: 3, rate: 0.5, dmg: 210, haul: 13 }],
    brief: 'Lifts a wagon off the rails and sets it down further back.',
    role: 'Lifts a wagon off the rails and sets it down as far back as the crane can reach. Best where two stretches of track lie side by side. It can lift a wagon twice, but never an engine.',
  },
  sand: {
    key: 'sand', from: 'brake', name: 'Sand drag', costs: [50,130], aims: [],
    marks: [{ range: 1.9, rate: 0, dmg: 0, slow: 0.5 }, { range: 2.3, rate: 0, dmg: 0, slow: 0.42 }],
    brief: 'Slows a longer stretch of rail. Oil does not matter.',
    role: 'Covers a long stretch of rail in sand. It slows every wagon there, oily wheels too, but cannot stop one.',
  },
  clasp: {
    key: 'clasp', from: 'brake', name: 'Clasp brake', costs: [55,140], aims: ['first', 'heavy', 'fast'],
    marks: [{ range: 1.15, rate: 0.22, dmg: 50, slow: 0.5, hold: 1.2 }, { range: 1.15, rate: 0.28, dmg: 90, slow: 0.45, hold: 1.4 }],
    brief: 'Stops one wagon for a moment and damages it.',
    role: 'Grabs one wagon, stops it for a moment and damages it. The wagons behind have to wait. Each wagon can be stopped once, but not engines or oily wheels.',
  },
  charge: {
    key: 'charge', from: 'caps', name: 'Blasting box', costs: [80,220], aims: ['crowd', 'first', 'last'],
    marks: [{ range: 2.3, rate: 0.3, dmg: 58, splash: 1.5 }, { range: 2.4, rate: 0.33, dmg: 88, splash: 1.7 }],
    brief: 'One big blast. Wide, but very slow to load.',
    role: 'One big blast, wide enough for a whole group. It is slow to load, so do not waste it on a single wagon.',
  },
  row: {
    key: 'row', from: 'caps', name: 'Cap layer', costs: [70,190], aims: [],
    marks: [{ range: 2.2, rate: 0.75, dmg: 40, splash: 0.8, lay: 6 }, { range: 2.4, rate: 0.95, dmg: 56, splash: 0.85, lay: 10 }],
    brief: 'Leaves caps waiting on the rail, even between waves.',
    role: 'Lays caps along the rail, between waves too, and they wait there for the next wagon. A full row stops the first wagons of a wave. An empty one does little.',
  },
};

/** How many squares the lamp lights to every side of the machine that carries it. */
export const LAMP_REACH = 2;

/** What rolls down the rails. */
export const WAGONS: Record<WagonKey, WagonSpec> = {
  skate: {
    key: 'skate', name: 'Skate', hp: 28, speed: 1.65, reward: 4, armor: 0, leak: 3, carries: 0, len: 0.6,
    brief: 'fast, and hides behind slower wagons.',
    role: 'Fast and light, and never alone. It hides behind slower wagons. A crane is too slow for it.',
    answer: 'Skates come in groups. Use rail caps against the group, or set a drag shoe to aim at Fast.',
  },
  box: {
    key: 'box', name: 'Box wagon', hp: 85, speed: 1.1, reward: 7, armor: 0, leak: 6, carries: 0, len: 0.8,
    brief: 'heavy and slow.',
    role: 'Heavy and rather slow. Nothing special about it.',
    answer: 'Box wagons only need more hits. Raise a machine to the next level, or brake them where your machines reach.',
  },
  plate: {
    key: 'plate', name: 'Plate wagon', hp: 125, speed: 0.95, reward: 11, armor: 8, leak: 9, carries: 0, len: 0.84,
    brief: 'armour takes 8 off every hit.',
    role: 'Its armour takes 8 off every hit, so a drag shoe does very little. Use a crane or a derail, or break the armour.',
    answer: 'Its armour takes 8 off every hit. Cranes and derails get through it.',
  },
  well: {
    key: 'well', name: 'Well wagon', hp: 105, speed: 1, reward: 6, armor: 0, leak: 6, carries: 2, len: 0.95,
    brief: 'wreck it and two skates roll off.',
    role: 'Carries two skates. When you wreck it they roll on, so do it early, or have a quick machine further along.',
    answer: 'Wreck a well wagon early, so there is track left to stop its two skates.',
  },
  oil: {
    key: 'oil', name: 'Oil tank', hp: 120, speed: 1.05, reward: 11, armor: 0, leak: 8, carries: 0, len: 0.87,
    brief: 'brakes slip near it. Sand works.',
    role: 'Leaks oil. Brakes slip on it and on every wagon close by. A sand drag still works.',
    answer: 'Brakes slip near an oil tank. A sand drag still works.',
  },
  shop: {
    key: 'shop', name: 'Workshop van', hp: 190, speed: 0.85, reward: 18, armor: 3, leak: 12, carries: 0, len: 1,
    brief: 'repairs the wagons close to it.',
    role: 'A crew on board repairs the wagons close to it. Set a machine to aim at Vans, or do damage faster than they can repair it.',
    answer: 'A van repairs the wagons near it. Set a machine to aim at Vans.',
  },
  loco: {
    key: 'loco', name: 'Runaway engine', hp: 640, speed: 0.62, reward: 70, armor: 6, leak: 18, carries: 0, len: 1.3,
    brief: 'cannot be lifted or held.',
    role: 'A locomotive with nobody on board. It is too heavy to lift or stop, and brakes only half work on it. It does 18 damage to the sheds.',
    answer: 'An engine cannot be lifted or held. Raise the machines that do most damage to higher levels, all along the track.',
  },
  mail: {
    key: 'mail', name: 'Mail van', hp: 60, speed: 2.1, reward: 45, armor: 0, leak: 5, carries: 0, len: 0.8,
    brief: 'very fast, and brakes do not slow it. It pays 45 brass.',
    role: 'Very fast, and brakes do nothing to it. It is light, and pays 45 brass if you wreck it. Quick machines have the best chance.',
    answer: 'Brakes do not slow a mail van. Set quick machines to aim at Vans, all along the track.',
  },
  straw: {
    key: 'straw', name: 'Straw wagon', hp: 90, speed: 1, reward: 16, armor: 0, leak: 8, carries: 0, len: 0.92,
    brief: 'it takes 12 hits, however hard they are.',
    role: 'Soft all the way through: no hit takes more than a twelfth of its strength. Many quick hits wreck it. A crane does little.',
    answer: 'A straw wagon takes at least 12 hits. Use drag shoes and other quick machines, not cranes.',
  },
  powder: {
    key: 'powder', name: 'Powder van', hp: 110, speed: 1, reward: 14, armor: 0, leak: 18, carries: 0, len: 0.8,
    brief: 'it explodes when wrecked, and takes the wagons around it along.',
    role: 'Full of gunpowder. When it is wrecked, the wagons around it take heavy damage. At the sheds it does 18 damage.',
    answer: 'Wreck a powder van while other wagons are around it. Set a machine to aim at Vans.',
  },
  plough: {
    key: 'plough', name: 'Snow plough', hp: 210, speed: 0.8, reward: 20, armor: 4, leak: 10, carries: 0, len: 0.96,
    brief: 'wagons close behind it take half damage.',
    role: 'Goes first, and the wagons close behind it take half damage until it is wrecked. Set machines to aim at First.',
    answer: 'Wagons close behind a snow plough take half damage. Set your strong machines to aim at First.',
  },
  ghost: {
    key: 'ghost', name: 'Ghost wagon', hp: 130, speed: 1.05, reward: 18, armor: 0, leak: 8, carries: 0, len: 0.84,
    brief: 'hits barely touch it unless a brake slows it.',
    role: 'Hits do only a quarter of their damage to it, unless a brake is slowing it or holding it. Then it takes full damage.',
    answer: 'A ghost wagon takes full damage only while a brake slows it. Put machines around a brake.',
  },
};
export const RARE: RareKey[] = ['mail', 'straw', 'powder', 'plough', 'ghost'];

/** The least room between two wagons' buffers, in tiles. */
export const BUFFER = 0.06;
/** How far oil and mending reach along the rails, in tiles, and how fast fitters mend. */
export const OIL_REACH = 1.6;
export const MEND_REACH = 1.8;
export const MEND_RATE = 0.07;
/** A straw wagon takes at least this many hits. Behind a snow plough this far, in tiles,
 *  only this share of a hit lands, and on a ghost wagon this share while nothing brakes it. */
export const STRAW_HITS = 12;
export const SHELTER_REACH = 2.4;
export const SHELTERED = 0.5;
export const GHOSTLY = 0.25;
/** A powder van going off is a bang of this many times its own strength, felt this far, in tiles. */
export const POWDER_SHARE = 1.5;
export const POWDER_REACH = 1.7;
/** A bang does this share of its damage to the wagons beside the one it hit. */
export const SPLASH_SHARE = 0.6;

/** What a wave has to spend, and what each kind costs it. */
export const wavePoints = (n: number): number => 1.3 + 2.35 * n + 0.05 * n * n;
export const POINTS: Record<WagonKey, number> = { skate: 1, box: 2, plate: 3, well: 3.2, oil: 3.4, shop: 6, loco: 0, mail: 3, straw: 4, powder: 3.5, plough: 6, ghost: 4.5 };

/** Rare wagons in Endless: from this wave on, every second one has them for sure, and those
 *  between with a chance that grows by this much a wave. Every so many waves on, one more kind can come at once, and then two of each. */
export const RARE_FROM = 10;
export const RARE_MORE = 0.05;
export const RARE_STEP = 6;
export const RARE_MOST = 3;

/** A kind of wave: what share of its points goes on each wagon. The first three
 *  waves are fixed; after that the seed picks, never the same twice running. */
export interface Theme {
  name: string;
  from: number;
  share: Partial<Record<WagonKey, number>>;
}
export const OPENERS: Theme[] = [
  { name: 'Skates', from: 1, share: { skate: 1 } },
  { name: 'Boxes', from: 2, share: { skate: 0.55, box: 0.45 } },
  { name: 'Boxes', from: 3, share: { skate: 0.3, box: 0.7 } },
];
export const THEMES: Theme[] = [
  { name: 'Skate rush', from: 4, share: { skate: 0.8, box: 0.2 } },
  { name: 'Armoured', from: 4, share: { plate: 0.5, box: 0.25, skate: 0.25 } },
  { name: 'Well wagons', from: 5, share: { well: 0.65, skate: 0.35 } },
  { name: 'Oil', from: 6, share: { oil: 0.35, box: 0.35, skate: 0.3 } },
  { name: 'Workshops', from: 8, share: { shop: 0.35, box: 0.2, plate: 0.25, skate: 0.2 } },
  { name: 'All sorts', from: 10, share: { shop: 0.2, oil: 0.2, well: 0.25, plate: 0.2, skate: 0.15 } },
];
/** From here on a wave brings a second kind of trouble as well, for this share of
 *  its points, so one answer is never enough. */
export const MIX_FROM = 8;
export const MIX_SHARE = 0.35;
/** From here on every second bunch follows the one before it without a lull. Where
 *  there are two ways down it starts sooner, and the two bunches go different ways. */
export const PAIRS_FROM = 12;
export const PAIRS_FROM_TWO_WAYS = 5;
/** An engine comes on wave 7 and every fifth after it. */
export const LOCO_FIRST = 7;
export const LOCO_EVERY = 5;
export const hasLoco = (n: number): boolean => n >= LOCO_FIRST && (n - LOCO_FIRST) % LOCO_EVERY === 0;
export const GOLDEN_EVERY = 5;

/** Wagon strength. Three friendly waves, then a jump that a careless layout feels as
 *  a wagon or two getting through, then a steady climb. */
const EARLY_HP = [1, 1.15, 1.35, 2, 2.45, 2.75, 3.1, 3.9, 4.7];
export const hpMulForWave = (n: number): number => EARLY_HP[n - 1] ?? 4.7 * 1.15 ** (Math.min(n, 12) - 9) * 1.16 ** Math.max(0, n - 12);
/** Seconds between wagons in a bunch, and the lull between two bunches. */
export const BUNCH_GAP = 0.55;
export const lullForWave = (n: number): number => Math.max(3, 6 - 0.15 * n);
export const bunchesForWave = (n: number): number => Math.min(5, 2 + Math.floor(n / 4));

export const cellCentre = (col: number, row: number): Vec => ({
  x: (col + 0.5) * GRID.tile,
  y: (row + 0.5) * GRID.tile,
});
