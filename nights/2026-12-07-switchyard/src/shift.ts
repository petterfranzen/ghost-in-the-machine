// A shift: four yards one after the other, twelve waves in each. This is the part of the
// game that lasts longer than a yard: which yard comes next, what the crews have
// learned, what you have picked, and what is on offer now. It is plain data, so it can
// be written down between two yards and picked up again, and everything random in it
// comes from its seed.

import { LEG_SECONDS, MACHINE_ORDER, OPEN_SECONDS, WAGONS, hpMulForWave } from './config.ts';
import { CREW_HABITS, FOREMAN, habitsFor, rankOf } from './crews.ts';
import { GRADES, MENDED } from './grades.ts';
import { LEVERS, LEVER_ORDER, PAYS, lockedBy } from './levers.ts';
import { makeRng } from './rng.ts';
import { plainRules } from './rules.ts';
import { newGame } from './state.ts';
import { UPGRADES, UPGRADE_ORDER } from './upgrades.ts';
import { rareOrder } from './waves.ts';
import { YARDS, YARD_ORDER } from './yards.ts';
import type { Habit } from './crews.ts';
import type { Rules } from './rules.ts';
import type { GameState, Leg } from './state.ts';
import type { MachineKey, RareKey, YardKey } from './types.ts';

/** How big the waves of a yard are next to their place in the long count. They start small
 *  and close together, the fourth is the first real test, then there is a breather. The
 *  eighth brings a kind of wagon the yard has not had, and the last one the engines. */
const SHAPE = [0.75, 0.8, 0.85, 1.25, 0.65, 0.9, 1, 1.2, 0.7, 1, 1.15, 1] as const;
/** The first wave worth a warning, and the one with something new in it. */
export const TEST_AT = 4;
export const TURN_AT = 8;

/** What each yard of a shift asks: where on the long count its first wave stands, how
 *  strong its wagons are, how many engines its last wave brings, and the brass there is. */
export const LEGS: (Omit<Leg, 'rare'> & { brass: number; rareAt?: number[] })[] = [
  { waves: 12, grade: 0, hp: 0.9, engines: 1, brass: 180, shape: SHAPE, turn: { name: 'Well wagons', at: TURN_AT } },
  { waves: 12, grade: 1, hp: 1.13, engines: 1, brass: 240, shape: SHAPE, turn: { name: 'Oil', at: TURN_AT } },
  { waves: 12, grade: 2, hp: 1.55, engines: 1, brass: 300, shape: SHAPE, turn: { name: 'Workshops', at: TURN_AT }, rareAt: [10] },
  { waves: 12, grade: 3, hp: 1.98, engines: 2, brass: 370, shape: SHAPE, turn: { name: 'All sorts', at: TURN_AT }, rareAt: [9, 10] },
];

/** Every wave of a whole shift. */
export const ALL_WAVES = LEGS.reduce((n, leg) => n + leg.waves, 0);

/** How strong an engine is in the last wave of a yard, standing at this place in the shift. */
export function engineStrength(leg: number, yard: YardKey): number {
  const { waves, grade, hp } = LEGS[leg];
  return Math.round(WAGONS.loco.hp * hpMulForWave(waves + grade) * YARDS[yard].hp * hp);
}

/** From this strength on, the share a derail takes is more than a yard crane does for the same
 *  brass. A drop ball is good at any strength, and a grab crane never touches an engine.
 *  The tests play every machine against every engine to see that this holds. */
export const DERAIL_FROM = 3800;

/** What the last wave of a yard brings and what stops it, told while there is time to build it.
 *  In full, the upgrades come with the machine they grow from, as a new player has not met them
 *  yet. The board has one line, and only reminds. */
export function engineWord(leg: number, yard: YardKey, full = true): string {
  const { engines, waves } = LEGS[leg];
  if (engines === 0) return '';
  const crane = engineStrength(leg, yard) < DERAIL_FROM;
  const best = full
    ? `Best: a ${crane ? 'Yard crane, or one upgraded to a Drop ball' : 'Drag shoe upgraded to Derail, or a Yard crane to Drop ball'}.`
    : `A ${crane ? 'Yard crane' : 'Derail'} or Drop ball works best.`;
  return ` Wave ${waves} has ${engines === 1 ? 'an engine' : 'two engines'}. ${best}`;
}

/** What is new in each yard, as the page before it and the board say it. */
const TURNS: Record<string, { what: string; tip: string }> = {
  'Well wagons': { what: 'Well wagons', tip: 'Wreck them early: each one drops two skates.' },
  Oil: { what: 'Oil tanks', tip: 'Brakes slip near them.' },
  Workshops: { what: 'Workshop vans', tip: 'They repair other wagons. Set a machine to aim at Vans.' },
  'All sorts': { what: 'All kinds of wagon', tip: 'Fast, heavy and armoured ones come together.' },
};

