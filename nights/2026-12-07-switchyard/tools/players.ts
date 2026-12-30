// Players for the simulator. Each is a habit: what to build in what order, where,
// when to stop building and start improving, what to evolve into, what to aim at,
// and when to call the next wave. They drive the same moves and the same step()
// as the page, so they cannot drift from the game.

import { MACHINES } from '../src/config.ts';
import { fieldOf } from '../src/field.ts';
import { linksAt, touch } from '../src/pairs.ts';
import { makeRng } from '../src/rng.ts';
import { build, canEvolve, canSend, costOf, evolve, evolveCost, lit, newGame, noRoom, sendWave, setAim, statsOf, upgrade, upgradeCostFor, wordsOf } from '../src/state.ts';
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
  /** What a machine already standing next to a square is worth: below 0 it keeps them apart. */
  close?: number;
  aims?: Partial<Record<MachineKey | SpecKey, Aim>>;
  /** Builds exactly this, in this order, and nothing else. */
  plan?: { cell: Cell; key: MachineKey }[];
  /** Takes any decent square rather than the best. */
  casual?: boolean;
  /** Seconds from one thing done to the next: time runs while a hand moves and a head thinks. */
  pace: number;
  /** Send the next wave: the moment it may, when only stragglers are left, once the rails
   *  are clear, or never, and let every wave come by itself. All but the first have
   *  spent what they can before they send. */
  call: 'at once' | 'when thin' | 'when clear' | 'never';
}

/** What a square loses, to a player's eye, for lying out of the lamp's light. */
const IN_THE_DARK = 0.3;

/** The square this habit likes best for a kind of machine. */
function pickPlot(state: GameState, h: Habit, key: MachineKey): Cell | undefined {
  const field = fieldOf(state.yard);
  const found: { cell: Cell; score: number }[] = [];
  for (const cell of field.plots()) {
    if (state.machines.some((m) => m.cell.col === cell.col && m.cell.row === cell.row)) continue;
    const rail = field.covered(cell, MACHINES[key].marks[1].range);
    if (rail.length === 0) continue;
    const mid = rail.reduce((a, q) => a + q.dist / field.routes[q.route].length, 0) / rail.length;
    const next = h.close ? state.machines.filter((m) => Math.max(Math.abs(m.cell.col - cell.col), Math.abs(m.cell.row - cell.row)) === 1).length : 0;
    // On a night turn it reads the rule: it builds in the light, all else being near enough equal.
    const dark = state.rules.lamp > 0 && !lit(state, cell) ? IN_THE_DARK : 0;
    const score = (h.cover * rail.length) / 60 - Math.abs(mid - h.where) + (h.close ?? 0) * Math.min(5, next) - dark + company(state, cell, key);
    found.push({ cell, score });
  }
  found.sort((a, b) => b.score - a.score);
  const among = h.casual ? Math.min(found.length, 9) : 1;
  return found[Math.floor(makeRng(`${state.seed}|${state.machines.length}`)() * among)]?.cell;
}

/** What a machine would gain there from the ones it stands by, to a player who has read the levers. */
function company(state: GameState, cell: Cell, key: MachineKey): number {
  const { rules } = state;
  let worth = 0;
  if (rules.coupled > 0) {
    const near = state.machines.filter((m) => touch(m.cell, cell));
    if (near.some((m) => m.key !== key)) worth += 0.08;
    worth += 0.16 * linksAt(state, cell, key).filter((l) => l.strong).length;
  }
  if (rules.across > 0 && state.machines.some((m) => {
    const [dx, dy] = [Math.abs(m.cell.col - cell.col), Math.abs(m.cell.row - cell.row)];
    return dx + dy === 2 && dx !== 1 && fieldOf(state.yard).isPath((m.cell.col + cell.col) / 2, (m.cell.row + cell.row) / 2);
  })) worth += 0.12;
  return worth;
}

const nextPrice = (state: GameState, m: Machine, into: SpecKey): number | null => (canEvolve(m) ? evolveCost(into, state.rules) : upgradeCostFor(m, state.rules));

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

/** Do one thing: build up to the crew, then improve the best placed machine it can.
 *  False if there is nothing it wants that it can pay for. */
export function act(state: GameState, h: Habit): boolean {
  const { rules } = state;
  // A shift that makes few machines strong, or many cheap, is played that way.
  const crew = rules.small > 0 ? Math.min(h.crew, rules.smallMax) : h.crew + (rules.crowding === 0 ? 1 : 0);
  const n = state.machines.length;
  // The crew grows slowly as the waves do.
  const waves = state.wave + (state.leg?.grade ?? 0);
  const most = rules.small > 0 ? rules.smallMax : crew + Math.floor(waves / 3);
  if (!noRoom(state) && n < Math.min(most, h.plan?.length ?? Infinity)) {
    const key = h.plan ? h.plan[n].key : h.order[n % h.order.length];
    const cell = h.plan ? h.plan[n].cell : pickPlot(state, h, key);
    if (cell) {
      if (state.brass < costOf(state, key) || !build(state, cell, key)) return false;
      aimAll(state, h);
      return true;
    }
  }
  const field = fieldOf(state.yard);
  const open = state.machines
    .map((m) => ({ m, into: intoFor(state, h, m), price: nextPrice(state, m, intoFor(state, h, m)) }))
    .filter((o) => o.price !== null)
    .sort((a, b) => a.m.level - b.m.level || field.covered(b.m.cell, statsOf(b.m, rules).range).length - field.covered(a.m.cell, statsOf(a.m, rules).range).length);
  const [pick] = open;
  if (!pick || state.brass < (pick.price as number)) return false;
  if (canEvolve(pick.m)) evolve(state, pick.m.id, pick.into);
  else upgrade(state, pick.m.id);
  aimAll(state, h);
  return true;
}

const wantsToCall = (state: GameState, h: Habit): boolean => {
  if (!canSend(state)) return false;
  if (h.call === 'at once') return true;
  if (h.call === 'when thin' && state.condition > 25) {
    // Only what is left of the last bunch is still rolling, and it is well worn.
    const left = state.wagons.reduce((a, w) => a + w.hp, 0);
    return left < 0.25 * state.wagons.reduce((a, w) => a + w.maxHp, 0) || state.wagons.length <= 2;
  }
  return h.call !== 'never' && state.phase === 'rest';
};

/** Play a yard that is already open until it is over, or to `limit` waves. */
export function playOut(state: GameState, h: Habit, limit = Infinity, watch: (clock: number) => void = () => {}): number {
  let clock = 0;
  /** When its hands are free again, and whether there is nothing left to spend on. */
  let free = 0;
  for (let i = 0; i < 30 * 60 * 90 && state.phase !== 'over' && state.tally.cleared < limit; i += 1) {
    if (clock >= free) {
      if (h.call === 'at once' && canSend(state)) sendWave(state);
      const did = act(state, h);
      free = clock + (did ? h.pace : 0.5);
      if (!did && wantsToCall(state, h)) sendWave(state);
    }
    step(state, DT);
    clock += DT;
    watch(clock);
  }
  return clock;
}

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
  const clock = playOut(state, h, limit, () => {
    while (sheds.length < state.tally.cleared) sheds.push(state.condition);
  });
  return { waves: state.tally.cleared, minutes: clock / 60, sheds, state };
}
