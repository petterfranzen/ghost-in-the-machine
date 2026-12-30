// What the yard sounds like, checked without a browser. Run with `npm test`.
//
// Nothing here renders or plays: the two halves worth testing on their own are
// the mixer (how many sounds a busy yard allows) and the setting (off until
// asked for). The cues are read from the real game, frame by frame.

import assert from 'node:assert/strict';
import test from 'node:test';

import { MACHINES, MACHINE_ORDER, WAGONS } from '../src/config.ts';
import { build, evolve, machineAt, mark, newGame, sendWave, upgrade } from '../src/state.ts';
import { RECIPES, SPEC_PITCH, WAGON_PITCH } from '../src/sound/kit.ts';
import { Watch } from '../src/sound/cues.ts';
import { Mixer } from '../src/sound/mixer.ts';
import type { Play } from '../src/sound/mixer.ts';
import { SOUND_KEY, soundPref, soundValue } from '../src/sound/preference.ts';
import { step } from '../src/update.ts';
import type { GameState } from '../src/state.ts';
import type { Cell, Machine, MachineKey, SpecKey, Wagon, WagonKey } from '../src/types.ts';

const DT = 1 / 30;
const SPOT: Cell = { col: 1, row: 1 };
const SPECS = MACHINE_ORDER.flatMap((key: MachineKey) => MACHINES[key].specs);

const rich = (): GameState => {
  const state = newGame('sound');
  state.brass = 100_000;
  return state;
};

let ids = 5000;
const wagon = (key: WagonKey, dist: number, hp = WAGONS[key].hp, more: Partial<Wagon> = {}): Wagon => {
  ids += 1;
  return {
    id: ids, key, route: 0, dist, wave: 1, hp, maxHp: Math.max(hp, WAGONS[key].hp), armor: WAGONS[key].armor, slow: 1, golden: false, bangedAt: -Infinity,
    oiled: false, sheltered: false, heldUntil: 0, heldBy: [], lifts: 0, lift: null, by: 0, dealt: {}, heat: 0, pressed: false, dragUntil: 0,
    shoved: 0, last: null, bounty: 1, squeezed: false, stops: 0, ...more,
  };
};

/** A wave with exactly these wagons in it, placed by hand. */
const roll = (state: GameState, ...wagons: Wagon[]): void => {
  assert.ok(sendWave(state));
  for (const t of state.trains) t.next = t.spawns.length;
  state.wagons = wagons;
};

function place(state: GameState, key: MachineKey, spec: SpecKey | null = null, cell = SPOT): Machine {
  assert.ok(build(state, cell, key));
  const m = machineAt(state, cell) as Machine;
  if (spec) {
    assert.ok(upgrade(state, m.id));
    assert.ok(evolve(state, m.id, spec));
  }
  return m;
}

/** Play a burst of frames and collect every sound the yard asks for. The watch
 *  is taken as it stands, so whatever happens next it has not seen yet counts. */
function listen(state: GameState, frames: number, stop: () => boolean = () => false, watch = new Watch()): Set<string> {
  const heard = new Set<string>();
  for (let i = 0; i < frames && !stop(); i += 1) {
    step(state, DT);
    for (const cue of watch.hear(state, DT)) heard.add(cue.key);
  }
  return heard;
}

/** `ask` that refuses to be null, so the test can read the variation back. */
function play(mixer: Mixer, now: number, key: string, span: number, weight?: 'key' | 'plain' | 'minor'): Play {
  const got = mixer.ask(now, key, span, weight);
  assert.ok(got, `the mixer dropped ${key}`);
  return got as Play;
}

// ---- the setting ------------------------------------------------------------

test('sound is off until the player asks for it, and remembered after that', () => {
  for (const stored of [null, undefined, '', '0', 'true', 'yes']) {
    assert.equal(soundPref(stored), false, String(stored));
  }
  assert.equal(soundPref(soundValue(true)), true);
  assert.equal(soundValue(true), '1');
  assert.equal(soundValue(false), '0');
  assert.equal(soundPref(soundValue(false)), false);
  assert.equal(SOUND_KEY, 'switchyard.sound');
});

