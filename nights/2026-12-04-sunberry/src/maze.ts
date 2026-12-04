import type { Point } from './types.js';
import { shuffle, type Rng } from './rng.js';

export const WALL = 0;
export const FLOOR = 1;

const STEP: Point[] = [
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
];

export interface Maze {
  w: number;
  h: number;
  tiles: Uint8Array;
}

export const index = (w: number, x: number, y: number): number => y * w + x;

export function neighbours(w: number, h: number, x: number, y: number): Point[] {
  const out: Point[] = [];
  for (const s of STEP) {
    const nx = x + s.x;
    const ny = y + s.y;
    if (nx >= 0 && ny >= 0 && nx < w && ny < h) out.push({ x: nx, y: ny });
  }
  return out;
}

// Randomized depth-first carve: a perfect maze, so every floor cell is reachable.
export function carveMaze(rng: Rng, cols: number, rows: number): Maze {
  const w = cols * 2 + 1;
  const h = rows * 2 + 1;
  const tiles = new Uint8Array(w * h);
  const stack: Point[] = [{ x: 1, y: 1 }];
  tiles[index(w, 1, 1)] = FLOOR;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const open = shuffle(rng, STEP.slice()).filter((s) =>
      tiles[index(w, cur.x + s.x * 2, cur.y + s.y * 2)] === WALL,
    );
    if (!open.length) {
      stack.pop();
      continue;
    }
    const s = open[0];
    tiles[index(w, cur.x + s.x, cur.y + s.y)] = FLOOR;
    tiles[index(w, cur.x + s.x * 2, cur.y + s.y * 2)] = FLOOR;
    stack.push({ x: cur.x + s.x * 2, y: cur.y + s.y * 2 });
  }
  return { w, h, tiles };
}

const isPost = (x: number, y: number): boolean => (x + y) % 2 === 0;

// Knock out some interior walls to add loops, so the maze is not one long corridor.
export function braid(rng: Rng, maze: Maze, share: number): Maze {
  const { w, h, tiles } = maze;
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      if (tiles[index(w, x, y)] !== WALL || isPost(x, y)) continue;
      const open = neighbours(w, h, x, y).filter((p) => tiles[index(w, p.x, p.y)] === FLOOR);
      if (open.length === 2 && rng() < share) tiles[index(w, x, y)] = FLOOR;
    }
  }
  return maze;
}

export function floorCells(maze: Maze): Point[] {
  const out: Point[] = [];
  for (let y = 0; y < maze.h; y += 1) {
    for (let x = 0; x < maze.w; x += 1) {
      if (maze.tiles[index(maze.w, x, y)] === FLOOR) out.push({ x, y });
    }
  }
  return out;
}

// Breadth-first distance from one tile to every floor tile (-1 = unreachable).
export function distances(maze: Maze, from: Point): Int32Array {
  const { w, h, tiles } = maze;
  const d = new Int32Array(tiles.length).fill(-1);
  const start = index(w, from.x, from.y);
  d[start] = 0;
  const queue: number[] = [start];
  for (let head = 0; head < queue.length; head += 1) {
    const idx = queue[head];
    const x = idx % w;
    const y = (idx - x) / w;
    for (const n of neighbours(w, h, x, y)) {
      const ni = index(w, n.x, n.y);
      if (tiles[ni] === FLOOR && d[ni] === -1) {
        d[ni] = d[idx] + 1;
        queue.push(ni);
      }
    }
  }
  return d;
}
