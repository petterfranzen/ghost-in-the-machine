// What a shift has changed about the yard. Every ticket, crew habit and lever is
// a small edit to one plain `Rules` object; the yard reads that object and nothing
// else, so it never knows where a change came from. `plainRules()` is the game as it
// is in a single yard, where nothing is changed at all.

import { EARLY_SECONDS, EVOLUTIONS, EVOLVE_AT, GOLDEN_EVERY, MACHINES, MACHINE_ORDER, MAX_LEVEL, RUSH_SECONDS, SELL_REFUND, SHED_CONDITION, SPLASH_SHARE } from './config.ts';
import type { Machine, MachineKey, Stats } from './types.ts';

/** What is changed for one kind of machine. Shares are added up, then applied once. */
export interface KindRules {
  /** Added to 1: 0.2 is a fifth more. */
  dmg: number;
  rate: number;
  cost: number;
  splash: number;
  /** Tiles added to its reach. */
  reach: number;
  /** More wagons a strike. */
  targets: number;
  /** Share off the price of the first one in a yard, 1 is free. */
  first: number;
  /** The first one in a yard is built at mark 2. */
  headStart: boolean;
}

export interface Rules {
  kind: Record<MachineKey, KindRules>;

  // ---- shoes
  /** A shoe skips on to one more wagon with this share of its strength. */
  skip: number;
  /** This share of a shoe's blow is left in the wheel as heat, which plate does not stop. */
  heat: number;
  /** Rate for each shoe standing next to this one. */
  rack: number;
  /** Every fourth shoe stops the wheel for this many seconds. */
  chock: number;
  /** Every fourth shoe costs a wagon this share of its full strength. */
  tip: number;
  /** Shoes go through this much armour. */
  pierce: number;

  // ---- cranes
  /** A crane's load also hits wagons beside the one under it, for this share. */
  swing: number;
  /** A crane's blow shoves the wagon this far back, in tiles. */
  haulBack: number;
  /** Wagons under this share of their strength are wrecked by any crane's blow, for more brass. */
  finish: number;
  /** A crane that wrecks its wagon may strike again at once. */
  follow: boolean;
  /** More brass for what a crane wrecks. */
  salvage: number;

  // ---- brakes
  /** Added to the speed a brake leaves a wagon: -0.1 squeezes harder. */
  squeeze: number;
  /** Damage a second, for each mark, to a wagon in the brakes. */
  grind: number;
  /** How much more a braked wagon feels every blow. */
  squeal: number;
  /** Two brakes on one length of rail add up. */
  stack: boolean;
  /** Every brake clamps the first wagon in it this often, in seconds; 0 never. */
  bell: number;
  /** Brakes grip oily wheels: 0 not at all, 1 fully. */
  grip: number;
  /** Oil in the brakes catches fire. */
  oilFire: boolean;
  /** A wagon stays slow this long after it leaves the brakes. */
  drag: number;
  /** Brakes work fully on engines, and clasps hold them. */
  vice: boolean;

  // ---- caps
  /** A wagon wrecked by a bang goes off itself, for this share of its full strength. */
  chain: number;
  /** A bang goes off again with this share of its strength. */
  echo: number;
  /** A blow on a hot wagon sets its heat off as a bang. */
  flash: boolean;
  /** A bang shoves wagons this far back. */
  shove: number;
  /** What a bang does to the wagons beside the one it hit. */
  spread: number;
  /** A bang leaves wagons slow for this long. */
  smoke: number;
  /** Bangs do this much more to a wagon in the brakes. */
  packed: number;

  // ---- every machine
  /** More damage to a wagon nothing has touched yet, and to one under half. */
  opening: number;
  closing: number;
  /** More damage to a wagon pressed against another. */
  jam: number;
  /** Armour every blow knocks off for good. */
  rust: number;
  /** More damage at mark 4, and at marks 1 to 3. */
  topDmg: number;
  lowDmg: number;
  /** Rate while all four kinds are standing. */
  mixed: number;
  /** Damage for each machine of the commonest kind standing, to that kind; the others lose a seventh. */
  trade: number;
  /** Damage while no more than `smallMax` machines are standing. */
  small: number;
  smallMax: number;
  /** Rate for each machine standing next to this one, five at most. */
  elbow: number;
  /** Rate for a machine with none standing next to it. */
  alone: number;
  /** Rate for each wave in a row sent early, three at most, until one is not. */
  head: number;
  /** Damage for a machine that has wrecked `VETERAN` wagons here. */
  veteran: number;
  /** Damage for a machine with another straight across one square of rail. */
  across: number;

  // ---- two different machines side by side
  /** Rate for a machine with another kind next to it. */
  coupled: number;
  /** Damage of a shoe to a wagon held in a brake next to the shoe's stand. */
  sanded: number;
  /** Rate of a crane while a brake next to it holds a wagon. */
  hold: number;
  /** Damage of a crane next to caps to a wagon a bang has just touched. */
  weight: number;
  /** Every third shoe from beside caps goes off with this share of a cap's strength. */
  capped: number;
  /** Reach for four different machines on two by two squares. */
  fullSet: number;
  /** Machines that may stand at once. */
  most: number;

