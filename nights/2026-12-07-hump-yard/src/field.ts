// The yard: turn the rails' corner cells into a runnable route, a set of rail
// cells and the ballast squares you may build on, plus a lookup from a distance
// along the route to a point in pixels.

import { GRID, PATH_POINTS, SHEDS, cellCentre } from './config.ts';
import type { Cell, Vec } from './types.ts';

export const TILE = GRID.tile;
export const W = GRID.cols * TILE;
export const H = GRID.rows * TILE;

const key = (col: number, row: number): string => `${col},${row}`;

/** Cells walked between two axis-aligned corner cells, `to` included. */
function walkCells(from: Cell, to: Cell): Cell[] {
  const out: Cell[] = [];
  let col = from.col;
  let row = from.row;
  while (col !== to.col || row !== to.row) {
    col += Math.sign(to.col - col);
    row += Math.sign(to.row - row);
    out.push({ col, row });
  }
  return out;
}

const pathSet = new Set<string>();
const route: Vec[] = PATH_POINTS.map((c) => cellCentre(c.col, c.row));
for (let i = 1; i < PATH_POINTS.length; i += 1) {
  for (const c of walkCells(PATH_POINTS[i - 1], PATH_POINTS[i])) pathSet.add(key(c.col, c.row));
}

export const isPath = (col: number, row: number): boolean => pathSet.has(key(col, row));

export const shedsCentre: Vec = cellCentre(SHEDS.col, SHEDS.row);

/** Every cell that is not rail — the ballast you may build on. */
export function plots(): Cell[] {
  const out: Cell[] = [];
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      if (!isPath(col, row)) out.push({ col, row });
    }
  }
  return out;
}

export const canPlant = (col: number, row: number): boolean =>
  col >= 0 && row >= 0 && col < GRID.cols && row < GRID.rows && !isPath(col, row);

const segmentLengths: number[] = route.slice(1).map((p, i) => Math.hypot(p.x - route[i].x, p.y - route[i].y));
export const PATH_TILES = segmentLengths.reduce((a, b) => a + b, 0) / TILE;

/** The point `dist` tiles along the route, clamped to its ends. */
export function pointAt(dist: number): Vec {
  if (dist <= 0) return { ...route[0] };
  let left = dist * TILE;
  for (let i = 1; i < route.length; i += 1) {
    const seg = segmentLengths[i - 1];
    if (left <= seg) {
      const t = left / seg;
      return { x: route[i - 1].x + (route[i].x - route[i - 1].x) * t, y: route[i - 1].y + (route[i].y - route[i - 1].y) * t };
    }
    left -= seg;
  }
  return { ...route[route.length - 1] };
}

export const routePoints = (): Vec[] => route;

/** The path cells in the order an enemy walks them, so a plot can be scored by
 *  how early a defender there would open fire. */
export const PATH_ORDER: Cell[] = PATH_POINTS.slice(1).flatMap((p, i) => walkCells(PATH_POINTS[i], p));

/** How far along the route the nearest path cell to a plot sits (0 = earliest). */
export function pathProgress(col: number, row: number): number {
  let best = Infinity;
  let index = 0;
  PATH_ORDER.forEach((c, i) => {
    const d = Math.abs(c.col - col) + Math.abs(c.row - row);
    if (d < best) {
      best = d;
      index = i;
    }
  });
  return index;
}