/** What this yard has that the ones before it did not, for the page before it. */
export function turnWord(leg: number): string {
  const { turn } = LEGS[leg];
  return turn ? ` ${TURNS[turn.name].what} come from wave ${turn.at}.` : '';
}

/** The rare wagons of a yard, by wave. A shift has three, never two of a kind. */
export function raresOf(seed: string, leg: number): Record<number, RareKey> {
  const before = LEGS.slice(0, leg).reduce((n, l) => n + (l.rareAt?.length ?? 0), 0);
  const order = rareOrder(seed);
  return Object.fromEntries((LEGS[leg].rareAt ?? []).map((at, i) => [at, order[before + i]]));
}

/** What the board says as a yard goes on, by the wave that has just been sent. Each comes
 *  early enough to build for: a wave ahead, and the engine two. */
export function signsOf(leg: number, yard: YardKey, rare: Record<number, RareKey> = {}): Record<number, string> {
  const { turn, waves } = LEGS[leg];
  const signs: Record<number, string> = { [TEST_AT - 1]: `Wave ${TEST_AT} is the first big one. Get ready for it now.` };
  if (turn) signs[turn.at - 1] = `${TURNS[turn.name].what} come from wave ${turn.at}. ${TURNS[turn.name].tip}`;
  for (const [at, key] of Object.entries(rare)) signs[Number(at) - 1] = `Wave ${at} has a ${WAGONS[key].name.toLowerCase()}: ${WAGONS[key].brief}`;
  const engine = engineWord(leg, yard, false).trim();
  if (engine) signs[waves - 2] = engine;
  return signs;
}

/** Sheds left at or over this make a clean yard. */
export const CLEAN = 90;
export const OFFERED = 3;
export const REROLLS = 1;
/** Tickets you pick after each yard. */
export const TICKETS = 2;

/** Where the shift stands: in a yard, choosing before the next, or done. */
export type Stage = 'yard' | 'choose' | 'won' | 'lost';

export interface Shift {
  seed: string;
  /** The levers thrown for it. More can be thrown between two yards. */
  levers: string[];
  /** How hard it was asked to be: 0 is the day shift, and each one on adds a rule. */
  grade: number;
  order: YardKey[];
  /** Which yard, counted from 0; while choosing, the one that comes next. */
  leg: number;
  stage: Stage;
  /** Upgrades, in the order they were picked. */
  picks: string[];
  learned: Record<MachineKey, number>;
  habits: string[];
  /** What kinds of machine stood in the last yard, for a useful offer. */
  used: MachineKey[];
  offer: string[];
  /** Tickets still to pick after the one on the table. */
  more: number;
  rerolls: number;
  /** Tickets already dealt at this table and passed over. */
  passed: string[];
  /** Yards of it that have been counted, and paid for, in the career. */
  paid: number;
  /** Waves cleared over the whole shift, and the yards that were held clean. */
  waves: number;
  clean: number;
  /** What the sheds are still short of as the next yard opens. Always 0 on the day shift. */
  worn: number;
}

