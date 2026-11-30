import { isSolved, parseGrid } from "./garden.js";
import { LEVELS } from "./levels.js";
export class Session {
    index = 0;
    lamps = new Set();
    history = [];
    grid = parseGrid(LEVELS[0].grid);
    get level() { return LEVELS[this.index]; }
    get solved() { return isSolved(this.grid, this.lamps); }
    get hasNext() { return this.index < LEVELS.length - 1; }
    get atStart() { return this.history.length === 0; }
    toggle(key) {
        if (this.solved)
            return;
        const placed = !this.lamps.has(key);
        if (placed)
            this.lamps.add(key);
        else
            this.lamps.delete(key);
        this.history.push({ key, placed });
    }
    undo() {
        if (this.solved)
            return;
        const last = this.history.pop();
        if (last === undefined)
            return;
        if (last.placed)
            this.lamps.delete(last.key);
        else
            this.lamps.add(last.key);
    }
    restart() {
        this.lamps = new Set();
        this.history = [];
    }
    load(index) {
        this.index = index;
        this.grid = parseGrid(this.level.grid);
        this.lamps = new Set();
        this.history = [];
    }
    advance() {
        this.load(this.hasNext ? this.index + 1 : 0);
    }
}
