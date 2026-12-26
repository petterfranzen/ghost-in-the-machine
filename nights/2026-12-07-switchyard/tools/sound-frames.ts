// A late wave, timed. Twenty machines on the plots, a wave sent while they are
// all standing, and every frame measured — the same step and the same draw the
// page does, with the sound on top when it is asked for.
//
// Not part of the game: this is how the cost of the sound was measured.
//
//   npx esbuild tools/sound-frames.ts --bundle --format=iife --target=es2020 \
//     --define:SOUND=true --outfile=tools/sound-frames.js
//   # open tools/sound-frames.html, press the button, read the console
//
// Building the same harness against an older checkout with --define:SOUND=false
// times the same wave with nothing new in the frame loop.

declare const SOUND: boolean;

import { EVOLUTIONS, MACHINE_ORDER } from '../src/config.ts';
import { fieldOf } from '../src/field.ts';
import { build, evolve, machineAt, newGame, sendWave, upgrade } from '../src/state.ts';
import { render } from '../src/render.ts';
import { step } from '../src/update.ts';
import { BLEED, isWide } from '../src/view.ts';
import { Watch } from '../src/sound/cues.ts';
import { Engine } from '../src/sound/engine.ts';
import { Mixer } from '../src/sound/mixer.ts';
import { RECIPES } from '../src/sound/kit.ts';
import type { GameState } from '../src/state.ts';
import type { Cell, Machine, MachineKey, SpecKey } from '../src/types.ts';

/** One frame of the page, in seconds. The page runs on real frames; a frame
 *  here is a sixtieth of a second, which is what every number below is per. */
const FRAME = 1 / 60;
/** The wave sent: by then a run has twenty machines and the waves are heavy. */
const WAVE = 12;
/** Twenty machines, the number the brief names. */
const MACHINES_ON_PLOTS = 20;

/** One entry of `EVOLUTIONS` whose kind is this machine's. */
const specFor = (key: MachineKey, n: number): SpecKey => {
  const mine = (Object.keys(EVOLUTIONS) as SpecKey[]).filter((s) => EVOLUTIONS[s].from === key);
  return mine[n % mine.length];
};

/** Every kind of machine on the yard's plots, some of them improved, some of
 *  them turned into one of their two kinds: what a late run looks like. */
function lateYard(): GameState {
  const state = newGame('sound-frames');
  state.brass = 10_000_000;
  const plots = fieldOf(state.yard).plots().slice(0, MACHINES_ON_PLOTS);
  plots.forEach((cell: Cell, i: number) => {
    const key = MACHINE_ORDER[i % MACHINE_ORDER.length];
    if (!build(state, cell, key)) return;
    const m = machineAt(state, cell) as Machine;
    if (i % 3 === 0) upgrade(state, m.id);
    if (i % 4 === 0) {
      upgrade(state, m.id);
      upgrade(state, m.id);
      evolve(state, m.id, specFor(key, i));
    }
  });
  state.wave = WAVE;
  sendWave(state);
  return state;
}

interface Timing {
  sound: boolean;
  fast: boolean;
  frames: number;
  /** Milliseconds a frame takes: the plain middle of them, the average, the
   *  slow one in twenty, the worst. The machine this was measured on runs on a
   *  fraction of a core, so the tail is the sandbox, not the game. */
  p50: number;
  mean: number;
  p95: number;
  worst: number;
  /** Sounds the yard asked for over the whole run, and how many it let through. */
  asked: number;
  played: number;
  /** Milliseconds a frame the sound itself takes: reading the yard, the mixer,
   *  and handing each sound the browser lets through to the graph. */
  soundMean: number;
  running: string;
}

const round = (n: number): number => Math.round(n * 1000) / 1000;
const quantile = (sorted: number[], q: number): number => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];

/** The frame loop, without the page: step, hear, draw. */
function time(state: GameState, sound: boolean, fast: boolean, frames: number, ctx: CanvasRenderingContext2D): Timing {
  const watch = new Watch();
  const mixer = new Mixer();
  const engine = sound ? new Engine(new AudioContext({ latencyHint: 'interactive' })) : null;
  engine?.open();
  const speed = fast ? 2 : 1;
  let asked = 0;
  let played = 0;
  let heard = 0;
  const times: number[] = [];
  for (let i = 0; i < frames; i += 1) {
    const t0 = performance.now();
    for (let n = 0; n < speed; n += 1) step(state, FRAME);
    if (engine) {
      const s0 = performance.now();
      for (const cue of watch.hear(state, FRAME * speed)) {
        asked += 1;
        const recipe = RECIPES[cue.key];
        const play = recipe && mixer.ask(engine.now(), cue.key, recipe.span, recipe.weight);
        if (play) {
          played += 1;
          engine.play(cue.key, play, cue.pitch);
        }
      }
      heard += performance.now() - s0;
    }
    render(ctx, state, false, { wide: isWide(), lw: 420 + 2 * BLEED, lh: 660 + 2 * BLEED });
    times.push(performance.now() - t0);
  }
  const sorted = [...times].sort((a, b) => a - b);
  return {
    sound, fast, frames, running: engine ? engine.state() : 'off', asked, played,
    soundMean: round(heard / frames),
    p50: round(quantile(sorted, 0.5)),
    mean: round(sorted.reduce((a, b) => a + b, 0) / sorted.length),
    p95: round(quantile(sorted, 0.95)),
    worst: round(sorted[sorted.length - 1]),
  };
}

/** A few frames of each thing first, so what is timed is not a first run
 *  through the drawing and the sound while the browser is still warming up. */
const WARMUP = 120;

/** Time a late wave with the sound off and, when the build has it, on. */
function measure(frames: number, width: number, height: number): Timing[] {
  const canvas = document.getElementById('stage') as HTMLCanvasElement;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  time(lateYard(), false, true, WARMUP, ctx);
  const out = [time(lateYard(), false, true, frames, ctx)];
  if (SOUND) {
    time(lateYard(), true, true, WARMUP, ctx);
    out.push(time(lateYard(), true, true, frames, ctx));
  }
  return out;
}

(window as unknown as { soundFrames: typeof measure }).soundFrames = measure;
