// The lever frame: what lasts from one shift to the next, and the one tree in the game.
// Every yard pays tallies, a lost one too if you got far in it, and tallies throw levers.
// There are six lines of them, and never tallies enough for them all, so this is a choice
// of how to play rather than a list to finish. Between shifts levers can be put back and
// thrown elsewhere at no cost; within a shift they can only be added.

import { RUSH_SECONDS } from './config.ts';
import { everyKind } from './rules.ts';
import type { Rules } from './rules.ts';

export type LineKey = 'office' | 'express' | 'skeleton' | 'gang' | 'signals' | 'couplings';

export interface Line {
  key: LineKey;
  name: string;
  /** One word, for a chip on a phone. */
  short: string;
  /** How a shift down this line is played. */
  idea: string;
}

export const LINES: Line[] = [
  { key: 'office', name: 'Yard office', short: 'Office', idea: 'Small helps for any way of playing. Start anywhere.' },
  { key: 'express', name: 'Express', short: 'Express', idea: 'Send waves early, and get more brass and faster machines for it.' },
  { key: 'skeleton', name: 'Skeleton crew', short: 'Skeleton', idea: 'Few machines, far apart, each of them strong.' },
  { key: 'gang', name: 'Big gang', short: 'Gang', idea: 'Many cheap machines, packed close together.' },
  { key: 'signals', name: 'Signals', short: 'Signals', idea: 'Slow the wagons down, and lose less when one gets through.' },
  { key: 'couplings', name: 'Couplings', short: 'Couplings', idea: 'Put different machines side by side, and they help each other.' },
];

/** How much of the frame can ever stand at once. This is the only place that says so: for a
 *  frame that can be filled in the end, let `yards` be Infinity and `ends` be 4. */
export const FRAME = {
  /** Tallies that yards pay, over every shift together. */
  yards: 24,
  /** What the dearest frame from before there were tallies costs now. Whoever had it keeps it. */
  old: 39,
  /** Lines that can be thrown to their end. */
  ends: 1,
};

/** What each thing pays. */
export const PAYS = {
  held: 2,
  /** For a yard that was lost, once this many of its waves were cleared. */
  lost: 1,
  lostAfter: 6,
  /** The first shift ever won on each turn. These are paid on top of `FRAME.yards`. */
  firstWin: 2,
};

/** One notch of a lever. A lever with a single notch is thrown in one go. */
export interface Lever {
  key: string;
  /** The first notch's key, which is what the whole lever is called by. */
  base: string;
  line: LineKey;
  /** Which row of its line it stands in, from 0. Two in one row are a fork. */
  at: number;
  cost: number;
  name: string;
  /** What the lever does with this many notches thrown, those before it included. */
  text: string;
  /** Any one of these must stand first, or as many as `ofThem` says. One notch is enough. */
  needs?: string[];
  ofThem?: number;
  /** The end of a line, and the price it always has. */
  but?: string;
  /** Which notch this is, from 1, and how many there are. */
  notch: number;
  of: number;
  /** What this many notches come to, in a word: '14%'. */
  sum: string;
  /** The numbers that many notches come to, the ones in its text. */
  row: number[];
  /** Tickets that would be of no use beside it, and are never offered then. */
  bars?: string[];
  apply: (r: Rules) => void;
}

interface Whole extends Pick<Lever, 'key' | 'line' | 'at' | 'name' | 'text' | 'needs' | 'ofThem' | 'but' | 'bars'> {
  /** Said after `but` on every notch before the last. */
  yet?: string;
  /** What each notch costs. */
  costs: number[];
  /** What the lever comes to with one notch, two, and so on: {0} in the text is the first
   *  number of a row, {1} the second. */
  sums: number[][];
  /** What those numbers are with no notch at all, where that is not nothing. */
  from?: number[];
  /** How the first number is told in a word. */
  unit: string;
  /** Takes how much a notch adds to each of the numbers. */
  apply: (r: Rules, ...more: number[]) => void;
}

const said = (text: string, row: number[]): string => text.replace(/\{(\d)\}/g, (_, i: string) => String(row[Number(i)]));

