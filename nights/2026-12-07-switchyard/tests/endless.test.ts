// Endless: which yards are open, and what older saves keep.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readOpen, writeOpen } from '../src/endless.ts';
import { HEAVY_AFTER, HEAVY_SAY, heavyFor } from '../src/config.ts';
import { fieldOf } from '../src/field.ts';
import { build, canEvolve, canSend, evolve, newGame, sendWave, upgrade } from '../src/state.ts';
import { step } from '../src/update.ts';
import type { MachineKey, SpecKey } from '../src/types.ts';
import { YARD_ORDER } from '../src/yards.ts';

test('a new player starts with no yard open, and that is remembered', () => {
  assert.deepEqual(readOpen('', false), []);
  assert.deepEqual(readOpen(writeOpen([]), true), [], 'a first shift later is not taken for an old save');
});

test('whoever played before there was a list keeps all six', () => {
  assert.deepEqual(readOpen('', true), YARD_ORDER);
});

test('a yard that opens stays open, and what is no yard is dropped', () => {
  assert.deepEqual(readOpen(writeOpen(['corners', 'hairpin']), true), ['hairpin', 'corners']);
  assert.deepEqual(readOpen('hairpin,nowhere,hairpin', false), ['hairpin']);
});

test('Endless ends: a yard full of the best there is falls late, and the waves up to 25 are as they were', () => {
  for (let n = 1; n <= HEAVY_AFTER; n += 1) assert.equal(heavyFor(n), 1);
  assert.ok(heavyFor(HEAVY_AFTER + 1) < 1);
  const crew: [MachineKey, SpecKey][] = [['shoe', 'derail'], ['brake', 'clasp'], ['caps', 'charge']];
  const s = newGame('full', 0, { yard: 'hairpin' });
  s.brass = 1e9;
  for (const cell of fieldOf('hairpin').plots()) {
    const [key, spec] = crew[s.machines.length % crew.length];
    if (!build(s, cell, key)) continue;
    const m = s.machines[s.machines.length - 1];
    while (!canEvolve(m)) assert.ok(upgrade(s, m.id));
    assert.ok(evolve(s, m.id, spec) && upgrade(s, m.id));
  }
  s.wave = HEAVY_AFTER - 2;
  let said = false;
  for (let t = 0; t < 45 * 60 && s.phase !== 'over'; t += 1 / 30) {
    if (canSend(s)) sendWave(s);
    step(s, 1 / 30);
    said ||= s.waiting.sign === HEAVY_SAY;
  }
  assert.equal(s.phase, 'over');
  assert.ok(s.wave > HEAVY_AFTER && s.wave < 60, `it fell in wave ${s.wave}`);
  assert.ok(said, 'and the player is told');
});
