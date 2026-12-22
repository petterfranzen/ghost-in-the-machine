// A yard made ready to play: the routes measured, the rail cells marked, the
// squares you may build on, and a lookup from a distance along the rails to a
// point in pixels. Built once for each yard and kept.

import { GRID, cellCentre } from './config.ts';
import { YARDS } from './yards.ts';
import type { Cell, Place, Vec, Yard, YardKey } from './types.ts';

export const TILE = GRID.tile;
export const W = GRID.cols * TILE;
export const H = GRID.rows * TILE;
/** The rails are measured in steps this long where reach matters, in tiles. */
export const RAIL_STEP = 0.1;
/** The first bit of rail is off the board: nothing can be struck there. */
const IN_SIGHT = 0.4;

const name = (col: number, row: number): string => `${col},${row}`;

/** Cells walked between two axis-aligned corner cells, `to` included. */
function walkCells(from: Cell, to: Cell): Cell[] {
  const out: Cell[] = [];
  let { col, row } = from;
  while (col !== to.col || row !== to.row) {
    col += Math.sign(to.col - col);
    row += Math.sign(to.row - row);
    out.push({ col, row });
  }
  return out;
}

/** One way down the yard. All sums are on sharp corners; the drawing rounds them. */
export class Route {
  readonly points: Vec[];
  readonly cells: Cell[];
  /** In tiles. */
  readonly length: number;
  private readonly legs: number[];

  constructor(corners: Cell[]) {
    this.points = corners.map((c) => cellCentre(c.col, c.row));
    this.cells = [corners[0], ...corners.slice(1).flatMap((c, i) => walkCells(corners[i], c))];
    this.legs = this.points.slice(1).map((p, i) => Math.hypot(p.x - this.points[i].x, p.y - this.points[i].y));
    this.length = this.legs.reduce((a, b) => a + b, 0) / TILE;
  }

  /** The point `dist` tiles along. Before the start it runs on straight back, off
   *  the board, where wagons wait their turn; past the end it stays at the sheds. */
  pointAt(dist: number): Vec {
    let left = dist * TILE;
    for (let i = 0; i < this.legs.length; i += 1) {
      if (left <= this.legs[i] || i === this.legs.length - 1) {
        const [a, b] = [this.points[i], this.points[i + 1]];
        const t = Math.min(1, left / this.legs[i]);
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      }
      left -= this.legs[i];
    }
    return { ...this.points[0] };
  }
}

export class Field {
  readonly yard: Yard;
  readonly routes: Route[];
  readonly sheds: Vec;
  private readonly rails = new Set<string>();
  private readonly hill = new Set<string>();
  private readonly cover = new Map<string, Place[]>();
  private over: Place[] | undefined;
  private readonly common = new Map<string, { head: number; tail: number }>();

  constructor(yard: Yard) {
    this.yard = yard;
    this.routes = yard.routes.map((r) => new Route(r));
    this.sheds = cellCentre(yard.sheds.col, yard.sheds.row);
    for (const r of this.routes) for (const c of r.cells) this.rails.add(name(c.col, c.row));
    for (const [a, b] of yard.hills) {
      for (let row = a.row; row <= b.row; row += 1) for (let col = a.col; col <= b.col; col += 1) this.hill.add(name(col, row));
    }
  }

  isPath(col: number, row: number): boolean {
    return this.rails.has(name(col, row));
  }

  canPlant(col: number, row: number): boolean {
    return col >= 0 && row >= 0 && col < GRID.cols && row < GRID.rows && !this.isPath(col, row) && !this.hill.has(name(col, row));
  }

  /** Every square you may build on. */
  plots(): Cell[] {
    const out: Cell[] = [];
    for (let row = 0; row < GRID.rows; row += 1) {
      for (let col = 0; col < GRID.cols; col += 1) if (this.canPlant(col, row)) out.push({ col, row });
    }
    return out;
  }

  pointAt(at: Place): Vec {
    return this.routes[at.route].pointAt(at.dist);
  }

  /** Can a machine see this place? Not off the board, and not inside a hill. */
  inSight(at: Place): boolean {
    if (at.dist < IN_SIGHT) return false;
    if (this.hill.size === 0) return true;
    const p = this.pointAt(at);
    return !this.hill.has(name(Math.floor(p.x / TILE), Math.floor(p.y / TILE)));
  }

