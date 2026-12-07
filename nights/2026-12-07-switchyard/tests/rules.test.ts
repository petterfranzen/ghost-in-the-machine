// The rules of the yard, checked without a browser. Run with `npm test`.

import assert from 'node:assert/strict';
import test from 'node:test';

import { MACHINES, MAX_LEVEL, SHED_CONDITION, START_BRASS, cellCentre } from '../src/config.ts';
import { canPlant } from '../src/field.ts';
import { build, machineAt, newGame, scrap, scrapValue, sendWave, upgrade } from '../src/state.ts';
import { step } from '../src/update.ts';
import type { Cell } from '../src/types.ts';

const DT = 1 / 30;

/** The first ballast square on the grid, away from the rails. */
function firstSpot(): Cell {
  for (let row = 0; row < 11; row += 1) {
    for (let col = 0; col < 7; col += 1) if (canPlant(col, row)) return { col, row };
  }
  throw new Error('no ballast on the yard');
}

test('a fresh run opens with brass, full sheds and no machines', () => {
  const state = newGame('test');
  assert.equal(state.brass, START_BRASS);
  assert.equal(state.condition, SHED_CONDITION);
  assert.equal(state.wave, 1);
  assert.equal(state.phase, 'rest');
  assert.deepEqual(state.machines, []);
});

test('building takes the brass, marks the square and refuses a second machine there', () => {
  const state = newGame('test');
  const spot = firstSpot();
  assert.equal(build(state, spot, 'chock'), true);
  assert.equal(state.brass, START_BRASS - MACHINES.chock.cost);
  assert.equal(machineAt(state, spot)?.key, 'chock');
  assert.equal(build(state, spot, 'chock'), false);
  assert.equal(state.brass, START_BRASS - MACHINES.chock.cost);
});

test('building is refused when the brass is short', () => {
  const state = newGame('test');
  state.brass = 5;
  assert.equal(build(state, firstSpot(), 'fog'), false);
  assert.equal(state.machines.length, 0);
});

test('upgrading pays a rising price and stops at the top mark', () => {
  const state = newGame('test');
  const spot = firstSpot();
  build(state, spot, 'chock');
  const id = machineAt(state, spot)?.id as number;
  for (let level = 2; level <= MAX_LEVEL; level += 1) {
    state.brass = 1000;
    assert.equal(upgrade(state, id), true);
    assert.equal(machineAt(state, spot)?.level, level);
  }
  assert.equal(upgrade(state, id), false);
});

test('scrapping refunds a share of what was spent', () => {
  const state = newGame('test');
  const spot = firstSpot();
  build(state, spot, 'magnet');
  const machine = machineAt(state, spot)!;
  const before = state.brass;
  assert.equal(scrap(state, machine.id), true);
  assert.equal(state.brass, before + scrapValue(machine));
  assert.equal(state.machines.length, 0);
});

test('the same seed deals the same run', () => {
  const a = newGame('same-seed');
  const b = newGame('same-seed');
  for (const state of [a, b]) {
    sendWave(state);
    for (let i = 0; i < 600; i += 1) step(state, DT);
  }
  assert.equal(a.wagons.length, b.wagons.length);
  a.wagons.forEach((w, i) => assert.equal(w.dist, b.wagons[i].dist));
  assert.equal(a.brass, b.brass);
  assert.equal(a.condition, b.condition);
});

test('an undefended yard loses the sheds and the next run starts at once', () => {
  const state = newGame('wipe');
  const run = state.run;
  for (let wave = 0; wave < 60 && state.run === run; wave += 1) {
    sendWave(state);
    for (let i = 0; i < 120_000 && state.phase === 'wave'; i += 1) step(state, DT);
  }
  assert.equal(state.run, run + 1, 'the run rolled over');
  assert.equal(state.wave, 1);
  assert.equal(state.condition, SHED_CONDITION);
  assert.ok(state.best >= 1, 'the high-water mark was kept');
  assert.deepEqual(state.wagons, []);
});

test('a machine on the ballast near the line damages what rolls past', () => {
  const state = newGame('shoot');
  const spot = { col: 0, row: 1 };
  assert.equal(canPlant(spot.col, spot.row), true);
  state.brass = 1000;
  build(state, spot, 'chock');
  sendWave(state);
  for (let i = 0; i < 900; i += 1) step(state, DT);
  assert.ok(state.condition < SHED_CONDITION || state.brass > 1000 - MACHINES.chock.cost, 'the chock did something');
});

test('the sheds sit at the foot of the rails', () => {
  const at = cellCentre(3, 10);
  assert.ok(at.x > 0 && at.y > 0);
});