const notches = ({ costs, sums, from, unit, apply, ...lever }: Whole): Lever[] => costs.map((cost, i) => {
  const more = sums[i].map((v, n) => v - ((sums[i - 1] ?? from)?.[n] ?? 0));
  return {
    ...lever, cost, base: lever.key, key: i === 0 ? lever.key : `${lever.key}${i + 1}`, notch: i + 1, of: costs.length,
    text: said(lever.text, sums[i]), row: sums[i], sum: said(unit, sums[i]), ...(lever.but ? { but: said(lever.but, sums[i]) + (lever.yet && i < sums.length - 1 ? ` ${lever.yet}` : '') } : {}),
    ...(i > 0 ? { needs: [i === 1 ? lever.key : `${lever.key}${i}`], ofThem: undefined } : {}),
    apply: (r) => apply(r, ...more),
  };
});

/** A lever's price is the same as when it was thrown in one go; only the steps are small. */
const SMALL = [1, 2, 2];
const DEEP = [2, 3, 3];
const END = [3, 3, 3, 3];
const NO_GAIN = 'Brakes that only slow wagons gain nothing.';

const LIST: Lever[] = ([
  { key: 'float', line: 'office', at: 0, costs: [1, 2, 3], sums: [[10], [20], [30]], unit: '+{0} brass', name: 'Float', text: 'You start every yard with {0} more brass.', apply: (r, n) => { r.brass += n; } },
  { key: 'timbers', line: 'office', at: 1, costs: [1, 2, 3], sums: [[4], [8], [12]], unit: '+{0}', name: 'Shed timbers', text: 'The sheds can take {0} more damage before the yard is lost.', apply: (r, n) => { r.sheds += n; } },
  { key: 'second', line: 'office', at: 2, costs: [3], sums: [[1]], unit: 'twice', name: 'Second look', text: 'Between yards you choose one of three tickets. You can swap them for three others twice, not once.', apply: (r) => { r.deals += 1; } },

  { key: 'whistle', line: 'express', at: 0, costs: [1], sums: [[1]], unit: 'x2', name: 'Whistle up', text: 'Sending a wave early pays twice as much. You get half at once, and half when the wave is cleared, if no wagon got through before then.', apply: (r) => { r.early += 1; r.stake += 1; } },
  { key: 'steam', line: 'express', at: 1, costs: SMALL, sums: [[12], [16], [20]], unit: '+{0}%', needs: ['whistle'], name: 'Full steam', text: `After you send a wave early, every machine works {0}% faster for 12 seconds. ${NO_GAIN}`, apply: (r, n) => { r.rush += n / 100; } },
  { key: 'swept', line: 'express', at: 1, costs: SMALL, sums: [[2], [3], [4]], unit: '+{0}', needs: ['whistle'], name: 'Swept platforms', text: 'Every wave you send early gives the sheds {0} strength back.', apply: (r, n) => { r.sweep += n; } },
  { key: 'latefare', line: 'express', at: 2, costs: SMALL, sums: [[5], [6], [8]], unit: '+{0} s', needs: ['steam', 'swept'], name: 'Late fare', text: 'The countdown to each wave is {0} seconds longer, and the bonus for sending early lasts as long.', apply: (r, n) => { r.earlySeconds += n; } },
  { key: 'head', line: 'express', at: 3, costs: DEEP, sums: [[3, 9], [3.5, 10.5], [4, 12]], unit: '+{1}%', needs: ['latefare'], name: 'Head of steam', text: `Machines work {0}% faster for every wave in a row you send early in a yard, {1}% at most. ${NO_GAIN}`, apply: (r, n) => { r.head += n / 100; } },
  {
    key: 'nonstop', line: 'express', at: 3, costs: END, sums: [[10, 18, 3], [15, 20, 4], [20, 22, 5], [25, 24, 5]], from: [0, RUSH_SECONDS, 0], unit: '+{0}%', needs: ['latefare'], name: 'Non-stop', text: `After you send a wave early, machines work another {0}% faster, for {1} seconds. ${NO_GAIN}`, but: 'Machines work {2}% slower all the time, also during those seconds.',
    apply: (r, n, seconds, slower) => { r.rush += n / 100; r.rushSeconds += seconds; everyKind(r, (k) => { k.rate -= slower / 100; }); },
  },

  { key: 'tools', line: 'skeleton', at: 0, costs: [1], sums: [[25]], unit: '\u2212{0}%', name: 'Good tools', text: 'Level 2 costs {0}% less.', apply: (r) => { r.mark2Cost -= 0.25; } },
  { key: 'corner', line: 'skeleton', at: 1, costs: SMALL, sums: [[15], [20], [25]], unit: '+{0}%', needs: ['tools'], name: 'A corner each', text: `A machine with no other machine next to it works {0}% faster. ${NO_GAIN}`, apply: (r, n) => { r.alone += n / 100; } },
  { key: 'oldiron', line: 'skeleton', at: 1, costs: SMALL, sums: [[18], [24], [30]], unit: '\u2212{0}%', needs: ['tools'], name: 'Old iron', text: 'Level 4 costs {0}% less.', apply: (r, n) => { r.mark4Cost -= n / 100; } },
  { key: 'masterwork', line: 'skeleton', at: 2, costs: SMALL, sums: [[15], [20], [25]], unit: '+{0}%', needs: ['corner', 'oldiron'], name: 'Masterwork', text: 'Machines at level 4 do {0}% more damage.', apply: (r, n) => { r.topDmg += n / 100; } },
  { key: 'oldhands', line: 'skeleton', at: 3, costs: DEEP, sums: [[6], [8], [10]], unit: '+{0}%', needs: ['masterwork'], name: 'Old hands', text: 'A machine that has wrecked 10 wagons does {0}% more damage until the yard ends. You can tell it by its stripe.', apply: (r, n) => { r.veteran += n / 100; } },
  {
    key: 'five', line: 'skeleton', at: 3, costs: END, sums: [[10, 8], [12, 7], [16, 6], [20, 5]], unit: '+{0}%', needs: ['masterwork'], name: 'Five and no more', text: 'Every machine does {0}% more damage.', but: 'You can have no more than {1} machines.', yet: 'Each step makes it one fewer, down to 5.', bars: ['bigcrew', 'racks', 'trade'],
    apply: (r, dmg, most) => { r.most = Number.isFinite(r.most) ? r.most + most : most; everyKind(r, (k) => { k.dmg += dmg / 100; }); },
  },

  { key: 'spares', line: 'gang', at: 0, costs: [1], sums: [[25]], unit: '\u2212{0}%', name: 'Spare parts', text: 'The first machine of each kind costs {0}% less.', apply: (r) => { everyKind(r, (k) => { k.first = 0.25; }); } },
  { key: 'shoulder', line: 'gang', at: 1, costs: SMALL, sums: [[2, 10], [2.5, 12.5], [3, 15]], unit: '+{1}%', needs: ['spares'], name: 'Shoulder to shoulder', text: `Every machine works {0}% faster for each machine next to it, up to {1}% with five. ${NO_GAIN}`, apply: (r, n) => { r.elbow += n / 100; } },
  { key: 'daylabour', line: 'gang', at: 1, costs: SMALL, sums: [[30], [40], [50]], unit: '\u2212{0}%', needs: ['spares'], name: 'Day labour', text: 'Each extra machine of the same kind normally costs more. Now the price rises {0}% slower.', apply: (r, n) => { r.crowding -= n / 100; } },
  { key: 'rough', line: 'gang', at: 2, costs: SMALL, sums: [[4], [5], [6]], unit: '+{0}%', needs: ['shoulder', 'daylabour'], name: 'Rough and ready', text: 'Machines at levels 1 to 3 do {0}% more damage.', apply: (r, n) => { r.lowDmg += n / 100; } },
  { key: 'across', line: 'gang', at: 3, costs: DEEP, sums: [[6], [8], [10]], unit: '+{0}%', needs: ['rough'], name: 'Across the road', text: 'Two machines that face each other across one square of rail both do {0}% more damage.', apply: (r, n) => { r.across += n / 100; } },
  {
    key: 'allhands', line: 'gang', at: 3, costs: END, sums: [[7, 14], [10, 20], [13, 26], [15, 30]], unit: '\u2212{0}%', needs: ['rough'], name: 'All hands', text: 'Machines cost {0}% less to build.', but: 'Every level costs {1}% more.', bars: ['smallcrew'],
    apply: (r, less, more) => { everyKind(r, (k) => { k.cost -= less / 100; }); r.markCost += more / 100; },
  },

  { key: 'sandbags', line: 'signals', at: 0, costs: [1], sums: [[1]], unit: '\u2212{0}', name: 'Sandbags', text: 'Each wagon that gets through does {0} less damage to the sheds.', apply: (r) => { r.padding += 1; } },
  { key: 'sprags', line: 'signals', at: 1, costs: SMALL, sums: [[0.2], [0.25], [0.3]], unit: '+{0}', needs: ['sandbags'], name: 'Long arms', text: 'Brakes reach {0} squares further.', apply: (r, n) => { r.kind.brake.reach += n; } },
  { key: 'nightshift', line: 'signals', at: 1, costs: [2, 3], sums: [[1], [2]], unit: '+{0}', needs: ['sandbags'], name: 'Night repairs', text: 'The sheds get {0} strength back after every cleared wave.', apply: (r, n) => { r.mend += n; } },
  { key: 'redlight', line: 'signals', at: 2, costs: SMALL, sums: [[2], [3], [4]], unit: '{0} s', needs: ['sprags', 'nightshift'], name: 'Red light', text: 'Once in each wave, when a wagon comes close to the sheds, all wagons stop. They stand still for {0} seconds.', apply: (r, n) => { r.signal += n; } },
  {
    key: 'slow', line: 'signals', at: 3, costs: END, sums: [[4, 3], [6, 4], [7, 5], [8, 6]], unit: '\u2212{0}%', needs: ['redlight'], name: 'Slow orders', text: 'All wagons roll {0}% slower.', but: 'Machines do {1}% less damage.',
    apply: (r, slower, softer) => { r.speed -= slower / 100; everyKind(r, (k) => { k.dmg -= softer / 100; }); },
  },

  { key: 'coupled', line: 'couplings', at: 0, costs: [1], sums: [[12]], unit: '+{0}%', name: 'Coupled up', text: `A machine next to a machine of another kind works {0}% faster. ${NO_GAIN}`, apply: (r, n) => { r.coupled += n / 100; } },
  { key: 'sanded', line: 'couplings', at: 1, costs: SMALL, sums: [[20], [30], [40]], unit: '+{0}%', needs: ['coupled'], name: 'Sanded shoes', text: 'Put a drag shoe next to a brake: it does {0}% more damage to a wagon held in that brake. Each brake helps one drag shoe.', apply: (r, n) => { r.sanded += n / 100; } },
  { key: 'hold', line: 'couplings', at: 1, costs: SMALL, sums: [[20], [30], [40]], unit: '+{0}%', needs: ['coupled'], name: 'Hold it there', text: 'Put a crane next to a brake: it works {0}% faster while that brake holds a wagon. Each brake helps one crane.', apply: (r, n) => { r.hold += n / 100; } },
  { key: 'weight', line: 'couplings', at: 2, costs: SMALL, sums: [[20], [30], [40]], unit: '+{0}%', needs: ['coupled'], name: 'Weight on the cap', text: 'Put a crane next to rail caps: it does {0}% more damage to a wagon hit by a blast in the last 2 seconds. One set of rail caps helps one crane.', apply: (r, n) => { r.weight += n / 100; } },
  { key: 'capped', line: 'couplings', at: 2, costs: SMALL, sums: [[25], [38], [50]], unit: '{0}%', needs: ['coupled'], name: 'Capped shoes', text: 'Put a drag shoe next to rail caps: every third shoe explodes, with {0}% of the damage of a cap. One set of rail caps helps one drag shoe.', apply: (r, n) => { r.capped += n / 100; } },
  { key: 'fullset', line: 'couplings', at: 3, costs: DEEP, sums: [[0.5], [0.6], [0.8]], unit: '+{0}', needs: ['sanded', 'hold', 'weight', 'capped'], ofThem: 2, name: 'Full set', text: 'Put one of each of the four machines in a block of two by two squares. All four reach {0} squares further.', apply: (r, n) => { r.fullSet += n; } },
] as Whole[]).flatMap(notches);

