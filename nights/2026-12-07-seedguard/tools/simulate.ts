// Balance simulator: plays the real rules headlessly with a few simple
// strategies and reports how deep each gets. It shares src/update.ts, so it
// runs exactly what the browser runs — no separate model to drift.
//
//   npm run sim        (or: node tools/simulate.ts 300)

import { TOWERS } from '../src/config.ts';
import { PATH_ORDER, plots } from '../src/field.ts';
import { newGame, plant, sendWave, towerAt, upgrade } from '../src/state.ts';
import { step } from '../src/update.ts';
import type { GameState } from '../src/state.ts';
import type { Cell, TowerKey } from '../src/types.ts';

const DT = 1 / 30;
const WAVE_LIMIT = 60;
const PLOT_LIMIT = 16;
const KEY_ORDER: TowerKey[] = ['thorn', 'wasp', 'sundew', 'bramble'];

type Pick = (free: Cell[], rng: () => number) => Cell | undefined;

const nearStart: Pick = (free) => free.slice().sort((a, b) => progress(a) - progress(b))[0];
const nearEnd: Pick = (free, rng) => nearStart(free.slice().reverse(), rng);
const scattered: Pick = (free, rng) => free[Math.floor(rng() * free.length) % free.length];

function progress(cell: Cell): number {
  return PATH_ORDER.findIndex((p) => p.col === cell.col && p.row === cell.row);
}

function affordable(state: GameState, index: number): TowerKey | undefined {
  const rotated = [...KEY_ORDER.slice(index % 4), ...KEY_ORDER.slice(0, index % 4)];
  return rotated.find((k) => TOWERS[k].cost <= state.nectar);
}

function upgradeBest(state: GameState): boolean {
  const grown = state.towers.filter((t) => t.level < 4 && TOWERS[t.key].cost * 0.85 * t.level <= state.nectar);
  if (!grown.length) return false;
  const target = grown.sort((a, b) => b.level - a.level)[0];
  return upgrade(state, target.id);
}

function build(state: GameState, pick: Pick): void {
  const free = plots().filter((c) => !towerAt(state, c));
  let moved = true;
  while (moved) {
    moved = false;
    const cell = free.length ? pick(free, state.rng) : undefined;
    const key = cell ? affordable(state, state.towers.length) : undefined;
    if (state.towers.length < PLOT_LIMIT && cell && key) moved = plant(state, cell, key);
    else if (cell) free.splice(free.indexOf(cell), 1);
    else moved = upgradeBest(state);
  }
}

function play(seed: string, pick: Pick): number {
  const state = newGame(seed, 0, 0);
  while (state.phase !== 'lost' && state.wave <= WAVE_LIMIT) {
    if (state.phase === 'rest') {
      build(state, pick);
      sendWave(state);
      continue;
    }
    step(state, DT);
  }
  return state.best;
}

function summarise(name: string, waves: number[]): void {
  const sorted = waves.slice().sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  const share = (n: number): number => Math.round((waves.filter((w) => w >= n).length / waves.length) * 100);
  console.log(`${name.padEnd(30)} median ${String(median).padStart(2)}  reach15 ${String(share(15)).padStart(3)}%  reach25 ${String(share(25)).padStart(3)}%  max ${Math.max(...waves)}`);
}

const N = Math.min(2000, Math.max(1, Number(process.argv[2] || 200)));
const strategies: { name: string; pick: Pick }[] = [
  { name: 'front lane first', pick: nearStart },
  { name: 'back lane first', pick: nearEnd },
  { name: 'scattered', pick: scattered },
];
for (const s of strategies) {
  const waves = Array.from({ length: N }, (_, i) => play(`sim-${i}`, s.pick));
  summarise(s.name, waves);
}
