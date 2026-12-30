// What the browser keeps between visits. Everything read back is taken apart and
// checked piece by piece: a save that is damaged, or from another version, gives as
// much as can be trusted and never stops the game. Nothing here touches the browser.

import { MACHINE_ORDER } from './config.ts';
import { CREW_HABITS } from './crews.ts';
import { asGrade } from './grades.ts';
import { FRAME, PAYS, inNotches, oldTallies, spent, throwLever, trueLevers } from './levers.ts';
import { ALL_WAVES, LEGS, OFFERED, REROLLS, TICKETS, bring, heldBack, mayOffer, paidFor, rulesFor } from './shift.ts';
import { UPGRADES } from './upgrades.ts';
import { YARD_ORDER } from './yards.ts';
import type { Shift } from './shift.ts';
import type { GameState } from './state.ts';
import type { YardKey } from './types.ts';

export const SHIFT_KEY = 'switchyard.shift';
export const CAREER_KEY = 'switchyard.career';
const VERSION = 1;
/** More than any sheds can be short of. */
const WORST = 1000;
/** Yards in a shift from before each had twelve waves. A save from then may have counted more
 *  of them than there are now, and a shift that was on has a longer list. */
const OLD_YARDS = 6;

/** Everything that outlasts a shift. */
export interface Career {
  shifts: number;
  wins: number;
  /** The most waves cleared in one shift. */
  furthest: number;
  /** Yards held over all of them. */
  yards: number;
  /** Tallies earned in the yards, thrown for or not. */
  tallies: number;
  /** The grades that have been won, which pay a few more tallies the first time. */
  firsts: number[];
  /** Levers thrown. A shift under way has a list of its own, and never takes from this one. */
  levers: string[];
  /** The levers thrown last, oldest first, and whether a yard has told what they did. */
  newest?: string[];
  told?: boolean;
  /** The hardest shift that may be chosen. Left out until a win has opened one. */
  opened?: number;
}

type Loose = Record<string, unknown>;

function parse(text: string | null): Loose | null {
  try {
    const got: unknown = JSON.parse(text ?? '');
    return got !== null && typeof got === 'object' && !Array.isArray(got) ? (got as Loose) : null;
  } catch {
    return null;
  }
}

const count = (v: unknown, most = 1e6): number => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? Math.min(v, most) : 0);
const words = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : []);
const known = <T>(table: Record<string, T>, key: string): boolean => Object.prototype.hasOwnProperty.call(table, key);

/** Every win opens the next grade; a save from before there were any opens the first. */
export const openedBy = (career: Career): number => Math.max(career.opened ?? 0, career.wins > 0 ? 1 : 0);

/** All the tallies there are to throw levers with, those already in the frame included. */
export const purse = (career: Pick<Career, 'tallies' | 'firsts'>): number => career.tallies + PAYS.firstWin * career.firsts.length;

/** Put tallies from a yard away. Gives how many there was room for. */
export function bank(career: Career, n: number): number {
  const got = Math.max(0, Math.min(n, FRAME.yards - career.tallies));
  career.tallies += got;
  return got;
}

/** A yard is over: count it, and put away what it pays. */
export function payYard(career: Career, state: GameState): { held: number; lost: number } {
  const { held, lost } = paidFor(state);
  if (state.tally.held) career.yards += 1;
  return { held: bank(career, held), lost: bank(career, lost) };
}

/** Yards of a shift from before they were paid for one at a time. One from when there were six
 *  can be owed for more yards than now lie behind it: `paid` is below zero then. */
export function payOwed(career: Career, shift: Shift): boolean {
  const owed = shift.leg - shift.paid;
  if (owed <= 0) return false;
  career.yards += owed;
  career.tallies = Math.max(career.tallies, oldTallies(career.yards) - PAYS.firstWin * career.firsts.length);
  shift.paid = shift.leg;
  return true;
}

/** The first win on a grade pays more. Gives how much. */
export function payWin(career: Career, grade: number): number {
  if (career.firsts.includes(grade)) return 0;
  career.firsts = [...career.firsts, grade];
  return PAYS.firstWin;
}

/** The career as another tab has just left it, with nothing less in it than here: all of these
 *  only ever grow. What stands in the frame is whatever was put there last. */
export function noLess(saved: Career, mine: Career): Career {
  const most = (key: 'shifts' | 'wins' | 'furthest' | 'yards' | 'tallies'): number => Math.max(saved[key], mine[key]);
  const opened = Math.max(saved.opened ?? 0, mine.opened ?? 0);
  return {
    ...saved, shifts: most('shifts'), wins: most('wins'), furthest: most('furthest'), yards: most('yards'), tallies: most('tallies'),
    firsts: [...new Set([...saved.firsts, ...mine.firsts])], ...(opened > 0 ? { opened } : {}),
  };
}

/** The levers in a save. One without `notches` is from when a throw was the whole lever. */
const leversIn = (got: Loose): string[] => (got.notches === true ? words(got.levers) : inNotches(words(got.levers)));

