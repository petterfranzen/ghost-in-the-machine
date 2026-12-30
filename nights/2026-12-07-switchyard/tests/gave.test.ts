import assert from 'node:assert/strict';
import test from 'node:test';

import { fieldOf } from '../src/field.ts';
import { credit, gifts, report } from '../src/gave.ts';
import { LEVERS, WHOLE, notchesOf } from '../src/levers.ts';
import { newShift, openLeg, rulesFor } from '../src/shift.ts';
import { build, costOf, mendSheds, newGame, sendWave } from '../src/state.ts';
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

/** A shift with these levers and tickets. */
const at = (levers: string[], picks: string[]) => {
  const shift = newShift('own', false, levers);
  shift.picks = picks;
  return openLeg(shift);
};

test('what a ticket does is not put down to a lever', () => {
  const night = notchesOf('nightshift').map((l) => l.key);
  const mended = at(['sandbags', ...night], ['fitters']);
  mended.condition = 50;
  mendSheds(mended, 'mend', 'nightshift');
  assert.deepEqual([mended.condition, mended.tally.gave.nightshift], [61, 3]);
  // Shed fitters alone would have made them whole.
  mended.condition = 95;
  mendSheds(mended, 'mend', 'nightshift');
  assert.deepEqual([mended.condition, mended.tally.gave.nightshift], [100, 3]);

  const crew = at(['spares', 'daylabour'], ['bigcrew']);
  crew.brass = 9999;
  const plots = fieldOf(crew.yard).plots();
  for (let i = 0; i < 3; i += 1) build(crew, plots[i], 'shoe');
  assert.equal(crew.tally.gave.daylabour ?? 0, 0);
  assert.match(report(crew, ['daylabour'])[0].told, /did nothing: your ticket Big crew/);

  const alone = at(['spares', 'daylabour'], []);
  alone.brass = 9999;
  build(alone, plots[0], 'shoe');
  const saved = costOf({ ...alone, rules: alone.rules.without('daylabour') }, 'shoe') - costOf(alone, 'shoe');
  build(alone, plots[1], 'shoe');
  assert.ok(saved > 0);
  assert.equal(alone.tally.gave.daylabour, saved);
});

test('rules without a lever are the rules of the shift that never had it', () => {
  const mine = newShift('own', false, ['whistle', 'steam', 'swept']);
  mine.picks = ['overtime'];
  const plain = newShift('own', false, ['whistle', 'swept']);
  plain.picks = ['overtime'];
  const flat = (r: ReturnType<typeof rulesFor>) => ({ ...r, without: null });
  const rules = rulesFor(mine);
  assert.deepEqual(flat(rules.without('steam')), flat(rulesFor(plain)));
  assert.equal(rules.without('steam'), rules.without('steam'));
});

test('the lever thrown last is always told of, and why when it did nothing', () => {
  const { state } = play(['whistle', 'steam', 'spares', 'coupled', 'sanded'], 40);
  const newest = report(state, ['spares', 'steam']);
  assert.deepEqual(newest.slice(0, 2).map((g) => g.key), ['steam', 'spares']);
  assert.ok(newest.length <= 3 && new Set(newest.map((g) => g.key)).size === newest.length);

  // Nothing was built and no wave sent: every one of them can still say something.
  const idle = openLeg(newShift('idle', false, WHOLE.map((l) => l.key)));
  for (const l of WHOLE) {
    const [one] = report(idle, [l.key]);
    assert.equal(one.key, l.key);
    assert.match(one.told, l.line === 'office' ? /^(gave|made|lets) / : /^did nothing: [a-z ]+$/);
  }
  build(idle, fieldOf(idle.yard).plots()[0], 'crane');
  assert.match(report(idle, ['sanded'])[0].told, /no drag shoe stood beside a brake/);
  assert.match(report(idle, ['redlight'])[0].told, /no wagon came close/);
  // Not in this yard's rules: it was thrown while the yard was on.
  assert.deepEqual(report(play([], 5).state, ['steam']), []);
  const half = openLeg(newShift('half', false, ['spares', 'shoulder']));
  assert.deepEqual(report(half, ['shoulder2']), []);
});
