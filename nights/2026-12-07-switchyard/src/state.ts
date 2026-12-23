// The yard's state and the moves that change it: build, improve, evolve, aim,
// scrap, send a wave, and roll a fresh run once the last one has been read.

import {
  AIMS, CROWD, EARLY_BASE, EARLY_PER, EARLY_SECONDS, EVOLUTIONS, EVOLVE_AT, MACHINES, MAX_LEVEL, SELL_REFUND, SHED_CONDITION,
  START_BRASS, WAGONS, cellCentre,
} from './config.ts';
import { fieldOf } from './field.ts';
import { planWave } from './waves.ts';
import type {
  Aim, Cap, Cell, Machine, MachineKey, Mark, Phase, Pop, Shot, SpecKey, Stats, Train, Wagon, WagonKey, Words, YardKey,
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
}

export interface GameState {
  yard: YardKey;
  seed: string;
  run: number;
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
  wagons: Wagon[];
  machines: Machine[];
  shots: Shot[];
  caps: Cap[];
  marks: Mark[];
  pops: Pop[];
  tally: Tally;
  /** The aim last chosen for each kind, which the next one of it starts with. */
  habits: Partial<Record<MachineKey | SpecKey, Aim>>;
  nextId: number;
  selected: Cell | null;
  placing: MachineKey | null;
  inspecting: number | null;
  hint: string;
  showRanges: boolean;
  seen: WagonKey[];
}

const OPENING = 'Build on the ballast beside the rails, then send the first wave.';

/** What carries over from one run to the next: the high-water mark, the wagons
 *  already met, and what you like your machines to aim at. */
type Carried = Pick<GameState, 'best' | 'seen' | 'habits' | 'yard'>;

