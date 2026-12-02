const HORIZONTAL = [{ x: 1, y: 0 }, { x: -1, y: 0 }];
const VERTICAL = [{ x: 0, y: 1 }, { x: 0, y: -1 }];
const BOTH = [...HORIZONTAL, ...VERTICAL];
/** Compile a text level into boats and jetties; throws on a malformed grid. */
export function parse(level) {
    const collected = collect(level);
    const boats = collected.groups.map((group, id) => toBoat(level.name, group, id));
    const lantern = boats.find((b) => b.lantern);
    if (lantern === undefined)
        throw new Error(`${level.name}: no lantern-boat`);
    return { w: collected.w, h: collected.h, boats, jetties: collected.jetties, exit: level.exit, lanternId: lantern.id };
}
function collect(level) {
    const grid = level.grid;
    const w = grid[0]?.length ?? 0;
    if (w < 3 || grid.length < 3)
        throw new Error(`${level.name}: grid too small`);
    const jetties = new Set();
    const byLetter = new Map();
    grid.forEach((row, y) => scan(row, y, w, level.name, jetties, byLetter));
    const groups = [...byLetter.entries()].map(([letter, cells]) => ({ letter, cells }));
    return { w, h: grid.length, jetties, groups };
}
function scan(row, y, w, name, jetties, byLetter) {
    if (row.length !== w)
        throw new Error(`${name}: row ${y} is not ${w} wide`);
    [...row].forEach((ch, x) => {
        if (ch === ".")
            return;
        if (ch === "#") {
            jetties.add(y * w + x);
            return;
        }
        const list = byLetter.get(ch) ?? [];
        list.push({ x, y });
        byLetter.set(ch, list);
    });
}
function toBoat(name, group, id) {
    const xs = group.cells.map((c) => c.x);
    const ys = group.cells.map((c) => c.y);
    const oneRow = ys.every((v) => v === ys[0]);
    const oneCol = xs.every((v) => v === xs[0]);
    if (!oneRow && !oneCol)
        throw new Error(`${name}: boat ${group.letter} is not a straight line`);
    const len = group.cells.length;
    const axis = oneRow ? "h" : "v";
    const span = axis === "h" ? Math.max(...xs) - Math.min(...xs) + 1 : Math.max(...ys) - Math.min(...ys) + 1;
    if (span !== len)
        throw new Error(`${name}: boat ${group.letter} has a gap`);
    return { id, len, axis, x: Math.min(...xs), y: Math.min(...ys), lantern: group.letter === "L", moored: group.letter === group.letter.toLowerCase() };
}
/** Every cell a boat covers, as `y * w + x` keys. */
export function cellsOf(w, boat) {
    return Array.from({ length: boat.len }, (_, i) => (boat.axis === "h" ? boat.y * w + boat.x + i : (boat.y + i) * w + boat.x));
}
function blockedCells(parsed, boats, exceptId) {
    const blocked = new Set(parsed.jetties);
    boats.forEach((b) => {
        if (b.id !== exceptId)
            cellsOf(parsed.w, b).forEach((k) => blocked.add(k));
    });
    return blocked;
}
function canStep(parsed, boat, cx, cy, dir, blocked) {
    const hx = dir.x === 0 ? cx : (dir.x > 0 ? cx + boat.len : cx - 1);
    const hy = dir.y === 0 ? cy : (dir.y > 0 ? cy + boat.len : cy - 1);
    if (hx < 0 || hy < 0 || hx >= parsed.w || hy >= parsed.h)
        return false;
    return !blocked.has(hy * parsed.w + hx);
}
/** Every legal slide for a boat: push it along its lane until something stops it. */
export function slidesFrom(parsed, boats, id) {
    const boat = boats[id];
    if (boat.moored)
        return [];
    const blocked = blockedCells(parsed, boats, id);
    const dirs = dirsFor(boat);
    return dirs.flatMap((dir) => walk(parsed, boat, dir, blocked));
}
function dirsFor(boat) {
    if (boat.len === 1)
        return BOTH;
    return boat.axis === "h" ? HORIZONTAL : VERTICAL;
}
function walk(parsed, boat, dir, blocked) {
    const slides = [];
    let cx = boat.x;
    let cy = boat.y;
    for (let dist = 1; dist <= Math.max(parsed.w, parsed.h); dist += 1) {
        if (!canStep(parsed, boat, cx, cy, dir, blocked))
            break;
        cx += dir.x;
        cy += dir.y;
        slides.push({ x: cx, y: cy, dist });
    }
    return slides;
}
/** Slide a boat to a new top-left, leaving everything else alone. */
export function withMove(boats, id, x, y) {
    return boats.map((b) => (b.id === id ? { ...b, x, y } : b));
}
/** True when the lantern-boat's bow sits in the mouth on the right edge. */
export function isSolved(parsed, boats) {
    const boat = boats[parsed.lanternId];
    return boat.y === parsed.exit && boat.x + boat.len === parsed.w;
}
/** A hashable signature of a whole board, for the solver. */
export function stateKey(boats) {
    return boats.map((b) => `${b.x},${b.y}`).join("|");
}
