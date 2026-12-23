import type { Weight } from './kit.ts';

/** One sound, as the mixer lets it through: a little quieter or louder, a
 *  little higher or lower, a little shorter or longer than the plain one. */
export interface Play {
  gain: number;
  pitch: number;
  span: number;
}

/** At most this many sounds at once. */
const VOICES = 6;
/** The same sound never comes twice inside this many seconds. */
const GAP = 0.045;
/** A minor sound — a buffer clank — stops once the yard is this busy. */
const BUSY = 3;
/** Even an important sound gives up past this many, all of them important. */
const CROWDED = VOICES + 2;

/** Keeps twenty machines firing at double speed pleasant: it caps how many
 *  sounds ring at once, thins repeats of the same one, and lets the sounds
 *  that matter — a wagon in the sheds — through a full yard. */
export class Mixer {
  private live: { key: string; at: number; until: number; weight: Weight }[] = [];
  private rnd: () => number;

  constructor(rnd: () => number = Math.random) {
    this.rnd = rnd;
  }

  /** Silence: forget every voice, for a hidden tab or sound turned off. */
  clear(): void {
    this.live = [];
  }

  /** How many sounds are ringing: for the tests, and for a look at the yard. */
  liveCount(now: number): number {
    return this.live.filter((v) => v.until > now).length;
  }

  /** May this sound play now? Null when it should be skipped instead. */
  ask(now: number, key: string, span: number, weight: Weight = 'plain'): Play | null {
    this.live = this.live.filter((v) => v.until > now);
    if (weight === 'minor' && this.live.length >= BUSY) return null;
    if (weight === 'key') {
      if (this.live.length >= CROWDED && !this.yield()) return null;
    } else {
      if (this.live.length >= VOICES) return null;
      const gap = weight === 'minor' ? GAP * 3 : GAP;
      if (this.live.some((v) => v.key === key && now - v.at < gap)) return null;
    }
    const pitch = 0.94 + this.rnd() * 0.12;
    const gain = 0.62 + this.rnd() * 0.38;
    const held = span * (0.86 + this.rnd() * 0.28);
    this.live.push({ key, at: now, until: now + held, weight });
    return { gain, pitch, span: held };
  }

  /** An important sound makes room by dropping the least of what is ringing. */
  private yield(): boolean {
    const at = this.live.findIndex((v) => v.weight === 'minor');
    const spot = at >= 0 ? at : this.live.findIndex((v) => v.weight === 'plain');
    if (spot < 0) return false;
    this.live.splice(spot, 1);
    return true;
  }
}
