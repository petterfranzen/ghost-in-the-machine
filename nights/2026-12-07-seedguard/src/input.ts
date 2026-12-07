// One thumb: work out which cell was touched and act on it.

import { TOWERS } from './config.ts';
import { canPlant } from './field.ts';
import { podValue } from './pods.ts';
import { plant, towerAt } from './state.ts';
import type { GameState } from './state.ts';
import type { Cell, Vec } from './types.ts';

/** Where the field is drawn inside the canvas, in CSS pixels. */
export interface View {
  scale: number;
  offX: number;
  offY: number;
}

export const toLogical = (view: View, x: number, y: number): Vec => ({
  x: (x - view.offX) / view.scale,
  y: (y - view.offY) / view.scale,
});

/** The grid cell under a point, or null when it is off the field. */
export function cellAt(view: View, x: number, y: number): Cell | null {
  const p = toLogical(view, x, y);
  const col = Math.floor(p.x / 60);
  const row = Math.floor(p.y / 60);
  if (col < 0 || row < 0 || col > 6 || row > 10) return null;
  return { col, row };
}

function selectPlot(state: GameState, cell: Cell): void {
  const tower = towerAt(state, cell);
  if (!tower) {
    state.selected = cell;
    state.inspecting = null;
    state.hint = state.placing ? 'Tap the glowing plot to plant there.' : 'Tap a defender below to plant it here.';
    return;
  }
  state.selected = cell;
  state.inspecting = state.inspecting === tower.id ? null : tower.id;
  state.hint = `${TOWERS[tower.key].name}, level ${tower.level}. Grow it or dig it up.`;
}

function collectPod(state: GameState, index: number): void {
  const gain = podValue(state.wave);
  state.nectar += gain;
  state.pods.splice(index, 1);
  state.hint = `Seeds gathered: +${gain} nectar.`;
  state.events.push('pod');
}

/** A tap on the field: gather a pod, or pick a plot or a defender. */
export function tapField(state: GameState, view: View, x: number, y: number): void {
  if (state.phase === 'lost') return;
  const cell = cellAt(view, x, y);
  if (!cell) return;
  const pod = state.pods.findIndex((p) => p.cell.col === cell.col && p.cell.row === cell.row);
  if (pod >= 0) return collectPod(state, pod);
  if (state.placing && canPlant(cell.col, cell.row) && !towerAt(state, cell)) {
    if (plant(state, cell, state.placing)) state.selected = null;
    return;
  }
  selectPlot(state, cell);
}

/** Choose a defender to plant on the selected plot. */
export function choose(state: GameState, key: keyof typeof TOWERS): void {
  const spec = TOWERS[key];
  if (state.phase === 'lost') return;
  if (!state.selected) {
    state.placing = state.placing === key ? null : key;
    state.hint = state.placing ? `${spec.name} ready — tap a plot to plant it.` : 'Pick a plot, then a defender.';
    return;
  }
  if (!plant(state, state.selected, key)) {
    state.hint = state.nectar < spec.cost ? 'Not enough nectar for that one.' : 'That plot is already taken.';
    return;
  }
  state.selected = null;
  state.placing = null;
}

/** A long press shows every defender's reach. */
export function toggleRanges(state: GameState): void {
  state.showRanges = !state.showRanges;
  state.hint = state.showRanges ? 'Showing every defender’s reach. Press again to hide.' : 'Reach hidden.';
}
