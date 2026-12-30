// Machines that help each other for where they stand: two different ones side by side,
// two straight across the rails, four on a block. Machines never move, so this is worked
// out once and kept until one is built or scrapped.

import { MACHINE_ORDER } from './config.ts';
import { fieldOf } from './field.ts';
import { statsOf } from './state.ts';
import type { GameState } from './state.ts';
import type { Rules } from './rules.ts';
import type { Cell, Machine, MachineKey } from './types.ts';

/** A pair is two machines on squares that touch. The first of the two is the one helped. */
export type PairKey = 'sanded' | 'hold' | 'weight' | 'capped';
export const PAIRS: Record<PairKey, [MachineKey, MachineKey]> = {
  sanded: ['shoe', 'brake'],
  hold: ['crane', 'brake'],
  weight: ['crane', 'caps'],
  capped: ['shoe', 'caps'],
};
export const PAIR_ORDER = Object.keys(PAIRS) as PairKey[];

type Stood = Pick<Machine, 'id' | 'key' | 'cell'>;

export const touch = (a: Cell, b: Cell): boolean =>
  (a.col !== b.col || a.row !== b.row) && Math.abs(a.col - b.col) <= 1 && Math.abs(a.row - b.row) <= 1;

/** Each machine counts in one pair of each sort, so they are matched, as many as can be. */
function match(machines: Stood[], [helped, helper]: [MachineKey, MachineKey]): Map<number, number> {
  const taken = new Map<number, number>();
  const others = machines.filter((m) => m.key === helper);
  const find = (m: Stood, tried: Set<number>): boolean => others.some((o) => {
    if (tried.has(o.id) || !touch(m.cell, o.cell)) return false;
    tried.add(o.id);
    const by = taken.get(o.id);
    if (by !== undefined && !find(machines.find((q) => q.id === by) as Stood, tried)) return false;
    taken.set(o.id, m.id);
    return true;
  });
  for (const m of machines) if (m.key === helped) find(m, new Set());
  return new Map([...taken].map(([o, m]) => [m, o]));
}

interface Links {
  list: Machine[];
  n: number;
  last: number;
  pairs: Record<PairKey, Map<number, number>>;
  /** Machines with another straight across one square of rail. */
  across: Set<number>;
  /** Machines that stand in a block of all four kinds. */
  full: Set<number>;
}

const isAcross = (state: GameState, a: Cell, b: Cell): boolean => {
  const [dc, dr] = [b.col - a.col, b.row - a.row];
  return Math.abs(dc) + Math.abs(dr) === 2 && dc * dr === 0 && fieldOf(state.yard).isPath(a.col + dc / 2, a.row + dr / 2);
};

/** The blocks of two by two with one of each kind, as the ids in them. */
function blocks(machines: Stood[]): number[][] {
  return machines.flatMap((m) => {
    const set = machines.filter((o) => [0, 1].includes(o.cell.col - m.cell.col) && [0, 1].includes(o.cell.row - m.cell.row));
    // `m` is the top left one of the four.
    return set.length === 4 && MACHINE_ORDER.every((k) => set.some((o) => o.key === k)) ? [set.map((o) => o.id)] : [];
  });
}

const kept = new WeakMap<GameState, Links>();

export function linksOf(state: GameState): Links {
  const list = state.machines;
  const old = kept.get(state);
  const last = list.length > 0 ? list[list.length - 1].id : 0;
  if (old && old.list === list && old.n === list.length && old.last === last) return old;
  const links: Links = {
    list, n: list.length, last,
    pairs: Object.fromEntries(PAIR_ORDER.map((k) => [k, match(list, PAIRS[k])])) as Links['pairs'],
    across: new Set(list.filter((m) => list.some((o) => isAcross(state, m.cell, o.cell))).map((m) => m.id)),
    full: new Set(blocks(list).flat()),
  };
  kept.set(state, links);
  return links;
}

/** The machine that helps this one in a pair, if there is one. */
export function partner(state: GameState, m: Machine, pair: PairKey): Machine | undefined {
  const id = linksOf(state).pairs[pair].get(m.id);
  return id === undefined ? undefined : state.machines.find((o) => o.id === id);
}

/** How far a machine reaches where it stands. */
export const reachOf = (state: GameState, m: Machine): number =>
  statsOf(m, state.rules).range + (state.rules.fullSet > 0 && linksOf(state).full.has(m.id) ? state.rules.fullSet : 0);

/** Which of these the shift has levers for. */
export const pairsOn = (rules: Rules): PairKey[] => PAIR_ORDER.filter((k) => rules[k] > 0);

export interface Link {
  a: Cell;
  b: Cell;
  /** A pair with a lever of its own, and not only two different kinds. */
  strong: boolean;
}

/** The links between what stands now. */
export function standing(state: GameState): Link[] {
  const { rules, machines } = state;
  if (rules.coupled === 0) return [];
  const strong = new Set(pairsOn(rules).flatMap((k) => [...linksOf(state).pairs[k]].map(([a, b]) => (a < b ? `${a}-${b}` : `${b}-${a}`))));
  return machines.flatMap((a, i) => machines.slice(i + 1).filter((b) => a.key !== b.key && touch(a.cell, b.cell))
    .map((b) => ({ a: a.cell, b: b.cell, strong: strong.has(a.id < b.id ? `${a.id}-${b.id}` : `${b.id}-${a.id}`) })));
}

/** What a machine of this kind would be linked to on a free square. */
export function linksAt(state: GameState, cell: Cell, key: MachineKey): Link[] {
  if (state.rules.coupled === 0) return [];
  const after = [...state.machines, { id: Infinity, key, cell }];
  const gained = new Set(pairsOn(state.rules).flatMap((k) => {
    const found = match(after, PAIRS[k]);
    const mine = PAIRS[k][0] === key ? found.get(Infinity) : [...found].find(([, o]) => o === Infinity)?.[0];
    return mine !== undefined && found.size > linksOf(state).pairs[k].size ? [mine] : [];
  }));
  return state.machines.filter((o) => o.key !== key && touch(o.cell, cell)).map((o) => ({ a: cell, b: o.cell, strong: gained.has(o.id) }));
}
