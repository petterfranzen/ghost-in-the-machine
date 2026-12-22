// The effects, checked without a browser: that they leave the rules alone, and
// that 2x really is two steps a frame rather than one long one. Run `npm test`.

import assert from 'node:assert/strict';
import test from 'node:test';

import { MACHINES } from '../src/config.ts';
import { pathProgress, plots } from '../src/field.ts';
import * as fx from '../src/fx.ts';
import { build, newGame, sendWave, upgrade } from '../src/state.ts';
import { step } from '../src/update.ts';
import type { GameState } from '../src/state.ts';
import type { Cell, MachineKey } from '../src/types.ts';

const DT = 1 / 60;
const SPEND_LIMIT = 16;
const WAVE_LIMIT = 20;

/** Ballast squares, most useful first: those nearest the middle of the run. */
function spots(): Cell[] {
  const closeness = (cell: Cell): number => Math.abs(pathProgress(cell.col, cell.row) - 0.55);
  return plots().slice().sort((a, b) => closeness(a) - closeness(b));
}

/** A canvas that counts the circles drawn on it, for the reduced-motion check. */
function tally(): { ctx: CanvasRenderingContext2D; arcs: () => number } {
  let arcs = 0;
  const noop = (): void => {};
  const ctx = {
    fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1,
    fillRect: noop, beginPath: noop, arc: (): void => { arcs += 1; }, fill: noop, stroke: noop,
    save: noop, restore: noop, translate: noop, rotate: noop, scale: noop, roundRect: noop,
  } as unknown as CanvasRenderingContext2D;
  return { ctx, arcs: () => arcs };
}

/** The rules have nothing to say about any of this: only the drawing reads it. */
const PEN = { place: (v: { x: number; y: number }) => v, mark: (): void => {}, scale: 1, wide: false };

interface Run {
  snap: string;
  frames: number;
  wave8: number;
  arcs: number;
}

/** Everything about a run the effects could possibly disturb. */
function snap(state: GameState): string {
  return JSON.stringify({
    run: state.run, wave: state.wave, brass: state.brass, condition: state.condition,
    phase: state.phase, elapsed: Number(state.elapsed.toFixed(6)), spawnIndex: state.spawnIndex,
    wagons: state.wagons.map((w) => [w.id, w.key, Number(w.dist.toFixed(6)), w.hp, w.golden]),
    machines: state.machines.map((m) => [m.id, m.key, m.level, m.cell.col, m.cell.row]),
    shots: state.shots.map((s) => [s.x.toFixed(4), s.y.toFixed(4), s.tx.toFixed(4), s.ty.toFixed(4), s.kind]),
  });
}

/** Spend as the simulator does: the next square in the rotation, else upgrade. */
function spend(state: GameState, order: MachineKey[], plotOrder: Cell[], cursor: { i: number }): void {
  for (;;) {
    const target = plotOrder[cursor.i];
    const key = order[cursor.i % order.length];
    if (target && cursor.i < SPEND_LIMIT && MACHINES[key].cost <= state.brass && build(state, target, key)) {
      cursor.i += 1;
      continue;
    }
    const cheapest = state.machines.slice().sort((a, b) => MACHINES[a.key].cost - MACHINES[b.key].cost)[0];
    if (cheapest && upgrade(state, cheapest.id)) continue;
    return;
  }
}

/** A run's numbers, how many frames it took, and how long wave 8 lasted in frames. */
function play(withFx: boolean, speed: number, seconds: number): Run {
  const state = newGame('a', 0, 0);
  const order: MachineKey[] = ['chock', 'magnet', 'fog', 'sander'];
  const plotOrder = spots();
  const cursor = { i: 0 };
  const { ctx, arcs } = tally();
  const total = Math.round(seconds / DT);
  let steps = 0;
  let frames = 0;
  let start = -1;
  let end = -1;
  while (steps < total) {
    // A step is a step: 2x plays the same ones, twice a frame.
    for (let k = 0; k < speed; k += 1) {
      spend(state, order, plotOrder, cursor);
      if (state.wave <= WAVE_LIMIT) sendWave(state);
      step(state, DT);
      steps += 1;
    }
    if (withFx) {
      fx.update(state, DT * speed, false);
      fx.draw(ctx, PEN, state);
    }
    const running = state.wave === 8 && state.phase === 'wave';
    if (running && start < 0) start = frames;
    if (start >= 0 && end < 0 && !running) end = frames;
    frames += 1;
  }
  return { snap: snap(state), frames, wave8: end - start, arcs: arcs() };
}

test('sixty seconds of seed a is the same run with the effects and without them', () => {
  const plain = play(false, 1, 60);
  const drawn = play(true, 1, 60);
  assert.equal(drawn.snap, plain.snap);
  assert.ok(drawn.arcs > 0, 'the effects drew something to compare');
});

test('2x takes two steps a frame, so wave 8 lasts half the frames', () => {
  const one = play(false, 1, 120);
  const two = play(false, 2, 120);
  assert.ok(one.wave8 > 0 && two.wave8 > 0, `wave 8 ran in both runs (${one.wave8}, ${two.wave8})`);
  const ratio = two.wave8 / one.wave8;
  assert.ok(Math.abs(ratio - 0.5) <= 0.05, `wave 8 took ${one.wave8} frames at 1x, ${two.wave8} at 2x`);
});

test('the same seed is the same run at 1x and 2x, stepped with the same dt', () => {
  assert.equal(play(false, 2, 30).snap, play(false, 1, 30).snap);
  assert.equal(play(true, 2, 30).snap, play(true, 1, 30).snap);
});

test('the yard settles with a fixed dt: 2x is the same steps, half the frames', () => {
  const one = play(false, 1, 30);
  const two = play(false, 2, 30);
  assert.equal(two.snap, one.snap);
  assert.ok(Math.abs(two.frames * 2 - one.frames) <= 2, `frames ${one.frames} at 1x, ${two.frames} at 2x`);
});

