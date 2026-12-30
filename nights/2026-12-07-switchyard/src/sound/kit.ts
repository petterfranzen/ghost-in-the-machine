import type { SpecKey, WagonKey } from '../types.ts';

/** How much a sound matters when the yard is busy. A `key` sound is always
 *  heard, a `plain` one gives way to a full yard, a `minor` one sooner still. */
export type Weight = 'key' | 'plain' | 'minor';

/** One oscillator in a sound. */
export interface Part {
  wave: OscillatorType;
  /** Where the part starts, in hertz. */
  hz: number;
  /** Slid to this frequency over the part's fall, when given. */
  to?: number;
  gain: number;
  /** Seconds the part takes to fall silent. */
  fall: number;
  /** Seconds after the cue before this part starts. */
  at?: number;
}

/** A grain of noise, filtered into a band: the scrape in an iron sound. */
export interface Grain {
  gain: number;
  fall: number;
  /** The band sweeps from this frequency to that one. */
  band: [number, number];
  at?: number;
}

export interface Recipe {
  parts: Part[];
  grain?: Grain;
  /** How long the sound holds a voice while it rings. */
  span: number;
  weight: Weight;
}

/** Every sound the yard makes, in code — no files, nothing sampled. Calm on
 *  purpose: short, low, and (except a shed hit) quiet. */
