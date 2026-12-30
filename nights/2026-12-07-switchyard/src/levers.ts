// The lever frame: what lasts from one shift to the next, and the one tree in the game.
// Every yard pays tallies, a lost one too if you got far in it, and tallies throw levers.
// There are six lines of them, and never tallies enough for them all, so this is a choice
// of how to play rather than a list to finish. Between shifts levers can be put back and
// thrown elsewhere at no cost; within a shift they can only be added.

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
  { key: 'express', name: 'Express', short: 'Express', idea: 'Send waves early, and be paid and hurried along for it.' },
  { key: 'skeleton', name: 'Skeleton crew', short: 'Skeleton', idea: 'Few machines, far apart, every one of them strong.' },
  { key: 'gang', name: 'Big gang', short: 'Gang', idea: 'Many cheap machines, packed close together.' },
  { key: 'signals', name: 'Signals', short: 'Signals', idea: 'Hold the wagons up, and forgive what gets through.' },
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
  held: 1,
  /** For a yard that was lost, once this many of its waves were cleared. */
  lost: 1,
  lostAfter: 3,
  /** The first shift ever won on each turn. These are paid on top of `FRAME.yards`. */
  firstWin: 2,
};

export interface Lever {
  key: string;
  line: LineKey;
  /** Which row of its line it stands in, from 0. Two in one row are a fork. */
  at: number;
  cost: number;
  name: string;
  text: string;
  /** Any one of these must stand first, or as many as `ofThem` says. */
  needs?: string[];
  ofThem?: number;
  /** The end of a line, and the price it always has. */
  but?: string;
  /** A lever thrown a notch at a time: every notch is one of these, with the same name. */
  notch?: number;
  /** Tickets that would be of no use beside it, and are never offered then. */
  bars?: string[];
  apply: (r: Rules) => void;
}

const notches = (n: number, lever: Lever): Lever[] => Array.from({ length: n }, (_, i) => ({
  ...lever, key: i === 0 ? lever.key : `${lever.key}${i + 1}`, cost: lever.cost + i, notch: i + 1, ...(i > 0 ? { needs: [i === 1 ? lever.key : `${lever.key}${i}`] } : {}),
}));

