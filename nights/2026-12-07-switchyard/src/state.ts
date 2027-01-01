// The yard's state and the moves that change it: build, improve, evolve, aim,
// scrap, send a wave, and roll a fresh run once the last one has been read.

import {
  AIMS, CROWD, EARLY_BASE, EARLY_PER, EVOLUTIONS, EARLY_SECONDS, EVOLVE_AT, FIRST_SECONDS, LAMP_REACH, LEG_SECONDS, MACHINES, MAX_LEVEL, START_BRASS, WAGONS, cellCentre, gapAfter, legGapAfter,
  HEAVY_AFTER, HEAVY_SAY,
} from './config.ts';
import { fieldOf } from './field.ts';
import { credit } from './gave.ts';
import { HEAD_MOST, PLAIN } from './rules.ts';
import { ordinary, planWave } from './waves.ts';
import type { Rules } from './rules.ts';
import type { Deal, Turn } from './waves.ts';
import type {
  Aim, Cap, Cell, Echo, Machine, MachineKey, Mark, Phase, Pop, RareKey, Shot, SpecKey, Train, Vec, Wagon, WagonKey, Words, YardKey,
} from './types.ts';

/** What the end of a run has to say. */
export interface Tally {
  /** Waves cleared. */
  cleared: number;
  /** Wagons that reached the sheds, by kind. */
  through: Partial<Record<WagonKey, number>>;
  wrecked: number;
  early: number;
  /** The machine that did the most damage, scrapped ones too. */
  top: Machine | null;
  record: boolean;
  /** The yard was held for as many waves as it had. */
  held: boolean;
  /** What each kind of machine has learned here. */
  learned: Record<MachineKey, number>;
  /** What each lever did here, by its first notch, in a unit of its own. */
  gave: Record<string, number>;
}

/** A yard played as part of a shift: how many waves it has and how hard they are.
 *  A single yard has none of this and goes on until the sheds are lost: that is Endless. */
export interface Leg {
  waves: number;
  /** Which wave of the long count the first one here is, less one. */
  grade: number;
  /** Wagon strength on top of that. */
  hp: number;
  /** Engines that come with the last wave. */
  engines: number;
  /** How big each wave is next to its place in the long count; 1 where nothing is said. */
  shape?: readonly number[];
  /** The kind of trouble that is new in this yard, by its theme, and the wave it comes with. */
  turn?: Turn;
  /** What to say soon after a wave has been sent, by its number: what is coming, while there is time to build for it. */
  signs?: Readonly<Record<number, string>>;
  /** The rare wagon that comes with a wave, by the wave's number. */
  rare?: Readonly<Record<number, RareKey>>;
}

export interface GameState {
  yard: YardKey;
  seed: string;
  run: number;
  /** What the shift has changed. A single yard plays by the plain rules. */
  rules: Rules;
  leg: Leg | null;
  /** The newest wave on the rails, or at rest the next one to send. */
  wave: number;
  best: number;
  brass: number;
  condition: number;
  elapsed: number;
  phase: Phase;
  /** Held still: no time passes, but the yard can be looked at and built on. */
  paused: boolean;
  trains: Train[];
  /** Seconds since the newest wave's last wagon rolled on; null while it still is. */
  sinceOut: number | null;
  /** What `sinceOut` was when the rails were last empty; null while anything rolls. */
  emptyAt: number | null;
  /** The clock to a yard's first wave: seconds left, and of how many. Null while it waits for a machine. */
  opens: { left: number; of: number } | null;
  wagons: Wagon[];
  machines: Machine[];
  shots: Shot[];
  caps: Cap[];
  echoes: Echo[];
  /** Kinds of machine built here so far, for what the first one gets. */
  built: MachineKey[];
  /** Wagons the buffers will still stop this wave, and whether the signal is still to come. */
  buffers: number;
  signal: boolean;
  /** Every wagon stands still until then; every machine is quicker until then. */
  haltUntil: number;
  rushUntil: number;
  /** Waves in a row that were sent early, three at most. */
  head: number;
  marks: Mark[];
  pops: Pop[];
  /** Levers that have just helped for the first time here and are still to be named, one at a time. */
  names: { x: number; y: number; text: string }[];
  nameAt: number;
  tally: Tally;
  /** The aim last chosen for each kind, which the next one of it starts with. */
  habits: Partial<Record<MachineKey | SpecKey, Aim>>;
  nextId: number;
  selected: Cell | null;
  /** The card in hand: the next free square tapped buys it. */
  placing: MachineKey | null;
  /** The card that is only being read, for the picked square. It never buys by itself: only
   *  that card or that square, tapped again, does. Never set together with `placing`. */
  reading: MachineKey | null;
  inspecting: number | null;
  hint: string;
  /** What the newest kind of wagon is, and whether that still waits for a card to be put away. */
  told: string;
  /** News that came while a card or a machine was open, the latest of each weight, to be
   *  said once that is put away. A second one gets its turn when the first has been read. */
  waiting: Partial<Record<Weight, string>>;
  nextWaiting: number;
  showRanges: boolean;
  seen: WagonKey[];
}