  /**
   * The same place measured along another route, or null where the two do not
   * share rails. Routes may share a way in and a way out, and cross between.
   * `slack` counts that much rail either side of the points as shared too, so that
   * wagons coming together there take turns.
   */
  onto(at: Place, route: number, slack = 0): number | null {
    if (at.route === route) return at.dist;
    const [a, b] = [this.routes[at.route], this.routes[route]];
    const { head, tail } = this.shared(at.route, route);
    if (head >= 0 && at.dist <= head + slack) return at.dist;
    const left = a.length - at.dist;
    return tail >= 0 && left <= tail + slack ? b.length - left : null;
  }

  /** How many tiles two routes have in common from the entry, and into the sheds. */
  private shared(r: number, q: number): { head: number; tail: number } {
    const key = `${r}|${q}`;
    const known = this.common.get(key);
    if (known) return known;
    const [a, b] = [this.routes[r].cells, this.routes[q].cells];
    let head = 0;
    while (head < a.length && head < b.length && same(a[head], b[head])) head += 1;
    let tail = 0;
    while (tail < a.length && tail < b.length && same(a[a.length - 1 - tail], b[b.length - 1 - tail])) tail += 1;
    const out = { head: head - 1, tail: tail - 1 };
    this.common.set(key, out);
    return out;
  }

  /** Where rails go in under a hill: on the edge between two squares. */
  mouths(): { at: Vec; along: Vec }[] {
    return this.routes.flatMap((r) => r.cells.slice(1).flatMap((c, i) => {
      const o = r.cells[i];
      if (this.hill.has(name(o.col, o.row)) === this.hill.has(name(c.col, c.row))) return [];
      const [p, q] = [cellCentre(o.col, o.row), cellCentre(c.col, c.row)];
      return [{ at: { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, along: { x: q.x - p.x, y: q.y - p.y } }];
    }));
  }

  /** Which sides the rails reach the sheds from, as steps of one square. */
  ends(): Vec[] {
    const steps = this.routes.map((r) => {
      const [o, c] = r.cells.slice(-2);
      return { x: o.col - c.col, y: o.row - c.row };
    });
    return steps.filter((s, i) => steps.findIndex((q) => q.x === s.x && q.y === s.y) === i);
  }

  /** Where the line runs over itself: the tiles along it of the later pass, which
   *  is the one on the bridge. */
  bridges(): Place[] {
    this.over ??= this.routes.flatMap((r, route) => r.cells.flatMap((c, dist) => {
      const first = r.cells.findIndex((o) => same(o, c));
      return first < dist ? [{ route, dist }] : [];
    }));
    return this.over;
  }

  /** Where the ways part, one place for each; none when they never ran together. */
  parting(): Place[] {
    if (this.routes.length < 2) return [];
    return this.routes.flatMap((_, route) => {
      const { head } = this.shared(route, route === 0 ? 1 : 0);
      return head >= 0 ? [{ route, dist: head }] : [];
    });
  }

  /** The rail a machine on `cell` covers, every tenth of a tile, entry first. This
   *  is what the rules use and what the drawing lights up. */
  covered(cell: Cell, range: number): Place[] {
    const key = `${cell.col},${cell.row}|${range}`;
    const known = this.cover.get(key);
    if (known) return known;
    const p = cellCentre(cell.col, cell.row);
    const out: Place[] = [];
    this.routes.forEach((r, route) => {
      for (let i = 0; i * RAIL_STEP <= r.length; i += 1) {
        const at = { route, dist: i * RAIL_STEP };
        const q = r.pointAt(at.dist);
        if (Math.hypot(q.x - p.x, q.y - p.y) <= range * TILE && this.inSight(at)) out.push(at);
      }
    });
    this.cover.set(key, out);
    return out;
  }

}

const same = (a: Cell, b: Cell): boolean => a.col === b.col && a.row === b.row;

const fields = new Map<YardKey, Field>();

export function fieldOf(key: YardKey): Field {
  let f = fields.get(key);
  if (!f) fields.set(key, (f = new Field(YARDS[key])));
  return f;
}
