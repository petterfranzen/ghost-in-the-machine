import type { Parsed } from "./types.js";

/** Where the grid sits on the canvas, in whole pixels, for crisp drawing. */
export interface View {
  readonly cell: number;
  readonly ox: number;
  readonly oy: number;
  readonly w: number;
  readonly h: number;
}

export interface Cell {
  readonly x: number;
  readonly y: number;
}

const PAD = 30;
const MIN_CELL = 12;
const MAX_CELL = 92;

/** Fit the grid inside the canvas, centred, leaving a little sea on every side. */
export function computeView(vw: number, vh: number, parsed: Parsed): View {
  const availW = Math.max(MIN_CELL * parsed.w, vw - PAD * 2);
  const availH = Math.max(MIN_CELL * parsed.h, vh - PAD * 2);
  const cell = Math.min(MAX_CELL, Math.max(MIN_CELL, Math.floor(Math.min(availW / parsed.w, availH / parsed.h))));
  const w = cell * parsed.w;
  const h = cell * parsed.h;
  return { cell, ox: Math.round((vw - w) / 2), oy: Math.round((vh - h) / 2), w, h };
}

/** The grid cell under a canvas point, or `null` when outside the grid. */
export function toCell(view: View, parsed: Parsed, px: number, py: number): Cell | null {
  const x = Math.floor((px - view.ox) / view.cell);
  const y = Math.floor((py - view.oy) / view.cell);
  if (x < 0 || y < 0 || x >= parsed.w || y >= parsed.h) return null;
  return { x, y };
}
