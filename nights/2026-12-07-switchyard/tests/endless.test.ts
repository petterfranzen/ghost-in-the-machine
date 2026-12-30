// Endless: which yards are open, and what older saves keep.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readOpen, writeOpen } from '../src/endless.ts';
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
