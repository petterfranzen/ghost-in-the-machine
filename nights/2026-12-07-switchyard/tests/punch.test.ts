// What a working machine shows: the blow each mark carries, and how wagons and
// machines move because of it. None of it is read by a rule. Run with `npm test`.

import assert from 'node:assert/strict';
import test from 'node:test';

import { COCKED, DRIVE, KNOCK, bleed, hardest, knock, knocks, press, stroke } from '../src/punch.ts';
import { build, newGame, sendWave } from '../src/state.ts';
import { step } from '../src/update.ts';
import { fieldOf } from '../src/field.ts';
import type { Hit, Mark } from '../src/types.ts';
import type { MachineKey } from '../src/types.ts';

const hit = (id: number, power: number, over: Partial<Hit> = {}): Hit => ({ id, power, glance: false, cracked: false, ...over });
const mark = (age: number, hits: Hit[]): Mark => ({ kind: 'hit', x: 0, y: 0, age, by: 1, look: 'shoe', from: null, hits }) as unknown as Mark;

test('a machine drives forward as it fires and is drawn back before the next', () => {
  const [from, period] = [0.001, 1];
  let most = -Infinity;
  for (let t = from; t < period; t += 0.01) most = Math.max(most, stroke(period - t, period));
  assert.ok(most > DRIVE * 0.9);
  assert.equal(stroke(0, period), COCKED);
  assert.ok(Math.abs(stroke(0.001, period) - COCKED) < 0.1);
  assert.ok(Math.abs(stroke(0.5, period)) < 0.01, 'still between strokes');
});

test('a knock and a press start and end where the wagon stands', () => {
  for (const f of [knock, press]) {
    assert.equal(f(0), 0);
    assert.ok(Math.abs(f(0.04) - 1) < 1e-9);
    assert.ok(Math.abs(f(KNOCK)) < 1e-9);
    assert.equal(f(-1), 0);
  }
});

test('a wagon shows one blow at a time, the strongest still going', () => {
  const weak = mark(0, [hit(7, 0.1)]);
  const strong = mark(0.05, [hit(7, 0.9), hit(8, 0.2)]);
  const old = mark(KNOCK, [hit(9, 1)]);
  const shown = knocks([weak, strong, old]);
  assert.equal(shown.get(7)?.mark, strong);
  assert.equal(shown.get(8)?.hit.power, 0.2);
  assert.equal(shown.has(9), false);
});

test('strength just lost stays on the bar a moment, then runs out', () => {
  let was = bleed({ from: 1, held: 0 }, 1, 0.016);
  was = bleed(was, 0.5, 0.1);
  assert.equal(was.from, 1);
  for (let i = 0; i < 60; i++) was = bleed(was, 0.5, 1 / 30);
  assert.equal(was.from, 0.5);
  assert.equal(bleed({ from: 1, held: 0 }, 0.5, Infinity).from, 0.5, 'at once with reduced motion');
});

test('a mark is a glance only if every blow on it slid off', () => {
  assert.equal(hardest(mark(0, [hit(1, 0.1, { glance: true }), hit(2, 0.4)])).glance, false);
  assert.equal(hardest(mark(0, [hit(1, 0.1, { glance: true })])).glance, true);
  assert.equal(hardest(mark(0, [])).glance, false);
});

test('every blow in a run says who struck, whom, and how hard', () => {
  for (const key of ['shoe', 'crane', 'caps'] as MachineKey[]) {
    const s = newGame('punch', 0, { yard: 'hairpin' });
    s.brass = 1e6;
    for (const cell of fieldOf('hairpin').plots().slice(0, 6)) build(s, cell, key);
    sendWave(s);
    let seen = 0;
    for (let i = 0; i < 30 * 40; i++) {
      step(s, 1 / 30);
      for (const m of s.marks) for (const h of m.hits) {
        seen += 1;
        assert.ok(h.power >= 0 && h.power <= 1, `${key}: power ${h.power}`);
        assert.ok(s.machines.some((x) => x.id === m.by), `${key}: nobody struck`);
      }
    }
    assert.ok(seen > 0, `${key} never struck`);
  }
});
