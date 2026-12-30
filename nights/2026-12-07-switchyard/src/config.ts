// Every number in the yard. Tuning this file is the whole balance of the game:
// `npm run sim` plays it with a dozen different habits and prints the table.

import type { Aim, Evolution, MachineKey, MachineSpec, SpecKey, Vec, WagonKey, WagonSpec } from './types.ts';

export const GRID = { cols: 7, rows: 11, tile: 60 } as const;

export const START_BRASS = 130;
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
  weak: { label: 'Weak', says: 'the wagon nearest to wrecking' },
  fast: { label: 'Fast', says: 'the fastest wagon' },
  crowd: { label: 'Crowd', says: 'where the wagons stand thickest' },
  helper: { label: 'Vans', says: 'workshop vans and oil tanks, then the first wagon' },
};

/** What you can build on the ballast beside the rails. */
export const MACHINES: Record<MachineKey, MachineSpec> = {
  shoe: {
    key: 'shoe', name: 'Drag shoe', cost: 25, up: 20, specs: ['twin', 'derail'], aims: ['first', 'weak', 'fast', 'helper'],
    marks: [{ range: 1.9, rate: 0.85, dmg: 10 }, { range: 2, rate: 1, dmg: 15 }],
    brief: 'Quick and cheap. Slings an iron shoe under a wheel.',
    role: 'Slings an iron shoe under a wagon in reach. The wheel climbs it and grinds. Cheap and quick, but plate shrugs most of it off.',
  },
  crane: {
    key: 'crane', name: 'Yard crane', cost: 60, up: 40, specs: ['ball', 'grab'], aims: ['heavy', 'first', 'last', 'helper'],
    marks: [{ range: 2.6, rate: 0.42, dmg: 44 }, { range: 2.7, rate: 0.46, dmg: 68 }],
    brief: 'Swings out and drops an iron weight. Goes through plate.',
    role: 'Swings its jib over a wagon and lets an iron weight fall on the roof. Slow, but it goes through plate.',
  },
  brake: {
    key: 'brake', name: 'Rail brake', cost: 45, up: 30, specs: ['sand', 'clasp'], aims: [],
    marks: [{ range: 1.15, rate: 0, dmg: 0, slow: 0.6 }, { range: 1.15, rate: 0, dmg: 0, slow: 0.5 }],
    brief: 'Squeezes the wheels on the rails beside it, to slow them.',
    role: 'Beams beside the rail squeeze passing wheels, as in every hump yard. It does no damage of its own, but wagons spend longer in front of everything else. Oily wheels slip through.',
  },
  caps: {
    key: 'caps', name: 'Rail caps', cost: 55, up: 40, specs: ['charge', 'row'], aims: ['crowd', 'first', 'last'],
    marks: [{ range: 2.1, rate: 0.52, dmg: 21, splash: 1.1 }, { range: 2.2, rate: 0.58, dmg: 32, splash: 1.15 }],
    brief: 'Lays a cap where they crowd. It bangs under all of them.',
    role: 'An arm lays a detonating cap on the rail. The wheel sets it off and the bang catches every wagon close by.',
  },
};

export const MACHINE_ORDER: MachineKey[] = ['shoe', 'crane', 'brake', 'caps'];