const LIST: Lever[] = [
  ...notches(3, { key: 'float', line: 'office', at: 0, cost: 1, name: 'Float', text: 'You start every yard with 10 more brass. Three notches: 1, 2 and 3 tallies.', apply: (r) => { r.brass += 10; } }),
  ...notches(3, { key: 'timbers', line: 'office', at: 1, cost: 1, name: 'Shed timbers', text: 'The sheds can take 4 more before they are lost. Three notches: 1, 2 and 3 tallies.', apply: (r) => { r.sheds += 4; } }),
  { key: 'second', line: 'office', at: 2, cost: 3, name: 'Second look', text: 'Between yards you can swap the three tickets for three others twice, not once.', apply: (r) => { r.deals += 1; } },

  { key: 'whistle', line: 'express', at: 0, cost: 1, name: 'Whistle up', text: 'Sending a wave early pays twice as much: half at once, half when it is cleared, if no wagon at all got through before then.', apply: (r) => { r.early += 1; r.stake += 1; } },
  { key: 'steam', line: 'express', at: 1, cost: 5, needs: ['whistle'], name: 'Full steam', text: 'After a wave sent early, every machine works 20% faster for 12 seconds. Brakes that only slow gain nothing.', apply: (r) => { r.rush += 0.2; } },
  { key: 'swept', line: 'express', at: 1, cost: 5, needs: ['whistle'], name: 'Swept platforms', text: 'Every wave sent early gives the sheds 6 back.', apply: (r) => { r.sweep += 6; } },
  { key: 'latefare', line: 'express', at: 2, cost: 5, needs: ['steam', 'swept'], name: 'Late fare', text: 'You have 45 seconds to send a wave early, not 30.', apply: (r) => { r.earlySeconds = 45; } },
  { key: 'head', line: 'express', at: 3, cost: 8, needs: ['latefare'], name: 'Head of steam', text: 'Each wave in a row sent early makes every machine 4% faster until the yard ends, 12% at most. A wave not sent early clears it. Brakes that only slow gain nothing.', apply: (r) => { r.head += 0.04; } },
  {
    key: 'nonstop', line: 'express', at: 3, cost: 12, needs: ['latefare'], name: 'Non-stop', text: 'An early wave hurries the machines by 20% more, and for 24 seconds. Brakes that only slow gain nothing.', but: 'At all other times machines work 5% slower.',
    apply: (r) => { r.rush += 0.2; r.rushSeconds = 24; everyKind(r, (k) => { k.rate -= 0.05; }); },
  },

  { key: 'tools', line: 'skeleton', at: 0, cost: 1, name: 'Good tools', text: 'Mark 2 costs 25% less.', apply: (r) => { r.mark2Cost -= 0.25; } },
  { key: 'corner', line: 'skeleton', at: 1, cost: 5, needs: ['tools'], name: 'A corner each', text: 'A machine with no other next to it works 20% faster. Brakes that only slow gain nothing.', apply: (r) => { r.alone += 0.2; } },
  { key: 'oldiron', line: 'skeleton', at: 1, cost: 5, needs: ['tools'], name: 'Old iron', text: 'Mark 4 costs 30% less.', apply: (r) => { r.mark4Cost -= 0.3; } },
  { key: 'masterwork', line: 'skeleton', at: 2, cost: 5, needs: ['corner', 'oldiron'], name: 'Masterwork', text: 'Machines at mark 4 hit 20% harder.', apply: (r) => { r.topDmg += 0.2; } },
  { key: 'oldhands', line: 'skeleton', at: 3, cost: 8, needs: ['masterwork'], name: 'Old hands', text: 'A machine that has wrecked 10 wagons in a yard hits 10% harder until that yard ends. It wears a stripe.', apply: (r) => { r.veteran += 0.1; } },
  {
    key: 'five', line: 'skeleton', at: 3, cost: 12, needs: ['masterwork'], name: 'Five and no more', text: 'Every machine hits 20% harder and reaches 0.3 squares further.', but: 'No more than 5 machines may stand.', bars: ['bigcrew', 'racks', 'trade'],
    apply: (r) => { r.most = 5; everyKind(r, (k) => { k.dmg += 0.2; k.reach += 0.3; }); },
  },

  { key: 'spares', line: 'gang', at: 0, cost: 1, name: 'Spare parts', text: 'The first of each machine costs a fifth less.', apply: (r) => { everyKind(r, (k) => { k.first = 0.2; }); } },
  { key: 'shoulder', line: 'gang', at: 1, cost: 5, needs: ['spares'], name: 'Shoulder to shoulder', text: 'Every machine works 3% faster for each machine next to it, five at most. Brakes that only slow gain nothing.', apply: (r) => { r.elbow += 0.03; } },
  { key: 'daylabour', line: 'gang', at: 1, cost: 5, needs: ['spares'], name: 'Day labour', text: 'More machines of one kind get dearer only half as fast.', apply: (r) => { r.crowding = 0.5; } },
  { key: 'rough', line: 'gang', at: 2, cost: 5, needs: ['shoulder', 'daylabour'], name: 'Rough and ready', text: 'Machines at marks 1 to 3 hit 6% harder.', apply: (r) => { r.lowDmg += 0.06; } },
  { key: 'across', line: 'gang', at: 3, cost: 8, needs: ['rough'], name: 'Across the road', text: 'Two machines straight across the rails from each other, with one square of rail between them, both hit 10% harder.', apply: (r) => { r.across += 0.1; } },
  {
    key: 'allhands', line: 'gang', at: 3, cost: 12, needs: ['rough'], name: 'All hands', text: 'Machines cost 15% less to build.', but: 'Every mark costs 30% more.', bars: ['smallcrew'],
    apply: (r) => { everyKind(r, (k) => { k.cost -= 0.15; }); r.markCost += 0.3; },
  },

  { key: 'sandbags', line: 'signals', at: 0, cost: 1, name: 'Sandbags', text: 'Each wagon let through costs the sheds 1 less.', apply: (r) => { r.padding += 1; } },
  { key: 'sprags', line: 'signals', at: 1, cost: 5, needs: ['sandbags'], name: 'Long beams', text: 'Brakes reach 0.3 squares further.', apply: (r) => { r.kind.brake.reach += 0.3; } },
  { key: 'nightshift', line: 'signals', at: 1, cost: 5, needs: ['sandbags'], name: 'Night shift', text: 'The sheds get 2 back after every cleared wave.', apply: (r) => { r.mend += 2; } },
  { key: 'redlight', line: 'signals', at: 2, cost: 5, needs: ['sprags', 'nightshift'], name: 'Red light', text: 'Once a wave, when a wagon comes close to the sheds, every wagon stands still for 3 seconds.', apply: (r) => { r.signal = 3; } },
  {
    key: 'slow', line: 'signals', at: 3, cost: 12, needs: ['redlight'], name: 'Slow orders', text: 'All wagons roll 8% slower.', but: 'Machines hit 6% softer.',
    apply: (r) => { r.speed -= 0.08; everyKind(r, (k) => { k.dmg -= 0.06; }); },
  },

  { key: 'coupled', line: 'couplings', at: 0, cost: 1, name: 'Coupled up', text: 'A machine with a different kind of machine next to it works 8% faster. Brakes that only slow gain nothing.', apply: (r) => { r.coupled += 0.08; } },
  { key: 'sanded', line: 'couplings', at: 1, cost: 5, needs: ['coupled'], name: 'Sanded shoes', text: 'Drag shoe next to a brake: its shoes hit a wagon held in that brake 25% harder.', apply: (r) => { r.sanded += 0.25; } },
  { key: 'hold', line: 'couplings', at: 1, cost: 5, needs: ['coupled'], name: 'Hold it there', text: 'Crane next to a brake: it works 25% faster while a wagon is held in that brake.', apply: (r) => { r.hold += 0.25; } },
  { key: 'weight', line: 'couplings', at: 2, cost: 5, needs: ['coupled'], name: 'Weight on the cap', text: 'Crane next to rail caps: it hits 20% harder on a wagon that a bang has touched in the last 2 seconds.', apply: (r) => { r.weight += 0.2; } },
  { key: 'capped', line: 'couplings', at: 2, cost: 5, needs: ['coupled'], name: 'Capped shoes', text: 'Drag shoe next to rail caps: every third shoe goes off with a bang, a third as strong as a cap.', apply: (r) => { r.capped += 1 / 3; } },
  { key: 'fullset', line: 'couplings', at: 3, cost: 8, needs: ['sanded', 'hold', 'weight', 'capped'], ofThem: 2, name: 'Full set', text: 'One of each of the four machines on a block of two by two squares: all four reach 0.4 squares further.', apply: (r) => { r.fullSet += 0.4; } },
];

export const LEVERS: Record<string, Lever> = Object.fromEntries(LIST.map((l) => [l.key, l]));
export const LEVER_ORDER: string[] = LIST.map((l) => l.key);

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
    if (lever.notch) return 'Throw the notch before it first.';
    return lever.ofThem ? `Throw any two of ${wordsFor(lever.needs ?? [], 'and')} first.` : `Throw ${wordsFor(lever.needs ?? [], 'or')} first.`;
  }
  const ends = lever.but ? thrown.filter((k) => LEVERS[k].but && k !== key) : [];
  if (ends.length >= FRAME.ends) return `Only one line can be thrown to its end, and ${LEVERS[ends[0]].name} is.`;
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

/** What a career from before there were tallies is given for the yards it has held. */
export const talliesFor = (yards: number): number => Math.min(FRAME.yards, yards * PAYS.held);

/** The line with most levers thrown, for what a shift is called, or null. The office is not a way to play. */
export function mainLine(thrown: string[]): Line | null {
  const n = (line: Line): number => (line.key === 'office' ? 0 : thrown.filter((k) => LEVERS[k].line === line.key).length);
  const [best] = [...LINES].sort((a, b) => n(b) - n(a));
  return n(best) > 0 ? best : null;
}
