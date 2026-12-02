const LONG_PRESS = 460;
const MOVE_SLOP = 8;
/** Pointer and keyboard gestures for the board, in one small class. */
export class Input {
    canvas;
    host;
    drag = null;
    hold = 0;
    constructor(canvas, host) {
        this.canvas = canvas;
        this.host = host;
        // A non-passive touchstart that never falls through: without it iOS selects
        // the board's text and magnifies the page on a long press.
        canvas.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
        canvas.addEventListener("pointerdown", (e) => this.onDown(e));
        canvas.addEventListener("pointermove", (e) => this.onMove(e));
        canvas.addEventListener("pointerup", (e) => this.onUp(e));
        canvas.addEventListener("pointercancel", () => this.cancel());
        window.addEventListener("keydown", (e) => this.onKey(e));
    }
    onDown(event) {
        if (this.drag !== null)
            return;
        this.host.poke();
        const cell = this.cellAt(event);
        const id = cell === null ? null : this.host.boatAt(cell);
        if (cell === null)
            return;
        if (id === null) {
            this.host.tapWater(cell);
            return;
        }
        this.canvas.setPointerCapture(event.pointerId);
        this.drag = { pointer: event.pointerId, id, sx: event.clientX, sy: event.clientY, moved: false };
        this.hold = window.setTimeout(() => this.host.inspect(id, true), LONG_PRESS);
    }
    onMove(event) {
        if (this.drag === null || this.drag.pointer !== event.pointerId)
            return;
        const far = Math.hypot(event.clientX - this.drag.sx, event.clientY - this.drag.sy);
        if (!this.drag.moved && far > MOVE_SLOP)
            this.beginDragMove();
        if (this.drag.moved)
            this.host.drag(this.drag.id, this.cellAt(event) ?? this.cellFromClient(event));
    }
    beginDragMove() {
        if (this.drag === null)
            return;
        window.clearTimeout(this.hold);
        this.drag.moved = true;
        this.host.inspect(this.drag.id, false);
    }
    onUp(event) {
        if (this.drag === null || this.drag.pointer !== event.pointerId)
            return;
        window.clearTimeout(this.hold);
        const cell = this.cellAt(event) ?? this.cellFromClient(event);
        const { id, moved } = this.drag;
        this.drag = null;
        this.host.inspect(id, false);
        this.host.drop(id, cell, moved);
    }
    cancel() {
        if (this.drag === null)
            return;
        window.clearTimeout(this.hold);
        this.host.inspect(this.drag.id, false);
        this.drag = null;
    }
    onKey(event) {
        const dir = KEY_DIRS[event.key];
        if (dir === undefined)
            return;
        if (this.host.keyMove(dir.x, dir.y))
            event.preventDefault();
    }
    cellAt(event) {
        const rect = this.canvas.getBoundingClientRect();
        return this.host.cellAt(event.clientX - rect.left, event.clientY - rect.top);
    }
    cellFromClient(event) {
        const rect = this.canvas.getBoundingClientRect();
        const cell = this.host.cellAt(event.clientX - rect.left, event.clientY - rect.top);
        return cell ?? { x: -1, y: -1 };
    }
}
const KEY_DIRS = {
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
};
