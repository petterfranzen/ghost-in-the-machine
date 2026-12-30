// Taps on the yard and on the palette: what a tap means in the world.

import { MACHINES } from './config.ts';
import { TILE, fieldOf } from './field.ts';
import { build, costOf, machineAt, noRoom, wordsOf } from './state.ts';
import type { GameState } from './state.ts';
import { BLEED } from './view.ts';
import type { Cell, MachineKey, MachineSpec, Vec } from './types.ts';

/** How the yard is drawn into the canvas: rule pixels to CSS pixels. */
export interface View {
  ox: number;
  oy: number;
  scale: number;
  /** The board is turned on its side; the transpose lives in `toLogical`. */
  wide: boolean;
}

/**
 * CSS pixels to rule coordinates. Undo the offset and scale, step back over the
 * bleed, then swap the axes when the board is turned — so `cellAt` and the tap
 * handler keep working in portrait rule space whatever the board looks like.
 */
export function toLogical(view: View, x: number, y: number): Vec {
  const lx = (x - view.ox) / view.scale - BLEED;
  const ly = (y - view.oy) / view.scale - BLEED;
  return view.wide ? { x: ly, y: lx } : { x: lx, y: ly };
}

/** The square under a point on the page, rails and all. */
export function cellAt(view: View, x: number, y: number): Cell {
  const p = toLogical(view, x, y);
  return { col: Math.floor(p.x / TILE), row: Math.floor(p.y / TILE) };
}

const putAway = (key: MachineKey): string => `${MACHINES[key].name} put away. Nothing in hand.`;

/** How to place by hand. The narrow wording keeps a machine's brief on two lines
 *  on the smallest phones, where the full sentence would run to three. */
const HOW_TAP = 'Tap a square to place one; tap the card to cancel.';
const HOW_TAP_NARROW = 'Tap a square to place it; the card cancels.';
const HOW_CLICK = 'Click a square to place one. Shift keeps it, Esc cancels.';
/** The smallest phones. styles.css wraps the hint there, and it turns on the
 *  shorter wording above. */
const NARROW = '(max-width: 340px)';

/** What the board says with a card in hand: how to place it, then its brief.
 *  The smallest phones drop the cost note - the card already carries it - so the
 *  brief still shows in full under the shorter wording. */
function placeHint(state: GameState, spec: MachineSpec, touch: boolean, cost: number): string {
  const narrow = touch && typeof window !== 'undefined' && window.matchMedia(NARROW).matches;
  const how = !touch ? HOW_CLICK : narrow ? HOW_TAP_NARROW : HOW_TAP;
  const purse = narrow || state.brass >= cost ? '' : `${spec.name} costs ${cost}, you have ${state.brass}. `;
  return `${purse}${how} ${spec.brief}`;
}

export function setRanges(state: GameState, on: boolean): void {
  state.showRanges = on;
}

/** Put away whatever is picked, and do not leave the hint talking about it. */
export function letGo(state: GameState): void {
  const card = shown(state);
  if (card) state.hint = putAway(card);
  else if (state.selected) state.hint = 'Tap a square to build on, or a machine to look at it.';
  state.inspecting = null;
  state.selected = null;
  state.placing = null;
  state.reading = null;
}

/** The next square to build on from `from`, going one way across the screen. */
export function nextCell(state: GameState, from: Cell | null, dx: number, dy: number, wide: boolean): Cell | null {
  const field = fieldOf(state.yard);
  if (!from) return field.plots()[0];
  const [col, row] = wide ? [dy, dx] : [dx, dy];
  for (let i = 1; i < 11; i += 1) {
    const to = { col: from.col + col * i, row: from.row + row * i };
    if (field.canPlant(to.col, to.row)) return to;
  }
  return from;
}

