// A yard of a shift, written down in the middle of it, so that a phone put away on wave 7
// is on wave 7 when it comes out again. The state is plain data except for the rules, which
// are worked out again from the shift. Anything that does not add up gives null, and then
// the yard starts from its first wave. Nothing here touches the browser.

import { MACHINES, MAX_LEVEL, WAGONS } from './config.ts';
import { fieldOf } from './field.ts';
import { trueLevers } from './levers.ts';
import { openLeg } from './shift.ts';
import { step } from './update.ts';
import type { Shift } from './shift.ts';
import type { GameState } from './state.ts';

export const YARD_KEY = 'switchyard.yard-now';
const VERSION = 1;
/** Stands for "never" on a clock: JSON has no infinity. */
const NEVER = -1e9;

/** Is there anything here worth keeping? Before the first machine there is not. */
export const worthKeeping = (state: GameState): boolean =>
  state.leg !== null && state.phase !== 'over' && (state.machines.length > 0 || state.wave > 1 || state.phase === 'wave');

export function writeYard(state: GameState, openedWith: string[]): string {
  const { rules: _rules, leg: _leg, ...rest } = state;
  return JSON.stringify({ v: VERSION, levers: openedWith, state: rest }, (_, v: unknown) => (v === -Infinity ? NEVER : v));
}

type Loose = Record<string, unknown>;
const isLoose = (v: unknown): v is Loose => v !== null && typeof v === 'object' && !Array.isArray(v);
const alike = (a: unknown, b: unknown): boolean => typeof a === typeof b && Array.isArray(a) === Array.isArray(b) && (a === null) === (b === null);

/** Fields that can be null in one yard and not in another. */
const MAYBE = { sinceOut: 'number', emptyAt: 'number', opens: 'object' } as const;

/** Does it have all the parts of a fresh one, each of the right sort? */
function whole(got: Loose, fresh: GameState): boolean {
  for (const key of Object.keys(fresh) as (keyof GameState)[]) {
    if (key === 'rules' || key === 'leg' || key === 'selected' || key === 'placing' || key === 'reading' || key === 'inspecting') continue;
    const kind = MAYBE[key as keyof typeof MAYBE];
    if (kind ? got[key] !== null && typeof got[key] !== kind : !alike(got[key], fresh[key])) return false;
  }
  return true;
}

export interface Left {
  /** The yard as it was, held still. */
  state: GameState;
  /** The levers it opened with. Any bought since count from the next yard. */
  openedWith: string[];
}

/** The yard the shift is at as it was left, or null if there is none to go back to. */
export function readYard(text: string | null, shift: Shift): Left | null {
  if (!text || shift.stage !== 'yard') return null;
  try {
    const got: unknown = JSON.parse(text);
    if (!isLoose(got) || got.v !== VERSION || !isLoose(got.state) || !Array.isArray(got.levers)) return null;
    const levers = trueLevers(got.levers.filter((k): k is string => typeof k === 'string' && shift.levers.includes(k)), Infinity);
    const fresh = openLeg({ ...shift, levers });
    const was = got.state;
    if (!whole(was, fresh) || was.seed !== fresh.seed || was.yard !== fresh.yard) return null;
    // A mark is only for the drawing. One from before marks said what they hit can't be drawn.
    const marks = (was.marks as unknown[]).filter((m) => isLoose(m) && Array.isArray(m.hits));
    const state = { ...fresh, ...was, marks, rules: fresh.rules, leg: fresh.leg, paused: true, selected: null, placing: null, reading: null, inspecting: null } as GameState;
    if (!sound(state)) return null;
    // Try it for a moment: one that would stop the game is no use.
    const trial = structuredClone({ ...state, rules: null });
    const running = { ...trial, rules: fresh.rules, paused: false } as unknown as GameState;
    for (let i = 0; i < 20 && running.phase !== 'over'; i += 1) step(running, 0.05);
    // A yard left in its last moment ends in that time, as it would have.
    const ended = running.phase === 'over' && Number.isFinite(running.brass) && Number.isFinite(running.condition);
    return ended || sound(running) ? { state, openedWith: levers } : null;
  } catch {
    return null;
  }
}

function sound(state: GameState): boolean {
  const { waves } = state.leg!;
  const cells = new Set(fieldOf(state.yard).plots().map(({ col, row }) => `${col},${row}`));
  const stands = state.machines.map(({ cell }) => `${cell.col},${cell.row}`);
  return (state.phase === 'wave' || state.phase === 'rest')
    && Number.isInteger(state.wave) && state.wave >= 1 && state.wave <= waves
    && Number.isFinite(state.brass) && state.brass >= 0
    && state.condition > 0 && state.condition <= state.rules.sheds
    && state.elapsed >= 0
    && (state.phase === 'wave') === state.trains.length > 0
    && state.trains.every((t) => t.n >= 1 && t.n <= waves && Array.isArray(t.spawns) && t.spawns.every((s) => s.key in WAGONS))
    && state.machines.every((m) => m.key in MACHINES && m.level >= 1 && m.level <= MAX_LEVEL)
    && new Set(stands).size === stands.length && stands.every((s) => cells.has(s))
    && state.wagons.every((w) => w.key in WAGONS && Number.isFinite(w.hp) && Number.isFinite(w.dist) && Array.isArray(w.heldBy));
}
