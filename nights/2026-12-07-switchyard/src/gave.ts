// What the levers did in a yard. A lever that makes everything a little better is easy to miss,
// so each one keeps count of its own share of the work: its name goes up over the first machine
// it helps, and the count is told when the yard ends. Nothing in the yard depends on it.

import { MAX_LEVEL } from './config.ts';
import { LEVERS, notchesOf } from './levers.ts';
import { PAIRS, linksOf, touch } from './pairs.ts';
import { VETERAN } from './rules.ts';
import type { PairKey } from './pairs.ts';
import type { Rules } from './rules.ts';
import type { GameState } from './state.ts';
import type { Machine, Vec } from './types.ts';

export type Unit = 'damage' | 'brass' | 'sheds' | 'seconds';

const UNITS: Record<string, Unit> = {
  whistle: 'brass', steam: 'damage', swept: 'sheds', latefare: 'brass', head: 'damage', nonstop: 'damage',
  tools: 'brass', corner: 'damage', oldiron: 'brass', masterwork: 'damage', oldhands: 'damage', five: 'damage',
  spares: 'brass', shoulder: 'damage', daylabour: 'brass', rough: 'damage', across: 'damage', allhands: 'brass',
  sandbags: 'sheds', sprags: 'seconds', nightshift: 'sheds', redlight: 'seconds', slow: 'seconds',
  coupled: 'damage', sanded: 'damage', hold: 'damage', weight: 'damage', capped: 'damage', fullset: 'damage',
};

const TOLD: Record<Unit, (n: string) => string> = {
  damage: (n) => `${n} damage`,
  brass: (n) => `${n} brass`,
  sheds: (n) => `${n} for the sheds`,
  seconds: (n) => `${n} s`,
};

/** What seconds are seconds of. */
const SECONDS: Record<string, string> = { sprags: 'of braking', redlight: 'of standing still', slow: 'more on the rails' };

/** Seconds between two names, so that they can be read one at a time. */
const NAME_EVERY = 1.6;
const NAME_LIFE = 1.8;

/** Put `n` down to a lever, if it is thrown. `at` is where its name goes up the first time. */
export function credit(state: GameState, key: string, n: number, at: Vec): void {
  if (n <= 0 || !(key in state.rules.thrown)) return;
  const { gave } = state.tally;
  if (!(key in gave)) state.names.push({ x: at.x, y: at.y, text: LEVERS[key].name });
  gave[key] = (gave[key] ?? 0) + n;
}

export function tickNames(state: GameState): void {
  if (state.names.length === 0 || state.elapsed < state.nameAt) return;
  const { x, y, text } = state.names.shift() as { x: number; y: number; text: string };
  state.pops.push({ x, y, text, colour: '#f2c14e', life: NAME_LIFE, name: true });
  state.nameAt = state.elapsed + NAME_EVERY;
}

/** Which lever each rule comes from. A hurry can be two levers' doing. */
const FROM = {
  rush: ['steam', 'nonstop'], alone: ['corner'], elbow: ['shoulder'], head: ['head'], coupled: ['coupled'], hold: ['hold'],
  veteran: ['oldhands'], across: ['across'], weight: ['weight'], sanded: ['sanded'],
} satisfies Partial<Record<keyof Rules, string[]>>;

export type Share = [rule: keyof typeof FROM, share: number];

/** Share out one blow's damage among the levers that made it bigger, `all` being by how much. */
export function creditBlow(state: GameState, done: number, at: Vec, shares: Share[], all: number): void {
  const { rules } = state;
  for (const [rule, share] of shares) {
    const whole = rules[rule];
    // A ticket can do the same as a lever, and is not the lever's doing.
    for (const k of FROM[rule]) if (k in rules.thrown) credit(state, k, ((done * share) / all) * (1 - rules.without(k)[rule] / whole), at);
  }
}

/** The same for what a machine has from its mark, or from how few there are. */
export function creditOwn(state: GameState, m: Machine, done: number, at: Vec): void {
  const { rules } = state;
  const top = m.level === MAX_LEVEL;
  const hits = (r: Rules): number => 1 + r.kind[m.key].dmg + (top ? r.topDmg : r.lowDmg);
  for (const k of [top ? 'masterwork' : 'rough', 'five']) if (k in rules.thrown) credit(state, k, done * (1 - hits(rules.without(k)) / hits(rules)), at);
}

export interface Gift {
  key: string;
  name: string;
  told: string;
  /** It did nothing, and `told` says why. */
  idle?: boolean;
}

const whole = (key: string, n: number): string | null => {
  const unit = UNITS[key];
  const r = Math.round(n);
  return unit && r > 0 ? [TOLD[unit](r.toLocaleString('en')), SECONDS[key]].filter(Boolean).join(' ') : null;
};

/** What one lever did in this yard, in a word, or null. */
export const gift = (gave: Record<string, number>, key: string): string | null => whole(key, gave[key] ?? 0);

