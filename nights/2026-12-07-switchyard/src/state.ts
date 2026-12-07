// The yard's state and the moves that change it: build, upgrade, scrap, send a
// wave — and roll a fresh run the moment the sheds fill up.

import { MAX_LEVEL, MACHINES, SELL_REFUND, SHED_CONDITION, START_BRASS } from './config.ts';
import { makeRng } from './rng.ts';
import { planWave } from './waves.ts';
import type { Rng } from './rng.ts';
import type { Cell, Machine, MachineKey, Phase, Pop, Shot, Spawn, Wagon, WagonKey } from './types.ts';

export interface GameState {
  seed: string;
  rng: Rng;
  run: number;
  wave: number;
  best: number;
  brass: number;
  condition: number;
  elapsed: number;
  phase: Phase;
  waveTime: number;
  spawns: Spawn[];
  spawnIndex: number;
  wagons: Wagon[];
  machines: Machine[];
  shots: Shot[];
  pops: Pop[];
  nextId: number;
  selected: Cell | null;
  placing: MachineKey | null;
  inspecting: number | null;
  hint: string;
  goldens: number;
  showRanges: boolean;
  seen: WagonKey[];
}

const OPENING = 'Build on the ballast beside the rails, then send the first wave.';

/** A fresh run. `best` and the wagons you have already met carry over, so a
 *  wipe keeps the high-water mark and does not repeat an introduction. */
export function newGame(seed: string, run = 0, best = 0, seen: WagonKey[] = []): GameState {
  return {
    seed,
    rng: makeRng(`${seed}|${run}|${best}`),
    run,
    wave: 1,
    best,
    brass: START_BRASS,
    condition: SHED_CONDITION,
    elapsed: 0,
    phase: 'rest',
    waveTime: 0,
    spawns: [],
    spawnIndex: 0,
    wagons: [],
    machines: [],
    shots: [],
    pops: [],
    nextId: 1,
    selected: null,
    placing: null,
    inspecting: null,
    hint: OPENING,
    goldens: 0,
    showRanges: false,
    seen: [...seen],
  };
}

/** Start the next run on the same spot, in place, so every holder of `state`
 *  keeps working. */
export function resetRun(state: GameState, message: string): void {
  const carried = { run: state.run + 1, best: state.best, seen: state.seen };
  Object.assign(state, newGame(state.seed, carried.run, carried.best, carried.seen));
  state.hint = message;
}

export const machineAt = (state: GameState, cell: Cell): Machine | undefined =>
  state.machines.find((m) => m.cell.col === cell.col && m.cell.row === cell.row);

export const machineById = (state: GameState, id: number): Machine | undefined =>
  state.machines.find((m) => m.id === id);

export const upgradeCostFor = (machine: Machine): number =>
  Math.round(MACHINES[machine.key].cost * 0.85 * machine.level);

export const scrapValue = (machine: Machine): number => Math.round(machine.spent * SELL_REFUND);

export function build(state: GameState, cell: Cell, key: MachineKey): boolean {
  const spec = MACHINES[key];
  if (state.brass < spec.cost || machineAt(state, cell)) return false;
  state.brass -= spec.cost;
  state.machines.push({ id: state.nextId, key, cell, level: 1, cooldown: 0, spent: spec.cost });
  state.nextId += 1;
  state.hint = `${spec.name} in place. Tap it to upgrade or scrap it.`;
  return true;
}

export function upgrade(state: GameState, id: number): boolean {
  const machine = machineById(state, id);
  if (!machine || machine.level >= MAX_LEVEL) return false;
  const cost = upgradeCostFor(machine);
  if (state.brass < cost) return false;
  state.brass -= cost;
  machine.spent += cost;
  machine.level += 1;
  state.hint = `${MACHINES[machine.key].name} is up to mk ${machine.level}.`;
  return true;
}

export function scrap(state: GameState, id: number): boolean {
  const machine = machineById(state, id);
  if (!machine) return false;
  const value = scrapValue(machine);
  state.brass += value;
  state.machines = state.machines.filter((m) => m.id !== id);
  state.inspecting = null;
  state.selected = null;
  state.hint = `Scrapped for ${value} brass.`;
  return true;
}

export function sendWave(state: GameState): void {
  if (state.phase !== 'rest') return;
  state.spawns = planWave(state.wave, state.rng);
  state.spawnIndex = 0;
  state.waveTime = 0;
  state.phase = 'wave';
  state.hint = `Wave ${state.wave}: ${state.spawns.length} wagons on the incline.`;
}
