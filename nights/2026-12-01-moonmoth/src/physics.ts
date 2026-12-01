import { Bat, Intent, Leaf, MothState, Sky } from './types.js';
import * as C from './config.js';

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function makeMoth(): MothState {
  return { x: 0.5, y: 0.06, vx: 0, vy: 0, wing: 0, still: 0, flutterCd: 0, settled: false, faces: 1 };
}

export function makeLeaves(sky: Sky): Leaf[] {
  return sky.leaves.map((l) => ({ ...l, phase: l.y * 7, scatter: 0 }));
}

export function batX(bat: Bat, time: number): number {
  return 0.5 + Math.sin(time * bat.speed) * bat.amplitude;
}

export function inThermal(sky: Sky, x: number, y: number): boolean {
  return sky.thermals.some((t) => Math.abs(x - t.x) <= t.halfWidth && y >= t.y0 && y <= t.y1);
}

export interface Frame {
  moth: MothState;
  leaves: Leaf[];
  sky: Sky;
  time: number;
  dt: number;
  intent: Intent;
}

// One simulation tick. Pure: no DOM, so a Node harness can fly the moth too.
export function step(frame: Frame): void {
  const { moth, sky, dt, intent } = frame;
  const holding = intent.hold;
  moth.wing = Math.max(0, moth.wing - dt * 3.4);
  moth.flutterCd = Math.max(0, moth.flutterCd - dt);
  moth.still = holding ? moth.still + dt : 0;
  if (!holding) steer(frame);
  flutter(moth, intent, holding);
  dash(moth, intent, holding);
  applyThermal(moth, sky, dt);
  moth.vx += sky.breeze * dt;
  moth.vy -= C.GRAVITY * dt;
  drag(moth, holding, dt);
  if (!holding) moth.x += Math.sin(frame.time * C.SWAY_FREQ) * C.SWAY_AMP * dt;
  moth.x += moth.vx * dt;
  moth.y += moth.vy * dt;
  moveLeaves(frame);
  hitLeaves(frame);
  hitBranches(frame);
  hitBat(frame);
  settleDown(moth, intent);
  moth.x = clamp(moth.x, 0.03, 0.97);
  moth.y = clamp(moth.y, -0.05, 1.08);
  if (Math.abs(moth.vx) > 0.04) moth.faces = moth.vx >= 0 ? 1 : -1;
}

function steer(frame: Frame): void {
  const d = frame.intent.drag;
  if (!d || !d.active) return;
  const m = frame.moth;
  m.vx += clamp((d.x - m.x) * 6, -C.STEER_ACCEL, C.STEER_ACCEL) * frame.dt;
  m.vy += clamp((d.y - m.y) * 3, -C.VERT_STEER, C.VERT_STEER) * frame.dt;
}

function flutter(m: MothState, intent: Intent, holding: boolean): void {
  if (!intent.flutter || holding || m.flutterCd > 0) return;
  m.vy += C.FLUTTER_LIFT;
  m.flutterCd = C.FLUTTER_COOLDOWN;
  m.wing = 1;
}

function dash(m: MothState, intent: Intent, holding: boolean): void {
  if (!intent.dart || holding) return;
  m.vx += intent.dart.x * C.DART_SPEED;
  m.vy += intent.dart.y * C.DART_SPEED * 0.5 + C.DART_LIFT;
  m.wing = 1;
}

function applyThermal(m: MothState, sky: Sky, dt: number): void {
  if (inThermal(sky, m.x, m.y)) m.vy += C.THERMAL_LIFT * dt;
}

function drag(m: MothState, holding: boolean, dt: number): void {
  const rate = Math.min(1, (holding ? C.HOLD_DAMP : C.AIR_DRAG) * dt);
  m.vx -= m.vx * rate;
  m.vy -= m.vy * rate;
}

function moveLeaves(frame: Frame): void {
  for (const lf of frame.leaves) {
    lf.x += lf.drift * frame.dt;
    if (lf.x > 1.06) lf.x -= 1.12;
    if (lf.x < -0.06) lf.x += 1.12;
    lf.phase += frame.dt;
    lf.scatter = Math.max(0, lf.scatter - frame.dt * 1.3);
  }
}

function hitLeaves(frame: Frame): void {
  const m = frame.moth;
  for (const lf of frame.leaves) {
    if (lf.scatter > 0) continue;
    const dx = m.x - lf.x;
    const dy = m.y - lf.y;
    const r = C.LEAF_RADIUS * lf.size;
    if (dx * dx + dy * dy >= r * r) continue;
    lf.scatter = 1;
    m.vx += dx >= 0 ? C.LEAF_KNOCK * 0.5 : -C.LEAF_KNOCK * 0.5;
    m.vy = Math.min(m.vy, -C.LEAF_KNOCK);
  }
}

function hitBranches(frame: Frame): void {
  const m = frame.moth;
  for (const b of frame.sky.branches) {
    if (Math.abs(m.y - b.y) > 0.035) continue;
    if (m.x >= b.gapStart && m.x <= b.gapEnd) continue;
    const edge = m.x < b.gapStart ? b.gapStart : b.gapEnd;
    m.x += (edge - m.x) * 0.5;
    m.vy = Math.min(m.vy, -C.BRANCH_BOUNCE);
  }
}

function hitBat(frame: Frame): void {
  const bat = frame.sky.bat;
  if (!bat) return;
  const m = frame.moth;
  const dx = m.x - batX(bat, frame.time);
  const dy = m.y - bat.y;
  if (dx * dx + dy * dy >= C.BAT_RADIUS * C.BAT_RADIUS) return;
  if (m.still >= C.HOLD_TIME) return;
  m.vx += dx >= 0 ? 0.4 : -0.4;
  m.vy = Math.min(m.vy, -C.BAT_PUSH);
}

function settleDown(m: MothState, intent: Intent): void {
  if (m.y > C.SETTLE_FLOOR || m.vy > 0.05) {
    m.settled = false;
    return;
  }
  const wake = intent.flutter || (intent.drag !== null && intent.drag.active);
  if (wake) {
    m.vy = C.SETTLE_LIFT;
    m.wing = 1;
    m.settled = false;
  } else {
    m.vy = 0;
    m.settled = true;
  }
}