  // ---- brass, sheds and the timetable
  brass: number;
  sheds: number;
  mend: number;
  refund: number;
  /** How much of the usual rise in price for each machine of a kind is left. */
  crowding: number;
  /** Added to the price of every mark, to mark 2 and to mark 4. */
  markCost: number;
  mark2Cost: number;
  mark4Cost: number;
  /** Everything is built at mark 2. */
  apprentice: boolean;
  /** More brass for sending early, and the seconds it lasts. */
  early: number;
  /** How much of that `early` is a stake: paid only when the wave clears with nothing through the sheds since. */
  stake: number;
  earlySeconds: number;
  /** What the sheds get back for a wave sent early, how much quicker every machine is after one, and for how long. */
  sweep: number;
  rush: number;
  rushSeconds: number;
  /** Share of the brass in hand paid out when a wave is cleared, and the most it pays. */
  interest: number;
  interestMax: number;
  wavePay: number;
  /** The yard itself pays only half for a cleared wave. */
  halfPay: boolean;
  goldenEvery: number;
  /** More times the tickets may be dealt again after each yard. */
  deals: number;
  /** How much less each wagon that gets through costs the sheds. */
  padding: number;
  /** Wagons a wave the buffers stop before the sheds. */
  buffers: number;
  /** Seconds every wagon stands still, once a wave, when one comes close to the sheds. */
  signal: number;

  // ---- the dark
  /** How much slower a machine works out of the light of the lamp, which the oldest one standing carries. */
  lamp: number;

  // ---- what rolls down
  speed: number;

  /** The numbers each lever thrown comes to, by the lever's first notch. Nothing in the yard is
   *  worked out from these: they only say whose doing a thing was. */
  thrown: Record<string, number[]>;
  /** The same rules with one lever left out. What that lever did is the difference. */
  without: (lever: string) => Rules;

  /** Worked-out stats, kept because the yard asks for them all the time. */
  cache: Map<string, Stats>;
}

const kindRules = (): KindRules => ({ dmg: 0, rate: 0, cost: 0, splash: 0, reach: 0, targets: 0, first: 0, headStart: false });

export function plainRules(): Rules {
  const rules: Rules = {
    kind: { shoe: kindRules(), crane: kindRules(), brake: kindRules(), caps: kindRules() },
    skip: 0, heat: 0, rack: 0, chock: 0, tip: 0, pierce: 0,
    swing: 0, haulBack: 0, finish: 0, follow: false, salvage: 0,
    squeeze: 0, grind: 0, squeal: 0, stack: false, bell: 0, grip: 0, oilFire: false, drag: 0, vice: false,
    chain: 0, echo: 0, flash: false, shove: 0, spread: SPLASH_SHARE, smoke: 0, packed: 0,
    opening: 0, closing: 0, jam: 0, rust: 0, topDmg: 0, lowDmg: 0, mixed: 0, trade: 0, small: 0, smallMax: 6, elbow: 0, alone: 0, most: Infinity,
    head: 0, veteran: 0, across: 0, coupled: 0, sanded: 0, hold: 0, weight: 0, capped: 0, fullSet: 0, deals: 0,
    brass: 0, sheds: SHED_CONDITION, mend: 0, refund: SELL_REFUND, crowding: 1, markCost: 0, mark2Cost: 0, mark4Cost: 0, apprentice: false,
    early: 0, stake: 0, earlySeconds: EARLY_SECONDS, rush: 0, sweep: 0, rushSeconds: RUSH_SECONDS, interest: 0, interestMax: 0, wavePay: 0, halfPay: false, goldenEvery: GOLDEN_EVERY, padding: 0, buffers: 0, signal: 0,
    lamp: 0, speed: 1, thrown: {}, without: () => rules,
    cache: new Map(),
  };
  return rules;
}

/** The rules of a single yard. Never edited. */
export const PLAIN: Rules = plainRules();

/** Change every kind of machine alike. */
export function everyKind(r: Rules, edit: (k: KindRules) => void): void {
  for (const key of MACHINE_ORDER) edit(r.kind[key]);
}

/** Wagons one machine wrecks in a yard before it is an old hand. */
export const VETERAN = 10;
/** Waves in a row that a head of steam builds up over. */
export const HEAD_MOST = 3;

const near2 = (n: number): number => Math.round(n * 100) / 100;

/** What a machine does now, with everything the shift has changed about its kind. */
export function statsOf(m: Pick<Machine, 'key' | 'spec' | 'level'>, rules: Rules = PLAIN): Stats {
  const base = m.spec ? EVOLUTIONS[m.spec].marks[m.level - EVOLVE_AT] : MACHINES[m.key].marks[m.level - 1];
  if (rules === PLAIN) return base;
  const key = `${m.spec ?? m.key}${m.level}`;
  const known = rules.cache.get(key);
  if (known) return known;
  const k = rules.kind[m.key];
  const out: Stats = {
    ...base,
    range: near2(base.range + k.reach),
    rate: near2(base.rate * Math.max(0.3, 1 + k.rate)),
    // Not to whole numbers: 4% on a blow of 10 would be nothing at all.
    dmg: near2(base.dmg * Math.max(0.2, 1 + k.dmg + (m.level === MAX_LEVEL ? rules.topDmg : rules.lowDmg))),
  };
  if (base.splash) out.splash = near2(base.splash * (1 + k.splash));
  if (base.slow) out.slow = near2(Math.max(0.2, base.slow + rules.squeeze));
  // One machine never does two turns' work with things that need it to stand still.
  if (k.targets > 0 && !base.lay && m.key !== 'brake') out.targets = (base.targets ?? 1) + k.targets;
  rules.cache.set(key, out);
  return out;
}