export const LEVERS: Record<string, Lever> = Object.fromEntries(LIST.map((l) => [l.key, l]));
export const LEVER_ORDER: string[] = LIST.map((l) => l.key);

/** Every lever once, by its first notch. */
export const WHOLE: Lever[] = LIST.filter((l) => l.notch === 1);

/** Every notch of the lever this one is a notch of. */
export const notchesOf = (key: string): Lever[] => LIST.filter((l) => l.base === LEVERS[key].base);

/** The notch that would be next, or the last one when all are thrown. */
export const nextNotch = (thrown: string[], key: string): Lever => {
  const all = notchesOf(key);
  return all.find((l) => !thrown.includes(l.key)) ?? all[all.length - 1];
};

/** The levers that had notches before all of them did. */
const ALWAYS = ['float', 'timbers'];

/** A list from when one throw was the whole lever, as the notches it comes to now. */
export const inNotches = (list: string[]): string[] =>
  list.flatMap((k) => (LEVER_ORDER.includes(k) && !ALWAYS.includes(LEVERS[k].base) ? notchesOf(k).map((l) => l.key) : [k]));

export const leversOf = (line: LineKey): Lever[] => LIST.filter((l) => l.line === line);

/** Do the levers it needs stand? */
export const met = (lever: Lever, thrown: string[]): boolean =>
  !lever.needs || lever.needs.filter((k) => thrown.includes(k)).length >= (lever.ofThem ?? 1);

