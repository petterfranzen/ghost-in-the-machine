// The lever frame: what lasts from one shift to the next. Every yard held in any shift
// counts towards another lever to throw, and the levers thrown when a shift starts set
// how that whole shift is played. There are four lines of five, and never levers enough
// for more than two of them, so this is a choice of how to play rather than a list to
// finish. Levers can be put back and thrown elsewhere between shifts, at no cost.

import { everyKind } from './rules.ts';
import type { Rules } from './rules.ts';

export type LineKey = 'express' | 'skeleton' | 'gang' | 'signals';

export interface Line {
  key: LineKey;
  name: string;
  /** How a shift down this line is played. */
  idea: string;
}

export const LINES: Line[] = [
  { key: 'express', name: 'Express', idea: 'Send waves early, and be paid and hurried along for it.' },
  { key: 'skeleton', name: 'Skeleton crew', idea: 'Few machines, far apart, every one of them strong.' },
  { key: 'gang', name: 'Big gang', idea: 'Many cheap machines, packed close together.' },
  { key: 'signals', name: 'Signals', idea: 'Hold the wagons up, and forgive what gets through.' },
];

export interface Lever {
  key: string;
  line: LineKey;
  /** How far along its line it stands, from 0, and on which of the two tracks. */
  at: 0 | 1 | 2 | 3;
  track: 0 | 1;
  name: string;
  text: string;
  but?: string;
  /** Tickets that would be of no use beside it, and are never offered then. */
  bars?: string[];
  apply: (r: Rules) => void;
}

/** The last lever of a line has a price, and only one of the four can be thrown. */
export const LAST = 3;

const LIST: Lever[] = [
  { key: 'whistle', line: 'express', at: 0, track: 0, name: 'Whistle up', text: 'Sending a wave early pays twice as much: half at once, half when it is cleared, if no wagon at all got through before then.', apply: (r) => { r.early += 1; r.stake += 1; } },
  { key: 'steam', line: 'express', at: 1, track: 0, name: 'Full steam', text: 'After a wave sent early, every machine works 20% faster for 12 seconds. Squeezing brakes gain nothing.', apply: (r) => { r.rush += 0.2; } },
  { key: 'swept', line: 'express', at: 1, track: 1, name: 'Swept platforms', text: 'Every wave sent early gives the sheds 8 back.', apply: (r) => { r.sweep += 8; } },
  { key: 'latefare', line: 'express', at: 2, track: 0, name: 'Late fare', text: 'You have 45 seconds to send a wave early, not 30.', apply: (r) => { r.earlySeconds = 45; } },
  {
    key: 'nonstop', line: 'express', at: 3, track: 0, name: 'Non-stop', text: 'An early wave hurries the machines by 20% more, and for 24 seconds. Squeezing brakes gain nothing.', but: 'At all other times machines work 5% slower.',
    apply: (r) => { r.rush += 0.25; r.rushSeconds = 24; everyKind(r, (k) => { k.rate -= 0.05; }); },
  },

  { key: 'tools', line: 'skeleton', at: 0, track: 0, name: 'Good tools', text: 'Mark 2 costs 25% less.', apply: (r) => { r.mark2Cost -= 0.25; } },
  { key: 'corner', line: 'skeleton', at: 1, track: 0, name: 'A corner each', text: 'A machine with no other next to it works 15% faster. Squeezing brakes gain nothing.', apply: (r) => { r.alone += 0.15; } },
  { key: 'oldiron', line: 'skeleton', at: 1, track: 1, name: 'Old iron', text: 'Mark 4 costs 30% less.', apply: (r) => { r.mark4Cost -= 0.3; } },
  { key: 'masterwork', line: 'skeleton', at: 2, track: 0, name: 'Masterwork', text: 'Machines at mark 4 hit 12% harder.', apply: (r) => { r.topDmg += 0.12; } },
  {
    key: 'five', line: 'skeleton', at: 3, track: 0, name: 'Five and no more', text: 'Every machine hits 12% harder and reaches 0.2 squares further.', but: 'No more than 5 machines may stand.', bars: ['bigcrew', 'racks', 'trade'],
    apply: (r) => { r.most = 5; everyKind(r, (k) => { k.dmg += 0.12; k.reach += 0.2; }); },
  },

  { key: 'spares', line: 'gang', at: 0, track: 0, name: 'Spare parts', text: 'The first machine of each kind in a yard costs a quarter less.', apply: (r) => { everyKind(r, (k) => { k.first = 0.25; }); } },
  { key: 'shoulder', line: 'gang', at: 1, track: 0, name: 'Shoulder to shoulder', text: 'Every machine works 3% faster for each machine next to it, five at most. Squeezing brakes gain nothing.', apply: (r) => { r.elbow += 0.03; } },
  { key: 'daylabour', line: 'gang', at: 1, track: 1, name: 'Day labour', text: 'More machines of one kind get dearer only half as fast.', apply: (r) => { r.crowding = 0.5; } },
  { key: 'rough', line: 'gang', at: 2, track: 0, name: 'Rough and ready', text: 'Machines at marks 1 to 3 hit 6% harder.', apply: (r) => { r.lowDmg += 0.06; } },
  {
    key: 'allhands', line: 'gang', at: 3, track: 0, name: 'All hands', text: 'Machines cost 10% less to build.', but: 'Every mark costs 30% more.', bars: ['smallcrew'],
    apply: (r) => { everyKind(r, (k) => { k.cost -= 0.1; }); r.markCost += 0.3; },
  },

  { key: 'sandbags', line: 'signals', at: 0, track: 0, name: 'Sandbags', text: 'The first wagon to reach the sheds each wave is stopped there and costs nothing. Not engines.', apply: (r) => { r.buffers += 1; } },
  { key: 'sprags', line: 'signals', at: 1, track: 0, name: 'Long sprags', text: 'Brakes reach 0.3 squares further.', apply: (r) => { r.kind.brake.reach += 0.3; } },
  { key: 'nightshift', line: 'signals', at: 1, track: 1, name: 'Night shift', text: 'The sheds get 3 back after every cleared wave.', apply: (r) => { r.mend += 3; } },
  { key: 'redlight', line: 'signals', at: 2, track: 0, name: 'Red light', text: 'Once a wave, when a wagon comes close to the sheds, every wagon stands still for 4 seconds.', apply: (r) => { r.signal = 4; } },
  {
    key: 'slow', line: 'signals', at: 3, track: 0, name: 'Slow orders', text: 'All wagons roll 8% slower.', but: 'Machines hit 8% softer.',
    apply: (r) => { r.speed -= 0.08; everyKind(r, (k) => { k.dmg -= 0.08; }); },
  },
];