/** What a machine becomes at mark 3. One of two, for good. */
export const EVOLUTIONS: Record<SpecKey, Evolution> = {
  twin: {
    key: 'twin', from: 'shoe', name: 'Shoe rack', costs: [45,130], aims: ['first', 'weak', 'fast', 'helper'],
    marks: [{ range: 2.2, rate: 1.25, dmg: 20, targets: 2 }, { range: 2.3, rate: 1.3, dmg: 28, targets: 3 }],
    brief: 'Shoes for two wagons at once, and faster.',
    role: 'A full rack: every throw goes to two wagons, three at the last mark. Good against packs, poor against plate.',
  },
  derail: {
    key: 'derail', from: 'shoe', name: 'Derail', costs: [50,150], aims: ['heavy', 'first', 'helper'],
    marks: [{ range: 2, rate: 0.36, dmg: 24, bite: 0.08 }, { range: 2.1, rate: 0.42, dmg: 34, bite: 0.1 }],
    brief: 'Tips a wheel off the rail. The heavier the wagon, the worse.',
    role: 'A hinged wedge lifts the wheel off the rail. It costs a wagon a share of its full strength whatever its plate, so the heavier the better. An engine feels a third of it.',
  },
  ball: {
    key: 'ball', from: 'crane', name: 'Drop ball', costs: [80,230], aims: ['heavy', 'first', 'last', 'helper'],
    marks: [{ range: 2.8, rate: 0.36, dmg: 130, crack: 2 }, { range: 2.9, rate: 0.4, dmg: 200, crack: 4 }],
    brief: 'A far heavier ball, and it cracks plate for good.',
    role: 'An iron ball on a long cable. One very heavy blow at a time, and every one knocks plate off the wagon for good. Wasted on skates.',
  },
  grab: {
    key: 'grab', from: 'crane', name: 'Grab crane', costs: [75,200], aims: ['first', 'heavy', 'fast', 'helper'],
    marks: [{ range: 2.8, rate: 0.4, dmg: 125, haul: 9 }, { range: 3, rate: 0.5, dmg: 210, haul: 13 }],
    brief: 'Lifts a wagon off the rails and sets it down further back.',
    role: 'Lifts a wagon clear of the rails and sets it down as far back up the line as the jib reaches. Best where two runs lie side by side. A wagon can be lifted twice, an engine never.',
  },
  sand: {
    key: 'sand', from: 'brake', name: 'Sand drag', costs: [50,130], aims: [],
    marks: [{ range: 1.9, rate: 0, dmg: 0, slow: 0.5 }, { range: 2.3, rate: 0, dmg: 0, slow: 0.42 }],
    brief: 'Sands a long run of rail. Works on oily wheels too.',
    role: 'Buries a long run of rail in sand. It slows everything on it, oily wheels as well, but holds nothing.',
  },
  clasp: {
    key: 'clasp', from: 'brake', name: 'Clasp brake', costs: [55,140], aims: ['first', 'heavy', 'fast'],
    marks: [{ range: 1.15, rate: 0.22, dmg: 50, slow: 0.5, hold: 1.2 }, { range: 1.15, rate: 0.28, dmg: 90, slow: 0.45, hold: 1.4 }],
    brief: 'Clamps one wagon dead for a moment and grinds it.',
    role: 'Heavy jaws clamp one wagon to a stand and grind its wheels, and the line behind has to wait. Each wagon is held once. Oily wheels and engines cannot be held.',
  },
  charge: {
    key: 'charge', from: 'caps', name: 'Blasting box', costs: [80,220], aims: ['crowd', 'first', 'last'],
    marks: [{ range: 2.3, rate: 0.3, dmg: 58, splash: 1.5 }, { range: 2.4, rate: 0.33, dmg: 88, splash: 1.7 }],
    brief: 'One big charge. Wide, and very slow to load.',
    role: 'A plunger and one big charge. The bang is half as wide again and catches a whole crowd, but it is slow to load and a lone wagon is a waste of it.',
  },
  row: {
    key: 'row', from: 'caps', name: 'Cap layer', costs: [70,190], aims: [],
    marks: [{ range: 2.2, rate: 0.75, dmg: 40, splash: 0.8, lay: 6 }, { range: 2.4, rate: 0.95, dmg: 56, splash: 0.85, lay: 10 }],
    brief: 'Keeps a row of caps waiting on the rail, even between waves.',
    role: 'Lays caps along the rail and leaves them there for the next wheel, between waves too. A full row stops the head of a wave; an empty one stops little.',
  },
};

/** How many squares the lamp lights to every side of the machine that carries it. */
export const LAMP_REACH = 2;

