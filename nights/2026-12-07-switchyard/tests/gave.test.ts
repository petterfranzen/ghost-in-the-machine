import assert from 'node:assert/strict';
import test from 'node:test';

import { fieldOf } from '../src/field.ts';
import { credit, gifts } from '../src/gave.ts';
import { LEVERS, WHOLE } from '../src/levers.ts';
import { newShift, openLeg } from '../src/shift.ts';
import { build, newGame, sendWave } from '../src/state.ts';
import { step } from '../src/update.ts';

/** A yard with a few machines by the rails, played with waves sent early. */
function play(levers: string[], seconds: number) {
  const state = openLeg(newShift('gave', false, levers));
  state.brass = 9999;
  const keys = ['shoe', 'brake', 'crane', 'caps'] as const;
  fieldOf(state.yard).plots().slice(0, 12).forEach((cell, i) => build(state, cell, keys[i % 4]));
  const names: string[] = [];
  for (let t = 0; t < seconds; t += 0.05) {
    if ((state.sinceOut ?? 0) < 3) sendWave(state);
    step(state, 0.05);
    for (const p of state.pops) if (p.name && !names.includes(p.text)) names.push(p.text);
  }
  return { state, names };
}

test('what a lever did is counted, and its name goes up once', () => {
  const { state, names } = play(['whistle', 'steam', 'coupled', 'spares', 'shoulder', 'rough'], 60);
  const { gave } = state.tally;
  for (const key of ['steam', 'coupled', 'spares', 'rough']) {
    assert.ok(gave[key] > 0, key);
    assert.ok(names.includes(LEVERS[key].name), `${key} is named`);
  }
  assert.equal(new Set(names).size, names.length);
  const dealt = state.machines.reduce((n, m) => n + m.work, 0);
  assert.ok(gave.steam + gave.coupled + gave.rough < dealt, 'and no more than was done');
});

test('no lever, no count', () => {
  const { state, names } = play([], 40);
  assert.deepEqual(state.tally.gave, {});
  assert.deepEqual(names, []);
  assert.deepEqual(newGame('told').tally.gave, {});
});

test('every lever that gives something can be told in words', () => {
  const state = openLeg(newShift('told', false, WHOLE.map((l) => l.key)));
  for (const l of WHOLE) credit(state, l.key, 12, { x: 0, y: 0 });
  assert.ok(gifts(state.tally.gave).length > 20);
  for (const g of gifts(state.tally.gave)) assert.match(g.told, /^12 /);
  assert.deepEqual(gifts({ steam: 0.2 }), []);
});
