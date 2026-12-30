// What a machine aims at, and where the board's items sit, checked without a
// browser. Run with `npm test`.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { AIMS, MACHINES, MACHINE_ORDER, cellCentre } from '../src/config.ts';
import { TILE, fieldOf } from '../src/field.ts';
import { toLogical } from '../src/input.ts';
import { gains, nextStats, outlook, preview } from '../src/page.ts';
import { carried, placedAim, stackBars, turnTowards } from '../src/render.ts';
import { build, newGame, sendWave, statsOf, upgrade } from '../src/state.ts';
import { PATCH, Patches } from '../src/stamps.ts';
import { LIFT_SECONDS, inReach, pickTargets, step } from '../src/update.ts';
import { BLEED, place, WIDE } from '../src/view.ts';
import type { GameState } from '../src/state.ts';
import type { Cell, Wagon } from '../src/types.ts';

const DT = 1 / 30;
const field = fieldOf('hairpin');
const pointAt = (dist: number): { x: number; y: number } => field.pointAt({ route: 0, dist });
/** A cell in the ballast just below the first straight, level with rail x = 90. */
const SPOT: Cell = { col: 1, row: 1 };
/** Two wagons on the first lane, either side of this machine's foot on the rail:
 *  the one it stands closest to is the *earlier* one, which the rules ignore. */
const NEAR_EARLY = 1.7;
const FAR_LATE = 2.6;
const TAU = Math.PI * 2;
const turn = (a: number): number => ((a % TAU) + TAU) % TAU;

function box(id: number, dist: number): Wagon {
  return {
    id, key: 'box', route: 0, wave: 1, dist, hp: 40, maxHp: 40, armor: 0, slow: 1, golden: false, bangedAt: -Infinity, oiled: false, sheltered: false, heldUntil: 0, heldBy: [],
    lifts: 0, lift: null, by: 0, dealt: {}, heat: 0, pressed: false, dragUntil: 0,
    shoved: 0, last: null, bounty: 1, squeezed: false, stops: 0,
  };
}

/** A run with one drag shoe on the ballast and exactly two wagons, placed by hand. */
function scene(): GameState {
  const state = newGame('test');
  assert.equal(build(state, SPOT, 'shoe'), true);
  sendWave(state);
  state.trains[0].next = state.trains[0].spawns.length; // no more: only the two below
  state.wagons = [box(1, NEAR_EARLY), box(2, FAR_LATE)];
  return state;
}

test('the machine aims at the truck furthest along, not the one nearest the cab', () => {
  const state = scene();
  const machine = state.machines[0];
  const p = cellCentre(machine.cell.col, machine.cell.row);
  const near = pointAt(NEAR_EARLY);
  const far = pointAt(FAR_LATE);
  // The scene only means anything if picking on distance would choose the other
  // truck: the earlier one really is the closer one to this machine.
  assert.ok(Math.hypot(near.x - p.x, near.y - p.y) < Math.hypot(far.x - p.x, far.y - p.y));
  assert.equal(pickTargets(state, machine)[0]?.id, 2);
});

test('the aim is the angle between the two points as drawn', () => {
  const state = scene();
  const machine = state.machines[0];
  const p = cellCentre(machine.cell.col, machine.cell.row);
  const q = pointAt(FAR_LATE);
  const upright = Math.atan2(q.y - p.y, q.x - p.x);
  const turned = Math.atan2(q.x - p.x, q.y - p.y); // both points transposed
  assert.ok(Math.abs(turn(placedAim(state, machine, false) as number) - turn(upright)) < 1e-9);
  assert.ok(Math.abs(turn(placedAim(state, machine, true) as number) - turn(turned)) < 1e-9);
  // Which is a quarter turn from upright: a leftover -PI/2 in the drawing would
  // show up here as a mismatch.
  assert.ok(Math.abs(turn(turned) - turn(Math.PI / 2 - upright)) < 1e-9);
});