const OPENING = 'Build on a square beside the rails. The first wave comes when you have a machine.';

/** What carries over from one run to the next: the high-water mark, the wagons
 *  already met, and what you like your machines to aim at. */
type Carried = Pick<GameState, 'best' | 'seen' | 'habits' | 'yard' | 'rules' | 'leg' | 'brass'>;

export function newGame(seed: string, run = 0, carried: Partial<Carried> = {}): GameState {
  const rules = carried.rules ?? PLAIN;
  return {
    yard: 'hairpin', seed, run, rules, leg: null, best: 0, seen: [], habits: {},
    wave: 1, brass: START_BRASS, condition: rules.sheds, elapsed: 0, phase: 'rest', paused: false,
    trains: [], sinceOut: null, emptyAt: null, opens: null, wagons: [], machines: [], shots: [], caps: [], marks: [], pops: [], names: [], nameAt: 0,
    echoes: [], built: [], buffers: rules.buffers, signal: rules.signal > 0, haltUntil: 0, rushUntil: 0, head: 0,
    tally: { cleared: 0, through: {}, wrecked: 0, early: 0, top: null, record: false, held: false, learned: { shoe: 0, crane: 0, brake: 0, caps: 0 }, gave: {} },
    nextId: 1, selected: null, placing: null, reading: null, inspecting: null, hint: OPENING, told: '', waiting: {}, nextWaiting: 0, showRanges: false,
    ...carried,
  };
}

/** Start the next run on the same spot, in place, so every holder of `state`
 *  keeps working. Only once the last one is over. */
export function nextRun(state: GameState): void {
  if (state.phase !== 'over') return;
  const { best, seen, habits, yard } = state;
  Object.assign(state, newGame(state.seed, state.run + 1, { best, seen, habits, yard }));
}

/** Leave this yard for another. Whatever was going on here is over. */
export function openYard(state: GameState, yard: YardKey, best: number): void {
  Object.assign(state, newGame(state.seed, state.run + 1, { best, seen: state.seen, habits: state.habits, yard }));
}

/** Each run deals its own waves, the same ones for the same seed. A yard in a shift
 *  has a seed of its own, so that coming back to it finds the same waves. */
export const dealSeed = (state: GameState): string => (state.leg ? state.seed : `${state.seed}|${state.run}`);

export const machineAt = (state: GameState, cell: Cell): Machine | undefined =>
  state.machines.find((m) => m.cell.col === cell.col && m.cell.row === cell.row);

export const machineById = (state: GameState, id: number): Machine | undefined =>
  state.machines.find((m) => m.id === id);

/** What wave `n` here is made of. In a shift the count starts further on and the
 *  engine always comes last. */
export function dealFor(state: GameState, n: number): Deal {
  const { leg, rules } = state;
  const plain = ordinary(dealSeed(state), n);
  if (!leg) return plain;
  return {
    ...plain, grade: n + leg.grade, engines: n === leg.waves ? leg.engines : 0, golden: n % rules.goldenEvery === 0,
    size: leg.shape?.[n - 1] ?? 1, turn: leg.turn && { name: leg.turn.name, at: leg.turn.at + leg.grade },
    rare: leg.rare?.[n] ? [{ key: leg.rare[n], count: 1 }] : [],
  };
}