/** Worth beside each other: how much a unit of each counts when only a few can be told. */
const WEIGH: Record<Unit, number> = { damage: 0.05, brass: 1, sheds: 4, seconds: 1.5 };

/** All they did, the most telling first. */
export const gifts = (gave: Record<string, number>): Gift[] =>
  Object.keys(gave).flatMap((key) => {
    const told = gift(gave, key);
    return told ? [{ key, name: LEVERS[key].name, told }] : [];
  }).sort((a, b) => gave[b.key] * WEIGH[UNITS[b.key]] - gave[a.key] * WEIGH[UNITS[a.key]]);

/** How many are told of after a yard. */
const TOLD_OF = 3;

/** Did the yard run with this notch? One thrown while it was open waits for the next. */
export const ranWith = (state: GameState, key: string): boolean => {
  const row = state.rules.thrown[LEVERS[key].base];
  return row !== undefined && notchesOf(key).some((l) => l.notch >= LEVERS[key].notch && l.row === row);
};

const PAIR_OF: Record<string, PairKey> = { sanded: 'sanded', hold: 'hold', weight: 'weight', capped: 'capped' };
const CALLED: Record<Machine['key'], string> = { shoe: 'drag shoe', crane: 'crane', brake: 'brake', caps: 'rail caps' };

/** Why a lever that was thrown did nothing in the yard that is over. */
function whyIdle(state: GameState, key: string): string {
  const { machines, tally, rules, built } = state;
  const near = machines.some((m) => machines.some((o) => touch(m.cell, o.cell)));
  const noHit = 'it never came to a hit';
  const pair = PAIR_OF[key];
  if (built.length === 0) return 'nothing was built';
  if (pair) {
    const [helped, helper] = PAIRS[pair];
    return linksOf(state).pairs[pair].size > 0 ? noHit : `no ${CALLED[helped]} was next to ${helper === 'brake' ? 'a brake' : CALLED[helper]}`;
  }
  switch (key) {
    case 'steam': case 'nonstop': case 'latefare': case 'swept': case 'head':
      if (tally.early === 0) return 'no wave was sent early';
      return key === 'swept' ? 'the sheds were undamaged each time' : key === 'latefare' ? 'the waves were sent at once' : 'nothing was hit while it worked';
    case 'whistle': return tally.early > 0 ? 'a wagon got through before the second half was paid' : 'no wave was sent early';
    case 'tools': return 'no level two was bought';
    case 'oldiron': return 'no level four was bought';
    case 'masterwork': return machines.some((m) => m.level === MAX_LEVEL) ? noHit : 'no machine was at level four';
    case 'oldhands': return `no machine wrecked more than ${VETERAN} wagons`;
    case 'corner': return machines.every((m) => machines.some((o) => touch(m.cell, o.cell))) ? 'every machine had another next to it' : noHit;
    case 'shoulder': return near ? noHit : 'no machine had another next to it';
    case 'coupled': return near ? 'no two machines of different kinds were side by side' : 'no machine had another next to it';
    case 'spares': return 'it saved less than one brass';
    case 'daylabour': return rules.crowding === rules.without(key).crowding ? 'your ticket Big crew already keeps the price the same' : 'no second machine of a kind was built';
    case 'across': return linksOf(state).across.size > 0 ? noHit : 'no two machines faced each other across the rails';
    case 'sandbags': return 'no wagon got through';
    case 'sprags': return built.includes('brake') ? 'no wagon was held that far out' : 'no brake was built';
    case 'nightshift': return tally.cleared > 0 ? 'the sheds were undamaged each time' : 'no wave was cleared';
    case 'redlight': return 'no wagon came close to the sheds';
    case 'fullset': return linksOf(state).full.size > 0 ? 'nothing was hit that far out' : 'no block had all four machines';
    default: return noHit;
  }
}

/** What there is to say of one lever, whatever it did. */
function tell(state: GameState, key: string): Gift {
  const { name } = LEVERS[key];
  const row = state.rules.thrown[key];
  const always: Record<string, string> = {
    float: `gave ${row[0]} brass to start with`, timbers: `made room for ${row[0]} more in the sheds`, second: 'lets you change the tickets once more',
  };
  if (always[key]) return { key, name, told: always[key] };
  const told = gift(state.tally.gave, key);
  return told ? { key, name, told } : { key, name, told: `did nothing: ${whyIdle(state, key)}`, idle: true };
}

/** What is said of the levers when a yard is over. The ones thrown last come first, also when
 *  they did nothing, for that is when a player wants to know; then those that did the most. */
export function report(state: GameState, newest: string[]): Gift[] {
  const first = [...new Set(newest.filter((k) => ranWith(state, k)).map((k) => LEVERS[k].base).reverse())].slice(0, TOLD_OF);
  return [...first.map((k) => tell(state, k)), ...gifts(state.tally.gave).filter((g) => !first.includes(g.key))].slice(0, TOLD_OF);
}
