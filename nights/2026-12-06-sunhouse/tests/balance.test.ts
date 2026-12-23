// What the balance promises, on a small sample of runs. `npm run sim` prints
// the whole table. The skilled player thinks for about ten seconds a run.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { HouseId } from '../src/houses.ts';
import { simulate } from '../tools/simulate.ts';
import type { Style } from '../tools/simulate.ts';

test('balance: careless play nearly never wins, sensible play wins about half, bad habits cost, and each house is harder', () => {
  const N = 300;
  const win = (style: Style, house?: HouseId): number => simulate(N, style, house).winRate;
  const sensible = win('sensible');
  assert.ok(sensible > 0.4 && sensible < 0.57, `sensible ${sensible}`);
  assert.ok(win('careless') < 0.05);
  for (const habit of ['never-deliver', 'deliver-now', 'always-clear', 'seeds-only'] as const) assert.ok(win(habit) < sensible - 0.15, habit);
  assert.ok(win('skip-occasions') < sensible - 0.08, 'the occasions are worth their goods');
  assert.ok(win('sensible', 'ruin') < win('sensible', 'north') + 0.02, 'the ruin is the hardest');
  assert.ok(win('sensible', 'north') < sensible - 0.05, 'the north slope is harder than the walled garden');
});

test('balance: a player who looks ahead wins the walled garden far more often than a sensible one', () => {
  const N = 6;
  const skilled = simulate(N, 'skilled').winRate;
  assert.ok(skilled >= 0.66, `skilled ${skilled}`);
});
