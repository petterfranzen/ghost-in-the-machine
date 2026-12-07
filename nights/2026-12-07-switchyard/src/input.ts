// Taps on the yard and on the palette: what a tap means in the world.

import { MACHINES } from './config.ts';
import { canPlant, TILE } from './field.ts';
import { build, machineAt } from './state.ts';
import type { GameState } from './state.ts';
import type { Cell, MachineKey, Vec } from './types.ts';

/** How the yard is drawn into the canvas: logical yard pixels to CSS pixels. */
export interface View {
  ox: number;
  oy: number;
  scale: number;
}

export const toLogical = (view: View, x: number, y: number): Vec => ({
  x: (x - view.ox) / view.scale,
  y: (y - view.oy) / view.scale,
});

export function cellAt(view: View, x: number, y: number): Cell | null {
  const p = toLogical(view, x, y);
  const col = Math.floor(p.x / TILE);
  const row = Math.floor(p.y / TILE);
  if (!canPlant(col, row)) return null;
  return { col, row };
}

export function setRanges(state: GameState, on: boolean): void {
  state.showRanges = on;
}

/** A tap on the yard: inspect a machine, or pick a square to build on. */
export function tapField(state: GameState, view: View, x: number, y: number): void {
  const p = toLogical(view, x, y);
  const col = Math.floor(p.x / TILE);
  const row = Math.floor(p.y / TILE);
  const machine = machineAt(state, { col, row });
  if (machine) {
    state.inspecting = machine.id;
    state.selected = null;
    state.placing = null;
    state.hint = `${MACHINES[machine.key].name}, mk ${machine.level}. ${MACHINES[machine.key].brief}`;
    return;
  }
  if (canPlant(col, row)) return pickCell(state, { col, row });
  state.hint = 'That is the running line — build on the ballast beside it.';
}

function pickCell(state: GameState, cell: Cell): void {
  if (state.placing) {
    build(state, cell, state.placing);
    return;
  }
  state.selected = cell;
  state.inspecting = null;
  state.hint = 'Ballast picked. Choose a machine below, or tap another square.';
}

/** A tap on a machine card: build on the picked square, or arm the card. */
export function choose(state: GameState, key: MachineKey): void {
  const spec = MACHINES[key];
  const spot = state.selected;
  if (spot && state.brass >= spec.cost && build(state, spot, key)) {
    state.placing = key;
    return;
  }
  state.placing = state.placing === key ? null : key;
  state.inspecting = null;
  const purse = state.brass < spec.cost ? ` You have ${state.brass} brass, so it will have to wait.` : '';
  state.hint = `${spec.name} \u2014 ${spec.brief}${purse}`;
}