/** What rolls down the rails. */
export const WAGONS: Record<WagonKey, WagonSpec> = {
  skate: {
    key: 'skate', name: 'Skate', hp: 28, speed: 1.65, reward: 4, armor: 0, leak: 3, carries: 0, len: 0.6,
    brief: 'fast, and hides behind slower wagons.',
    role: 'Fast and light, and never alone. It runs up behind slower wagons and hides there. A crane is wasted on it.',
    answer: 'Skates run in packs. Lay rail caps under the crowd, or tell a shoe to go for Fast.',
  },
  box: {
    key: 'box', name: 'Box wagon', hp: 85, speed: 1.1, reward: 7, armor: 0, leak: 6, carries: 0, len: 0.8,
    brief: 'solid and unhurried.',
    role: 'Solid and unhurried. Nothing special about it except the weight.',
    answer: 'Box wagons only need more hits. Raise a mark, or brake them where your machines reach.',
  },
  plate: {
    key: 'plate', name: 'Plate wagon', hp: 125, speed: 0.95, reward: 11, armor: 8, leak: 9, carries: 0, len: 0.84,
    brief: 'takes 8 off every blow. Derail it.',
    role: 'Plate takes 8 off every blow, so a shoe hardly marks it. Drop something on it, derail it, or crack the plate.',
    answer: 'Plate takes 8 off every blow. A crane goes through it, and a derail does not mind it.',
  },
  well: {
    key: 'well', name: 'Well wagon', hp: 105, speed: 1, reward: 6, armor: 0, leak: 6, carries: 2, len: 0.95,
    brief: 'wreck it and two skates roll off.',
    role: 'Carries two skates. Wreck it and they roll off and run, so do it early, or with something quick close behind.',
    answer: 'Wreck a well wagon early, so there is line left to stop its two skates.',
  },
  oil: {
    key: 'oil', name: 'Oil tank', hp: 120, speed: 1.05, reward: 11, armor: 0, leak: 8, carries: 0, len: 0.87,
    brief: 'brakes slip near it. Sand still grips.',
    role: 'Leaks oil. Brakes and clasps slip on it and on every wagon close by. Sand still bites.',
    answer: 'Brakes slip near an oil tank. Sand still grips.',
  },
  shop: {
    key: 'shop', name: 'Workshop van', hp: 190, speed: 0.85, reward: 18, armor: 3, leak: 12, carries: 0, len: 1,
    brief: 'mends the wagons close to it.',
    role: 'Fitters aboard mend the wagons close to it as they roll. Tell a machine to go for vans, or hit harder than they can mend.',
    answer: 'A van mends its neighbours. Tell a machine to go for Vans.',
  },
  loco: {
    key: 'loco', name: 'Runaway engine', hp: 640, speed: 0.62, reward: 70, armor: 6, leak: 18, carries: 0, len: 1.3,
    brief: 'cannot be lifted or held.',
    role: 'A locomotive with nobody aboard. Too heavy to lift or hold, brakes only half work on it, and it takes 18 of the 100 sheds with it.',
    answer: 'An engine cannot be lifted or held. Raise the marks of what hits hard, all along the line.',
  },
};

/** The least room between two wagons' buffers, in tiles. */
export const BUFFER = 0.06;
/** How far oil and mending reach along the rails, in tiles, and how fast fitters mend. */
export const OIL_REACH = 1.6;
export const MEND_REACH = 1.8;
export const MEND_RATE = 0.07;
/** A bang does this share of its damage to the wagons beside the one it hit. */
export const SPLASH_SHARE = 0.6;

/** What a wave has to spend, and what each kind costs it. */
export const wavePoints = (n: number): number => 1.3 + 2.35 * n + 0.05 * n * n;
export const POINTS: Record<WagonKey, number> = { skate: 1, box: 2, plate: 3, well: 3.2, oil: 3.4, shop: 6, loco: 0 };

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
  { name: 'Plated', from: 4, share: { plate: 0.5, box: 0.25, skate: 0.25 } },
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
