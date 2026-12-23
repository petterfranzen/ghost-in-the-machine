import type { Grain, Part } from './kit.ts';
import { RECIPES } from './kit.ts';
import type { Play } from './mixer.ts';

/** How loud the yard is overall. Quiet by design: the shed hit is the loud one. */
const MASTER = 0.5;
/** Every voice gets out of the way when it is done, so nothing piles up. */
const GONE = 0.03;

/** The Web Audio side: one output, one squash, and a fresh graph per sound.
 *  Nothing is kept between sounds but the noise buffer. */
export class Engine {
  private ctx: AudioContext;
  private out: GainNode;
  private noise: AudioBuffer | null = null;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    const squash = ctx.createDynamicsCompressor();
    squash.threshold.value = -18;
    squash.knee.value = 12;
    squash.ratio.value = 10;
    squash.attack.value = 0.004;
    squash.release.value = 0.25;
    this.out = ctx.createGain();
    this.out.gain.value = MASTER;
    this.out.connect(squash);
    squash.connect(ctx.destination);
  }

  now(): number {
    return this.ctx.currentTime;
  }

  /** What the browser says the audio is doing: 'running' once it may be heard. */
  state(): AudioContextState {
    return this.ctx.state;
  }

  /** Start the clock. Only ever reached from a tap or a key. */
  open(): void {
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    this.out.gain.value = MASTER;
  }

  /** Nothing is heard while the tab is away or sound is off. */
  hush(): void {
    const at = this.ctx.currentTime;
    this.out.gain.cancelScheduledValues(at);
    this.out.gain.setValueAtTime(0, at);
  }

  play(key: string, play: Play, pitch = 1): void {
    const recipe = RECIPES[key];
    if (!recipe) return;
    const at = this.ctx.currentTime + 0.002;
    for (const part of recipe.parts) this.part(at, part, play, pitch);
    if (recipe.grain) this.grain(at, recipe.grain, play, pitch);
  }

  /** One oscillator with a short fall: the tone of a sound. */
  private part(at: number, part: Part, play: Play, pitch: number): void {
    const mul = pitch * play.pitch;
    const start = at + (part.at ?? 0);
    const fall = part.fall / Math.max(0.7, mul);
    const osc = this.ctx.createOscillator();
    osc.type = part.wave;
    osc.frequency.setValueAtTime(Math.max(30, part.hz * mul), start);
    if (part.to) osc.frequency.exponentialRampToValueAtTime(Math.max(30, part.to * mul), start + fall);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, part.gain * play.gain), start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + fall);
    osc.connect(gain);
    gain.connect(this.out);
    osc.start(start);
    osc.stop(start + fall + GONE);
    osc.addEventListener('ended', () => {
      osc.disconnect();
      gain.disconnect();
    });
  }

  /** A grain of filtered noise: the iron-on-iron in a sound. Starting somewhere
   *  else in the same noise each time is what keeps repeats from being exact. */
  private grain(at: number, grain: Grain, play: Play, pitch: number): void {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise ?? (this.noise = this.buffer());
    src.loop = true;
    const start = at + (grain.at ?? 0);
    const fall = grain.fall / Math.max(0.7, pitch);
    const band = this.ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.value = 0.8;
    band.frequency.setValueAtTime(Math.max(60, grain.band[0] * pitch), start);
    band.frequency.exponentialRampToValueAtTime(Math.max(60, grain.band[1] * pitch), start + fall);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, grain.gain * play.gain), start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + fall);
    src.connect(band);
    band.connect(gain);
    gain.connect(this.out);
    src.start(start, Math.random() * 0.6);
    src.stop(start + fall + GONE);
    src.addEventListener('ended', () => {
      src.disconnect();
      band.disconnect();
      gain.disconnect();
    });
  }

  private buffer(): AudioBuffer {
    const len = Math.floor(this.ctx.sampleRate * 0.75);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const wave = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) wave[i] = Math.random() * 2 - 1;
    return buf;
  }
}