export { statsOf } from './rules.ts';
export const wordsOf = (m: Pick<Machine, 'key' | 'spec'>): Words => (m.spec ? EVOLUTIONS[m.spec] : MACHINES[m.key]);

/** The price of the next machine of a kind: dearer for each one already standing. */
export function costOf(state: GameState, key: MachineKey): number {
  const standing = state.machines.filter((m) => m.key === key).length;
  const { kind, crowding, apprentice } = state.rules;
  const base = MACHINES[key].cost + (apprentice ? MACHINES[key].up * 0.6 : 0);
  const first = state.built.includes(key) ? 1 : 1 - kind[key].first;
  return Math.round(base * (1 + CROWD[key] * crowding * standing) * (1 + kind[key].cost) * first);
}

/** What stops a build besides brass, in words, or null. */
export const noRoom = (state: GameState): string | null =>
  state.machines.length >= state.rules.most ? `No more than ${state.rules.most} machines in this shift. Sell one first.` : null;

/** Is the machine at the point where it has to choose what to become? */
export const canEvolve = (m: Machine): boolean => m.level === EVOLVE_AT - 1;

/** The price of a machine's next mark, or null at the top or where it must choose. */
export function upgradeCostFor(m: Machine, rules: Rules = PLAIN): number | null {
  if (m.level >= MAX_LEVEL || canEvolve(m)) return null;
  return m.spec ? Math.round(EVOLUTIONS[m.spec].costs[1] * (1 + rules.markCost + rules.mark4Cost))
    : Math.round(MACHINES[m.key].up * (1 + rules.markCost + rules.mark2Cost));
}

/** The price of becoming one of the two. */
export const evolveCost = (spec: SpecKey, rules: Rules = PLAIN): number => Math.round(EVOLUTIONS[spec].costs[0] * (1 + rules.markCost));

export const scrapValue = (machine: Machine, rules: Rules = PLAIN): number => Math.round(machine.spent * rules.refund);

/** The aim a machine starts with: what you last chose for its kind, or its own habit. */
function habitOf(state: GameState, m: Pick<Machine, 'key' | 'spec' | 'aim'>): Aim | null {
  const { aims } = wordsOf(m);
  const mine = state.habits[m.spec ?? m.key];
  if (mine && aims.includes(mine)) return mine;
  if (m.aim && m.aim !== MACHINES[m.key].aims[0] && aims.includes(m.aim)) return m.aim;
  return aims[0] ?? null;
}

/** Tell a machine what to go for. The next one of its kind starts the same way. */
export function setAim(state: GameState, id: number, aim: Aim): boolean {
  const m = machineById(state, id);
  if (!m || !wordsOf(m).aims.includes(aim)) return false;
  m.aim = aim;
  state.habits[m.spec ?? m.key] = aim;
  state.hint = `${wordsOf(m).name} aims at ${AIMS[aim].says}.`;
  return true;
}

/** Note that something happened somewhere, for the drawing. */
export function mark(state: GameState, kind: Mark['kind'], x: number, y: number, more: Partial<Mark> = {}): Mark {
  const made: Mark = { kind, x, y, r: 0, wagon: null, golden: false, age: 0, by: 0, look: null, from: null, hits: [], ...more };
  state.marks.push(made);
  return made;
}

function pay(state: GameState, machine: Machine, cost: number): void {
  state.brass -= cost;
  machine.spent += cost;
  machine.level += 1;
  const p = cellCentre(machine.cell.col, machine.cell.row);
  mark(state, 'build', p.x, p.y);
}

/** What the levers took off a price: what it would have been without each. */
function creditPrice(state: GameState, levers: string[], cost: number, at: Vec, price: (s: GameState) => number | null): void {
  for (const lever of levers) if (lever in state.rules.thrown) credit(state, lever, (price({ ...state, rules: state.rules.without(lever) }) ?? cost) - cost, at);
}

