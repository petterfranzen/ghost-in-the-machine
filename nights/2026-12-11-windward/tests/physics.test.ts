// The flight model's promises: it is deterministic, a bank turns you the way
// the HUD says, and still air always costs height.

import test from 'node:test';
import assert from 'node:assert/strict';
import { makeGlider, PHYS, sinkRate, stepGlider, type Control } from '../src/physics.ts';

const NEUTRAL: Control = { bank: 0, pitch: 0 };

test('the same step twice gives the same glider', () => {
  const a = makeGlider(0, 200, 0, 0.4);
  const b = makeGlider(0, 200, 0, 0.4);
  for (let i = 0; i < 400; i += 1) {
    stepGlider(a, { bank: 0.6, pitch: 0.2 }, 1.5, 1 / 60);
    stepGlider(b, { bank: 0.6, pitch: 0.2 }, 1.5, 1 / 60);
  }
  assert.deepEqual(
    [a.x, a.y, a.z, a.v, a.heading, a.bank, a.pitch],
    [b.x, b.y, b.z, b.v, b.heading, b.bank, b.pitch],
  );
});

test('a right bank turns the heading down, a left bank turns it up', () => {
  const right = makeGlider(0, 200, 0, 0);
  const left = makeGlider(0, 200, 0, 0);
  for (let i = 0; i < 120; i += 1) {
    stepGlider(right, { bank: 1, pitch: 0 }, 0, 1 / 60);
    stepGlider(left, { bank: -1, pitch: 0 }, 0, 1 / 60);
  }
  assert.ok(right.heading < -0.5, `right bank should turn the nose down, got ${right.heading}`);
  assert.ok(left.heading > 0.5, `left bank should turn the nose up, got ${left.heading}`);
});

test('speed stays inside the wing’s range', () => {
  const diving = makeGlider(0, 900, 0, 0);
  const stalled = makeGlider(0, 900, 0, 0);
  for (let i = 0; i < 600; i += 1) {
    stepGlider(diving, { bank: 0, pitch: -1 }, 0, 1 / 60);
    stepGlider(stalled, { bank: 0, pitch: 1 }, 0, 1 / 60);
  }
  assert.ok(diving.v <= PHYS.vMax + 1e-9 && diving.v >= PHYS.vMin - 1e-9);
  assert.ok(stalled.v >= PHYS.vMin - 1e-9);
});

test('still air always costs height', () => {
  for (const v of [10, 14, 18, 24]) {
    const g = makeGlider(0, 500, 0, 0);
    g.v = v;
    g.pitch = PHYS.pitchTrim;
    assert.ok(sinkRate(g, 0) < 0, `level flight at ${v} m/s should sink`);
  }
});

test('rise overcomes the sink and a steep bank costs extra height', () => {
  const g = makeGlider(0, 500, 0, 0);
  g.v = 15;
  g.pitch = PHYS.pitchTrim;
  assert.ok(sinkRate(g, 6) > 3, 'a strong column should climb at metres per second');
  const level = sinkRate(g, 2.5);
  g.bank = PHYS.maxBank;
  assert.ok(sinkRate(g, 2.5) < level, 'banking hard in weak lift should sink more');
});
