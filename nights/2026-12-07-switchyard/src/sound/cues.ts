import { WAGONS } from '../config.ts';
import type { GameState } from '../state.ts';
import type { Mark } from '../types.ts';
import { SPEC_PITCH, WAGON_PITCH } from './kit.ts';

/** What each thing the drawing shows sounds like when it lands. */
const LANDING: Record<Mark['kind'], string | null> = {
  spark: 'spark',
  thud: 'thud',
  bang: 'bang',
  derail: 'derail',
  wreck: 'wreck',
  leak: 'shed',
  // A 'build' mark is only the puff of dust: the machine's own cue says what
  // went in, and whether it was a build, a mark better or a change of kind.
  build: null,
  set: 'set',
  stop: 'clank',
  halt: 'early',
  // The blow it goes with is heard already.
  boost: null,
  lay: null,
};

/** A hard blow sounds deeper, and one that slid off sounds thin. */
const weight = (m: Mark): number => {
  if (m.hits.length === 0) return 1;
  if (m.hits.every((h) => h.glance)) return 1.22;
  return 1.06 - 0.2 * Math.max(...m.hits.map((h) => h.power));
};

export interface Cue {
  key: string;
  /** A little up or down from the plain sound, from what made it. */
  pitch: number;
}

/** A wagon hardly moving, though nothing holds it: it is against the buffer of
 *  the one in front. */
const TOUCHED = 0.85;
/** Called braked once it is this much slower than the rail would let it run. */
const BRAKED = 0.9;
/** Below this, a step's travel is too small to say anything about it. */
const STILL = 0.004;

/** Reads the yard between two frames and says what was worth hearing. It holds
 *  no copy of the state, only the pieces it needs to spot a change: no rule,
 *  balance or save depends on it. */
export class Watch {
  private shots = new Set<object>();
  private marks = new Set<object>();
  private machines = new Map<number, { spec: string | null; level: number }>();
  private wagons = new Map<number, number>();
  private braking = new Set<number>();
  private touching = new Set<number>();
  private trains = 0;
  private cleared = 0;
  private record = false;
  private phase = '';
  private heard = false;

  hear(state: GameState, dt: number): Cue[] {
    const cues: Cue[] = [];
    this.landings(state, cues);
    this.firing(state, cues);
    this.building(state, cues);
    this.rolling(state, dt, cues);
    this.waves(state, cues);
    // The first look only learns what is there: sound turned on in the middle
    // of a run must not play every machine being built.
    const first = !this.heard;
    this.heard = true;
    return first ? [] : cues;
  }

  /** Marks are what a shot, a crane's load or a wagon did on arriving. */
  private landings(state: GameState, cues: Cue[]): void {
    const seen = new Set<object>();
    for (const m of state.marks) {
      seen.add(m);
      if (this.marks.has(m)) continue;
      const key = LANDING[m.kind];
      if (key) cues.push({ key, pitch: m.wagon ? WAGON_PITCH[m.wagon] : weight(m) });
    }
    this.marks = seen;
  }

  /** A fresh shot is a machine letting go of whatever it throws. */
  private firing(state: GameState, cues: Cue[]): void {
    const seen = new Set<object>();
    for (const s of state.shots) {
      seen.add(s);
      if (!this.shots.has(s)) cues.push({ key: s.kind, pitch: s.spec ? SPEC_PITCH[s.spec] : 1 });
    }
    this.shots = seen;
  }

  /** A machine going in, a mark better, or a machine made into its own kind. */
  private building(state: GameState, cues: Cue[]): void {
    for (const m of state.machines) {
      const before = this.machines.get(m.id);
      if (!before) cues.push({ key: 'build', pitch: 1 });
      else if (m.spec !== before.spec) cues.push({ key: 'evolve', pitch: 1 });
      else if (m.level > before.level) cues.push({ key: 'upgrade', pitch: 1 });
    }
    this.machines = new Map(state.machines.map((m) => [m.id, { spec: m.spec, level: m.level }]));
  }

  /** The wagons: braked, and buffers meeting, at the moment it happens. */
  private rolling(state: GameState, dt: number, cues: Cue[]): void {
    const moved = new Map<number, number>();
    const braking = new Set<number>();
    const touching = new Set<number>();
    for (const w of state.wagons) {
      moved.set(w.id, w.dist);
      const before = this.wagons.get(w.id);
      const rolling = w.hp > 0 && !w.lift && state.elapsed >= w.heldUntil;
      if (rolling && w.slow < BRAKED) {
        braking.add(w.id);
        if (!this.braking.has(w.id)) cues.push({ key: 'brake', pitch: WAGON_PITCH[w.key] });
      }
      const want = WAGONS[w.key].speed * w.slow * dt;
      const held = before !== undefined && rolling && want > STILL && w.dist - before < want * TOUCHED;
      if (!held) continue;
      touching.add(w.id);
      if (!this.touching.has(w.id)) cues.push({ key: 'clank', pitch: WAGON_PITCH[w.key] });
    }
    this.wagons = moved;
    this.braking = braking;
    this.touching = touching;
  }

  /** Waves going out, waves cleared, records, and the sheds filling up. */
  private waves(state: GameState, cues: Cue[]): void {
    if (state.trains.length > this.trains) {
      cues.push({ key: this.trains > 0 && state.trains[state.trains.length - 1].sent ? 'early' : 'wave', pitch: 1 });
    }
    this.trains = state.trains.length;
    const record = state.tally.record;
    if (state.tally.cleared > this.cleared) {
      cues.push({ key: record && !this.record ? 'record' : 'win', pitch: 1 });
    }
    this.cleared = state.tally.cleared;
    this.record = record;
    if (state.phase === 'over' && this.phase !== 'over') cues.push({ key: 'loss', pitch: 1 });
    this.phase = state.phase;
  }
}
