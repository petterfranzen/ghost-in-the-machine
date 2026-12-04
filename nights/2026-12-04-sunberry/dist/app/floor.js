import { CREATURES, DIR_LIST } from './world.js';
import { int, mulberry32, shuffle } from './rng.js';
import { braid, carveMaze, distances, floorCells, index } from './maze.js';
const COLS = [{ at: 1, value: 3 }, { at: 4, value: 4 }, { at: 7, value: 5 }, { at: 10, value: 6 }];
const ROWS = [{ at: 1, value: 2 }, { at: 4, value: 3 }, { at: 7, value: 4 }, { at: 10, value: 5 }];
const BERRIES = [{ at: 1, value: 3 }, { at: 4, value: 4 }, { at: 7, value: 5 }, { at: 11, value: 6 }];
const BEETLES = [{ at: 1, value: 0 }, { at: 2, value: 1 }, { at: 5, value: 2 }, { at: 9, value: 3 }];
const BEES = [{ at: 1, value: 0 }, { at: 3, value: 1 }, { at: 6, value: 2 }, { at: 11, value: 3 }];
const THORNS = [{ at: 1, value: 0 }, { at: 4, value: 1 }, { at: 7, value: 2 }, { at: 11, value: 3 }];
const DEWS = [{ at: 1, value: 1 }, { at: 5, value: 2 }];
const SUN = [{ at: 1, value: 0 }, { at: 4, value: 1 }];
function curve(table, depth) {
    return table.reduce((value, row) => (depth >= row.at ? row.value : value), table[0].value);
}
const same = (a, b) => a.x === b.x && a.y === b.y;
const at = (m, p) => index(m.w, p.x, p.y);
function entryCell(cells) {
    return cells.reduce((best, c) => (c.x + c.y < best.x + best.y ? c : best), cells[0]);
}
// Pick up to `count` points spread at least `gap` steps apart in the maze.
function sample(rng, pool, count, gap, taken) {
    const out = [];
    for (const c of shuffle(rng, pool.slice())) {
        if (out.length >= count)
            break;
        const clear = [...taken, ...out].every((t) => Math.abs(t.x - c.x) + Math.abs(t.y - c.y) >= gap);
        if (clear)
            out.push(c);
    }
    return out;
}
function toItems(kind, cells, from) {
    return cells.map((c, i) => ({ id: from + i, kind, x: c.x, y: c.y }));
}
function placeItems(rng, pool, gate, depth) {
    const berries = sample(rng, pool, curve(BERRIES, depth), 2, [gate]);
    const rest = pool.filter((c) => !berries.some((b) => same(b, c)));
    const dew = sample(rng, rest, curve(DEWS, depth), 2, [...berries, gate]);
    const rest2 = rest.filter((c) => !dew.some((d) => same(d, c)));
    const sun = sample(rng, rest2, curve(SUN, depth), 3, [...berries, ...dew]);
    return [...toItems('berry', berries, 0), ...toItems('dew', dew, 100), ...toItems('sunstone', sun, 200)];
}
function toCreatures(rng, kinds, cells, from) {
    return cells.map((c, i) => ({
        id: from + i,
        kind: kinds[i],
        x: c.x,
        y: c.y,
        hp: CREATURES[kinds[i]].hp,
        dir: DIR_LIST[int(rng, DIR_LIST.length)],
    }));
}
// Every creature kind, in the order they are placed.
function creatureKinds(depth) {
    const kinds = [];
    const add = (kind, n) => {
        for (let i = 0; i < n; i += 1)
            kinds.push(kind);
    };
    add('beetle', curve(BEETLES, depth));
    add('bee', curve(BEES, depth));
    add('thorn', curve(THORNS, depth));
    if (depth >= 2)
        add('ladybird', 1);
    return kinds;
}
function gateOf(maze, cells, entry) {
    const dist = distances(maze, entry);
    return cells.reduce((best, c) => (dist[at(maze, c)] > dist[at(maze, best)] ? c : best), entry);
}
export function buildFloor(seed, depth) {
    const rng = mulberry32((seed ^ Math.imul(depth, 0x9e3779b9)) >>> 0);
    const maze = braid(rng, carveMaze(rng, curve(COLS, depth), curve(ROWS, depth)), 0.18);
    const cells = floorCells(maze);
    const entry = entryCell(cells);
    const dist = distances(maze, entry);
    const gate = gateOf(maze, cells, entry);
    const pool = cells.filter((c) => dist[at(maze, c)] >= 3 && !same(c, gate));
    const items = placeItems(rng, pool, gate, depth);
    const taken = [entry, gate, ...items.map((i) => ({ x: i.x, y: i.y }))];
    const kinds = creatureKinds(depth);
    const spots = sample(rng, pool, kinds.length, 2, taken);
    const creatures = toCreatures(rng, kinds.slice(0, spots.length), spots, 300);
    return { w: maze.w, h: maze.h, tiles: maze.tiles, entry, gate, items, creatures };
}
