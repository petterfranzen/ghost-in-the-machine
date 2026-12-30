// What the levers did in a yard. A lever that makes everything a little better is easy to miss,
// so each one keeps count of its own share of the work: its name goes up over the first machine
// it helps, and the count is told when the yard ends. Nothing in the yard depends on it.

import { MAX_LEVEL } from './config.ts';
import { LEVERS } from './levers.ts';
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
const FROM: Record<string, string[]> = {
  rush: ['steam', 'nonstop'], alone: ['corner'], elbow: ['shoulder'], head: ['head'], coupled: ['coupled'], hold: ['hold'],
  veteran: ['oldhands'], across: ['across'], weight: ['weight'], sanded: ['sanded'],
};

export type Share = [rule: string, share: number];

/** Share out one blow's damage among the levers that made it bigger, `all` being by how much. */
export function creditBlow(state: GameState, done: number, at: Vec, shares: Share[], all: number): void {
  const { thrown } = state.rules;
  for (const [rule, share] of shares) {
    const from = FROM[rule].filter((k) => k in thrown);
    const sum = from.reduce((n, k) => n + thrown[k][0], 0);
    for (const k of from) credit(state, k, ((done * share) / all) * (thrown[k][0] / sum), at);
  }
}

/** The same for what a machine has from its mark, or from how few there are. */
export function creditOwn(state: GameState, m: Machine, done: number, at: Vec): void {
  const { thrown } = state.rules;
  const own = m.level === MAX_LEVEL ? 'masterwork' : 'rough';
  for (const k of [own, 'five']) if (k in thrown) credit(state, k, (done * thrown[k][0]) / (100 + thrown[k][0]), at);
}

export interface Gift {
  key: string;
  name: string;
  told: string;
}

const whole = (key: string, n: number): string | null => {
  const unit = UNITS[key];
  const r = Math.round(n);
  return unit && r > 0 ? TOLD[unit](r.toLocaleString('en')) : null;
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
