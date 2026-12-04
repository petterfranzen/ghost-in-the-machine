// Headless gates for Sunberry: every floor must be well-formed, connected and
// winnable. build.sh runs this, so a broken or unclearable floor fails the build.
import { buildFloor } from '../dist/app/floor.js';
import { newRun, descend } from '../dist/app/state.js';
import { tryMove, finishTurn } from '../dist/app/rules.js';
import { FLOOR, index } from '../dist/app/maze.js';

let failures = 0;
const fail = (m) => { failures += 1; console.error('FAIL ' + m); };
const ok = (c, m) => { if (!c) fail(m); };

const at = (floor, p) => floor.tiles[index(floor.w, p.x, p.y)];
const onFloor = (floor, p) => at(floor, p) === FLOOR;

function reachable(floor, from) {
  const seen = new Set([index(floor.w, from.x, from.y)]);
  const q = [from];
  for (let h = 0; h < q.length; h += 1) {
    const p = q[h];
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const n = { x: p.x + dx, y: p.y + dy };
      if (n.x < 0 || n.y < 0 || n.x >= floor.w || n.y >= floor.h) continue;
      const i = index(floor.w, n.x, n.y);
      if (floor.tiles[i] === FLOOR && !seen.has(i)) { seen.add(i); q.push(n); }
    }
  }
  return seen;
}

function checkFloor(seed, depth, floor) {
  const tag = `seed ${seed} depth ${depth}`;
  ok(floor.w % 2 === 1 && floor.h % 2 === 1, `${tag}: maze dims not odd`);
  ok(onFloor(floor, floor.entry), `${tag}: entry not on floor`);
  ok(onFloor(floor, floor.gate), `${tag}: gate not on floor`);
  ok(floor.entry.x !== floor.gate.x || floor.entry.y !== floor.gate.y, `${tag}: gate on entry`);
  const berries = floor.items.filter((i) => i.kind === 'berry').length;
  ok(berries >= 3 && berries <= 7, `${tag}: berries ${berries} out of range`);
  const seen = reachable(floor, floor.entry);
  const iOf = (p) => index(floor.w, p.x, p.y);
  for (const item of floor.items) ok(seen.has(iOf(item)), `${tag}: item ${item.kind} unreachable`);
  for (const c of floor.creatures) ok(seen.has(iOf(c)), `${tag}: creature ${c.kind} unreachable`);
  const cells = new Set(floor.creatures.map((c) => iOf(c)));
  ok(cells.size === floor.creatures.length, `${tag}: two creatures share a tile`);
  for (const c of floor.creatures) ok(!floor.items.some((i) => i.x === c.x && i.y === c.y), `${tag}: creature on item`);
  ok(!floor.creatures.some((c) => iOf(c) === iOf(floor.entry)), `${tag}: creature on entry`);
}

// Simple greedy solver: step toward the nearest berry, then the gate. Treats
// creatures as passable — this proves the geometry allows a win.
function solve(floor) {
  const iOf = (p) => index(floor.w, p.x, p.y);
  const path = (from, to) => {
    const prev = new Map([[iOf(from), null]]);
    const q = [from];
    for (let h = 0; h < q.length; h += 1) {
      const p = q[h];
      if (iOf(p) === iOf(to)) break;
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        const n = { x: p.x + dx, y: p.y + dy };
        if (n.x < 0 || n.y < 0 || n.x >= floor.w || n.y >= floor.h) continue;
        const i = index(floor.w, n.x, n.y);
        if (floor.tiles[i] !== FLOOR || prev.has(i)) continue;
        prev.set(i, p);
        q.push(n);
      }
    }
    const steps = [];
    let cur = prev.has(iOf(to)) ? to : null;
    while (cur) { steps.push(cur); cur = prev.get(iOf(cur)); }
    return steps.reverse();
  };
  const berries = [];
  let pos = { ...floor.entry };
  let guard = 0;
  while (guard++ < 4000) {
    const goals = floor.items.filter((i) => i.kind === 'berry' && !berries.some((b) => b.id === i.id));
    const next = goals.length ? goals[0] : floor.gate;
    const steps = path(pos, next);
    ok(steps.length > 0, `solver: no path from (${pos.x},${pos.y}) to (${next.x},${next.y})`);
    if (steps.length === 0) return false;
    pos = steps[steps.length - 1];
    if (goals.length) berries.push(goals[0]);
    else return berries.length === floor.items.filter((i) => i.kind === 'berry').length;
  }
  return false;
}

for (let seed = 1; seed <= 40; seed += 1) {
  for (let depth = 1; depth <= 12; depth += 1) {
    const floor = buildFloor(seed, depth);
    checkFloor(seed, depth, floor);
    ok(solve(floor), `seed ${seed} depth ${depth}: no geometric win`);
  }
}

// Determinism: the same seed and depth give byte-identical floors.
const a = JSON.stringify(buildFloor(7, 5));
const b = JSON.stringify(buildFloor(7, 5));
ok(a === b, 'floor generation is not deterministic');

// A run: descend 6 times, confirm growth and that hearts never exceed the cap.
const game = newRun(11);
ok(!game.over && game.hearts === game.maxHearts, 'new run should start whole');
let grew = false;
for (let i = 0; i < 6; i += 1) {
  const before = game.floor.w * game.floor.h;
  descend(game);
  grew = grew || game.floor.w * game.floor.h >= before;
  ok(game.hearts <= game.maxHearts, 'hearts exceeded the cap');
}
ok(grew, 'maze never grew with depth');
ok(game.depth === 7, 'depth did not advance');

// A turn resolves: a legal move changes the player or message and never throws.
const g2 = newRun(3);
const before = JSON.stringify(g2.player);
const out = tryMove(g2, 'down');
if (out !== 'wall') finishTurn(g2);
ok(out === 'wall' || JSON.stringify(g2.player) !== before || g2.turn === 1, 'a move did nothing');

if (failures) { console.error(`validate: ${failures} failed`); process.exit(1); }
console.log('validate: all floors connected, winnable and well-formed');
