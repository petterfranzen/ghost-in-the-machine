import type { Axis, Boat, Level, Parsed, Slide } from "./types.js";

interface Point {
  readonly x: number;
  readonly y: number;
}

interface Group {
  readonly letter: string;
  readonly cells: Point[];
}

interface Collected {
  readonly w: number;
  readonly h: number;
  readonly jetties: Set<number>;
  readonly groups: Group[];
}

const HORIZONTAL: readonly Point[] = [{ x: 1, y: 0 }, { x: -1, y: 0 }];
const VERTICAL: readonly Point[] = [{ x: 0, y: 1 }, { x: 0, y: -1 }];
const BOTH: readonly Point[] = [...HORIZONTAL, ...VERTICAL];

/** Compile a text level into boats and jetties; throws on a malformed grid. */
export function parse(level: Level): Parsed {
  const collected = collect(level);
  const boats = collected.groups.map((group, id) => toBoat(level.name, group, id));
  const lantern = boats.find((b) => b.lantern);
  if (lantern === undefined) throw new Error(`${level.name}: no lantern-boat`);
  return { w: collected.w, h: collected.h, boats, jetties: collected.jetties, exit: level.exit, lanternId: lantern.id };
}

function collect(level: Level): Collected {
  const grid = level.grid;
  const w = grid[0]?.length ?? 0;
  if (w < 3 || grid.length < 3) throw new Error(`${level.name}: grid too small`);
  const jetties = new Set<number>();
  const byLetter = new Map<string, Point[]>();
  grid.forEach((row, y) => scan(row, y, w, level.name, jetties, byLetter));
  const groups = [...byLetter.entries()].map(([letter, cells]) => ({ letter, cells }));
  return { w, h: grid.length, jetties, groups };
}

function scan(row: string, y: number, w: number, name: string, jetties: Set<number>, byLetter: Map<string, Point[]>): void {
  if (row.length !== w) throw new Error(`${name}: row ${y} is not ${w} wide`);
  [...row].forEach((ch, x) => {
    if (ch === ".") return;
    if (ch === "#") { jetties.add(y * w + x); return; }
    const list = byLetter.get(ch) ?? [];
    list.push({ x, y });
    byLetter.set(ch, list);
  });
}

function toBoat(name: string, group: Group, id: number): Boat {
  const xs = group.cells.map((c) => c.x);
  const ys = group.cells.map((c) => c.y);
  const oneRow = ys.every((v) => v === ys[0]);
  const oneCol = xs.every((v) => v === xs[0]);
  if (!oneRow && !oneCol) throw new Error(`${name}: boat ${group.letter} is not a straight line`);
  const len = group.cells.length;
  const axis: Axis = oneRow ? "h" : "v";
  const span = axis === "h" ? Math.max(...xs) - Math.min(...xs) + 1 : Math.max(...ys) - Math.min(...ys) + 1;
  if (span !== len) throw new Error(`${name}: boat ${group.letter} has a gap`);
  return { id, len, axis, x: Math.min(...xs), y: Math.min(...ys), lantern: group.letter === "L", moored: group.letter === group.letter.toLowerCase() };
}

/** Every cell a boat covers, as `y * w + x` keys. */
export function cellsOf(w: number, boat: Boat): number[] {
  return Array.from({ length: boat.len }, (_, i) => (boat.axis === "h" ? boat.y * w + boat.x + i : (boat.y + i) * w + boat.x));
}

function blockedCells(parsed: Parsed, boats: readonly Boat[], exceptId: number): Set<number> {
  const blocked = new Set<number>(parsed.jetties);
  boats.forEach((b) => {
    if (b.id !== exceptId) cellsOf(parsed.w, b).forEach((k) => blocked.add(k));
  });
  return blocked;
}

function canStep(parsed: Parsed, boat: Boat, cx: number, cy: number, dir: Point, blocked: Set<number>): boolean {
  const hx = dir.x === 0 ? cx : (dir.x > 0 ? cx + boat.len : cx - 1);
  const hy = dir.y === 0 ? cy : (dir.y > 0 ? cy + boat.len : cy - 1);
  if (hx < 0 || hy < 0 || hx >= parsed.w || hy >= parsed.h) return false;
  return !blocked.has(hy * parsed.w + hx);
}

/** Every legal slide for a boat: push it along its lane until something stops it. */
export function slidesFrom(parsed: Parsed, boats: readonly Boat[], id: number): Slide[] {
  const boat = boats[id];
  if (boat.moored) return [];
  const blocked = blockedCells(parsed, boats, id);
  const dirs = dirsFor(boat);
  return dirs.flatMap((dir) => walk(parsed, boat, dir, blocked));
}

function dirsFor(boat: Boat): readonly Point[] {
  if (boat.len === 1) return BOTH;
  return boat.axis === "h" ? HORIZONTAL : VERTICAL;
}

function walk(parsed: Parsed, boat: Boat, dir: Point, blocked: Set<number>): Slide[] {
  const slides: Slide[] = [];
  let cx = boat.x;
  let cy = boat.y;
  for (let dist = 1; dist <= Math.max(parsed.w, parsed.h); dist += 1) {
    if (!canStep(parsed, boat, cx, cy, dir, blocked)) break;
    cx += dir.x;
    cy += dir.y;
    slides.push({ x: cx, y: cy, dist });
  }
  return slides;
}

/** Slide a boat to a new top-left, leaving everything else alone. */
export function withMove(boats: readonly Boat[], id: number, x: number, y: number): Boat[] {
  return boats.map((b) => (b.id === id ? { ...b, x, y } : b));
}

/** True when the lantern-boat's bow sits in the mouth on the right edge. */
export function isSolved(parsed: Parsed, boats: readonly Boat[]): boolean {
  const boat = boats[parsed.lanternId];
  return boat.y === parsed.exit && boat.x + boat.len === parsed.w;
}

/** A hashable signature of a whole board, for the solver. */
export function stateKey(boats: readonly Boat[]): string {
  return boats.map((b) => `${b.x},${b.y}`).join("|");
}

