// A headless check that Windward's courses are flyable and get harder.
//
// It flies the *real* Flight class (same physics, same lift, same touchdown),
// only replacing the player's thumb with two policies:
//
//   naive  — heads straight for each ring and never looks for lift;
//   soar   — heads for the ring, but turns into a thermal whenever it is low.
//
// The point is not to prove an optimal flight; it is to show the shape of the
// difficulty curve: a naive line should clear the early courses and stall on
// the later ones, and a soaring line should clear them all.
//
//   node tools/simulate.ts [courses]

import { Flight } from '../src/flight.ts';
import { thermalCentre, type Thermal } from '../src/course.ts';
import { heightAt } from '../src/terrain.ts';
import { clamp, type Control } from '../src/physics.ts';

const STEP = 1 / 60;
const MAX_SECONDS = 900;

const wrap = (a: number): number => {
  let d = a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
};

const bearingTo = (from: { x: number; z: number }, to: { x: number; z: number }): number =>
  Math.atan2(to.x - from.x, to.z - from.z);

// The best column to climb in: near, tall enough, and not behind us.
function pickThermal(flight: Flight, need: number): Thermal | null {
  const g = flight.glider;
  let best: Thermal | null = null;
  let bestScore = Infinity;
  for (const t of flight.course.thermals) {
    if (t.y1 < need + 40) continue;
    const c = thermalCentre(t, flight.time);
    const away = Math.hypot(c.x - g.x, c.z - g.z);
    const behind = Math.abs(wrap(bearingTo(g, c) - g.heading)) > Math.PI * 0.62;
    const score = away + (behind ? 900 : 0);
    if (score < bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}

function steer(flight: Flight, target: { x: number; z: number }, tightness: number): Control {
  const delta = wrap(bearingTo(flight.glider, target) - flight.glider.heading);
  return { bank: clamp(-delta * tightness, -1, 1), pitch: 0 };
}

function naive(flight: Flight): Control {
  const ring = flight.nextRing;
  return ring ? steer(flight, ring, 2.0) : { bank: 0, pitch: 0 };
}

let spin = 1; // the direction the pilot circles a column in

// How a real pilot centres a thermal: hold a circle of about half the core
// radius around the middle. Inside that circle, fly tangentially; outside it,
// aim at the centre.
function centre(flight: Flight, t: Thermal): Control {
  const g = flight.glider;
  const c = thermalCentre(t, flight.time);
  const d = Math.hypot(g.x - c.x, g.z - c.z);
  const bearing = Math.atan2(c.x - g.x, c.z - g.z);
  if (d > t.r * 0.55) return { ...steerAngle(flight, bearing, 1.9), pitch: 0.4 };
  return { ...steerAngle(flight, bearing + spin * Math.PI * 0.5, 1.6), pitch: 0.4 };
}

function steerAngle(flight: Flight, bearing: number, tightness: number): Control {
  const delta = wrap(bearing - flight.glider.heading);
  return { bank: clamp(-delta * tightness, -1, 1), pitch: 0 };
}

function soar(flight: Flight): Control {
  const g = flight.glider;
  const ring = flight.nextRing;
  if (!ring) return { bank: 0, pitch: 0 };
  const away = Math.hypot(ring.x - g.x, ring.z - g.z);
  // Climb until the ring is reachable with a margin, then leave on final glide.
  if (g.y >= ring.y + away * 0.07 + 10) return steer(flight, ring, 1.9);

  const ground = heightAt(g.x, g.z, flight.course.terrainSeed);
  const t = pickThermal(flight, Math.max(ring.y + 30, ground + 140));
  if (!t) return steer(flight, ring, 1.9);
  const c = thermalCentre(t, flight.time);
  if (Math.hypot(g.x - c.x, g.z - c.z) > t.r * 1.4) return { ...steer(flight, c, 1.9), pitch: 0 };
  return centre(flight, t);
}

interface Run { rings: number; total: number; seconds: number; landings: number; cleared: boolean }

function fly(index: number, policy: (f: Flight) => Control): Run {
  let landings = 0;
  const flight = new Flight(index, { onLand: () => { landings += 1; } });
  flight.begin();
  let t = 0;
  let best = 0;
  while (t < MAX_SECONDS && flight.state !== 'done') {
    flight.update(STEP, policy(flight));
    best = Math.max(best, flight.passed);
    t += STEP;
  }
  return {
    rings: best,
    total: flight.total,
    seconds: Math.round(t),
    landings,
    cleared: flight.state === 'done',
  };
}

const courses = Number(process.argv[2] ?? 6);
console.log('course  policy  rings  landings  seconds');
for (let i = 0; i < courses; i += 1) {
  for (const [name, policy] of [['naive', naive], ['soar', soar]] as const) {
    const r = fly(i, policy);
    console.log(
      `${String(i + 1).padStart(2)}      ${name.padEnd(6)}  ${r.rings}/${r.total}   ` +
      `${String(r.landings).padStart(3)}       ${r.cleared ? r.seconds : '—'}`,
    );
  }
}