export const RECIPES: Record<string, Recipe> = {
  // ---- the machines letting go
  shoe: {
    parts: [{ wave: 'triangle', hz: 320, to: 210, gain: 0.16, fall: 0.10 }],
    grain: { gain: 0.13, fall: 0.09, band: [1800, 900] },
    span: 0.12,
    weight: 'plain',
  },
  crane: {
    parts: [{ wave: 'sawtooth', hz: 96, to: 140, gain: 0.10, fall: 0.18 }],
    grain: { gain: 0.09, fall: 0.16, band: [420, 260] },
    span: 0.20,
    weight: 'plain',
  },
  caps: {
    parts: [{ wave: 'triangle', hz: 240, to: 170, gain: 0.16, fall: 0.08 }],
    span: 0.09,
    weight: 'plain',
  },
  // ---- what a machine's work sounds like when it lands
  spark: {
    parts: [
      { wave: 'triangle', hz: 760, to: 620, gain: 0.13, fall: 0.16 },
      { wave: 'sine', hz: 1520, gain: 0.05, fall: 0.10 },
    ],
    grain: { gain: 0.10, fall: 0.06, band: [3200, 1600] },
    span: 0.18,
    weight: 'plain',
  },
  thud: {
    parts: [{ wave: 'sine', hz: 86, to: 52, gain: 0.30, fall: 0.26 }],
    grain: { gain: 0.14, fall: 0.14, band: [300, 120] },
    span: 0.30,
    weight: 'plain',
  },
  bang: {
    parts: [{ wave: 'sine', hz: 150, to: 62, gain: 0.26, fall: 0.28 }],
    grain: { gain: 0.26, fall: 0.22, band: [1400, 180] },
    span: 0.30,
    weight: 'plain',
  },
  derail: {
    parts: [
      { wave: 'sawtooth', hz: 220, to: 150, gain: 0.10, fall: 0.30 },
      { wave: 'triangle', hz: 96, gain: 0.14, fall: 0.22, at: 0.06 },
    ],
    grain: { gain: 0.12, fall: 0.34, band: [2400, 700] },
    span: 0.40,
    weight: 'plain',
  },
  set: {
    parts: [
      { wave: 'sine', hz: 78, to: 56, gain: 0.22, fall: 0.16 },
      { wave: 'sine', hz: 64, to: 48, gain: 0.18, fall: 0.18, at: 0.10 },
    ],
    span: 0.30,
    weight: 'plain',
  },
  // ---- wagons: buffered, braked, wrecked, and into the sheds
  clank: {
    parts: [
      { wave: 'triangle', hz: 430, to: 330, gain: 0.12, fall: 0.09 },
      { wave: 'sine', hz: 860, gain: 0.04, fall: 0.06 },
    ],
    grain: { gain: 0.08, fall: 0.05, band: [2600, 1200] },
    span: 0.11,
    weight: 'minor',
  },
  brake: {
    parts: [
      { wave: 'triangle', hz: 1180, to: 1320, gain: 0.055, fall: 0.30 },
      { wave: 'sine', hz: 1770, to: 1980, gain: 0.035, fall: 0.26 },
    ],
    grain: { gain: 0.05, fall: 0.28, band: [2600, 1500] },
    span: 0.32,
    weight: 'plain',
  },
  wreck: {
    parts: [
      { wave: 'sawtooth', hz: 160, to: 110, gain: 0.12, fall: 0.16 },
      { wave: 'sine', hz: 74, to: 50, gain: 0.20, fall: 0.20 },
      { wave: 'triangle', hz: 520, to: 700, gain: 0.06, fall: 0.22, at: 0.12 },
    ],
    grain: { gain: 0.16, fall: 0.14, band: [2000, 600] },
    span: 0.38,
    weight: 'plain',
  },
  shed: {
    parts: [
      { wave: 'sine', hz: 150, to: 118, gain: 0.22, fall: 0.70 },
      { wave: 'sine', hz: 226, gain: 0.10, fall: 0.60 },
      { wave: 'sine', hz: 338, gain: 0.05, fall: 0.44 },
    ],
    grain: { gain: 0.14, fall: 0.18, band: [600, 150] },
    span: 0.80,
    weight: 'key',
  },
  // ---- building, and changing a machine
  build: {
    parts: [{ wave: 'triangle', hz: 200, to: 150, gain: 0.14, fall: 0.12 }],
    span: 0.14,
    weight: 'minor',
  },
  upgrade: {
    parts: [
      { wave: 'sine', hz: 660, gain: 0.07, fall: 0.34 },
      { wave: 'sine', hz: 990, gain: 0.05, fall: 0.26 },
    ],
    span: 0.36,
    weight: 'minor',
  },
  // A long iron lever going home in its frame.
  lever: {
    parts: [
      { wave: 'triangle', hz: 240, to: 150, gain: 0.13, fall: 0.10 },
      { wave: 'triangle', hz: 520, to: 500, gain: 0.06, fall: 0.22, at: 0.09 },
      { wave: 'sine', hz: 1310, gain: 0.03, fall: 0.16, at: 0.09 },
    ],
    grain: { gain: 0.09, fall: 0.07, band: [1800, 700] },
    span: 0.34,
    weight: 'minor',
  },
  evolve: {
    parts: [
      { wave: 'triangle', hz: 196, to: 150, gain: 0.12, fall: 0.10 },
      { wave: 'sine', hz: 392, gain: 0.10, fall: 0.34, at: 0.04 },
      { wave: 'sine', hz: 588, gain: 0.09, fall: 0.32, at: 0.13 },
    ],
    span: 0.48,
    weight: 'plain',
  },
  // ---- waves, and the run
  wave: {
    parts: [
      { wave: 'triangle', hz: 262, gain: 0.11, fall: 0.26 },
      { wave: 'triangle', hz: 392, gain: 0.09, fall: 0.30, at: 0.12 },
    ],
    span: 0.46,
    weight: 'plain',
  },
  early: {
    parts: [
      { wave: 'sine', hz: 523, gain: 0.10, fall: 0.24 },
      { wave: 'sine', hz: 784, gain: 0.09, fall: 0.28, at: 0.08 },
      { wave: 'sine', hz: 1046, gain: 0.05, fall: 0.22, at: 0.16 },
    ],
    span: 0.44,
    weight: 'key',
  },
  win: {
    parts: [
      { wave: 'sine', hz: 523, gain: 0.09, fall: 0.30 },
      { wave: 'sine', hz: 659, gain: 0.08, fall: 0.30, at: 0.10 },
      { wave: 'sine', hz: 784, gain: 0.08, fall: 0.36, at: 0.20 },
    ],
    span: 0.60,
    weight: 'key',
  },
  record: {
    parts: [
      { wave: 'sine', hz: 523, gain: 0.09, fall: 0.30 },
      { wave: 'sine', hz: 659, gain: 0.08, fall: 0.32, at: 0.10 },
      { wave: 'sine', hz: 784, gain: 0.08, fall: 0.36, at: 0.20 },
      { wave: 'sine', hz: 1046, gain: 0.06, fall: 0.44, at: 0.30 },
    ],
    span: 0.78,
    weight: 'key',
  },
  loss: {
    parts: [
      { wave: 'triangle', hz: 124, to: 96, gain: 0.10, fall: 0.90 },
      { wave: 'sine', hz: 330, to: 300, gain: 0.12, fall: 0.90, at: 0.06 },
      { wave: 'sine', hz: 247, to: 216, gain: 0.11, fall: 1.10, at: 0.24 },
    ],
    span: 1.30,
    weight: 'key',
  },
};

/** An evolved machine keeps its kind's voice but a shade of its own: the broad
 *  grain of a ballast weight lower and heavier, a twin brighter and quicker. */
export const SPEC_PITCH: Record<SpecKey, number> = {
  twin: 1.07,
  derail: 0.80,
  ball: 0.70,
  grab: 0.92,
  sand: 0.95,
  clasp: 1.14,
  charge: 0.88,
  row: 1.18,
};

/** Every kind of wagon has its own weight on the rail, so a clank says what
 *  came together without a picture of it. */
export const WAGON_PITCH: Record<WagonKey, number> = {
  skate: 1.18,
  box: 1.00,
  plate: 0.82,
  well: 1.06,
  oil: 0.95,
  shop: 0.88,
  loco: 0.62,
  mail: 1.26,
  straw: 0.92,
  powder: 0.78,
  plough: 0.72,
  ghost: 1.12,
};