export function newShift(seed: string, first = false, levers: string[] = [], grade = 0): Shift {
  const rng = makeRng(`${seed}|order`);
  // Hairpin first: the plainest yard to find your feet in. The very first shift takes
  // them in the order they are listed in.
  const rest = YARD_ORDER.slice(1);
  if (!first) {
    for (let i = rest.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
  }
  return {
    seed, levers: [...levers], grade, order: [YARD_ORDER[0], ...rest].slice(0, LEGS.length), leg: 0, stage: 'yard', picks: [], learned: { shoe: 0, crane: 0, brake: 0, caps: 0 }, habits: [],
    used: [], offer: [], more: 0, rerolls: 0, passed: [], paid: 0, waves: 0, clean: 0, worn: 0,
  };
}

/** Every change the shift has made so far, as the rules a yard plays by. */
/** All of a shift that its rules come from. */
type Rebuilt = Pick<Shift, 'grade' | 'levers' | 'picks' | 'habits' | 'learned'>;

/** The rules of the yard the shift is at. What the levers did is told by leaving one out,
 *  so the shift is kept as it was when the yard opened. */
export function rulesFor(shift: Rebuilt): Rules {
  const r = plainRules();
  r.earlySeconds = LEG_SECONDS;
  for (const g of GRADES.slice(0, shift.grade + 1)) g.apply?.(r);
  for (const key of shift.levers) {
    const lever = LEVERS[key];
    if (!lever) continue;
    lever.apply(r);
    r.thrown[lever.base] = lever.row; // notches stand in order, so the last one counts
  }
  for (const key of shift.picks) UPGRADES[key]?.apply(r);
  for (const key of shift.habits) CREW_HABITS[key]?.apply(r);
  for (const kind of MACHINE_ORDER) if (rankOf(shift.learned[kind]) >= FOREMAN) r.kind[kind].headStart = true;
  const { grade, levers, picks, habits, learned } = shift;
  const was: Rebuilt = { grade, levers: [...levers], picks: [...picks], habits: [...habits], learned: { ...learned } };
  const kept = new Map<string, Rules>();
  r.without = (base) => {
    const known = kept.get(base) ?? rulesFor({ ...was, levers: was.levers.filter((k) => LEVERS[k]?.base !== base) });
    kept.set(base, known);
    return known;
  };
  return r;
}

/** What the sheds stand at as the yard the shift is at opens. */
export const shedsAt = (shift: Shift, rules = rulesFor(shift)): number => Math.max(1, rules.sheds - shift.worn);

/** The yard the shift is at, ready to play. */
export function openLeg(shift: Shift, carried: Partial<Pick<GameState, 'seen' | 'habits' | 'run'>> = {}): GameState {
  const { brass, rareAt: _at, ...leg } = LEGS[shift.leg];
  const rare = raresOf(shift.seed, shift.leg);
  const rules = rulesFor(shift);
  const state = newGame(`${shift.seed}|${shift.leg}`, carried.run ?? 0, {
    seen: carried.seen ?? [], habits: carried.habits ?? {}, yard: shift.order[shift.leg], leg: { ...leg, rare, signs: signsOf(shift.leg, shift.order[shift.leg], rare) }, rules, brass: brass + rules.brass,
  });
  state.condition = shedsAt(shift, rules);
  // Only the first yard waits for a machine: by the next one the player knows the work.
  if (shift.leg > 0) state.opens = { left: OPEN_SECONDS, of: OPEN_SECONDS };
  return state;
}

export const isClean = (state: GameState): boolean => state.condition >= CLEAN;

/** The tallies a yard that is over has earned. */
export const paidFor = (state: GameState): { held: number; lost: number } =>
  (state.tally.held ? { held: PAYS.held, lost: 0 }
    : { held: 0, lost: state.tally.cleared >= PAYS.lostAfter ? PAYS.lost : 0 });

/** Take what happened in a yard into the shift. */
export function closeLeg(shift: Shift, state: GameState): void {
  if (shift.stage !== 'yard') return;
  for (const kind of MACHINE_ORDER) shift.learned[kind] += state.tally.learned[kind];
  shift.waves += state.tally.cleared;
  if (!state.tally.held) {
    shift.stage = 'lost';
    return;
  }
  shift.paid += 1;
  if (isClean(state)) shift.clean += 1;
  if (shift.leg === LEGS.length - 1) {
    shift.stage = 'won';
    return;
  }
  if (shift.grade > 0) {
    const short = Math.max(0, state.rules.sheds - state.condition);
    shift.worn = short - Math.floor(short * MENDED + 1e-9);
  }
  shift.used = [...state.built];
  shift.leg += 1;
  shift.stage = 'choose';
  shift.rerolls = REROLLS + rulesFor(shift).deals;
  shift.passed = [];
  shift.more = TICKETS - 1;
  shift.offer = deal(shift);
}

// ---- promotions

export interface Promotion {
  kind: MachineKey;
  rank: 1 | 3;
  options: Habit[];
}

/** Choices a crew has earned and not made yet, one at a time for each rank. */
export function promotions(shift: Shift): Promotion[] {
  return MACHINE_ORDER.flatMap((kind) => ([1, 3] as const).flatMap((rank) => {
    if (rankOf(shift.learned[kind]) < rank) return [];
    const options = habitsFor(kind, rank);
    return options.some((h) => shift.habits.includes(h.key)) ? [] : [{ kind, rank, options }];
  }));
}

export function promote(shift: Shift, key: string): boolean {
  if (shift.stage !== 'choose' || !promotions(shift).some((p) => p.options.some((h) => h.key === key))) return false;
  shift.habits.push(key);
  return true;
}

// ---- levers thrown on the way

/** What keeps a lever from being thrown now, in words, or null. */
export function heldBack(shift: Shift | null, thrown: string[], key: string, tallies: number): string | null {
  const why = lockedBy(thrown, key, tallies);
  const clash = shift?.picks.find((p) => LEVERS[key].bars?.includes(p));
  return why ?? (clash ? `Your ticket ${UPGRADES[clash].name} does not go with it, so you cannot buy it in this shift.` : null);
}

/** Throw a lever while the shift is on. It works from the next yard. */
export const addLever = (shift: Shift, key: string, tallies: number): boolean =>
  !shift.levers.includes(key) && !heldBack(shift, shift.levers, key, tallies) && bring(shift, [...shift.levers, key]);

/** What a shift has when it takes on what stands in the frame. The two can differ: the frame
 *  could once be changed while a shift was on. The shift gives nothing up for it, so a line's
 *  end that it already has stands in the way of another, and so does a ticket. */
export const joined = (shift: Shift, frame: string[]): string[] => LEVER_ORDER.reduce<string[]>((have, k) => (
  !frame.includes(k) || have.includes(k) || heldBack(shift, have, k, Infinity) ? have : [...have, k]), shift.levers);

/** Take them on. It works from the next yard. False when nothing came of it. */
export function bring(shift: Shift, frame: string[]): boolean {
  const levers = joined(shift, frame);
  if (levers.length === shift.levers.length) return false;
  const before = rulesFor(shift).deals;
  shift.levers = levers;
  if (shift.stage !== 'choose') return true;
  shift.rerolls += rulesFor(shift).deals - before;
  // A ticket on the table that is now of no use is changed for another.
  const good = shift.offer.filter((k) => mayOffer(shift, k));
  if (good.length < shift.offer.length) shift.offer = deal(shift, good);
  return true;
}

// ---- the offer

/** How often each class comes up in the first offer, and how much more so each yard. */
const CHANCE = { 3: { at: 60, per: -9 }, 2: { at: 32, per: 3 }, 1: { at: 8, per: 6 } } as const;

/** May this be offered at all to someone with these picks? */
export function mayOffer(shift: Shift, key: string): boolean {
  const u = UPGRADES[key];
  if (!u || shift.picks.includes(key)) return false;
  if (u.not?.some((k) => shift.picks.includes(k))) return false;
  if (shift.levers.some((k) => LEVERS[k].bars?.includes(key))) return false;
  return !u.needs || u.needs.some((k) => shift.picks.includes(k));
}

/** Is it of use with what you build? */
export const suits = (shift: Shift, key: string): boolean => {
  const { kind } = UPGRADES[key];
  return kind === null || shift.used.includes(kind);
};

/** Deal three different tickets. At most one is for a machine you have not been
 *  building, so there is always something to use and now and then a new idea. */
function deal(shift: Shift, keep: string[] = []): string[] {
  const seen = shift.passed;
  const rng = makeRng(`${shift.seed}|offer|${shift.leg}|${shift.picks.length}|${seen.length}`);
  const out = [...keep];
  while (out.length < OFFERED) {
    const strange = out.some((k) => !suits(shift, k));
    const open = UPGRADE_ORDER.filter((k) => mayOffer(shift, k) && !out.includes(k) && !seen.includes(k) && (!strange || suits(shift, k)));
    if (open.length === 0) break;
    const weights = open.map((k) => {
      const c = CHANCE[UPGRADES[k].class];
      // A ticket that goes with one you hold turns up more often, so a plan can come together.
      const goes = shift.picks.some((p) => UPGRADES[p].pairs.includes(k) || UPGRADES[k].pairs.includes(p));
      const alike = open.filter((o) => UPGRADES[o].class === UPGRADES[k].class).length;
      return ((c.at + c.per * shift.leg) / alike) * (goes ? 1.8 : 1);
    });
    let at = rng() * weights.reduce((a, b) => a + b, 0);
    let i = 0;
    while (i < open.length - 1 && at >= weights[i]) {
      at -= weights[i];
      i += 1;
    }
    out.push(open[i]);
  }
  return out;
}

/** Three others instead. */
export function reroll(shift: Shift): boolean {
  if (shift.stage !== 'choose' || shift.rerolls <= 0) return false;
  shift.rerolls -= 1;
  shift.passed.push(...shift.offer);
  shift.offer = deal(shift);
  return true;
}

/** Take one. After the last of them it goes on to the next yard. Promotions come first. */
export function take(shift: Shift, key: string): boolean {
  if (shift.stage !== 'choose' || !shift.offer.includes(key) || promotions(shift).length > 0) return false;
  shift.picks.push(key);
  if (shift.more > 0) {
    shift.more -= 1;
    shift.passed.push(...shift.offer.filter((k) => k !== key));
    shift.offer = deal(shift);
    if (shift.offer.length > 0) return true;
  }
  shift.offer = [];
  shift.stage = 'yard';
  return true;
}

/** Which of your picks this one goes well with. */
export const goesWith = (shift: Shift, key: string): string[] =>
  shift.picks.filter((p) => UPGRADES[p].pairs.includes(key) || UPGRADES[key].pairs.includes(p));