test('the machine turns towards the same truck its shot goes to', () => {
  const state = scene();
  const [aiming] = pickTargets(state, state.machines[0]);
  step(state, DT);
  assert.equal(state.shots.length, 1);
  assert.equal(state.shots[0].kind, 'shoe');
  assert.equal(state.shots[0].targetId, aiming?.id);
  assert.equal(state.shots[0].targetId, 2);
});

test('nothing in reach means no aim at all, and the last one is held', () => {
  const state = scene();
  state.wagons = [];
  assert.deepEqual(pickTargets(state, state.machines[0]), []);
  assert.equal(placedAim(state, state.machines[0], false), null);
  assert.equal(placedAim(state, state.machines[0], true), null);
});

test('a wagon drawn and a wagon placed agree on which way it lies', () => {
  const state = scene();
  const w = state.wagons[1];
  const narrow = place(pointAt(w.dist), false);
  const wide = place(pointAt(w.dist), true);
  assert.deepEqual(wide, { x: narrow.y, y: narrow.x });
});

test('every board item claims the one narrow column, so a picked machine cannot collapse it', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  const narrow = css.split('@media (min-width: 900px)')[0];
  const block = (sel: string): string => {
    const at = narrow.indexOf(`${sel} {`);
    assert.ok(at >= 0, `${sel} is missing from the narrow layout`);
    return narrow.slice(at, narrow.indexOf('}', at));
  };
  for (const sel of ['.hud', '.yard', '.hint', '.palette', '.next', '.foot', '.inspect']) {
    assert.match(block(sel), /grid-column:\s*1\b/, `${sel} must claim column 1`);
  }
  assert.doesNotMatch(narrow, /grid-column:\s*2/, 'nothing may claim a second column on the phone');
  assert.match(block('.yard'), /grid-row:\s*2\b/);
  assert.ok(field.canPlant(SPOT.col, SPOT.row));
});

test('the rails lit up for a machine are the ones the rules let it strike', () => {
  const state = newGame('test');
  state.brass = 1000;
  for (const key of MACHINE_ORDER) {
    state.machines = [];
    assert.ok(build(state, { col: 3, row: 3 }, key));
    const [m] = state.machines;
    const lit = new Set(field.covered(m.cell, statsOf(m).range).map((q) => Math.round(q.dist * 10)));
    // Between two lit steps a wagon is in reach; between two dark ones it is not.
    for (let i = 0; i < field.routes[0].length * 10; i += 1) {
      if (lit.has(i) !== lit.has(i + 1)) continue;
      state.wagons = [box(1, i / 10 + 0.05)];
      assert.equal(inReach(state, m).length === 1, lit.has(i), `${key} at ${i / 10}`);
    }
  }
});

test('a lifted wagon leaves from where it stood and lands where the rules put it', () => {
  const state = newGame('test');
  const w = { ...box(1, 4), lift: { by: 1, from: 13, to: 4, t: 0 } };
  const pivot = cellCentre(3, 1);
  const start = carried(state, w, pivot, false);
  w.lift.t = LIFT_SECONDS;
  const end = carried(state, w, pivot, false);
  for (const [got, dist] of [[start, 13], [end, 4]] as const) {
    assert.ok(Math.hypot(got.at.x - pointAt(dist).x, got.at.y - pointAt(dist).y) < 1e-6);
    assert.equal(got.h, 0, 'on the rails at both ends');
  }
  w.lift.t = LIFT_SECONDS / 2;
  assert.equal(carried(state, w, pivot, false).h, 1, 'and clear of them between');
});

test('a machine turns the short way round', () => {
  assert.ok(turnTowards(3, -3, 1) > 3);
  assert.ok(Math.abs(turnTowards(0, 1, 0.2) - 0.2) < 1e-9);
});

