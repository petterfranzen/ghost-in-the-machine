import { DEEP } from "./colour.js";
import { LEVELS } from "./levels.js";
import { isMatched, waterFor } from "./pond.js";
export class Session {
    index = 0;
    history = [];
    get level() { return LEVELS[this.index]; }
    get water() { return waterFor(this.history); }
    get matched() { return isMatched(this.history, this.level); }
    get hasNext() { return this.index < LEVELS.length - 1; }
    get initial() { return this.history.length === 0; }
    pour(jarId, held = false) {
        this.history.push({ jar: jarId, measures: held ? DEEP : 1 });
    }
    undo() { this.history.pop(); }
    restart() { this.history = []; }
    advance() {
        if (!this.hasNext)
            return;
        this.index += 1;
        this.history = [];
    }
    toStart() {
        this.index = 0;
        this.history = [];
    }
}
