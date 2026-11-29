import { DEEP } from "./colour.js";
import { LEVELS } from "./levels.js";
import { isMatched, waterFor } from "./pond.js";
import type { Level, Pour, RGB } from "./types.js";

export class Session {
  index = 0;
  history: Pour[] = [];

  get level(): Level { return LEVELS[this.index]; }
  get water(): RGB { return waterFor(this.history); }
  get matched(): boolean { return isMatched(this.history, this.level); }
  get hasNext(): boolean { return this.index < LEVELS.length - 1; }
  get initial(): boolean { return this.history.length === 0; }

  pour(jarId: string, held = false): void {
    this.history.push({ jar: jarId, measures: held ? DEEP : 1 });
  }

  undo(): void { this.history.pop(); }

  restart(): void { this.history = []; }

  advance(): void {
    if (!this.hasNext) return;
    this.index += 1;
    this.history = [];
  }

  toStart(): void {
    this.index = 0;
    this.history = [];
  }
}
