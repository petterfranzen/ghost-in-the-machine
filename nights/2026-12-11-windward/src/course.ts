// A course: a sweeping route of light-rings out over the island, and the
// columns of warm air that make it flyable.
//
// The route is a spiral, not a random walk, so every course stays inside the
// island however many rings it has. Difficulty grows with the course number:
// farther rings, higher rings, wider gaps and tighter thermals, so a later
// flight asks for better centring rather than more patience.

import { mulberry32 } from './rng.ts';
import { heightAt, clampHeight } from './terrain.ts';

export interface Thermal {
  x: number; // centre at t = 0
  z: number;
  y0: number; // bottom of the column (metres)
  y1: number; // top of the column
  r: number; // core radius
  lift: number; // peak climb in the core, m/s
  amp: number; // how far the column wanders
  rate: number;
  phase: number;
}

export interface Ring {
  x: number;
  y: number;
  z: number;
  r: number;
}

export interface Course {
  index: number;
  seed: number;
  terrainSeed: number;
  rings: Ring[];
  thermals: Thermal[];
  tower: { x: number; y: number; z: number };
  start: { x: number; y: number; z: number; heading: number };
  dtheta: number;
}

// The gates are wide light-rings you fly *through*, not needles: readable from
// far off, forgiving to thread. Later courses shrink them a little.
export const ringRadius = (index: number): number => Math.max(26, 50 - index * 3);

// The column's centre at time t: the warm air drifts, so centring it is a
// small act of tracking rather than a single lucky line-up.
export function thermalCentre(t: Thermal, time: number): { x: number; z: number } {
  return {
    x: t.x + Math.sin(t.rate * time + t.phase) * t.amp,
    z: t.z + Math.cos(t.rate * time * 0.8 + t.phase) * t.amp,
  };
}

// Rising air at a point: a soft-topped column, so there is a core to find.
export function liftAt(
  thermals: Thermal[],
  time: number,
  x: number,
  y: number,
  z: number,
): number {
  let lift = 0;
  for (const t of thermals) {
    if (y < t.y0 || y > t.y1) continue;
    const c = thermalCentre(t, time);
    const d = Math.hypot(x - c.x, z - c.z);
    if (d >= t.r) continue;
    const radial = 1 - (d / t.r) * (d / t.r);
    const top = 1 - Math.max(0, (y - (t.y1 - 60)) / 60);
    lift = Math.max(lift, t.lift * radial * Math.max(0.15, top));
  }
  return lift;
}

// The next point of the spiral, `i` rings in; shared by rings and thermals.
function spiralPoint(i: number, count: number, index: number, dtheta: number) {
  const r0 = Math.min(200 + index * 24, 400);
  const r1 = Math.min(820 + index * 95, 1230);
  const t = count <= 1 ? 0 : i / (count - 1);
  const radius = r0 + (r1 - r0) * t;
  const theta = i * dtheta;
  return { x: Math.sin(theta) * radius, z: Math.cos(theta) * radius };
}

export function buildCourse(index: number): Course {
  const seed = ((index * 2654435761) ^ 0x9e3779b9) >>> 0;
  const rand = mulberry32(seed);
  const terrainSeed = 0x51ed;

  const count = Math.min(5 + index * 2, 13);
  const dtheta = (Math.PI * 1.55) / Math.max(1, count - 1);

  // The route climbs towards the beacon: the first ring is nearly free, the
  // last one is a real climb, and later courses stretch the same climb higher.
  const climb = 100 + index * 45;
  const rings: Ring[] = [];
  for (let i = 0; i < count; i += 1) {
    const p = spiralPoint(i, count, index, dtheta);
    const t = count <= 1 ? 0 : i / (count - 1);
    const want = 150 + climb * t + (rand() * 2 - 1) * 16;
    const floor = heightAt(p.x, p.z, terrainSeed) + 50;
    rings.push({ x: p.x, y: clampHeight(Math.max(want, floor), 110, 470), z: p.z, r: ringRadius(index) });
  }

  const thermals: Thermal[] = [];
  const put = (x: number, z: number, top: number) => {
    const jx = x + (rand() * 2 - 1) * 60;
    const jz = z + (rand() * 2 - 1) * 60;
    const ground = Math.max(heightAt(jx, jz, terrainSeed), 0);
    thermals.push({
      x: jx,
      z: jz,
      y0: ground + 8,
      y1: Math.max(top, ground + 210),
      r: Math.max(38, (54 + rand() * 26) - index * 1.0),
      lift: 5.6 + rand() * 1.9 - index * 0.05,
      amp: 8 + rand() * 13,
      rate: 0.1 + rand() * 0.11,
      phase: rand() * Math.PI * 2,
    });
  };

  put(0, 90, 340); // one right off the launch, so the first climb is a gift
  // Two columns on every leg, but stood off to the side of the line: the lift
  // is there to be read and turned into, not flown straight through.
  let from = { x: 0, z: 0 };
  for (let i = 0; i < rings.length; i += 1) {
    const ring = rings[i];
    const dx = ring.x - from.x;
    const dz = ring.z - from.z;
    const len = Math.max(1, Math.hypot(dx, dz));
    const nx = -dz / len;
    const nz = dx / len;
    const push = 150 + rand() * 90;
    const top = ring.y + 170;
    const side = i % 2 === 0 ? 1 : -1;
    put(from.x + dx * 0.35 + nx * push * side, from.z + dz * 0.35 + nz * push * side, top);
    put(from.x + dx * 0.8 - nx * push * side, from.z + dz * 0.8 - nz * push * side, top);
    from = { x: ring.x, z: ring.z };
  }

  const last = rings[rings.length - 1];
  const towerAngle = Math.atan2(last.x, last.z);
  const tx = last.x + Math.sin(towerAngle) * 90;
  const tz = last.z + Math.cos(towerAngle) * 90;
  const tower = { x: tx, y: Math.max(heightAt(tx, tz, terrainSeed), 0), z: tz };

  return {
    index,
    seed,
    terrainSeed,
    rings,
    thermals,
    tower,
    dtheta,
    start: { x: 0, y: 150, z: 0, heading: Math.atan2(rings[0].x, rings[0].z) },
  };
}
