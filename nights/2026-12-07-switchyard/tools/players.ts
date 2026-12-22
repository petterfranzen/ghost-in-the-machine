// Players for the simulator. Each is a habit: what to build in what order, where,
// when to stop building and start improving, what to evolve into, what to aim at,
// and when to call the next wave. They drive the same moves and the same step()
// as the page, so they cannot drift from the game.

import { EVOLUTIONS, MACHINES } from '../src/config.ts';
import { fieldOf } from '../src/field.ts';
import { makeRng } from '../src/rng.ts';
import { build, canEvolve, canSend, costOf, evolve, newGame, sendWave, setAim, statsOf, upgrade, upgradeCostFor, wordsOf } from '../src/state.ts';
import type { GameState } from '../src/state.ts';
import type { Aim, Cell, Machine, MachineKey, SpecKey, YardKey } from '../src/types.ts';
import { step } from '../src/update.ts';

export const DT = 1 / 30;

export interface Habit {
  name: string;
  /** Built in this order, round and round. */
  order: MachineKey[];
  /** What each kind becomes, taking turns. */
  into: Record<MachineKey, SpecKey[]>;
  /** Where along the way to build: 0 is the entry, 1 the sheds. */
  where: number;
  /** How much a square's cover counts against being where it likes. */
  cover: number;
  /** Machines standing before it starts to improve them. */
  crew: number;
  aims?: Partial<Record<MachineKey | SpecKey, Aim>>;
  /** Send the next wave: the moment it may, when only stragglers are left, once the
   *  rails are clear, or only when there is no bonus left. */
  /** Builds exactly this, in this order, and nothing else. */
  plan?: { cell: Cell; key: MachineKey }[];
  /** Spends only between waves, and takes any decent square rather than the best. */
  casual?: boolean;
  call: 'at once' | 'when thin' | 'when clear' | 'late';
}

/** The square this habit likes best for a kind of machine. */
function pickPlot(state: GameState, h: Habit, key: MachineKey): Cell | undefined {
  const field = fieldOf(state.yard);
  const found: { cell: Cell; score: number }[] = [];
  for (const cell of field.plots()) {
    if (state.machines.some((m) => m.cell.col === cell.col && m.cell.row === cell.row)) continue;
    const rail = field.covered(cell, MACHINES[key].marks[1].range);
    if (rail.length === 0) continue;
    const mid = rail.reduce((a, q) => a + q.dist / field.routes[q.route].length, 0) / rail.length;
    const score = (h.cover * rail.length) / 60 - Math.abs(mid - h.where);
    found.push({ cell, score });
  }
  found.sort((a, b) => b.score - a.score);
  const among = h.casual ? Math.min(found.length, 9) : 1;
  return found[Math.floor(makeRng(`${state.seed}|${state.machines.length}`)() * among)]?.cell;
}

const nextPrice = (m: Machine, into: SpecKey): number | null => (canEvolve(m) ? EVOLUTIONS[into].costs[0] : upgradeCostFor(m));

function intoFor(state: GameState, h: Habit, m: Machine): SpecKey {
  const list = h.into[m.key];
  const done = state.machines.filter((o) => o.key === m.key && o.spec).length;
  return list[done % list.length];
}

function aimAll(state: GameState, h: Habit): void {
  for (const m of state.machines) {
    const aim = h.aims?.[m.spec ?? m.key];
    if (aim && m.aim !== aim && wordsOf(m).aims.includes(aim)) setAim(state, m.id, aim);
  }
}

/** Spend: build up to the crew, then improve the best placed machine it can. */
export function spend(state: GameState, h: Habit): void {
  for (let guard = 0; guard < 60; guard += 1) {
    const n = state.machines.length;
    // The crew grows slowly as the waves do.
    if (n < Math.min(h.crew + Math.floor(state.wave / 3), h.plan?.length ?? Infinity)) {
      const key = h.plan ? h.plan[n].key : h.order[n % h.order.length];
      const cell = h.plan ? h.plan[n].cell : pickPlot(state, h, key);
      if (cell) {
        if (state.brass < costOf(state, key) || !build(state, cell, key)) return;
        aimAll(state, h);
        continue;
      }
    }
    const field = fieldOf(state.yard);
    const open = state.machines
      .map((m) => ({ m, into: intoFor(state, h, m), price: nextPrice(m, intoFor(state, h, m)) }))
      .filter((o) => o.price !== null)
      .sort((a, b) => a.m.level - b.m.level || field.covered(b.m.cell, statsOf(b.m).range).length - field.covered(a.m.cell, statsOf(a.m).range).length);
    const [pick] = open;
    if (!pick || state.brass < (pick.price as number)) return;
    if (canEvolve(pick.m)) evolve(state, pick.m.id, pick.into);
    else upgrade(state, pick.m.id);
    aimAll(state, h);
  }
}

const wantsToCall = (state: GameState, h: Habit): boolean => {
  if (!canSend(state)) return false;
  if (h.call === 'at once') return true;
  if (h.call === 'when thin' && state.condition > 25) {
    // Only what is left of the last bunch is still rolling, and it is well worn.
    const left = state.wagons.reduce((a, w) => a + w.hp, 0);
    return left < 0.25 * state.wagons.reduce((a, w) => a + w.maxHp, 0) || state.wagons.length <= 2;
  }
  if (state.phase !== 'rest') return false;
  return h.call === 'when clear' || state.sinceOut === null || state.sinceOut >= 30;
};

export interface Outcome {
  waves: number;
  minutes: number;
  /** Sheds left after each wave. */
  sheds: number[];
  state: GameState;
}

/** Play one run to its end, or to `limit` waves. */
export function play(seed: string, h: Habit, limit = 60, yard: YardKey = 'hairpin'): Outcome {
  const state = newGame(seed, 0, { yard });
  const sheds: number[] = [];
  spend(state, h);
  let clock = 0;
  for (let i = 0; i < 30 * 60 * 90 && state.phase !== 'over' && state.tally.cleared < limit; i += 1) {
    if (h.casual ? state.phase === 'rest' : i % 15 === 0) spend(state, h);
    if (wantsToCall(state, h)) sendWave(state);
    step(state, DT);
    clock += DT;
    while (sheds.length < state.tally.cleared) sheds.push(state.condition);
  }
  return { waves: state.tally.cleared, minutes: clock / 60, sheds, state };
}
