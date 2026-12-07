// Every number and table the game runs on. Change the feel here, not in the
// systems: the update loop reads these, the balance simulator replays them.

import type { Cell, EnemyKey, EnemySpec, TowerKey, TowerSpec, Vec } from './types.ts';

export const GRID = { cols: 7, rows: 11, tile: 60 } as const;

/** The path enters the top, snakes between the two planting strips, and ends
 *  at the Meadow Heart in the bottom middle. Corners are grid cells, and the
 *  lanes are two rows apart so a lane of grass sits between each pair. */
export const PATH_POINTS: Cell[] = [
  { col: 0, row: -1 }, { col: 0, row: 0 }, { col: 6, row: 0 }, { col: 6, row: 2 },
  { col: 0, row: 2 }, { col: 0, row: 4 }, { col: 6, row: 4 }, { col: 6, row: 6 },
  { col: 0, row: 6 }, { col: 0, row: 8 }, { col: 3, row: 8 }, { col: 3, row: 10 },
];

export const HEART: Cell = { col: 3, row: 10 };

export const START_NECTAR = 75;
export const HEART_VIGOR = 100;
export const MAX_LEVEL = 4;
export const SELL_REFUND = 0.6;
export const WAVE_BONUS_BASE = 16;
export const WAVE_BONUS_PER = 3;

/** Cost, reach (tiles), shots a second, damage, splash radius (tiles) and the
 *  slow a bramble leaves (0 means it is a shooter, not an aura). */
export const TOWERS: Record<TowerKey, TowerSpec> = {
  thorn: { key: 'thorn', name: 'Thorn', cost: 25, range: 2.4, rate: 1.5, dmg: 9, splash: 0, slow: 0, role: 'Cheap, quick single shots for early aphids.' },
  sundew: { key: 'sundew', name: 'Sundew', cost: 50, range: 3.0, rate: 0.4, dmg: 34, splash: 0, slow: 0, role: 'Long reach, heavy bites — good against thick shells.' },
  bramble: { key: 'bramble', name: 'Bramble', cost: 40, range: 2.1, rate: 0, dmg: 0, splash: 0, slow: 0.5, role: 'No damage; everything it touches wades at half speed.' },
  wasp: { key: 'wasp', name: 'Wasp nest', cost: 65, range: 2.6, rate: 0.9, dmg: 7, splash: 1.1, slow: 0, role: 'Swarm darts that burst, clearing clusters.' },
};

export const TOWER_ORDER: TowerKey[] = ['thorn', 'sundew', 'bramble', 'wasp'];

/** Base stats. Waves scale hp and reward on top of these (see waves.ts). */
export const ENEMIES: Record<EnemyKey, EnemySpec> = {
  aphid: { key: 'aphid', name: 'Aphid', hp: 14, speed: 0.95, reward: 4, armor: 0, leak: 6, colour: '#8fbf4d' },
  caterpillar: { key: 'caterpillar', name: 'Caterpillar', hp: 34, speed: 0.55, reward: 7, armor: 0, leak: 10, colour: '#e0a24a' },
  beetle: { key: 'beetle', name: 'Beetle', hp: 70, speed: 0.45, reward: 12, armor: 3, leak: 16, colour: '#6b6f9c' },
  snail: { key: 'snail', name: 'Snail', hp: 150, speed: 0.3, reward: 26, armor: 6, leak: 24, colour: '#c88fb0' },
};

/** When a kind first appears, and how its count grows wave on wave. */
export const WAVE_TYPES: { key: EnemyKey; from: number; base: number; grow: number }[] = [
  { key: 'aphid', from: 1, base: 5, grow: 1.1 },
  { key: 'caterpillar', from: 3, base: 2, grow: 0.7 },
  { key: 'beetle', from: 5, base: 1, grow: 0.5 },
  { key: 'snail', from: 8, base: 1, grow: 0.35 },
];

export const hpMulForWave = (n: number): number => 1 + 0.115 * (n - 1);
export const rewardMulForWave = (n: number): number => 1 + 0.075 * (n - 1);
export const gapForWave = (n: number): number => Math.max(0.3, 0.9 - 0.025 * n);
export const GOLDEN_EVERY = 5;

/** Pause between clearing a wave and pressing on, and the opening pause. */
export const REST_SECONDS = 4;

export const cellCentre = (col: number, row: number): Vec => ({
  x: (col + 0.5) * GRID.tile,
  y: (row + 0.5) * GRID.tile,
});