export function newGame(seed: string, run = 0, carried: Partial<Carried> = {}): GameState {
  return {
    yard: 'hairpin', seed, run, best: 0, seen: [], habits: {},
    wave: 1, brass: START_BRASS, condition: SHED_CONDITION, elapsed: 0, phase: 'rest', paused: false,
    trains: [], sinceOut: null, wagons: [], machines: [], shots: [], caps: [], marks: [], pops: [],
    tally: { cleared: 0, through: {}, wrecked: 0, early: 0, top: null, record: false },
    nextId: 1, selected: null, placing: null, inspecting: null, hint: OPENING, showRanges: false,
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

/** Each run deals its own waves, the same ones for the same seed. */
export const dealSeed = (state: GameState): string => `${state.seed}|${state.run}`;

export const machineAt = (state: GameState, cell: Cell): Machine | undefined =>
  state.machines.find((m) => m.cell.col === cell.col && m.cell.row === cell.row);

export const machineById = (state: GameState, id: number): Machine | undefined =>
  state.machines.find((m) => m.id === id);

/** What a machine does now, and what it is called now. */
export const statsOf = (m: Pick<Machine, 'key' | 'spec' | 'level'>): Stats =>
  m.spec ? EVOLUTIONS[m.spec].marks[m.level - EVOLVE_AT] : MACHINES[m.key].marks[m.level - 1];
export const wordsOf = (m: Pick<Machine, 'key' | 'spec'>): Words => (m.spec ? EVOLUTIONS[m.spec] : MACHINES[m.key]);

/** The price of the next machine of a kind: dearer for each one already standing. */
export function costOf(state: GameState, key: MachineKey): number {
  const standing = state.machines.filter((m) => m.key === key).length;
  return Math.round(MACHINES[key].cost * (1 + CROWD[key] * standing));
}

/** Is the machine at the point where it has to choose what to become? */
export const canEvolve = (m: Machine): boolean => m.level === EVOLVE_AT - 1;

/** The price of a machine's next mark, or null at the top or where it must choose. */
export function upgradeCostFor(m: Machine): number | null {
  if (m.level >= MAX_LEVEL || canEvolve(m)) return null;
  return m.spec ? EVOLUTIONS[m.spec].costs[1] : MACHINES[m.key].up;
}

export const scrapValue = (machine: Machine): number => Math.round(machine.spent * SELL_REFUND);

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
  state.hint = `${wordsOf(m).name} goes for ${AIMS[aim].says}.`;
  return true;
}

/** Note that something happened somewhere, for the drawing. */
export function mark(state: GameState, kind: Mark['kind'], x: number, y: number, more: Partial<Mark> = {}): void {
  state.marks.push({ kind, x, y, r: 0, wagon: null, golden: false, age: 0, ...more });
}

function pay(state: GameState, machine: Machine, cost: number): void {
  state.brass -= cost;
  machine.spent += cost;
  machine.level += 1;
  const p = cellCentre(machine.cell.col, machine.cell.row);
  mark(state, 'build', p.x, p.y);
}

export function build(state: GameState, cell: Cell, key: MachineKey): boolean {
  const spec = MACHINES[key];
  const cost = costOf(state, key);
  if (state.phase === 'over' || state.brass < cost || machineAt(state, cell)) return false;
  state.brass -= cost;
  const m: Machine = { id: state.nextId, key, spec: null, aim: null, cell, level: 1, cooldown: 0, spent: cost, work: 0, wrecks: 0 };
  m.aim = habitOf(state, m);
  state.machines.push(m);
  state.nextId += 1;
  const p = cellCentre(cell.col, cell.row);
  mark(state, 'build', p.x, p.y);
  state.hint = `${spec.name} in place. Tap it to improve, aim or scrap it.`;
  return true;
}

export function upgrade(state: GameState, id: number): boolean {
  const machine = machineById(state, id);
  const cost = machine ? upgradeCostFor(machine) : null;
  if (!machine || cost === null || state.phase === 'over' || state.brass < cost) return false;
  pay(state, machine, cost);
  const { name } = wordsOf(machine);
  state.hint = canEvolve(machine) ? `${name} is at mark 2. Next it can become one of two things.` : `${name} is at mark ${machine.level}.`;
  return true;
}

/** Turn a mark 2 machine into one of its two kinds, for good. */
export function evolve(state: GameState, id: number, spec: SpecKey): boolean {
  const machine = machineById(state, id);
  if (!machine || !canEvolve(machine) || EVOLUTIONS[spec].from !== machine.key) return false;
  const [cost] = EVOLUTIONS[spec].costs;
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
  const value = scrapValue(machine);
  state.brass += value;
  noteTop(state, machine);
  state.machines = state.machines.filter((m) => m.id !== id);
  state.caps = state.caps.filter((c) => c.by !== id);
  state.inspecting = null;
  state.selected = null;
  state.hint = `Scrapped for ${value} brass.`;
  return true;
}

/** Remember the hardest worker, even if it is scrapped before the end. */
export function noteTop(state: GameState, m: Machine): void {
  if (m.work > (state.tally.top?.work ?? 0)) state.tally.top = { ...m };
}

/** May the next wave be sent now? Not before the last one is all on the rails. */
export const canSend = (state: GameState): boolean =>
  state.phase === 'rest' || (state.phase === 'wave' && state.sinceOut !== null);

/** The number of the wave the button would send. */
export const nextWave = (state: GameState): number => (state.phase === 'wave' ? state.wave + 1 : state.wave);

/** What sending the next wave right now pays. It is most the moment the last wagon
 *  of the wave before is on the rails, and runs down to nothing; the clock does not
 *  care how the wave is going, so there is nothing to gain by dragging one out. */
export function earlyBonus(state: GameState): number {
  if (!canSend(state) || state.sinceOut === null) return 0;
  const most = EARLY_BASE + EARLY_PER * nextWave(state);
  return Math.max(0, Math.ceil(most * (1 - state.sinceOut / EARLY_SECONDS)));
}

export function sendWave(state: GameState): boolean {
  // Not while paused: a bonus is for calling a wave into a moving yard.
  if (state.paused || !canSend(state)) return false;
  const bonus = earlyBonus(state);
  state.wave = nextWave(state);
  state.brass += bonus;
  state.tally.early += bonus;
  const spawns = planWave(dealSeed(state), state.wave, fieldOf(state.yard).routes.length);
  state.trains.push({ n: state.wave, spawns, next: 0, time: 0 });
  state.sinceOut = null;
  state.phase = 'wave';
  state.hint = `Wave ${state.wave}: ${spawns.length} wagons on the incline.${bonus > 0 ? ` ${bonus} brass for sending it early.` : ''}`;
  return true;
}

/** Wagons still to deal with, over every wave that is out: on the rails, still to
 *  roll on, and riding on another. */
export function wagonsLeft(state: GameState): number {
  const heads = (key: WagonKey): number => 1 + WAGONS[key].carries;
  const coming = state.trains.reduce((sum, t) => sum + t.spawns.slice(t.next).reduce((a, s) => a + heads(s.key), 0), 0);
  return coming + state.wagons.reduce((a, w) => a + heads(w.key), 0);
}
