// A headless balance check: play the yard without a browser, over and over,
// and report how many waves three different spending habits survive.
//
// It drives the same step() the page runs, so it cannot drift from the game.
//   node tools/simulate.ts 40

import { MACHINES } from '../src/config.ts';
import { pathProgress, plots } from '../src/field.ts';
import { build, newGame, sendWave, upgrade } from '../src/state.ts';
import type { GameState } from '../src/state.ts';
import type { Cell, MachineKey } from '../src/types.ts';
import { step } from '../src/update.ts';

const DT = 1 / 30;
const PLOT_LIMIT = 16;
const WAVE_LIMIT = 60;
const STEP_LIMIT = 60 * 400;

/** Ballast squares, most useful first: those nearest the middle of the run. */
function spots(): Cell[] {
  const closeness = (cell: Cell): number => Math.abs(pathProgress(cell.col, cell.row) - 0.55);
  return plots().slice().sort((a, b) => closeness(a) - closeness(b));
}

/** Spend every brass: next machine in the rotation, else upgrade the cheapest. */
function spend(state: GameState, order: MachineKey[], plotOrder: Cell[], cursor: { i: number }): void {
  for (;;) {
    const target = plotOrder[cursor.i];
    const key = order[cursor.i % order.length];
    if (target && cursor.i < PLOT_LIMIT && MACHINES[key].cost <= state.brass && build(state, target, key)) {
      cursor.i += 1;
      continue;
    }
    const cheapest = state.machines.slice().sort((a, b) => MACHINES[a.key].cost - MACHINES[b.key].cost)[0];
    if (cheapest && upgrade(state, cheapest.id)) continue;
    return;
  }
}

/** Play one run to the wipe. Returns the waves cleared. */
function play(seed: string, order: MachineKey[]): number {
  const state = newGame(seed);
  const plotOrder = spots();
  const cursor = { i: 0 };
  while (state.run === 0 && state.wave <= WAVE_LIMIT) {
    spend(state, order, plotOrder, cursor);
    sendWave(state);
    for (let i = 0; i < STEP_LIMIT && state.phase === 'wave'; i += 1) step(state, DT);
  }
  return state.run === 0 ? state.wave - 1 : state.best;
}

interface Stats {
  min: number;
  median: number;
  max: number;
}

function stats(values: number[]): Stats {
  const sorted = values.slice().sort((a, b) => a - b);
  return { min: sorted[0], median: sorted[Math.floor(sorted.length / 2)], max: sorted[sorted.length - 1] };
}

const STRATEGIES: { name: string; order: MachineKey[] }[] = [
  { name: 'balanced (chock, magnet, fog, sander)', order: ['chock', 'magnet', 'fog', 'sander'] },
  { name: 'chocks only', order: ['chock'] },
  { name: 'heavy first (magnet, fog, chock)', order: ['magnet', 'fog', 'chock'] },
];

const runs = Number(process.argv[2] ?? 40);
for (const strategy of STRATEGIES) {
  const waves = Array.from({ length: runs }, (_, i) => play(`yard-${i}`, strategy.order));
  const s = stats(waves);
  console.log(`${strategy.name}: min ${s.min} \u00b7 median ${s.median} \u00b7 max ${s.max} waves cleared over ${runs} runs`);
}