export const LEVERS: Record<string, Lever> = Object.fromEntries(LIST.map((l) => [l.key, l]));
export const LEVER_ORDER: string[] = LIST.map((l) => l.key);

/** Yards held, over every shift, for the first lever, the second and so on. */
export const LEVER_AT = [1, 3, 6, 10, 15, 21, 28, 36] as const;
export const earned = (yards: number): number => LEVER_AT.filter((at) => yards >= at).length;
/** Yards still to hold for the next one, or null when there are no more. */
export const toNext = (yards: number): number | null => {
  const next = LEVER_AT.find((at) => yards < at);
  return next === undefined ? null : next - yards;
};

export const leversOf = (line: LineKey): Lever[] => LIST.filter((l) => l.line === line);

/** Any one of the levers a step before opens this one. */
export const before = (lever: Lever): Lever[] => leversOf(lever.line).filter((l) => l.at === lever.at - 1);

/** What keeps a lever from being thrown, in words, or null. */
export function lockedBy(thrown: string[], key: string, most: number): string | null {
  const lever = LEVERS[key];
  const first = before(lever);
  if (first.length > 0 && !first.some((l) => thrown.includes(l.key))) return `Throw ${first.map((l) => l.name).join(' or ')} first.`;
  const other = lever.at === LAST ? thrown.map((k) => LEVERS[k]).find((l) => l.at === LAST && l.key !== key) : undefined;
  if (other) return `Only one line can be thrown to its end. Put back ${other.name} first.`;
  return thrown.length >= most ? 'You have no lever left to throw.' : null;
}

/** Throw a lever; the same list when it is locked. */
export const throwLever = (thrown: string[], key: string, most: number): string[] =>
  (thrown.includes(key) || lockedBy(thrown, key, most) ? thrown : [...thrown, key]);

/** Put a lever back, and with it whatever only stood because of it. */
export function putBack(thrown: string[], key: string): string[] {
  return LIST.reduce<string[]>((left, l) => {
    const stands = thrown.includes(l.key) && l.key !== key && (l.at === 0 || before(l).some((b) => left.includes(b.key)));
    return stands ? [...left, l.key] : left;
  }, []);
}

/** As much of a list as could really have been thrown. */
export const trueLevers = (list: string[], most: number): string[] =>
  LEVER_ORDER.filter((k) => list.includes(k)).reduce<string[]>((thrown, k) => throwLever(thrown, k, most), []);

/** The line with most levers thrown, for what a shift is called, or null. */
export function mainLine(thrown: string[]): Line | null {
  const n = (line: Line): number => thrown.filter((k) => LEVERS[k].line === line.key).length;
  const [best] = [...LINES].sort((a, b) => n(b) - n(a));
  return n(best) > 0 ? best : null;
}
