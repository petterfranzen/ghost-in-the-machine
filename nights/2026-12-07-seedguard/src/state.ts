// The game state and the moves that change it: plant, grow, dig up, send a
// wave, and start over.

import { HEART_VIGOR, MAX_LEVEL, SELL_REFUND, START_NECTAR, TOWERS } from './config.ts';
import { makeRng } from './rng.ts';
import type { SoundName } from './sound.ts';
import { planWave } from './waves.ts';
import type { Rng } from './rng.ts';
import type { Cell, Enemy, Phase, Pod, Pop, Shot, Spawn, Tower, TowerKey } from './types.ts';

export interface GameState {
  seed: string;
  rng: Rng;
  wave: number;
  best: number;
  nectar: number;
  vigor: number;
  elapsed: number;
  phase: Phase;
  waveTime: number;
  spawns: Spawn[];
  spawnIndex: number;
  enemies: Enemy[];
  towers: Tower[];
  shots: Shot[];
  pods: Pod[];
  pops: Pop[];
  nextId: number;
  selected: Cell | null;
  placing: TowerKey | null;
  inspecting: number | null;
  hint: string;
  goldens: number;
  showRanges: boolean;
  events: SoundName[];
}

/** A fresh run. `best` is carried over so a wipe keeps a high-water mark. */
export function newGame(seed: string, run = 0, best = 0): GameState {
  return {
    seed,
    rng: makeRng(`${seed}|${run}|${best}`),
    wave: 1,
    best,
    nectar: START_NECTAR,
    vigor: HEART_VIGOR,
    elapsed: 0,
    phase: 'rest',
    waveTime: 0,
    spawns: [],
    spawnIndex: 0,
    enemies: [],
    towers: [],
    shots: [],
    pods: [],
    pops: [],
    nextId: 1,
    selected: null,
    placing: null,
    inspecting: null,
    hint: 'Plant a defender on the grass, then send the first wave.',
    goldens: 0,
    showRanges: false,
    events: [],
  };
}

export const towerAt = (state: GameState, cell: Cell): Tower | undefined =>
  state.towers.find((t) => t.cell.col === cell.col && t.cell.row === cell.row);

export const towerById = (state: GameState, id: number): Tower | undefined =>
  state.towers.find((t) => t.id === id);

export const upgradeCost = (state: GameState, id: number): number => {
  const t = towerById(state, id);
  return t ? Math.round(TOWERS[t.key].cost * 0.85 * t.level) : 0;
};

export const sellValue = (state: GameState, id: number): number => {
  const t = towerById(state, id);
  return t ? Math.round(t.spent * SELL_REFUND) : 0;
};

export function plant(state: GameState, cell: Cell, key: TowerKey): boolean {
  const spec = TOWERS[key];
  if (state.nectar < spec.cost || towerAt(state, cell)) return false;
  state.nectar -= spec.cost;
  state.towers.push({ id: state.nextId, key, cell, level: 1, cooldown: 0, spent: spec.cost });
  state.nextId += 1;
  state.hint = `${spec.name} planted. Tap it to grow or dig it up.`;
  state.events.push('plant');
  return true;
}

export function upgrade(state: GameState, id: number): boolean {
  const t = towerById(state, id);
  if (!t || t.level >= MAX_LEVEL) return false;
  const cost = upgradeCost(state, id);
  if (state.nectar < cost) return false;
  state.nectar -= cost;
  t.spent += cost;
  t.level += 1;
  state.hint = `${TOWERS[t.key].name} grown to level ${t.level}.`;
  state.events.push('grow');
  return true;
}

export function sell(state: GameState, id: number): boolean {
  const t = towerById(state, id);
  if (!t) return false;
  state.nectar += sellValue(state, id);
  state.towers = state.towers.filter((x) => x.id !== id);
  state.inspecting = null;
  state.selected = null;
  state.hint = `Dug up for ${sellValue(state, id)} nectar.`;
  state.events.push('dig');
  return true;
}

export function sendWave(state: GameState): void {
  if (state.phase !== 'rest') return;
  state.spawns = planWave(state.wave, state.rng);
  state.spawnIndex = 0;
  state.waveTime = 0;
  state.phase = 'wave';
  state.hint = `Wave ${state.wave}: ${state.spawns.length} intruders on the way.`;
  state.events.push('send');
}
