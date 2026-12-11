// A flight: the state machine that turns glider physics into a game.
//
// Calm rules: landing is never a failure, it is an instant relaunch from the
// top of the same flight; there are no lives and no game-over wall. Reaching
// the last ring brings the beacon tower into view and opens a longer course.

import { stepGlider, makeGlider, type Control, type Glider } from './physics.ts';
import { heightAt } from './terrain.ts';
import { buildCourse, liftAt, type Course } from './course.ts';

export type FlightState = 'attract' | 'flying' | 'landed' | 'done';

export interface FlightHooks {
  onRing?: (passed: number, total: number) => void;
  onLand?: () => void;
  onFinish?: () => void;
}

const TOUCHDOWN_CLEARANCE = 1.4;
const RELAUNCH_PAUSE = 1.2;

export class Flight {
  course: Course;
  glider: Glider;
  state: FlightState = 'attract';
  passed = 0;
  time = 0;
  lift = 0;
  private sinceLand = 0;
  private hooks: FlightHooks;

  constructor(index: number, hooks: FlightHooks = {}) {
    this.course = buildCourse(index);
    this.hooks = hooks;
    const s = this.course.start;
    this.glider = makeGlider(s.x, s.y, s.z, s.heading);
  }

  get total(): number {
    return this.course.rings.length;
  }

  get nextRing() {
    return this.course.rings[this.passed] ?? null;
  }

  begin(): void {
    if (this.state === 'attract') this.state = 'flying';
  }

  restart(): void {
    const s = this.course.start;
    this.glider = makeGlider(s.x, s.y, s.z, s.heading);
    this.passed = 0;
    this.state = 'flying';
    this.sinceLand = 0;
  }

  // The altitude above the ground at the glider's own position.
  private clearance(): number {
    return this.glider.y - heightAt(this.glider.x, this.glider.z, this.course.terrainSeed);
  }

  update(dt: number, ctrl: Control): void {
    this.time += dt;
    const attract = this.state === 'attract';
    const control: Control = attract ? { bank: 0.55, pitch: 0 } : ctrl;
    this.lift = liftAt(this.course.thermals, this.time, this.glider.x, this.glider.y, this.glider.z);
    stepGlider(this.glider, control, this.lift + (attract ? 2.7 : 0), dt);

    if (attract || this.state === 'done') {
      // Off the clock: skim the hills rather than sink through them.
      this.glider.y = Math.max(this.glider.y, heightAt(this.glider.x, this.glider.z, this.course.terrainSeed) + 7);
      if (attract) return;
    }
    if (this.state === 'landed') {
      this.sinceLand += dt;
      if (this.sinceLand >= RELAUNCH_PAUSE) this.restart();
      return;
    }
    if (this.state !== 'flying') return;

    // Threading a ring asks for the right line, not an exact dot: generous in
    // the horizontal plane, a little stricter in height.
    const ring = this.nextRing;
    const inRing = ring !== null &&
      Math.hypot(this.glider.x - ring.x, this.glider.z - ring.z) < ring.r &&
      Math.abs(this.glider.y - ring.y) < ring.r * 1.2;
    if (ring && inRing) {
      this.passed += 1;
      this.hooks.onRing?.(this.passed, this.total);
      if (this.passed >= this.total) {
        this.state = 'done';
        this.hooks.onFinish?.();
        return;
      }
    }

    if (this.clearance() <= TOUCHDOWN_CLEARANCE) {
      this.state = 'landed';
      this.sinceLand = 0;
      this.hooks.onLand?.();
    }
  }
}
