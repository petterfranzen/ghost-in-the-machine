import { BLOSSOM_R, LEAF_R, WORLD } from './world.js';
import { mulberry32, between, shuffle, clampN, type Rng } from './rng.js';
import type { Blossom, Bough, Leaf, Segment, Vec } from './types.js';

const COLS = 5;
const ROWS = 7;

function branchPoints(rng: Rng, index: number): Vec[] {
  const left = index % 2 === 0;
  const edge = left ? 34 : WORLD.w - 34;
  const inward = left ? 1 : -1;
  const pts: Vec[] = [];
  for (let i = 0; i < 5; i += 1) {
    const wobble = i % 2 === 0 ? 0 : inward * 24;
    pts.push({
      x: edge + wobble + between(rng, -8, 8),
      y: 118 + i * 146 + between(rng, -6, 6),
    });
  }
  return pts;
}

function toSegments(id: number, pts: Vec[], thick: number): Segment[] {
  const out: Segment[] = [];
  for (let i = 0; i < pts.length - 1; i += 1) {
    out.push({ id: id + i, ax: pts[i].x, ay: pts[i].y, bx: pts[i + 1].x, by: pts[i + 1].y, thick });
  }
  return out;
}

function innerBranch(rng: Rng, anchor: Vec, id: number): Segment[] {
  const a: Vec = { x: anchor.x, y: anchor.y };
  const b: Vec = { x: anchor.x + (anchor.x < WORLD.w / 2 ? 1 : -1) * between(rng, 70, 120), y: anchor.y + between(rng, 40, 90) };
  const c: Vec = { x: b.x + (anchor.x < WORLD.w / 2 ? 1 : -1) * between(rng, 30, 70), y: b.y + between(rng, 40, 80) };
  return toSegments(id, [a, b, c], 8);
}

function nearSegment(cell: Vec, segments: Segment[], margin: number): boolean {
  for (const s of segments) {
    const ex = s.bx - s.ax;
    const ey = s.by - s.ay;
    const len2 = ex * ex + ey * ey || 1;
    let t = ((cell.x - s.ax) * ex + (cell.y - s.ay) * ey) / len2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const d = Math.hypot(cell.x - (s.ax + ex * t), cell.y - (s.ay + ey * t));
    if (d < margin + s.thick * 0.5) return true;
  }
  return false;
}

function buildCells(rng: Rng, segments: Segment[]): Vec[] {
  const cells: Vec[] = [];
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      const cell: Vec = {
        x: 44 + c * ((WORLD.w - 88) / (COLS - 1)) + between(rng, -12, 12),
        y: 196 + r * ((WORLD.h - 260) / (ROWS - 1)) + between(rng, -11, 11),
      };
      if (!nearSegment(cell, segments, 30)) cells.push(cell);
    }
  }
  return cells;
}

function dist(a: Vec, b: Vec): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

// Greedily take up to `count` cells that keep `minD` from everything already
// placed, so the pollen always has a lane between neighbouring blossoms.
function pickSpaced(cells: Vec[], count: number, minD: number, taken: Vec[]): Vec[] {
  const chosen: Vec[] = [];
  for (const cell of cells) {
    if (chosen.length >= count) break;
    if (taken.every((t) => dist(t, cell) >= minD)) {
      chosen.push(cell);
      taken.push(cell);
    }
  }
  return chosen;
}

function toBlossom(id: number, kind: Blossom['kind'], cell: Vec, rng: Rng): Blossom {
  // Golden blossoms carry a small invisible reach assist so every one is
  // hittable from the launcher (verified by tools/validate.mjs).
  const r = kind === 'golden' ? BLOSSOM_R + 6 : BLOSSOM_R;
  return {
    id, kind, x: cell.x, y: cell.y, r,
    hits: 0, open: false, awake: false, revealed: false,
    lit: 0, phase: between(rng, 0, Math.PI * 2),
  };
}

export function generateBough(seed: number, index: number): Bough {
  const rng = mulberry32(seed + index * 7919);
  const goldenCount = clampN(3 + Math.floor(index / 2), 3, 6);
  const petalCount = clampN(16 + index, 16, 26);
  const whiteCount = index % 3 === 2 ? 1 : 0;

  const trunk = branchPoints(rng, index);
  const segments = toSegments(1, trunk, 11).concat(innerBranch(rng, trunk[2], 40));
  const cells = shuffle(rng, buildCells(rng, segments));

  const blossoms: Blossom[] = [];
  const taken: Vec[] = [];
  const goldenCells = pickSpaced(cells, goldenCount, 52, taken);
  const petalCells = pickSpaced(cells, petalCount, 36, taken);
  const whiteCells = pickSpaced(cells, whiteCount, 36, taken);
  const leafCells = pickSpaced(cells, 6, 32, taken);

  let id = 1;
  for (const cell of goldenCells) blossoms.push(toBlossom(id++, 'golden', cell, rng));
  for (const cell of petalCells) blossoms.push(toBlossom(id++, 'petal', cell, rng));
  for (const cell of whiteCells) blossoms.push(toBlossom(id++, 'white', cell, rng));

  const leaves: Leaf[] = leafCells.map((c, i) => ({ id: 500 + i, x: c.x, y: c.y, r: LEAF_R, rot: between(rng, -0.6, 0.6) }));

  return { index, brown: between(rng, 0, 1000), blossoms, leaves, segments };
}

export function goldenTotal(bough: Bough): number {
  return bough.blossoms.filter((b) => b.kind === 'golden').length;
}

export function goldenAwake(bough: Bough): number {
  return bough.blossoms.filter((b) => b.kind === 'golden' && b.awake).length;
}