/** A tap on the yard: look at a machine, or pick a square to build on. */
export function tapCell(state: GameState, cell: Cell, wide: boolean, keep = false): void {
  if (state.phase === 'over') return;
  const machine = machineAt(state, cell);
  if (machine) {
    const again = state.inspecting === machine.id;
    letGo(state);
    if (again) return;
    state.inspecting = machine.id;
    state.hint = `${wordsOf(machine).name}, level ${machine.level}. ${wordsOf(machine).brief}`;
    return;
  }
  state.inspecting = null;
  if (fieldOf(state.yard).canPlant(cell.col, cell.row)) return pickCell(state, cell, wide, keep);
  state.selected = null;
  state.reading = null;
  state.hint = 'You can build on the squares beside the rails.';
}

/** The card the page shows as picked up, in hand or only being read. */
export const shown = (state: GameState): MachineKey | null => state.placing ?? state.reading;

/** What a card says before it is bought. */
const readHint = (state: GameState, key: MachineKey, cost: number, how = 'Tap again to build.'): string =>
  `${MACHINES[key].brief} ${state.brass < cost ? `It costs ${cost}, you have ${state.brass}.` : how}`;

/** A card that is being read keeps its place, so what it says of the price must keep up with the brass. */
export function reread(state: GameState): void {
  const key = state.reading;
  if (!key || !/ It costs \d+, you have \d+\.$/.test(state.hint)) return;
  state.hint = readHint(state, key, costOf(state, key));
}

const sameCell = (a: Cell | null, b: Cell): boolean => a?.col === b.col && a.row === b.row;

/** A card in hand builds once, unless `keep` (Shift) asks to hold on to it. One that is
 *  only being read moves to the square instead, to be compared there. */
function pickCell(state: GameState, cell: Cell, wide: boolean, keep: boolean): void {
  const full = noRoom(state);
  const key = shown(state);
  if (key && full) {
    state.placing = null;
    state.reading = null;
    state.hint = full;
    return;
  }
  if (state.reading && !sameCell(state.selected, cell)) {
    state.selected = cell;
    state.hint = readHint(state, state.reading, costOf(state, state.reading), 'Tap this square again to build here.');
    return;
  }
  if (key) {
    if (!build(state, cell, key)) {
      state.hint = `${MACHINES[key].name} costs ${costOf(state, key)} brass now. You have ${state.brass}.`;
      return;
    }
    // Built: with Shift the card stays in hand, for any square from here on.
    state.selected = null;
    state.reading = null;
    state.placing = keep ? key : null;
    if (keep) state.hint = `${MACHINES[key].name} in place, and still in hand. Click to build another, Esc or right-click to stop.`;
    return;
  }
  state.selected = cell;
  state.hint = full ?? (wide ? 'Now choose a machine on the right.' : 'Now choose a machine below.');
}

/** A tap on a machine card: build on the picked square, or arm the card. Where the
 *  cards have no room to say what a machine does (`terse`), the first tap says it and
 *  the second one buys. */
export function choose(state: GameState, key: MachineKey, touch = false, terse = false): void {
  if (state.phase === 'over') return;
  const spec = MACHINES[key];
  const spot = state.selected;
  const cost = costOf(state, key);
  // Once a card is being read, every other card is read too, whatever room it has.
  if (spot && (terse || state.reading)) {
    const full = noRoom(state);
    if (full || state.reading !== key || state.brass < cost) {
      state.reading = full ? null : key;
      state.hint = full ?? readHint(state, key, cost);
      return;
    }
  }
  if (spot && build(state, spot, key)) {
    state.selected = null;
    state.reading = null;
    return;
  }
  state.placing = state.placing === key ? null : key;
  state.inspecting = null;
  if (!state.placing) {
    state.hint = putAway(key);
    return;
  }
  const full = noRoom(state);
  if (full) {
    state.placing = null;
    state.hint = full;
    return;
  }
  // In hand from here on, for any square, also when the picked one could not be paid for.
  state.selected = null;
  // How to use it comes first, and the whole brief must still show.
  state.hint = placeHint(state, spec, touch, cost);
}