export function readCareer(text: string | null): Career {
  const got = parse(text) ?? {};
  const shifts = count(got.shifts);
  // The yards of a shift that is not over yet are counted already.
  const yards = count(got.yards, (shifts + 1) * Math.max(OLD_YARDS, LEGS.length));
  const wins = Math.min(shifts, count(got.wins));
  // No more can be open than there were wins.
  const opened = Math.min(asGrade(got.opened), wins);
  const firsts = Array.isArray(got.firsts)
    ? [...new Set(got.firsts.filter((g): g is number => typeof g === 'number' && Number.isInteger(g) && g >= 0 && asGrade(g) === g))].slice(0, wins)
    // From before the grades paid: every grade that opened another was won.
    : Array.from({ length: Math.max(opened, wins > 0 ? 1 : 0) }, (_, g) => g);
  const wanted = trueLevers(leversIn(got), Infinity);
  // From before there were tallies, or damaged: enough for all that the yards had earned
  // then, and never less than what is in the frame.
  const tallies = typeof got.tallies === 'number' && Number.isInteger(got.tallies) && got.tallies >= 0
    ? Math.min(got.tallies, FRAME.old)
    : Math.min(FRAME.old, Math.max(oldTallies(yards), spent(wanted)) - PAYS.firstWin * firsts.length);
  const levers = trueLevers(wanted, purse({ tallies, firsts }));
  const newest = words(got.newest).filter((k) => levers.includes(k));
  return {
    shifts, wins, furthest: count(got.furthest, ALL_WAVES), yards, tallies, firsts, levers, ...(opened > 0 ? { opened } : {}),
    ...(newest.length > 0 ? { newest, told: got.told === true } : {}),
  };
}

/** The career with another lever thrown. The next yard tells what it did. */
function throwFor(career: Career, key: string): Career {
  const levers = throwLever(career.levers, key, purse(career));
  return levers === career.levers ? career : { ...career, levers, newest: [...(career.told ? [] : career.newest ?? []), key], told: false };
}

/** Throw a lever, also into a shift that is on, or null where something keeps it from being
 *  thrown. The shift takes on all that stands in the frame and that it has room for. */
export function throwNow(career: Career, going: Shift | null, key: string): Career | null {
  if (career.levers.includes(key) || heldBack(going, career.levers, key, purse(career))) return null;
  const next = throwFor(career, key);
  if (going) bring(going, next.levers);
  return next;
}

/** The career with only these left in the frame. */
export const keepOnly = (career: Career, levers: string[]): Career =>
  ({ ...career, levers, ...(career.newest ? { newest: career.newest.filter((k) => levers.includes(k)) } : {}) });

/** A yard has told of the levers it ran with. Any thrown while it was open are still to be told of. */
export function toldOf(career: Career, ran: (key: string) => boolean): void {
  if (!career.newest || career.told) return;
  const left = career.newest.filter((k) => !ran(k));
  if (left.length === career.newest.length) return;
  career.told = left.length === 0;
  if (left.length > 0) career.newest = left;
}

export const writeCareer = (career: Career): string => JSON.stringify({ v: VERSION, notches: true, ...career });

/** A shift that can be carried on with, or null. A half-believable one is worse than
 *  none, so anything that does not add up drops the whole of it. */
export function readShift(text: string | null): Shift | null {
  const got = parse(text);
  if (!got || got.v !== VERSION || typeof got.seed !== 'string' || got.seed.length > 80) return null;
  if (got.stage !== 'yard' && got.stage !== 'choose') return null;
  const had = words(got.order).filter((k): k is YardKey => (YARD_ORDER as string[]).includes(k));
  const at = count(got.leg);
  if ((had.length !== LEGS.length && had.length !== OLD_YARDS) || at >= had.length) return null;
  // The yard you were in stays the one you are in. The ones past the new end were held already.
  const leg = Math.min(at, LEGS.length - 1);
  const order = [...had.slice(0, leg), had[at], ...had.slice(at + 1)].slice(0, LEGS.length);
  const learnedIn = got.learned && typeof got.learned === 'object' ? (got.learned as Loose) : {};
  const amount = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(v, 1e5) : 0);
  const shift: Shift = {
    seed: got.seed, levers: trueLevers(leversIn(got), Infinity), grade: asGrade(got.grade), order, leg, stage: got.stage,
    picks: words(got.picks).filter((k) => known(UPGRADES, k)),
    learned: { shoe: amount(learnedIn.shoe), crane: amount(learnedIn.crane), brake: amount(learnedIn.brake), caps: amount(learnedIn.caps) },
    habits: words(got.habits).filter((k) => known(CREW_HABITS, k)),
    used: MACHINE_ORDER.filter((k) => words(got.used).includes(k)),
    offer: [], rerolls: count(got.rerolls, REROLLS + 1), more: got.more === undefined && got.stage === 'choose' ? TICKETS - 1 : count(got.more, TICKETS - 1), paid: leg - at + count(got.paid, at), passed: words(got.passed).filter((k) => known(UPGRADES, k)), waves: count(got.waves, 1000), clean: count(got.clean, LEGS.length), worn: 0,
  };
  shift.rerolls = Math.min(shift.rerolls, REROLLS + rulesFor(shift).deals);
  if (shift.grade > 0) shift.worn = count(got.worn, WORST);
  shift.offer = words(got.offer).filter((k) => mayOffer(shift, k)).slice(0, OFFERED);
  if (shift.stage === 'choose' && (shift.offer.length === 0 || leg === 0)) return null;
  // So many tickets for each yard behind it, and no more.
  return shift.picks.length > shift.leg * TICKETS ? null : shift;
}

export const writeShift = (shift: Shift): string => JSON.stringify({ v: VERSION, notches: true, ...shift });
