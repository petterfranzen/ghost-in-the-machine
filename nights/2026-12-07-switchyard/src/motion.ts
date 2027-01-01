// How long things take to change on the screen, and along what curve. Everything that
// appears, goes or changes uses one of these, and styles.css has the same numbers as
// --quick, --move, --build and --ease. Only the drawing reads them: no rule waits for any of it,
// and with reduced motion none of it is used.

/** Something goes, or answers a press. */
export const QUICK = 0.12;
/** Something comes, or changes into something else. */
export const MOVE = 0.18;
/** A number runs to its new value. */
export const COUNT = 2 * QUICK;
/** A machine goes up. */
export const BUILD = 0.52;

/** easeOut, as the page writes it. */
export const EASE = 'cubic-bezier(0.33, 1, 0.68, 1)';

const hold01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);

/** How far along `t` is from `from` to `to`, 0 to 1. */
export const part = (t: number, from: number, to: number): number => hold01((t - from) / (to - from));
/** Quick at first, then slowing: what slides or fades in. The same curve as --ease. */
export const easeOut = (t: number): number => 1 - (1 - hold01(t)) ** 3;
/** Slow at first, then fast: what falls. 0 is up, 1 is down. */
export const falling = (t: number): number => hold01(t) ** 2;
/** A weight coming to rest: down hard, a little back, still. 1 at its deepest. */
export const settling = (t: number, len = 0.16): number => (t <= 0 || t >= len ? 0 : Math.sin((t / len) * Math.PI * 2) * (1 - t / len) * 1.3);

// ---- the works: machines going up, getting better, turning into something else, going

/** What the drawing needs to know of a machine to put it up or take it down. */
export interface Plan<M> { id: number; look: string; level: number; m: M }

export type WorkKind = 'raise' | 'better' | 'turn' | 'gone';
export const WORK_SECONDS: Record<WorkKind, number> = { raise: BUILD, better: 0.36, turn: 0.5, gone: 0.34 };

export interface Work<M> {
  kind: WorkKind;
  id: number;
  age: number;
  m: M;
  /** What stood there before, for a change. */
  was: M | null;
}

/** The rules change a machine where it stands, so what it was has to be a copy. */
const kept = <M extends object>(p: Plan<M>): Plan<M> => ({ ...p, m: { ...p.m } });

/**
 * Keeps what the yard looked like on the last frame, and turns each difference into a
 * piece of work. The rules have already finished with it: a machine works from the
 * moment it is paid for, whatever the drawing is still doing.
 */
export class Works<M extends object> {
  readonly going: Work<M>[] = [];
  private known = new Map<number, Plan<M>>();

  /** Take the yard as it is, with nothing to show for it: a new yard, or a saved one. */
  adopt(now: Plan<M>[]): void {
    this.going.length = 0;
    this.known = new Map(now.map((p) => [p.id, kept(p)]));
  }

  /** Is a machine not in the still picture for now? */
  busy(id: number): boolean {
    return this.going.some((w) => w.id === id && w.kind !== 'gone');
  }

  /** Let `dt` seconds of the clock on the wall go by, then look for differences.
   *  Finished work stays until `clear` is called. */
  follow(now: Plan<M>[], dt: number): void {
    for (const w of this.going) w.age += dt;
    for (const p of now) {
      const old = this.known.get(p.id);
      if (!old) this.start('raise', p, null);
      else if (old.look !== p.look) this.start('turn', p, old.m);
      else if (old.level !== p.level) this.start('better', p, old.m);
      else continue;
      this.known.set(p.id, kept(p));
    }
    if (this.known.size === now.length) return;
    for (const old of [...this.known.values()]) {
      if (now.some((p) => p.id === old.id)) continue;
      this.start('gone', old, null);
      this.known.delete(old.id);
    }
  }

  /** Is there finished work to put away? */
  get done(): boolean {
    return this.going.some((w) => w.age >= WORK_SECONDS[w.kind]);
  }

  clear(): void {
    for (let i = this.going.length - 1; i >= 0; i -= 1) if (this.going[i].age >= WORK_SECONDS[this.going[i].kind]) this.going.splice(i, 1);
  }

  private start(kind: WorkKind, p: Plan<M>, was: M | null): void {
    const at = this.going.findIndex((w) => w.id === p.id);
    if (at >= 0) this.going.splice(at, 1);
    this.going.push({ kind, id: p.id, age: 0, m: p.m, was });
  }
}

/** Numbers that go to where they should be instead of jumping there. */
export class Glide {
  private at = new Map<string, { v: number; to: number; show: number }>();

  /** One step: `want` holds what should be showing now. What it no longer holds fades. */
  step(want: Map<string, number>, dt: number): void {
    for (const [k, v] of want) {
      const g = this.at.get(k);
      if (!g) this.at.set(k, { v, to: v, show: dt === Infinity ? 1 : 0 });
      else {
        g.to = v;
        g.v = Math.abs(g.v - v) < 0.005 || dt === Infinity ? v : g.v + (v - g.v) * Math.min(1, (dt / MOVE) * 3);
        g.show = Math.min(1, g.show + dt / MOVE);
      }
    }
    for (const [k, g] of this.at) {
      if (want.has(k)) continue;
      g.show -= dt / QUICK;
      if (g.show <= 0) this.at.delete(k);
    }
    this.still = [...this.at].every(([k, g]) => want.get(k) === g.v && g.show === 1);
  }

  /** Is everything where it should be? */
  still = true;

  /** What is showing: its name, its number now, where that is going, and how much of it there is, 0 to 1. */
  all(): { key: string; v: number; to: number; show: number }[] {
    return [...this.at].map(([key, g]) => ({ key, v: g.v, to: g.to, show: easeOut(g.show) }));
  }

  clear(): void {
    this.at.clear();
    this.still = true;
  }
}

/** A number on the page that runs to where it should be, and is soon there. */
export class Count {
  private from = 0;
  private to = Number.NaN;
  private at = 0;

  /** What to show `now`, in ms. The first number, and one that is not to be counted to, is there at once. */
  show(want: number, now: number, count = true): number {
    const v = this.value(now);
    if (!count || Number.isNaN(this.to)) {
      this.from = this.to = want;
      return want;
    }
    if (want !== this.to) {
      this.from = v;
      this.to = want;
      this.at = now;
    }
    return this.value(now);
  }

  private value(now: number): number {
    const t = Math.min(1, Math.max(0, (now - this.at) / (1000 * COUNT)));
    return Math.round(this.from + (this.to - this.from) * easeOut(t));
  }
}
