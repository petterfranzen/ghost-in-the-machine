// The course generator's promises: a route that stays over the island, rings
// that clear the hills, lift within a glide of the line, and a difficulty
// that grows course by course.

import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse, thermalCentre } from '../src/course.ts';
import { heightAt, ISLAND_RADIUS } from '../src/terrain.ts';
import { Flight } from '../src/flight.ts';

const COURSES = [0, 1, 2, 3, 4, 5, 6, 7];

test('every course builds, and grows two rings at a time', () => {
  for (const i of COURSES) {
    const c = buildCourse(i);
    assert.equal(c.rings.length, Math.min(5 + i * 2, 13));
    assert.equal(c.thermals.length, c.rings.length * 2 + 1);
  }
});

test('rings and columns stay over the island', () => {
  for (const i of COURSES) {
    const c = buildCourse(i);
    for (const r of c.rings) {
      assert.ok(Math.hypot(r.x, r.z) < ISLAND_RADIUS, `ring ${i} left the island`);
    }
    for (const t of c.thermals) {
      assert.ok(Math.hypot(t.x, t.z) < ISLAND_RADIUS, `thermal ${i} left the island`);
    }
  }
});

test('every ring is clear of the ground and there is lift on the way to it', () => {
  for (const i of COURSES) {
    const c = buildCourse(i);
    let from = { x: 0, z: 0 };
    for (const r of c.rings) {
      assert.ok(r.y - heightAt(r.x, r.z, c.terrainSeed) > 40, `ring ${i} is in a hillside`);
      const near = c.thermals.some(
        (t) => t.y1 > r.y + 20 && Math.hypot(t.x - r.x, t.z - r.z) < 520,
      );
      assert.ok(near, `no column reaches ring ${i} at ${r.x.toFixed(0)},${r.z.toFixed(0)}`);
      const leg = Math.hypot(r.x - from.x, r.z - from.z);
      assert.ok(leg > 80, 'a leg should be a glide, not a stumble');
      from = { x: r.x, z: r.z };
    }
  }
});

test('columns sit off the straight line, so the lift has to be read', () => {
  const c = buildCourse(2);
  let from = { x: 0, z: 0 };
  let offLine = 0;
  for (const r of c.rings) {
    const dx = r.x - from.x;
    const dz = r.z - from.z;
    const len = Math.hypot(dx, dz);
    for (const t of c.thermals) {
      const along = ((t.x - from.x) * dx + (t.z - from.z) * dz) / (len * len);
      if (along < 0.2 || along > 0.95) continue;
      const across = Math.abs((t.x - from.x) * dz - (t.z - from.z) * dx) / len;
      if (across > 60) offLine += 1;
    }
    from = { x: r.x, z: r.z };
  }
  assert.ok(offLine >= 4, `expected columns set off the route, found ${offLine}`);
});

test('later courses ask for more height and a longer flight', () => {
  const first = buildCourse(0);
  const later = buildCourse(4);
  const top = (c: ReturnType<typeof buildCourse>) => Math.max(...c.rings.map((r) => r.y));
  const length = (c: ReturnType<typeof buildCourse>) => {
    let total = 0;
    let from = { x: 0, z: 0 };
    for (const r of c.rings) {
      total += Math.hypot(r.x - from.x, r.z - from.z);
      from = { x: r.x, z: r.z };
    }
    return total;
  };
  assert.ok(top(later) > top(first), 'later courses should climb higher');
  assert.ok(length(later) > length(first) * 1.5, 'later courses should be longer');
});

test('flying into a ring counts it, and the last ring finishes the flight', () => {
  let finished = 0;
  const flight = new Flight(0, { onFinish: () => { finished += 1; } });
  flight.begin();
  for (let i = 0; i < flight.course.rings.length; i += 1) {
    const ring = flight.course.rings[i];
    flight.glider.x = ring.x;
    flight.glider.z = ring.z;
    flight.glider.y = ring.y;
    flight.update(1 / 60, { bank: 0, pitch: 0 });
    assert.equal(flight.passed, i + 1, `ring ${i} should have counted`);
  }
  assert.equal(finished, 1);
  assert.equal(flight.state, 'done');
});

test('a column drifts, so centring it is a moving job', () => {
  const c = buildCourse(1);
  const t = c.thermals[0];
  const a = thermalCentre(t, 0);
  const b = thermalCentre(t, 40);
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 1, 'the column should move over time');
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) <= Math.hypot(t.amp, t.amp) * 2 + 1e-6);
});
