// Sound, built from oscillators and noise — no files. Nothing exists until the
// listener asks for it, because browsers block audio until a tap. The garden's
// bed is a soft wind, a low pad and a water hiss, all kept under a compressor so
// a busy wave never clips.

export type SoundName =
  | 'plant' | 'grow' | 'dig' | 'pod' | 'kill' | 'leak'
  | 'clear' | 'send' | 'golden' | 'wilt' | 'chime';

const MASTER = 0.6;
const KILL_GAP = 0.06;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let bedGain: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let on = false;
let lastKill = 0;

function build(): void {
  const Ctor = window.AudioContext;
  if (!Ctor) return;
  ctx = new Ctor();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 5;
  master = ctx.createGain();
  master.gain.value = MASTER;
  master.connect(comp);
  comp.connect(ctx.destination);
  bedGain = ctx.createGain();
  bedGain.gain.value = 0;
  bedGain.connect(master);
  noiseBuf = makeNoise(ctx);
}

function makeNoise(context: AudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function bedLayer(type: BiquadFilterType, hz: number, gain: number): void {
  const src = ctx!.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const filter = ctx!.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = hz;
  const g = ctx!.createGain();
  g.gain.value = gain;
  src.connect(filter);
  filter.connect(g);
  g.connect(bedGain!);
  src.start();
}

function padVoice(hz: number, gain: number, detune: number): void {
  const osc = ctx!.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = hz;
  osc.detune.value = detune;
  const g = ctx!.createGain();
  g.gain.value = gain;
  osc.connect(g);
  g.connect(bedGain!);
  osc.start();
}

function startBed(): void {
  if (!ctx || !bedGain) return;
  bedLayer('lowpass', 420, 0.05);
  bedLayer('bandpass', 1100, 0.02);
  padVoice(55, 0.05, 0);
  padVoice(82.5, 0.03, 6);
  bedGain.gain.setValueAtTime(0.0001, ctx.currentTime);
  bedGain.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.3);
}

function tone(from: number, to: number, dur: number, level: number, type: OscillatorType, delay = 0): void {
  if (!ctx || !master) return;
  const at = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(level, at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

function hush(dur: number, level: number, hz: number, delay = 0): void {
  if (!ctx || !master || !noiseBuf) return;
  const at = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = hz;
  const g = ctx.createGain();
  g.gain.setValueAtTime(level, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start(at);
  src.stop(at + dur + 0.05);
}

const VOICES: Record<SoundName, () => void> = {
  plant: () => { tone(240, 360, 0.22, 0.22, 'triangle'); hush(0.16, 0.1, 900); },
  grow: () => { tone(330, 330, 0.16, 0.18, 'triangle'); tone(495, 495, 0.22, 0.16, 'triangle', 0.1); },
  dig: () => { tone(150, 80, 0.2, 0.22, 'sine'); hush(0.22, 0.14, 500); },
  pod: () => { [660, 880, 1320].forEach((hz, i) => tone(hz, hz, 0.16, 0.16, 'sine', i * 0.06)); },
  kill: () => hush(0.06, 0.14, 2600),
  leak: () => { tone(110, 70, 0.28, 0.26, 'sine'); hush(0.18, 0.12, 400); },
  clear: () => { [523, 659, 784].forEach((hz, i) => tone(hz, hz, 0.5, 0.16, 'sine', i * 0.12)); },
  send: () => { tone(110, 104, 0.5, 0.24, 'sawtooth'); tone(220, 208, 0.4, 0.1, 'triangle', 0.02); },
  golden: () => { [784, 988, 1319, 1568].forEach((hz, i) => tone(hz, hz, 0.3, 0.14, 'sine', i * 0.08)); },
  wilt: () => { tone(220, 96, 1.4, 0.24, 'triangle'); tone(165, 72, 1.4, 0.16, 'sine', 0.05); },
  chime: () => { tone(587, 587, 0.3, 0.2, 'sine'); tone(880, 880, 0.5, 0.18, 'sine', 0.12); },
};

export const soundOn = (): boolean => on;

export function enable(): void {
  try {
    if (!ctx) build();
    if (!ctx || !master) return;
    void ctx.resume();
    if (!on) {
      startBed();
      VOICES.chime();
    }
    on = true;
  } catch {
    on = false;
  }
}

export function disable(): void {
  on = false;
  if (ctx && bedGain) {
    bedGain.gain.cancelScheduledValues(ctx.currentTime);
    bedGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
  }
}

export function toggle(): boolean {
  if (on) disable();
  else enable();
  return on;
}

/** Resume after the tab comes back; a paused context is silent. */
export function resume(): void {
  if (on && ctx) void ctx.resume();
}

export function effect(name: SoundName): void {
  if (!on || !ctx) return;
  if (name === 'kill') {
    if (ctx.currentTime - lastKill < KILL_GAP) return;
    lastKill = ctx.currentTime;
  }
  try {
    VOICES[name]();
  } catch {
    /* a missed sound never breaks the game */
  }
}

/** The bed leans in as the waves grow and the heart tires. */
export function scene(wave: number, vigor: number, intruders: number): void {
  if (!on || !ctx || !bedGain) return;
  const busy = Math.min(1, intruders / 8);
  const worry = vigor < 40 ? 0.12 : 0;
  const level = 0.5 + Math.min(0.5, wave / 40) + busy * 0.25 + worry;
  bedGain.gain.setTargetAtTime(level, ctx.currentTime, 0.6);
}
