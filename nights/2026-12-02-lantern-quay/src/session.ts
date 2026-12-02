import { cellsOf, isSolved, parse, slidesFrom, withMove } from "./board.js";
import { LEVELS } from "./levels.js";
import type { Axis, Boat, Level, Parsed, Slide } from "./types.js";
import type { Cell } from "./view.js";

const STORE_KEY = "lantern-quay-furthest";

function readFurthest(): number {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    const value = raw === null ? 0 : Number.parseInt(raw, 10);
    return Number.isFinite(value) ? Math.min(Math.max(value, 0), LEVELS.length - 1) : 0;
  } catch {
    return 0;
  }
}

function writeFurthest(index: number): void {
  try {
    window.localStorage.setItem(STORE_KEY, String(index));
  } catch {
    /* private mode: fine to forget */
  }
}

/** A one-cell skiff slides either way; for it, the drag picks the longer axis. */
function dragAxis(boat: Boat, cell: Cell): Axis {
  if (boat.len > 1) return boat.axis;
  const dx = Math.abs(cell.x - boat.x);
  const dy = Math.abs(cell.y - boat.y);
  return dx >= dy ? "h" : "v";
}

/** Holds the current quay, its boats, the undo history and the move tally. */
export class Session {
  private readonly parsed: readonly Parsed[];
  private index: number;
  private boats: Boat[];
  private history: Boat[][];
  private moveCount: number;
  private furthest: number;

  constructor() {
    this.parsed = LEVELS.map((level) => parse(level));
    this.furthest = readFurthest();
    this.index = this.furthest;
    this.boats = [...this.parsed[this.index].boats];
    this.history = [];
    this.moveCount = 0;
  }

  count(): number { return LEVELS.length; }
  levelIndex(): number { return this.index; }
  level(): Level { return LEVELS[this.index]; }
  current(): Parsed { return this.parsed[this.index]; }
  state(): readonly Boat[] { return this.boats; }
  moves(): number { return this.moveCount; }
  solved(): boolean { return isSolved(this.current(), this.boats); }
  last(): boolean { return this.index === LEVELS.length - 1; }

  /** Cell keys a long-press reveals: the lane the boat can slide along. */
  lane(id: number): ReadonlySet<number> {
    const keys = new Set<number>();
    for (const slide of slidesFrom(this.current(), this.boats, id)) {
      cellsOf(this.current().w, { ...this.boats[id], x: slide.x, y: slide.y }).forEach((k) => keys.add(k));
    }
    return keys;
  }

  /** The legal resting place nearest a drag point, or `null` when the boat cannot move. */
  preview(id: number, cell: Cell): Slide | null {
    const boat = this.boats[id];
    const axis = dragAxis(boat, cell);
    const want = axis === "h" ? cell.x - boat.x : cell.y - boat.y;
    if (want === 0) return null;
    const slides = this.alongs(id, want, axis);
    if (slides.length === 0) return null;
    const reach = slides[slides.length - 1].dist;
    const want2 = Math.min(Math.abs(want), reach);
    return slides.find((s) => s.dist === want2) ?? null;
  }

  commit(id: number, x: number, y: number): boolean {
    const boat = this.boats[id];
    if (boat.x === x && boat.y === y) return false;
    const legal = slidesFrom(this.current(), this.boats, id).some((s) => s.x === x && s.y === y);
    if (!legal) return false;
    this.apply(id, x, y);
    return true;
  }

  /** A tap nudges the boat one cell toward where the finger landed. */
  nudge(id: number, cell: Cell): boolean {
    const boat = this.boats[id];
    if (boat.len === 1) return this.nudgeSkiff(id, cell);
    const along = boat.axis === "h"
      ? Math.sign(cell.x + 0.5 - (boat.x + boat.len / 2))
      : Math.sign(cell.y + 0.5 - (boat.y + boat.len / 2));
    return boat.axis === "h" ? this.step(id, along, 0) : this.step(id, 0, along);
  }

  /** Move the boat one cell, used by the arrow keys. */
  push(id: number, dx: number, dy: number): boolean {
    return this.step(id, dx, dy);
  }

  undo(): boolean {
    const previous = this.history.pop();
    if (previous === undefined) return false;
    this.boats = previous;
    this.moveCount = Math.max(0, this.moveCount - 1);
    return true;
  }

  restart(): void {
    this.boats = [...this.current().boats];
    this.history = [];
    this.moveCount = 0;
  }

  next(): boolean {
    if (!this.solved() || this.last()) return false;
    this.index += 1;
    this.furthest = Math.max(this.furthest, this.index);
    writeFurthest(this.furthest);
    this.restart();
    return true;
  }

  private alongs(id: number, want: number, axis: Axis): Slide[] {
    const boat = this.boats[id];
    const sign = Math.sign(want);
    return slidesFrom(this.current(), this.boats, id).filter((s) => {
      const delta = axis === "h" ? s.x - boat.x : s.y - boat.y;
      return Math.sign(delta) === sign;
    });
  }

  private nudgeSkiff(id: number, cell: Cell): boolean {
    const boat = this.boats[id];
    const dx = cell.x - boat.x;
    const dy = cell.y - boat.y;
    if (Math.abs(dx) >= Math.abs(dy)) return this.step(id, Math.sign(dx), 0);
    return this.step(id, 0, Math.sign(dy));
  }

  private step(id: number, dx: number, dy: number): boolean {
    if (dx === 0 && dy === 0) return false;
    const boat = this.boats[id];
    const one = slidesFrom(this.current(), this.boats, id).find((s) => s.dist === 1 && s.x === boat.x + dx && s.y === boat.y + dy);
    if (one === undefined) return false;
    this.apply(id, one.x, one.y);
    return true;
  }

  private apply(id: number, x: number, y: number): void {
    this.history.push(this.boats);
    this.boats = withMove(this.boats, id, x, y);
    this.moveCount += 1;
  }
}