export function build(state: GameState, cell: Cell, key: MachineKey): boolean {
  const spec = MACHINES[key];
  const cost = costOf(state, key);
  if (state.phase === 'over' || state.brass < cost || machineAt(state, cell) || noRoom(state)) return false;
  state.brass -= cost;
  creditPrice(state, ['spares', 'daylabour', 'allhands'], cost, cellCentre(cell.col, cell.row), (s) => costOf(s, key));
  const { apprentice, kind } = state.rules;
  const level = apprentice || (kind[key].headStart && !state.built.includes(key)) ? 2 : 1;
  const m: Machine = { id: state.nextId, key, spec: null, aim: null, cell, level, cooldown: 0, spent: cost, work: 0, wrecks: 0, turns: 0, bell: 0 };
  if (!state.built.includes(key)) state.built.push(key);
  m.aim = habitOf(state, m);
  state.machines.push(m);
  if (state.opens === null) state.opens = { left: FIRST_SECONDS, of: FIRST_SECONDS };
  state.nextId += 1;
  const p = cellCentre(cell.col, cell.row);
  mark(state, 'build', p.x, p.y);
  if (lampBearer(state) === m) state.hint = `${spec.name} in place, with the lamp. Build near it.`;
  else state.hint = level > 1 && !apprentice ? `${spec.name} in place, at level 2 thanks to its foremen.` : `${spec.name} in place. Tap it to improve, aim or sell it.`;
  return true;
}

export function upgrade(state: GameState, id: number): boolean {
  const machine = machineById(state, id);
  const cost = machine ? upgradeCostFor(machine, state.rules) : null;
  if (!machine || cost === null || state.phase === 'over' || state.brass < cost) return false;
  creditPrice(state, ['tools', 'oldiron'], cost, cellCentre(machine.cell.col, machine.cell.row), (s) => upgradeCostFor(machine, s.rules));
  pay(state, machine, cost);
  const { name } = wordsOf(machine);
  state.hint = canEvolve(machine) ? `${name} is at level 2. Next it can become one of two things.` : `${name} is at level ${machine.level}.`;
  return true;
}

/** Turn a mark 2 machine into one of its two kinds, for good. */
export function evolve(state: GameState, id: number, spec: SpecKey): boolean {
  const machine = machineById(state, id);
  if (!machine || !canEvolve(machine) || EVOLUTIONS[spec].from !== machine.key) return false;
  const cost = evolveCost(spec, state.rules);
  if (state.phase === 'over' || state.brass < cost) return false;
  machine.spec = spec;
  machine.aim = habitOf(state, machine);
  machine.cooldown = 0;
  pay(state, machine, cost);
  state.hint = `${EVOLUTIONS[spec].name}. ${EVOLUTIONS[spec].brief}`;
  return true;
}

export function scrap(state: GameState, id: number): boolean {
  const machine = machineById(state, id);
  if (!machine || state.phase === 'over') return false;
  const value = scrapValue(machine, state.rules);
  const lamp = lampBearer(state);
  state.brass += value;
  noteTop(state, machine);
  state.machines = state.machines.filter((m) => m.id !== id);
  state.caps = state.caps.filter((c) => c.by !== id);
  state.inspecting = null;
  state.selected = null;
  state.reading = null;
  const next = lamp === machine ? lampBearer(state) : null;
  state.hint = `Sold for ${value} brass.${next ? ` The lamp goes to your next oldest, ${wordsOf(next).name.toLowerCase()}.` : ''}`;
  return true;
}

/** Remember the hardest worker, even if it is scrapped before the end. */
export function noteTop(state: GameState, m: Machine): void {
  if (m.work > (state.tally.top?.work ?? 0)) state.tally.top = { ...m };
}

/** What a wagon takes from the sheds. A well wagon brings its skates in with it. */
export function biteOf(key: WagonKey, padding = 0): number {
  return WAGONS[key].leak + WAGONS[key].carries * WAGONS.skate.leak - padding;
}

/** Has every wave this yard has been sent? */
export const allSent = (state: GameState): boolean => state.leg !== null && nextWave(state) > state.leg.waves;

/** May the next wave be sent now? Not before the last one is all on the rails. */
export const canSend = (state: GameState): boolean =>
  !allSent(state) && (state.phase === 'rest' || (state.phase === 'wave' && state.sinceOut !== null));

/** The number of the wave the button would send. */
export const nextWave = (state: GameState): number => (state.phase === 'wave' ? state.wave + 1 : state.wave);

