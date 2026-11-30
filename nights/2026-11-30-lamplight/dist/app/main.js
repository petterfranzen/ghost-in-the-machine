import { Sky } from "./background.js";
import { Ripples } from "./effects.js";
import { bindBoard } from "./input.js";
import { coordOf, facingLamps, keyOf, litCount, pathCount, pathKeys } from "./garden.js";
import { LEVELS } from "./levels.js";
import { cellAtPoint, centerOf, drawBoard, geometry } from "./render.js";
import { Session } from "./session.js";
import { announce, collectUi, hideBanner, setText, showBanner } from "./ui.js";
function contextOf(canvas) {
    const ctx = canvas.getContext("2d");
    if (ctx === null)
        throw new Error("Lamplight: no 2d canvas context");
    return ctx;
}
const ui = collectUi();
const boardCtx = contextOf(ui.board);
const bgCtx = contextOf(ui.bg);
const session = new Session();
const ripples = new Ripples();
const sky = new Sky();
const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
let reduced = motion.matches;
motion.addEventListener("change", (event) => { reduced = event.matches; });
let dpr = 1;
let celebrated = false;
let last = performance.now();
let cursor = { row: 0, col: 0 };
function geoFor() {
    return geometry(ui.board.clientWidth, ui.board.clientHeight, session.grid[0].length, session.grid.length);
}
function sizeCanvas(canvas, w, h) {
    const pw = Math.round(w * dpr);
    const ph = Math.round(h * dpr);
    if (canvas.width === pw && canvas.height === ph)
        return;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    canvas.width = pw;
    canvas.height = ph;
}
function fit() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const stage = ui.board.parentElement?.getBoundingClientRect();
    const w = Math.max(240, Math.floor((stage?.width ?? 360) - 2));
    const h = Math.max(200, Math.floor((stage?.height ?? 360) - 2));
    const side = Math.max(200, Math.min(w, h));
    sizeCanvas(ui.board, side, side);
    sizeCanvas(ui.bg, window.innerWidth, window.innerHeight);
}
function resetCursor() {
    const first = pathKeys(session.grid)[0];
    const [row, col] = first === undefined ? [0, 0] : coordOf(first);
    cursor = { row, col };
}
function hud() {
    setText(ui, {
        level: `Garden ${session.index + 1} of ${LEVELS.length}`,
        goal: "Light every path",
        hint: session.level.hint,
        lit: `${litCount(session.grid, session.lamps)} of ${pathCount(session.level)} paths lit`,
    });
    ui.undo.disabled = session.solved;
    ui.restart.disabled = session.solved;
}
function watchSolved() {
    if (!session.solved || celebrated)
        return;
    celebrated = true;
    const lastGarden = !session.hasNext;
    showBanner(ui, lastGarden ? "Every garden is lit." : `${session.level.name} is lit.`, lastGarden ? "Start again" : "Next garden");
    announce(ui, lastGarden ? "Every garden is lit" : `Garden lit: ${session.level.name}`);
}
function settleCell(row, col, warm) {
    const p = centerOf(geoFor(), row, col);
    const size = Math.max(8, geoFor().cell * 0.22);
    ripples.spawn(p.x, p.y, { warm, size, life: reduced ? 480 : 760 });
}
function tapCell(row, col) {
    const cell = session.grid[row]?.[col];
    if (cell === undefined)
        return;
    if (cell.kind === "stone") {
        announce(ui, cell.number === null ? "A stone - lanterns hang on paths." : `A stone carved ${cell.number}.`);
        return;
    }
    if (session.solved)
        return;
    const key = keyOf(row, col);
    const placing = !session.lamps.has(key);
    session.toggle(key);
    settleCell(row, col, placing);
    announce(ui, placing ? "A lantern is hung" : "The lantern is taken down");
    hud();
    if (facingOf().size > 0)
        announce(ui, "Two lanterns face each other - take one down.");
    watchSolved();
}
function moveCursor(dr, dc) {
    const rows = session.grid.length;
    const cols = session.grid[0].length;
    cursor = { row: (cursor.row + dr + rows) % rows, col: (cursor.col + dc + cols) % cols };
    announce(ui, `Path ${cursor.row + 1}, ${cursor.col + 1}`);
}
function onKey(name) {
    if (name === "ArrowUp")
        moveCursor(-1, 0);
    else if (name === "ArrowDown")
        moveCursor(1, 0);
    else if (name === "ArrowLeft")
        moveCursor(0, -1);
    else if (name === "ArrowRight")
        moveCursor(0, 1);
    else
        tapCell(cursor.row, cursor.col);
}
let dragGesture = -1;
let dragKey = "";
function onPoint(x, y, gesture) {
    const hit = cellAtPoint(geoFor(), x, y);
    if (hit === null)
        return;
    const key = keyOf(hit.row, hit.col);
    if (gesture === dragGesture && key === dragKey)
        return;
    dragGesture = gesture;
    dragKey = key;
    tapCell(hit.row, hit.col);
}
function reload(index) {
    session.load(index);
    celebrated = false;
    ripples.clear();
    hideBanner(ui);
    resetCursor();
    hud();
    announce(ui, `${session.level.name}. ${session.level.hint}`);
}
function doUndo() {
    if (session.solved)
        return;
    session.undo();
    announce(ui, "The last lantern is taken down");
    hud();
}
function doRestart() {
    session.restart();
    celebrated = false;
    ripples.clear();
    hideBanner(ui);
    hud();
    announce(ui, "The garden is dark again");
}
function doNext() {
    reload(session.hasNext ? session.index + 1 : 0);
}
function frame(now) {
    const dt = Math.min(64, now - last);
    last = now;
    ripples.update(dt);
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sky.draw(bgCtx, window.innerWidth, window.innerHeight, now, reduced);
    boardCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBoard(boardCtx, ui.board.clientWidth, ui.board.clientHeight, {
        grid: session.grid,
        lamps: session.lamps,
        facing: facingOf(),
        cursor,
        ripples: ripples.list,
        time: now,
        reduced,
        solved: session.solved,
    });
    requestAnimationFrame(frame);
}
function facingOf() {
    if (session.lamps.size < 2)
        return new Set();
    return facingLamps(session.grid, session.lamps);
}
bindBoard(ui.board, { point: onPoint, key: onKey });
ui.undo.addEventListener("click", doUndo);
ui.restart.addEventListener("click", doRestart);
ui.next.addEventListener("click", doNext);
window.addEventListener("resize", fit);
if (typeof ResizeObserver !== "undefined" && ui.board.parentElement) {
    new ResizeObserver(fit).observe(ui.board.parentElement);
}
window.lamplight = {
    read: () => ({
        garden: session.index,
        lamps: session.lamps.size,
        lit: litCount(session.grid, session.lamps),
        paths: pathKeys(session.grid).length,
        solved: session.solved,
        rows: session.grid.length,
        cols: session.grid[0].length,
        reduced,
        cursor: keyOf(cursor.row, cursor.col),
    }),
    tapCell,
    next: doNext,
};
reload(0);
fit();
requestAnimationFrame(frame);
