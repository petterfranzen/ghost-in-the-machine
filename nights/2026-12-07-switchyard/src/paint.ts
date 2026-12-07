// The yard's colours and two small drawing helpers. A grey, overcast shunting
// yard: ballast, steel rails, timber sleepers, painted machines, brass fittings.

import type { Vec } from './types.ts';

export const YARD = '#bdb7a8';
export const YARD_DARK = '#a8a293';
export const BALLAST = '#8f887a';
export const BALLAST_EDGE = '#767061';
export const RAIL = '#6b747f';
export const RAIL_LIGHT = '#8b959f';
export const SLEEPER = '#6f6250';
export const INK = '#2e3336';
export const BRASS = '#d9a03a';
export const RUST = '#a75632';
export const PAPER = '#f4f1e8';

export const centre = (col: number, row: number, tile: number): Vec => ({
  x: (col + 0.5) * tile,
  y: (row + 0.5) * tile,
});

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** A stable 0..1 wobble per (a, b) pair, for scattering ballast and rivets. */
export const hash = (a: number, b: number): number => (((Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1) + 1) % 1;
