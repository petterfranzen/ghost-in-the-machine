// What a machine aims at, and where the board's items sit, checked without a
// browser. Run with `npm test`.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { cellCentre } from '../src/config.ts';
import { canPlant, pointAt } from '../src/field.ts';
import { aimTarget, placedAim } from '../src/render.ts';
import { build, newGame, sendWave } from '../src/state.ts';
import { step } from '../src/update.ts';
import { place } from '../src/view.ts';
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
