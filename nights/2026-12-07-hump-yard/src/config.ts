// Every number in the yard. Tuning this file is the whole balance of the game.

import type { Cell, MachineKey, MachineSpec, Vec, WagonKey, WagonSpec } from './types.ts';

export const GRID = { cols: 7, rows: 11, tile: 60 } as const;

/** The rails: corner cells of the run the wagons roll down, top left first.
 *  Lanes sit two rows apart so a strip of ballast lies between each pair, which
 *  is where you get to build. The last point is the sheds at the bottom. */
export const PATH_POINTS: Cell[] = [
  { col: 0, row: -1 }, { col: 0, row: 0 }, { col: 6, row: 0 }, { col: 6, row: 2 },
  { col: 0, row: 2 }, { col: 0, row: 4 }, { col: 6, row: 4 }, { col: 6, row: 6 },
  { col: 0, row: 6 }, { col: 0, row: 8 }, { col: 3, row: 8 }, { col: 3, row: 10 },
];

export const SHEDS: Cell = { col: 3, row: 10 };

export const START_BRASS = 75;
export const SHED_CONDITION = 100;
export const MAX_LEVEL = 4;
export const SELL_REFUND = 0.6;
export const WAVE_BONUS_BASE = 16;
export const WAVE_BONUS_PER = 3;

/** What you can build on the ballast beside the rails. */
export const MACHINES: Record<MachineKey, MachineSpec> = {
  chock: {
    key: 'chock', name: 'Wheel chock', cost: 25, range: 2.4, rate: 0.75, dmg: 9, splash: 0, slow: 0,
    colour: '#e0a83c',
    brief: 'Cheap, quick throws at the nearest wheel.',
    role: 'Cheap and quick: throws a chock under the nearest wheel. Good for skates and box wagons, and it pays for itself early.',
  },
  magnet: {
    key: 'magnet', name: 'Magnet crane', cost: 50, range: 4, rate: 1.5, dmg: 34, splash: 0, slow: 0,
    colour: '#5f8fbe',
    brief: 'Long reach, heavy arcs \u2014 the answer to armour.',
    role: 'Long reach, heavy arcs. Armour takes 3 off every hit, so a magnet still bites hard where a light throw is mostly wasted.',
  },
  sander: {
    key: 'sander', name: 'Sand drag', cost: 40, range: 2.6, rate: 0.5, dmg: 0, splash: 0, slow: 0.5,
    colour: '#b0895a',
    brief: 'No damage: everything crossing it crawls at half speed.',
    role: 'No damage at all. Sands the rails so everything crossing it crawls at half speed \u2014 the reach of everything else doubles.',
  },
  fog: {
    key: 'fog', name: 'Fog signal', cost: 65, range: 3, rate: 1.9, dmg: 16, splash: 1.4, slow: 0,
    colour: '#c2544a',
    brief: 'Bursts across a cluster of wagons, but fires slowly.',
    role: 'Drops a detonating cap that bursts across a cluster of wagons, but only fires slowly.',
  },
};

export const MACHINE_ORDER: MachineKey[] = ['chock', 'magnet', 'sander', 'fog'];

/** What rolls down the rails. `from` is the wave each kind first appears. */
export const WAGONS: Record<WagonKey, WagonSpec> = {
  skate: {
    key: 'skate', name: 'Skate', hp: 34, speed: 1.35, reward: 6, armor: 0, leak: 4,
    colour: '#7d8b94', brief: 'Fast, flimsy, and they come in packs.',
    role: 'Fast and flimsy, and they come in packs.',
  },
  box: {
    key: 'box', name: 'Box wagon', hp: 78, speed: 0.9, reward: 11, armor: 0, leak: 7,
    colour: '#8a6f52', brief: 'Solid and unhurried; nothing special but the weight.',
    role: 'Solid and unhurried. Nothing special about it except the weight.',
  },
  plate: {
    key: 'plate', name: 'Plate wagon', hp: 120, speed: 0.75, reward: 19, armor: 3, leak: 11,
    colour: '#9aa3ab', brief: 'Armour 3 \u2014 light hits are eaten by the plate; a magnet bites through.',
    role: 'Armoured: 3 points come off every hit, so a chock throws 6 where it would throw 9. Heavy arcs lose the least to the plate.',
  },
  bogie: {
    key: 'bogie', name: 'Bogie van', hp: 210, speed: 0.6, reward: 28, armor: 6, leak: 16,
    colour: '#6d7a6a', brief: 'A slow wall of rivets, armour 6. Slow it and take your time.',
    role: 'A slow wall of rivets, armour 6. Slow it and take your time.',
  },
};

/** How many of each kind a wave holds, and how that grows. */
export const WAVE_TYPES: { key: WagonKey; from: number; base: number; grow: number }[] = [
  { key: 'skate', from: 1, base: 5, grow: 0.9 },
  { key: 'box', from: 3, base: 3, grow: 0.7 },
  { key: 'plate', from: 5, base: 2, grow: 0.55 },
  { key: 'bogie', from: 8, base: 2, grow: 0.45 },
];

export const hpMulForWave = (n: number): number => 1 + 0.115 * (n - 1);
export const rewardMulForWave = (n: number): number => 1 + 0.075 * (n - 1);
export const gapForWave = (n: number): number => Math.max(0.3, 0.9 - 0.025 * n);
export const GOLDEN_EVERY = 5;

/** The pause between waves, in seconds. */
export const REST_SECONDS = 4;

export const cellCentre = (col: number, row: number): Vec => ({
  x: (col + 0.5) * GRID.tile,
  y: (row + 0.5) * GRID.tile,
});
