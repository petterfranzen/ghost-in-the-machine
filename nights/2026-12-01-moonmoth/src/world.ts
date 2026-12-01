import { Leaf, MothState, Sky } from './types.js';
import * as C from './config.js';
import { SKIES } from './levels.js';
import { Frame, batX, clamp, inThermal, makeLeaves, makeMoth, step } from './physics.js';

export interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  kind: number;
}

export interface Ring {
  x: number;
  y: number;
  life: number;
}

const MOON_ALT = C.MOON_ALT;

// The whole night: the moth, the current sky, its effects and progression.
export class World {
  skyIndex = 0;
  sky: Sky = SKIES[0];
  moth: MothState = makeMoth();
  leaves: Leaf[] = [];
  time = 0;
  skyTime = 0;
  idle = 0;
  completed = false;
  finished = false;
  clearDelay = 0;
  motes: Mote[] = [];
  rings: Ring[] = [];
  visitor = 0;

  constructor() {
    this.reset(0);
  }

  reset(index: number): void {
    this.skyIndex = clamp(index, 0, SKIES.length - 1) | 0;
    this.sky = SKIES[this.skyIndex];
    this.moth = makeMoth();
    this.leaves = makeLeaves(this.sky);
    this.skyTime = 0;
    this.completed = false;
    this.clearDelay = 0;
    this.idle = 0;
    this.motes = [];
    this.rings = [];
  }

  get progress(): number {
    return clamp(this.moth.y / MOON_ALT, 0, 1);
  }

  get skyCount(): number {
    return SKIES.length;
  }

  nudge(x: number, y: number, kind: number): void {
    this.rings.push({ x, y, life: 1 });
    this.burst(x, y, kind);
    this.idle = 0;
  }

  update(dt: number, intent: Frame['intent'], input: boolean): void {
    if (input) this.idle = 0;
    else this.idle += dt;
    if (this.completed) {
      this.clearDelay += dt;
      this.tickEffects(dt);
      return;
    }
    this.skyTime += dt;
    this.time += dt;
    const frame: Frame = { moth: this.moth, leaves: this.leaves, sky: this.sky, time: this.time, dt, intent };
    step(frame);
    this.tickEffects(dt);
    if (this.moth.y >= MOON_ALT) this.completed = true;
  }

  advance(): boolean {
    if (this.skyIndex + 1 >= SKIES.length) {
      this.finished = true;
      return false;
    }
    this.reset(this.skyIndex + 1);
    return true;
  }

  private tickEffects(dt: number): void {
    this.visitor = this.idle > C.RARE_VISIT ? 1 : this.visitor;
    for (const m of this.motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.life -= dt;
    }
    this.motes = this.motes.filter((m) => m.life > 0);
    for (const r of this.rings) r.life -= dt * 1.1;
    this.rings = this.rings.filter((r) => r.life > 0);
    this.spawnAmbient(dt);
  }

  private spawnAmbient(dt: number): void {
    if (this.motes.length > 150 || Math.random() > dt * 9) return;
    const drift = this.sky.breeze;
    this.motes.push({
      x: Math.random(),
      y: Math.random(),
      vx: drift * 6 + (Math.random() - 0.5) * 0.02,
      vy: 0.01 + Math.random() * 0.02,
      life: 4 + Math.random() * 3,
      max: 7,
      kind: 0,
    });
  }

  burst(x: number, y: number, kind: number): void {
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2 + Math.random() * 0.4;
      this.motes.push({
        x,
        y,
        vx: Math.cos(a) * 0.16,
        vy: Math.sin(a) * 0.16 + 0.05,
        life: 0.8 + Math.random() * 0.5,
        max: 1.3,
        kind,
      });
    }
  }

  inThermalNow(): boolean {
    return inThermal(this.sky, this.moth.x, this.moth.y);
  }

  batHere(): number {
    return this.sky.bat ? batX(this.sky.bat, this.time) : -1;
  }
}
