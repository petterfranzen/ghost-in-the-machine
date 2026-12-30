// Quiet blips and a low drone, in the same key as the first Lantern Moss.
// Nothing is made until the player turns it on.

import type { PlaceId } from './places.ts';

let ac: AudioContext | null = null;
let out: GainNode | null = null;
let drone: { o: OscillatorNode; g: GainNode }[] = [];
let on = false;

const SCALE = [220, 246.9, 277.2, 329.6, 370, 440, 493.9, 554.4, 659.3];
const HUM: Record<PlaceId, [number, number]> = { clearing: [110, 165.4], mill: [123.5, 185.6], underroot: [82.4, 123.9] };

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
    drone = [0, 1].map(() => {
      const o = ac!.createOscillator();
      const g = ac!.createGain();
      o.type = 'triangle';
      g.gain.value = 0.035;
      o.connect(g).connect(low);
      o.start();
      return { o, g };
    });
  }
  void ac.resume();
  out!.gain.setTargetAtTime(1, ac.currentTime, 0.3);
  hum(place);
}

export function hum(place: PlaceId): void {
  if (!ac) return;
  drone.forEach((d, i) => d.o.frequency.setTargetAtTime(HUM[place][i]!, ac!.currentTime, 0.6));
}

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

export const blip = {
  tap: () => note(SCALE[4]!, 0, 0.18, 0.02),
  step: (n: number) => note(SCALE[n % 5]! / 2, 0, 0.09, 0.012),
  hop: (n: number) => note(SCALE[(n + 3) % 9]!, 0, 0.3, 0.035),
  place: () => run([0, 2, 5], 0.09, 1.4),
  take: () => run([5, 2, 0], 0.07, 0.7, 0.045),
  caught: () => run([2, 5, 7, 8], 0.1, 1.2),
  talk: (who: string) => note(who === 'orrel' ? 110 : who === 'tansy' ? 554.4 : 293.7, 0, 0.14, 0.03),
  carving: () => run([4, 3], 0.14, 1),
  no: () => note(165, 0, 0.22, 0.03),
  great: () => run([0, 2, 3, 5, 7, 8], 0.14, 2.2),
};
