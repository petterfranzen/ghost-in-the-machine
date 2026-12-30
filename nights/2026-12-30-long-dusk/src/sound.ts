// Quiet blips and a low drone, in the same key as the first Lantern Moss.
// Nothing is made until the player turns it on.

import type { PlaceId } from './places.ts';

let ac: AudioContext | null = null;
let out: GainNode | null = null;
let drone: { o: OscillatorNode; g: GainNode }[] = [];
let held = 0; // lights in the lantern: each one adds a voice
let air: 'walk' | 'hush' | 'wide' = 'walk';
let here: PlaceId = 'clearing';
let on = false;

const SCALE = [220, 246.9, 277.2, 329.6, 370, 440, 493.9, 554.4, 659.3];
// Two low voices that are always there, and four that come with the lights.
const HUM: Record<PlaceId, number[]> = {
  clearing: [110, 165.4, 220, 277.2, 329.6, 440],
  mill: [123.5, 185.6, 246.9, 293.7, 370, 493.9],
  underroot: [82.4, 123.9, 164.8, 207.7, 246.9, 329.6],
  valley: [92.5, 138.9, 220, 277.2, 370, 554.4],
};

export function sound(want: boolean, place: PlaceId): void {
  on = want;
  if (!on) { if (ac && out) out.gain.setTargetAtTime(0, ac.currentTime, 0.1); return; }
  if (!ac) {
    ac = new AudioContext();
    out = ac.createGain();
    out.gain.value = 0;
    out.connect(ac.destination);
    const low = ac.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 480;
    low.connect(out);
    drone = [0, 1, 2, 3, 4, 5].map((i) => {
      const o = ac!.createOscillator();
      const g = ac!.createGain();
      o.type = i < 2 ? 'triangle' : 'sine';
      g.gain.value = i < 2 ? 0.035 : 0;
      o.connect(g).connect(low);
      o.start();
      return { o, g };
    });
  }
  void ac.resume();
  out!.gain.setTargetAtTime(1, ac.currentTime, 0.3);
  hum(place);
  mix();
}

export function hum(place: PlaceId): void {
  here = place;
  if (!ac) return;
  drone.forEach((d, i) => d.o.frequency.setTargetAtTime(HUM[place][i]!, ac!.currentTime, 0.6));
}

function mix(): void {
  if (!ac) return;
  drone.forEach((d, i) => {
    const low = i < 2;
    const v = air === 'hush' ? (low ? 0.012 : 0) : air === 'wide' ? 0.03 : low ? 0.035 : i - 2 < held ? 0.022 : 0;
    d.g.gain.setTargetAtTime(v, ac!.currentTime, air === 'hush' ? 0.25 : 0.9);
  });
}
export function layers(n: number): void { held = n; mix(); }
/** 'hush' while something is being decided, 'wide' when the whole forest is in view. */
export function mood(to: 'walk' | 'hush' | 'wide'): void { air = to; hum(here); mix(); }

/** Stops everything while the page is hidden. */
export const rest = (hidden: boolean): void => { if (ac) void (hidden ? ac.suspend() : on ? ac.resume() : undefined); };

function note(f: number, when = 0, len = 0.5, vol = 0.06): void {
  if (!on || !ac || !out) return;
  const t = ac.currentTime + when;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.frequency.value = f;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + len + 0.05);
}

const run = (ix: number[], gap: number, len: number, vol = 0.055): void => ix.forEach((i, k) => note(SCALE[i]!, k * gap, len, vol));

const LIGHTS = [2, 5, 7, 8];
export const blip = {
  tap: () => note(SCALE[4]!, 0, 0.18, 0.02),
  step: (n: number) => note(SCALE[n % 5]! / 2, 0, 0.09, 0.012),
  hop: (n: number) => note(SCALE[(n + 3) % 9]!, 0, 0.3, 0.035),
  // Every light has its own note, so four of them make the chord.
  place: (n = 1) => run([LIGHTS[(n - 1) % 4]! - 2, LIGHTS[(n - 1) % 4]!].map((i) => Math.max(0, i)), 0.09, 1.6),
  take: () => run([5, 2, 0], 0.07, 0.7, 0.045),
  caught: (n = 1) => run(LIGHTS.slice(0, Math.max(1, n)), 0.1, 1.5),
  bump: () => { note(98, 0, 0.16, 0.05); note(147, 0.03, 0.1, 0.02); },
  talk: (who: string) => note(who === 'orrel' ? 110 : who === 'tansy' ? 554.4 : who === 'other' ? 370 : 293.7, 0, 0.14, 0.03),
  carving: (n = 1) => run([4, 3, ...LIGHTS.slice(0, Math.max(0, n - 2))], 0.14, 1),
  /** One of the small ones, out of the grass. */
  little: (n: number) => note(740 * [1, 1.125, 1.25, 1.5, 1.25, 1.667, 2][n % 7]!, 0, 0.12, 0.018),
  /** A Bale getting up, step by step, and settling down again. */
  bale: () => { note(92.5, 0, 0.5, 0.05); note(110, 0.35, 0.3, 0.03); note(82.4, 0.8, 0.9, 0.045); },
  /** A star that stays: high, and a long time going. */
  star: (n: number) => [1, 1.5, 2].slice(0, n).forEach((k, i) => note(880 * k, i * 0.32, 2.6, 0.02)),
  no: () => note(165, 0, 0.22, 0.03),
  great: () => run([0, 2, 3, 5, 7, 8], 0.14, 2.2),
};
