// Seed pods: a small reward that drops on the grass now and then. It fades if
// left, so spotting one and tapping it is worth a look.

import { plots } from './field.ts';
import type { Cell } from './types.ts';
import type { GameState } from './state.ts';

const POD_LIFE = 16;
const POD_CHANCE = 0.5;

export const podValue = (wave: number): number => 22 + 2 * wave;

const free = (state: GameState, cell: Cell): boolean =>
  !state.towers.some((t) => t.cell.col === cell.col && t.cell.row === cell.row);

export function sprinklePod(state: GameState): void {
  if (state.rng() > POD_CHANCE) return;
  const spots = plots().filter((c) => free(state, c));
  if (!spots.length) return;
  const cell = spots[Math.floor(state.rng() * spots.length) % spots.length];
  state.pods.push({ id: state.nextId, cell, life: POD_LIFE });
  state.nextId += 1;
}

export function tickPods(state: GameState, dt: number): void {
  for (const p of state.pods) p.life -= dt;
  state.pods = state.pods.filter((p) => p.life > 0);
}
