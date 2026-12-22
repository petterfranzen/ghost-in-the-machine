// The balance, played by the simulator's own players on a few seeds. The full table
// is `npm run sim`; this only keeps the promises a player would notice.

import assert from 'node:assert/strict';
import test from 'node:test';

import { HABITS } from '../tools/simulate.ts';
import { play } from '../tools/players.ts';

const SEEDS = 9;
/** Waves cleared by a named player, worst first. */
const waves = (name: string): number[] => {
  const habit = HABITS.find((h) => h.name.startsWith(name));
  assert.ok(habit, name);
  return Array.from({ length: SEEDS }, (_, i) => play(`yard-${i}`, habit, 30).state.tally.cleared).sort((a, b) => a - b);
};
const middle = (list: number[]): number => list[Math.floor(list.length / 2)];

test('the first waves are friendly, and a first run ends around waves 10 to 15', () => {
  const first = waves('First run');
  assert.ok(first[0] >= 7, String(first));
  assert.ok(middle(first) >= 9 && middle(first) <= 15, String(first));
});

test('a careless layout at the entrance ends sooner than a sensible one', () => {
  assert.ok(middle(waves('Careless')) + 3 <= middle(waves('Sensible')));
});

test('no single machine will do, and calling every wave at once is a mistake', () => {
  const sensible = middle(waves('Sensible'));
  for (const name of ['Only shoe', 'Only crane', 'Only caps', 'Calls every wave at once']) assert.ok(middle(waves(name)) + 3 <= sensible, name);
});

test('what the machines go for matters', () => {
  assert.ok(middle(waves('Aims well')) >= middle(waves('Aims badly')) + 3);
});

test('the layout that stood at wave 13 no longer coasts through it', () => {
  const habit = HABITS.find((h) => h.name.startsWith('Sixteen')) as (typeof HABITS)[number];
  // Under the old rules it stood at wave 13 with 96 sheds of 100.
  const left = Array.from({ length: SEEDS }, (_, i) => play(`yard-${i}`, habit, 13).state).map((s) => (s.tally.cleared < 13 ? 0 : s.condition));
  assert.ok(middle(left.sort((a, b) => a - b)) <= 70, String(left));
});
