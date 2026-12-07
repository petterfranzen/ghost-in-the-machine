// A few plain checks on the rules. Run with: npm test

import assert from 'node:assert/strict';
import test from 'node:test';
import { TOWERS } from '../src/config.ts';
import { plots } from '../src/field.ts';
import { newGame, plant, sell, sendWave, upgrade } from '../src/state.ts';
import { step } from '../src/update.ts';

test('a fresh garden has a little nectar and a whole heart', () => {
  const state = newGame('t', 0, 0);
  assert.equal(state.nectar, 75);
  assert.equal(state.vigor, 100);
  assert.equal(state.phase, 'rest');
});

test('planting costs nectar and fills the plot', () => {
  const state = newGame('t', 0, 0);
  const cell = plots()[0];
  assert.equal(plant(state, cell, 'thorn'), true);
  assert.equal(state.nectar, 75 - TOWERS.thorn.cost);
  assert.equal(plant(state, cell, 'thorn'), false);
});

test('digging up refunds part of the cost', () => {
  const state = newGame('t', 0, 0);
  plant(state, plots()[1], 'sundew');
  const tower = state.towers[0];
  const before = state.nectar;
  sell(state, tower.id);
  assert.equal(state.towers.length, 0);
  assert.ok(state.nectar > before);
});

test('growing a defender costs more nectar', () => {
  const state = newGame('t', 0, 0);
  plant(state, plots()[2], 'thorn');
  state.nectar = 500;
  upgrade(state, state.towers[0].id);
  assert.equal(state.towers[0].level, 2);
  assert.ok(state.nectar < 500);
});

test('the same seed and run replay exactly', () => {
  const runA = newGame('seed-9', 0, 0);
  const runB = newGame('seed-9', 0, 0);
  sendWave(runA);
  sendWave(runB);
  for (let i = 0; i < 900; i += 1) {
    step(runA, 1 / 30);
    step(runB, 1 / 30);
  }
  assert.equal(runA.enemies.length, runB.enemies.length);
  assert.equal(runA.nectar, runB.nectar);
  assert.equal(runA.vigor, runB.vigor);
});

test('an unguarded heart eventually wilts and stops', () => {
  const state = newGame('t', 0, 0);
  let steps = 0;
  while (state.phase !== 'lost' && steps < 400_000) {
    steps += 1;
    if (state.phase === 'rest') sendWave(state);
    else step(state, 1 / 30);
  }
  assert.equal(state.phase, 'lost');
  assert.equal(state.vigor, 0);
});