// ---- the mixer --------------------------------------------------------------

test('twenty machines firing at once make six sounds, not twenty', () => {
  const mixer = new Mixer(() => 0.5);
  let heard = 0;
  for (let i = 0; i < 20; i += 1) if (mixer.ask(10, `shot-${i}`, 0.3)) heard += 1;
  assert.equal(heard, 6);
  assert.equal(mixer.liveCount(10), 6);
});

test('a wagon into the sheds is heard even in a yard that is already full', () => {
  const mixer = new Mixer(() => 0.5);
  for (let i = 0; i < 9; i += 1) mixer.ask(10, `shot-${i}`, 0.5);
  assert.ok(mixer.ask(10, 'shed', 0.8, 'key'), 'the shed hit was dropped');
  assert.ok(mixer.liveCount(10) <= 8);
});

test('the same sound does not come straight back, and the small ones stop sooner', () => {
  const mixer = new Mixer(() => 0.5);
  assert.ok(mixer.ask(10, 'clank', 0.11, 'minor'));
  assert.equal(mixer.ask(10.01, 'clank', 0.11, 'minor'), null, 'twice in one step');
  assert.ok(mixer.ask(10.2, 'clank', 0.11, 'minor'), 'again after a moment');

  const busy = new Mixer(() => 0.5);
  for (let i = 0; i < 3; i += 1) busy.ask(10 + i * 0.01, `shot-${i}`, 0.9);
  assert.equal(busy.ask(10.5, 'clank', 0.11, 'minor'), null, 'a clank in a busy yard');
  assert.ok(busy.ask(10.5, 'wreck', 0.38), 'a wreck still gets through a busy yard');
});

test('every sound it lets through is varied a little, inside its bounds', () => {
  const span = 0.2;
  const low = play(new Mixer(() => 0), 10, 'spark', span);
  const high = play(new Mixer(() => 1), 10, 'spark', span);
  assert.ok(low.gain < high.gain && low.pitch < high.pitch && low.span < high.span);
  assert.ok(low.gain >= 0.6 && high.gain <= 1);
  assert.ok(low.pitch >= 0.94 && high.pitch <= 1.06);
  assert.ok(low.span >= span * 0.86 - 1e-9 && high.span <= span * 1.14 + 1e-9);

  // A real random source gives two goes at the same sound different shapes.
  const mixer = new Mixer();
  const shapes = new Set([0, 1, 2, 3, 4, 5, 6, 7].map((i) => `${play(mixer, 20 + i, 'thud', span).pitch}`));
  assert.ok(shapes.size > 1, 'every thud came out the same');
});

test('the yard forgets its voices when the tab goes away', () => {
  const mixer = new Mixer(() => 0.5);
  for (let i = 0; i < 6; i += 1) mixer.ask(10, `shot-${i}`, 5);
  assert.equal(mixer.liveCount(10), 6);
  mixer.clear();
  assert.equal(mixer.liveCount(10), 0);
  assert.ok(mixer.ask(10, 'shed', 0.8, 'key'));
});

// ---- the sounds themselves --------------------------------------------------

test('every machine, and every kind of wagon, has a voice of its own', () => {
  for (const key of MACHINE_ORDER) assert.ok(RECIPES[key], `${key} has no sound`);
  for (const spec of SPECS) assert.ok(SPEC_PITCH[spec], `${spec} has no voice`);
  for (const key of Object.keys(WAGONS)) assert.ok(WAGON_PITCH[key as WagonKey], `${key} has no weight`);
  // The sounds the brief names, all of them in the book.
  for (const key of ['clank', 'wreck', 'shed', 'wave', 'early', 'evolve', 'win', 'loss', 'build', 'brake']) {
    assert.ok(RECIPES[key], `no sound for ${key}`);
  }
});

test('the sounds that matter are the ones that get through a full yard', () => {
  assert.equal(RECIPES.shed.weight, 'key');
  assert.equal(RECIPES.win.weight, 'key');
  assert.equal(RECIPES.loss.weight, 'key');
  assert.equal(RECIPES.clank.weight, 'minor');
  assert.equal(RECIPES.build.weight, 'minor');
});