/** What a list of levers cost. */
export const spent = (thrown: string[]): number => thrown.reduce((sum, k) => sum + LEVERS[k].cost, 0);

/** The levers that could be thrown now with the tallies there are. */
export const withinReach = (thrown: string[], tallies: number): Lever[] =>
  LIST.filter((l) => !thrown.includes(l.key) && !lockedBy(thrown, l.key, tallies));

const wordsFor = (keys: string[], how: string): string => {
  const names = keys.map((k) => LEVERS[k].name);
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} ${how} ${names[names.length - 1]}`;
};

/** What keeps a lever from being thrown, in words, or null. */
export function lockedBy(thrown: string[], key: string, tallies: number): string | null {
  const lever = LEVERS[key];
  if (!met(lever, thrown)) {
    if (lever.notch > 1) return 'Buy the step before it first.';
    return lever.ofThem ? `Buy any two of ${wordsFor(lever.needs ?? [], 'and')} first.` : `Buy ${wordsFor(lever.needs ?? [], 'or')} first.`;
  }
  const ends = [...new Set(lever.but ? thrown.map((k) => LEVERS[k]).filter((l) => l.but && l.base !== lever.base).map((l) => l.base) : [])];
  if (ends.length >= FRAME.ends) return `You can buy the last lever of one line only, and you have ${LEVERS[ends[0]].name}.`;
  const left = tallies - spent(thrown);
  return lever.cost > left ? `Costs ${lever.cost}, you have ${left > 0 ? left : 'none'}.` : null;
}

/** Throw a lever; the same list when it is locked. */
export const throwLever = (thrown: string[], key: string, tallies: number): string[] =>
  (thrown.includes(key) || lockedBy(thrown, key, tallies) ? thrown : [...thrown, key]);

/** Put a lever back, and with it whatever only stood because of it. */
export const putBack = (thrown: string[], key: string): string[] =>
  LIST.reduce<string[]>((left, l) => (thrown.includes(l.key) && l.key !== key && met(l, left) ? [...left, l.key] : left), []);

/** As much of a list as could really have been thrown. */
export const trueLevers = (list: string[], tallies: number): string[] =>
  LEVER_ORDER.filter((k) => list.includes(k)).reduce<string[]>((thrown, k) => throwLever(thrown, k, tallies), []);

/** What yards paid when a shift was six short ones: one each. */
export const talliesFor = (yards: number): number => Math.min(FRAME.yards, yards);

/** Before there were tallies, a lever was earned at each of these many yards. */
const EARNED_AT = [1, 3, 6, 10, 15, 21, 28, 36];
/** What the dearest frame of that many levers costs now, from none to all eight. */
const DEAREST = [0, 1, 6, 11, 23, 28, 29, 34, FRAME.old];

/** What a career from then is given for its yards: enough for any levers it could have thrown,
 *  whether it had thrown them or not. */
export const oldTallies = (yards: number): number => Math.max(talliesFor(yards), DEAREST[EARNED_AT.filter((at) => yards >= at).length]);

/** The line with most levers thrown, for what a shift is called, or null. The office is not a way to play. */
export function mainLine(thrown: string[]): Line | null {
  const n = (line: Line): number => (line.key === 'office' ? 0 : thrown.filter((k) => LEVERS[k].line === line.key).length);
  const [best] = [...LINES].sort((a, b) => n(b) - n(a));
  return n(best) > 0 ? best : null;
}