test('health bars at one spot stack instead of hiding each other', () => {
  const at = [{ x: 0, y: 0 }, { x: 2, y: 1 }, { x: -3, y: 0 }, { x: 80, y: 0 }];
  const lifts = stackBars(at);
  assert.equal(lifts[0], 0, 'the first one stays where it belongs');
  assert.equal(lifts[3], 0, 'and so does one standing clear');
  const heights = lifts.slice(0, 3).map((lift, i) => at[i].y - lift).sort((a, b) => a - b);
  for (let i = 1; i < heights.length; i += 1) assert.ok(heights[i] - heights[i - 1] >= 7, String(heights));
});

test('repainting clears every patch something touched, once', () => {
  const patches = new Patches(PATCH * 5, PATCH * 3);
  patches.mark(PATCH + 1, 1, PATCH * 2 + 1, 2); // two squares side by side
  patches.mark(-50, PATCH * 2 + 3, 5, PATCH * 9); // half off the board
  const got: number[][] = [];
  patches.drain((...box) => got.push(box));
  assert.deepEqual(got, [[PATCH, 0, PATCH * 2, PATCH], [0, PATCH * 2, PATCH, PATCH]]);
  patches.drain(() => assert.fail('nothing is left marked'));
});

test('the panel says what a step brings before it is bought', () => {
  const state = newGame('test');
  state.brass = 1e6;
  build(state, SPOT, 'shoe');
  const [m] = state.machines;
  assert.match(outlook(m, null), /^Damage\s10\s\u2192\s15/);
  upgrade(state, m.id);
  assert.match(outlook(m, null), /Choose/);
  assert.equal(nextStats(m, null), null);
  for (const spec of MACHINES.shoe.specs) assert.ok(outlook(m, spec).length > 10 && nextStats(m, spec));
  assert.equal(gains({ range: 1, rate: 1, dmg: 5 }, { range: 1, rate: 1, dmg: 5 }), '');
});

test('the preview shows the wave the button would send, before and during another', () => {
  const state = newGame('test');
  assert.equal(preview(state).n, 1);
  sendWave(state);
  assert.equal(preview(state).n, 2);
  assert.ok(preview(state).groups.every((g) => g.count > 0));
});

test('a tap lands on the square it was drawn on, whichever way the board lies', () => {
  for (const wide of [false, true]) {
    const at = place(cellCentre(2, 5), wide);
    const view = { ox: 7, oy: 3, scale: 1.5, wide };
    const p = toLogical(view, (at.x + BLEED) * 1.5 + 7, (at.y + BLEED) * 1.5 + 3);
    assert.deepEqual([Math.floor(p.x / TILE), Math.floor(p.y / TILE)], [2, 5]);
  }
});

test('the board takes its size from the window, and the controls sit against it', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.match(css, /place-content: center/);
  assert.equal([...css.matchAll(/--bw: min\(/g)].length, 3, 'one size for each way the page lies');
  assert.match(css, /grid-template-columns: var\(--bw\) var\(--side\)/);
  for (const aim of Object.values(AIMS)) assert.ok(aim.label.length <= 5, 'an aim fits its button on a phone');
});

test('no screen size hides the next wave', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  for (const [, rule] of css.matchAll(/\.next \{([^}]*)\}/g)) assert.doesNotMatch(rule, /display: none/);
});

test('the page turns wide on the same words as the board', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  assert.ok(css.includes(`@media ${WIDE} {`));
});

test('no text on the page or the board is under 12px, and every font file is shipped with its licence', () => {
  const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
  for (const [, px] of css.matchAll(/font(?:-size)?:[^;]*?(\d+)px/g)) assert.ok(Number(px) >= 12, `${px}px`);
  const files = [...css.matchAll(/url\('\.\/(fonts\/[^']+)'\)/g)].map((m) => m[1]);
  assert.equal(files.length, 2);
  for (const f of [...files, 'fonts/barlow-condensed-LICENSE.txt']) {
    assert.ok(readFileSync(new URL(`../dist/${f}`, import.meta.url)).length > 1000, f);
  }
  assert.ok(!/https?:/.test(css), 'nothing is fetched from elsewhere');
});
