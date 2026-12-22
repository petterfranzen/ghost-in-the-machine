// What a machine aims at, and where the board's items sit, checked without a
// browser. Run with `npm test`.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { cellCentre } from '../src/config.ts';
import { canPlant, pointAt } from '../src/field.ts';
import { sentences, waveLeft } from '../src/page.ts';
import { aimTarget, craneOf, jibTip, placedAim, stackBars } from '../src/render.ts';
import { build, newGame, sendWave } from '../src/state.ts';
import { PATCH, Patches } from '../src/stamps.ts';
import { step } from '../src/update.ts';
import { place, WIDE } from '../src/view.ts';
import type { GameState } from '../src/state.ts';
import type { Cell, Wagon } from '../src/types.ts';

const DT = 1 / 30;
/** A cell in the ballast just below the first straight, level with rail x = 90. */
const SPOT: Cell = { col: 1, row: 1 };
/** Two trucks on the first lane, either side of this machine's foot on the rail:
 *  the one it stands closest to is the *earlier* one, which the rules ignore. */
const NEAR_EARLY = 1.7;
const FAR_LATE = 2.5;
const TAU = Math.PI * 2;
const turn = (a: number): number => ((a % TAU) + TAU) % TAU;

function truck(id: number, dist: number): Wagon {
  return { id, key: 'box', dist, hp: 40, maxHp: 40, slowUntil: 0, slowMul: 1, golden: false };
}

/** A run with one chock on the ballast and exactly two trucks, placed by hand. */
function scene(): GameState {
  const state = newGame('test');
  assert.equal(build(state, SPOT, 'chock'), true);
  sendWave(state);
  state.spawnIndex = state.spawns.length; // no extra trucks: only the two below
  state.wagons = [truck(1, NEAR_EARLY), truck(2, FAR_LATE)];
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
  assert.equal(aimTarget(state, machine)?.id, 2);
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
  const aiming = aimTarget(state, state.machines[0]);
  step(state, DT);
  assert.equal(state.shots.length, 1);
  assert.equal(state.shots[0].kind, 'chock');
  assert.equal(state.shots[0].targetId, aiming?.id);
  assert.equal(state.shots[0].targetId, 2);
});

test('nothing in reach means no aim at all, and the last one is held', () => {
  const state = scene();
  state.wagons = [];
  assert.equal(aimTarget(state, state.machines[0]), null);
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
  for (const sel of ['.hud', '.yard', '.hint', '.palette', '.foot', '.inspect']) {
    assert.match(block(sel), /grid-column:\s*1\b/, `${sel} must claim column 1`);
  }
  assert.doesNotMatch(narrow, /grid-column:\s*2/, 'nothing may claim a second column on the phone');
  assert.match(block('.yard'), /grid-row:\s*2\b/);
  assert.ok(canPlant(SPOT.col, SPOT.row));
});

test('a beam keeps the crane that fired it, however far along it is', () => {
  const state = newGame('test');
  state.brass = 1000;
  assert.equal(build(state, SPOT, 'magnet'), true);
  assert.equal(build(state, { col: 4, row: 1 }, 'magnet'), true);
  const [left, right] = state.machines;
  sendWave(state);
  state.spawnIndex = state.spawns.length;
  state.wagons = [truck(1, NEAR_EARLY)];
  while (state.shots.length === 0) step(state, DT);
  const shot = state.shots[0];
  assert.equal(craneOf(state, shot), left);
  // Fly it right under the other crane: it still belongs to the first one.
  Object.assign(shot, cellCentre(right.cell.col, right.cell.row));
  assert.equal(craneOf(state, shot), left);
  // A crane scrapped with its beam in the air leaves nobody to draw it from.
  state.machines = [right];
  assert.equal(craneOf(state, shot), undefined);
});

test('a beam leaves from the magnet at the end of the jib, not from the shot', () => {
  const at = { x: 100, y: 200 };
  for (const aim of [0, 1, -2.5]) {
    const tip = jibTip(at, aim);
    const pivot = { x: 100, y: 198 };
    assert.ok(Math.abs(Math.hypot(tip.x - pivot.x, tip.y - pivot.y) - 30) < 1e-9);
    assert.ok(Math.abs(turn(Math.atan2(tip.y - pivot.y, tip.x - pivot.x)) - turn(aim)) < 1e-9);
  }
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

test('the wave button counts every wagon not yet dealt with, down to none', () => {
  const state = newGame('test');
  sendWave(state);
  const all = state.spawns.length;
  assert.equal(waveLeft(state), all);
  let last = all;
  for (let i = 0; i < 60 * 120 && state.phase === 'wave'; i += 1) {
    step(state, DT);
    if (state.phase !== 'wave') break;
    assert.ok(waveLeft(state) <= last);
    last = waveLeft(state);
  }
  assert.ok(last < all);
});

test('a brief reads as sentences on its card', () => {
  assert.equal(sentences('No damage \u2014 everything crawls.'), 'No damage. Everything crawls.');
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