/** The wait once the rails are empty. A longer clock is as much longer here. */
const gapFor = (state: GameState, seconds: number): number =>
  (state.leg ? legGapAfter(nextWave(state) - 1) - LEG_SECONDS : gapAfter(nextWave(state) - 1) - EARLY_SECONDS) + seconds;

/** When the next wave comes by itself, on the clock that `sinceOut` counts. Empty rails bring it nearer. */
function dueAt(state: GameState, seconds: number): number {
  if (state.emptyAt === null) return seconds;
  return Math.min(seconds, state.emptyAt + gapFor(state, seconds));
}

/** Seconds until the next wave comes by itself, or null when none is on its way: the
 *  first yard waits for a machine, and a shift's yard has a last wave. While a wave is
 *  still rolling on, this is what it is if the way in stays clear. */
export function untilNext(state: GameState): number | null {
  if (state.phase === 'over' || allSent(state)) return null;
  if (state.sinceOut !== null) return Math.max(0, dueAt(state, state.rules.earlySeconds) - state.sinceOut);
  if (state.phase === 'rest') return state.opens && Math.max(0, state.opens.left);
  const newest = state.trains[state.trains.length - 1];
  return Math.max(0, (newest.spawns[newest.spawns.length - 1]?.at ?? 0) - newest.time) + state.rules.earlySeconds;
}

/** Is `untilNext` a promise? While wagons roll, the rails may empty and bring the wave
 *  nearer, until there is less left than that would leave. */
export function sureOfNext(state: GameState): boolean {
  if (state.sinceOut === null) return state.phase === 'rest';
  return state.emptyAt !== null || (untilNext(state) ?? 0) <= gapFor(state, state.rules.earlySeconds);
}

/** What to say first: that something was lost, what a new wagon is, what a later wave brings, anything else. */
const WEIGHTS = ['loss', 'wagon', 'sign', 'other'] as const;
type Weight = (typeof WEIGHTS)[number];
const READING_TIME = 5;

const reading = (state: GameState): boolean => state.placing !== null || state.reading !== null || state.inspecting !== null;

/** Something happened in the yard. With a card or a machine open, what the player is
 *  reading stays, and this waits until they put it away. */
export function news(state: GameState, text: string, weight: Weight = 'other', later = text): void {
  if (!reading(state)) {
    state.hint = text;
    // This is newer than what waited: said after it, that would be out of date.
    delete state.waiting[weight];
    delete state.waiting.other;
  } else if (later) state.waiting[weight] = later;
}

/** Says what has waited, once nothing is open any more. */
export function sayWaiting(state: GameState): void {
  if (reading(state) || state.elapsed < state.nextWaiting) return;
  const first = WEIGHTS.find((w) => state.waiting[w]);
  if (!first) return;
  state.hint = state.waiting[first]!;
  delete state.waiting[first];
  state.nextWaiting = state.elapsed + READING_TIME;
}

/** How much of the early bonus is left: all of it as the last wagon of the wave before
 *  is on the rails, nothing as the next wave comes by itself. The clock does not care how
 *  the wave is going, and once the rails are empty what is left only runs out sooner, so
 *  there is nothing to gain by dragging a wave out. */
export function earlyShare(state: GameState, seconds = state.rules.earlySeconds): number {
  // Nothing has rolled on yet, so there is nothing to be early for.
  if (!canSend(state) || state.sinceOut === null) return 0;
  const { sinceOut, emptyAt } = state;
  if (emptyAt === null) return Math.max(0, 1 - sinceOut / seconds);
  const due = dueAt(state, seconds);
  return due <= emptyAt ? 0 : Math.max(0, (1 - emptyAt / seconds) * ((due - sinceOut) / (due - emptyAt)));
}

/** What sending the next wave right now pays. */
export function earlyBonus(state: GameState, seconds = state.rules.earlySeconds): number {
  const most = (EARLY_BASE + EARLY_PER * (nextWave(state) + (state.leg?.grade ?? 0))) * (1 + state.rules.early);
  return Math.max(0, Math.ceil(most * earlyShare(state, seconds) - 1e-9));
}

