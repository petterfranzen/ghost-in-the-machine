import { Ambient } from "./ambient.js";
import { Effects } from "./effects.js";
import { Input } from "./input.js";
import { boatAt, drawScene } from "./render.js";
import { Session } from "./session.js";
import { computeView, toCell } from "./view.js";
import { Ui } from "./ui.js";
function need(id) {
    const el = document.getElementById(id);
    if (el === null)
        throw new Error(`missing #${id}`);
    return el;
}
const bg = need("bg");
const board = need("board");
const bgCtx = bg.getContext("2d");
const boardCtx = board.getContext("2d");
if (bgCtx === null || boardCtx === null)
    throw new Error("this browser has no 2d canvas");
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const session = new Session();
const effects = new Effects();
const ambient = new Ambient(!reduced);
let view = computeView(window.innerWidth, window.innerHeight, session.current());
let preview = null;
let lane = new Set();
let focusId = session.current().lanternId;
let wasSolved = false;
let last = performance.now();
const ui = new Ui({
    undo: () => { if (session.undo())
        afterChange(); },
    restart: () => { session.restart(); preview = null; afterChange(); },
    next: () => { if (session.next())
        reset(); },
});
function reset() {
    preview = null;
    lane = new Set();
    focusId = session.current().lanternId;
    wasSolved = false;
    effects.close();
    ambient.poke();
    fitView();
    afterChange();
}
function fitView() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    [bg, board].forEach((canvas) => {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
    });
    view = computeView(w, h, session.current());
    ambient.resize(w, h);
}
function boatsForRender() {
    const held = preview;
    return session.state().map((b) => (held !== null && b.id === held.id ? { ...b, x: held.x, y: held.y } : b));
}
function scene() {
    return {
        parsed: session.current(),
        boats: boatsForRender(),
        view,
        heldId: preview?.id ?? -1,
        lane,
        glow: effects.glow,
        motion: !reduced,
        time: performance.now() / 1000,
    };
}
function afterChange() {
    const solved = session.solved();
    if (solved && !wasSolved)
        effects.open();
    if (!solved)
        effects.close();
    wasSolved = solved;
    ui.render({
        level: `Quay ${session.levelIndex() + 1} of ${session.count()}`,
        name: session.level().name,
        rule: session.level().rule,
        hint: session.level().hint,
        moves: session.moves(),
        solved,
        last: session.last(),
    });
}
const host = {
    cellAt: (px, py) => toCell(view, session.current(), px, py),
    boatAt: (cell) => {
        const boat = boatAt(session.current(), session.state(), cell.x, cell.y);
        if (boat === null)
            return null;
        focusId = boat.id;
        return boat.id;
    },
    drag: (id, cell) => {
        const slide = session.preview(id, cell);
        preview = slide === null ? null : { id, x: slide.x, y: slide.y };
    },
    drop: (id, cell, moved) => {
        const settled = preview;
        preview = null;
        if (moved) {
            if (settled !== null && session.commit(id, settled.x, settled.y))
                afterChange();
            return;
        }
        if (session.nudge(id, cell))
            afterChange();
    },
    tapWater: (cell) => effects.ripple(view.ox + (cell.x + 0.5) * view.cell, view.oy + (cell.y + 0.5) * view.cell, 0.7),
    inspect: (id, on) => { lane = on ? session.lane(id) : new Set(); },
    keyMove: (dx, dy) => {
        const ok = session.push(focusId, dx, dy);
        if (ok)
            afterChange();
        return ok;
    },
    poke: () => ambient.poke(),
};
new Input(board, host);
function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ambient.update(dt);
    effects.update(dt);
    if (bgCtx !== null) {
        bgCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        ambient.draw(bgCtx);
    }
    if (boardCtx !== null) {
        boardCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        drawScene(boardCtx, scene());
        effects.draw(boardCtx);
    }
    requestAnimationFrame(frame);
}
window.addEventListener("resize", () => { fitView(); });
fitView();
afterChange();
requestAnimationFrame(frame);