// ---- reading the yard -------------------------------------------------------

test('the first look at a yard hears nothing', () => {
  const state = rich();
  const watch = new Watch();
  assert.deepEqual(watch.hear(state, DT), []);
});

test('listening from the middle of a run starts silent, then hears what is new', () => {
  const state = rich();
  place(state, 'shoe');
  state.tally.cleared = 5;
  const watch = new Watch();
  assert.deepEqual(watch.hear(state, DT), []);
  state.tally.cleared = 6;
  assert.deepEqual(watch.hear(state, DT).map((c) => c.key), ['win']);
});

test('calling a wave while one is out is heard as the early one', () => {
  const state = rich();
  const watch = new Watch();
  watch.hear(state, DT);
  assert.ok(sendWave(state));
  assert.deepEqual(watch.hear(state, DT).map((c) => c.key), ['wave']);
  state.sinceOut = 0; // the first wave is all on the rails
  assert.ok(sendWave(state));
  assert.deepEqual(watch.hear(state, DT).map((c) => c.key), ['early']);
  state.sinceOut = 0;
  assert.ok(sendWave(state, true));
  assert.deepEqual(watch.hear(state, DT).map((c) => c.key), ['wave'], 'and one that comes by itself is not');
});

test('a machine built, improved and made into its own kind each say so', () => {
  const state = rich();
  const watch = new Watch();
  watch.hear(state, DT);
  const m = place(state, 'shoe');
  assert.deepEqual(watch.hear(state, DT).map((c) => c.key), ['build']);
  m.level += 1;
  assert.deepEqual(watch.hear(state, DT).map((c) => c.key), ['upgrade']);
  m.spec = 'twin';
  assert.deepEqual(watch.hear(state, DT).map((c) => c.key), ['evolve']);
});

test('what the drawing shows, the yard says: a wreck and a wagon into the sheds', () => {
  const state = rich();
  const watch = new Watch();
  watch.hear(state, DT);
  mark(state, 'wreck', 4, 4, { wagon: 'skate' });
  mark(state, 'leak', 5, 5);
  assert.deepEqual(watch.hear(state, DT).map((c) => c.key), ['wreck', 'shed']);
  assert.deepEqual(watch.hear(state, DT), [], 'the same mark twice');
});

test('a run that ends is heard as a loss, once', () => {
  const state = rich();
  const watch = new Watch();
  watch.hear(state, DT);
  state.phase = 'over';
  assert.deepEqual(watch.hear(state, DT).map((c) => c.key), ['loss']);
  assert.deepEqual(watch.hear(state, DT), []);
});

test('a real wave through a real yard makes the sounds of what it does', () => {
  const state = rich();
  place(state, 'shoe');
  // Take the yard as it stands first, so the wave that goes out next is heard.
  const watch = new Watch();
  watch.hear(state, DT);
  roll(state, wagon('box', 3, 60), wagon('skate', 1.5, 20), wagon('well', 1.2, 6));
  const heard = listen(state, 600, () => state.wagons.length === 0, watch);
  assert.ok(heard.has('wave'), 'the wave going out');
  assert.ok(heard.has('shoe'), 'the shoe letting go');
  assert.ok(heard.has('clank'), 'buffers meeting');
  const landed = ['spark', 'thud', 'bang', 'derail', 'set', 'wreck'].filter((key) => heard.has(key));
  assert.ok(landed.length > 0, 'nothing landed');
  assert.ok(landed.includes('wreck'), 'a wagon stopped');
});

test('a wagon into the sheds is heard from the yard itself, not just a mark', () => {
  const state = rich();
  // Nothing on the ballast: the wagon runs the whole line and hits the sheds.
  const watch = new Watch();
  roll(state, wagon('box', 12, 400));
  const heard = listen(state, 900, () => state.wagons.length === 0, watch);
  assert.ok(heard.has('shed'), [...heard].join(','));
});
