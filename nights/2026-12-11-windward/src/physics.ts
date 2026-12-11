// The glider: a tiny soaring model with just enough truth to feel right.
//
//   * bank turns you (the standard coordinated turn, g·tan φ / v),
//   * nose down trades height for speed, nose up trades speed for height,
//   * a banked wing sinks faster (the induced drag of the load factor),
//   * and the trim pitch is a shallow glide, so still air always costs height.
//
// Everything here is pure: same state + same control + same lift ⇒ same step,
// which is what lets tools/simulate.ts fly the real model.

export interface Glider {
  x: number;
  y: number;
  z: number;
  v: number;
  heading: number;
  bank: number;
  pitch: number;
}

export interface Control {
  bank: number; // -1 hard left … +1 hard right
  pitch: number; // -1 dive … +1 flare (nose up)
}

export const PHYS = {
  g: 9.81,
  maxBank: 0.95, // rad
  maxPitch: 0.32, // rad
  pitchTrim: -0.062, // the glide angle: about a 1 : 16 glide
  vMin: 10,
  vMax: 34,
  drag: 0.0023,
  bankRate: 3.0,
  pitchRate: 2.6,
  bankSink: 0.058,
};

export const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

function ease(cur: number, target: number, rate: number, dt: number): number {
  const d = target - cur;
  const step = rate * dt;
  if (Math.abs(d) <= step) return target;
  return cur + Math.sign(d) * step;
}

export function makeGlider(x: number, y: number, z: number, heading: number, v = 17): Glider {
  return { x, y, z, heading, v, bank: 0, pitch: PHYS.pitchTrim };
}

// Vertical air the glider is standing in, in m/s (positive = rising).
export function sinkRate(s: Glider, lift: number): number {
  const induced = PHYS.bankSink * (1 / Math.max(Math.cos(s.bank), 0.35) - 1) * s.v;
  return s.v * Math.sin(s.pitch) + lift - induced;
}

export function stepGlider(s: Glider, ctrl: Control, lift: number, dt: number): void {
  const targetBank = clamp(ctrl.bank, -1, 1) * PHYS.maxBank;
  const targetPitch = PHYS.pitchTrim + clamp(ctrl.pitch, -1, 1) * PHYS.maxPitch;
  s.bank = ease(s.bank, targetBank, PHYS.bankRate, dt);
  s.pitch = ease(s.pitch, targetPitch, PHYS.pitchRate, dt);

  const dv = (-PHYS.g * Math.sin(s.pitch) - PHYS.drag * s.v * s.v) * dt;
  s.v = clamp(s.v + dv, PHYS.vMin, PHYS.vMax);

  const turn = (PHYS.g * Math.tan(s.bank)) / Math.max(s.v, PHYS.vMin);
  s.heading -= turn * dt; // a right bank (positive) turns toward screen-right

  const vy = sinkRate(s, lift);
  const speed = s.v * Math.cos(s.pitch);
  s.x += speed * Math.sin(s.heading) * dt;
  s.z += speed * Math.cos(s.heading) * dt;
  s.y += vy * dt;
}