/** How much of a bonus is paid only once the wave is cleared with nothing through. */
export const stakeOf = (state: GameState, bonus: number): number => bonus - Math.ceil(bonus * (1 - state.rules.stake / (1 + state.rules.early)) - 1e-9);

/** The machine that carries the lamp, where there is one to carry: the oldest standing. */
export const lampBearer = (state: GameState): Machine | null => (state.rules.lamp > 0 ? state.machines[0] ?? null : null);

/** Is a square in the light? Everywhere is, where no lamp is needed or none is up yet. */
export function lit(state: GameState, cell: Cell): boolean {
  const lamp = lampBearer(state);
  return !lamp || Math.max(Math.abs(lamp.cell.col - cell.col), Math.abs(lamp.cell.row - cell.row)) <= LAMP_REACH;
}

/** The sheds get this much back, as far as there is anything to mend, and `lever` is thanked for it. */
export function mendSheds(state: GameState, how: 'sweep' | 'mend', lever: string): void {
  const { rules } = state;
  const room = Math.max(0, rules.sheds - state.condition);
  const n = Math.min(room, rules[how]);
  state.condition += n;
  // A ticket may mend as well: the lever is only thanked for what that would have left.
  credit(state, lever, n - Math.min(room, rules.without(lever)[how]), fieldOf(state.yard).sheds);
}

/** Send the next wave. One that comes `byItself` is never early: it pays nothing, hurries
 *  nobody and ends a row of early ones. */
export function sendWave(state: GameState, byItself = false): boolean {
  // Not while paused: a bonus is for calling a wave into a moving yard.
  if (state.paused || !canSend(state)) return false;
  const bonus = byItself ? 0 : earlyBonus(state);
  const { rules } = state;
  const { sheds } = fieldOf(state.yard);
  if (bonus > 0) {
    if (rules.rush > 0) state.rushUntil = state.elapsed + rules.rushSeconds;
    if (rules.sweep > 0) mendSheds(state, 'sweep', 'swept');
  }
  const had = state.head;
  state.head = bonus > 0 ? Math.min(HEAD_MOST, had + 1) : 0;
  state.wave = nextWave(state);
  state.buffers = rules.buffers;
  state.signal = rules.signal > 0;
  const stake = stakeOf(state, bonus);
  // Of what is paid now. The other half may never come.
  const less = 'latefare' in rules.thrown ? earlyBonus(state, rules.without('latefare').earlySeconds) : bonus;
  credit(state, 'latefare', bonus - stake - (less - stakeOf(state, less)), sheds);
  state.brass += bonus - stake;
  state.tally.early += bonus - stake;
  const spawns = planWave(dealFor(state, state.wave), fieldOf(state.yard).routes.length);
  state.trains.push({ n: state.wave, spawns, next: 0, time: 0, stake, sent: !byItself });
  state.sinceOut = null;
  state.emptyAt = null;
  state.phase = 'wave';
  let said = `Wave ${state.wave}: ${spawns.length} wagons on the way.${bonus > 0 ? ` ${bonus - stake} brass for sending it early${stake > 0 ? `, ${stake} more if no wagon gets through before it is cleared` : ''}.` : ''}`;
  if (rules.head > 0 && (state.head > 0 || had > 0)) said += state.head > 0 ? ` Head of steam: ${Math.round(rules.head * state.head * 100)}% faster.` : ' Head of steam starts again from zero.';
  news(state, said);
  const sign = state.leg ? state.leg.signs?.[state.wave] : state.wave === HEAVY_AFTER ? HEAVY_SAY : undefined;
  if (sign) {
    state.waiting.sign = sign;
    state.nextWaiting = Math.max(state.nextWaiting, state.elapsed + READING_TIME);
  }
  return true;
}

/** Wagons still to deal with, over every wave that is out: on the rails, still to
 *  roll on, and riding on another. */
export function wagonsLeft(state: GameState): number {
  const heads = (key: WagonKey): number => 1 + WAGONS[key].carries;
  const coming = state.trains.reduce((sum, t) => sum + t.spawns.slice(t.next).reduce((a, s) => a + heads(s.key), 0), 0);
  return coming + state.wagons.reduce((a, w) => a + heads(w.key), 0);
}
