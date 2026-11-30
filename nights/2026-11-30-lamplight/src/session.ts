import { isSolved, parseGrid } from "./garden.js";
import { LEVELS } from "./levels.js";
import type { Cell, Level } from "./types.js";

export class Session {
  index = 0;
  lamps = new Set<string>();
  history: Array<{ key: string; placed: boolean }> = [];
  grid: Cell[][] = parseGrid(LEVELS[0].grid);

  get level(): Level { return LEVELS[this.index]; }
  get solved(): boolean { return isSolved(this.grid, this.lamps); }
  get hasNext(): boolean { return this.index < LEVELS.length - 1; }
  get atStart(): boolean { return this.history.length === 0; }

  toggle(key: string): void {
    if (this.solved) return;
    const placed = !this.lamps.has(key);
    if (placed) this.lamps.add(key); else this.lamps.delete(key);
    this.history.push({ key, placed });
  }

  undo(): void {
    if (this.solved) return;
    const last = this.history.pop();
    if (last === undefined) return;
    if (last.placed) this.lamps.delete(last.key); else this.lamps.add(last.key);
  }

  restart(): void {
    this.lamps = new Set();
    this.history = [];
  }

  load(index: number): void {
    this.index = index;
    this.grid = parseGrid(this.level.grid);
    this.lamps = new Set();
    this.history = [];
  }

  advance(): void {
    this.load(this.hasNext ? this.index + 1 : 0);
  }
}
