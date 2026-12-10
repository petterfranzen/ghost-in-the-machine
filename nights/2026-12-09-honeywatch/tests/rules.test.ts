// The rules of a summer, checked without a browser.

import assert from 'node:assert/strict';
import test from 'node:test';
import { BEE, FIELD, HIVE, JAR, LURE, OPENING, PEST, SUMMER } from '../src/config.ts';
import { drawWorld, type Pen, type Tuft } from '../src/render.ts';
import { summerFraction } from '../src/spawn.ts';
import { level, take, UPGRADES } from '../src/upgrades.ts';
import { step } from '../src/update.ts';
import { createWorld, hiveSpots } from '../src/world.ts';
import type { World } from '../src/types.ts';

const W = 390;
const H = 844;
const DT = 1 / 60;

const summer = (seed = 7): World => createWorld(seed, W, H);

/** Walk the keeper along a slow loop of the meadow, the way a hand would. */
function wander(world: World, frame: number): void {
  const t = frame / 60;
  world.move.active = true;
  world.move.x = W / 2 + Math.cos(t * 0.9) * W * 0.36;
  world.move.y = H / 2 + Math.sin(t * 0.7) * H * 0.34;
}

/** Step until the next full jar, or give up. Returns how long it took. */
function runUntilOffer(world: World, seconds: number, onStep?: (w: World, frame: number) => void): number {
  for (let frame = 0; frame < seconds * 60; frame += 1) {
    onStep?.(world, frame);
    step(world, DT, world.rng);
    if (world.offer.length > 0) return frame / 60;
  }
  return -1;
}

function run(world: World, seconds: number, onStep?: (w: World, frame: number) => void): void {
  for (let frame = 0; frame < seconds * 60; frame += 1) {
    onStep?.(world, frame);
    step(world, DT, world.rng);
    if (world.offer.length > 0) {
      take(world, world.offer[0]);
      world.offer = [];
      world.paused = false;
    }
  }
}

test('three hives, apart from each other and inside the field', () => {
  for (const [w, h] of [
    [W, H],
    [1280, 800],
  ]) {
    const spots = hiveSpots(w, h);
    assert.equal(spots.length, 3);
    for (const spot of spots) {
      assert.ok(spot.x > 40 && spot.x < w - 40, `x ${spot.x} inside ${w}`);
      assert.ok(spot.y > 40 && spot.y < h - 40, `y ${spot.y} inside ${h}`);
    }
    const gaps = [0, 1, 2].map(
      (i) => Math.hypot(spots[i].x - spots[(i + 1) % 3].x, spots[i].y - spots[(i + 1) % 3].y),
    );
    assert.ok(Math.min(...gaps) > 90, `hives are ${Math.min(...gaps)} apart`);
  }
});

test("June's first minute keeps all three hives, even for a keeper who only circles", () => {
  assert.ok(OPENING.seconds >= 60, 'the grace covers the whole first minute');
  assert.ok(OPENING.spawnScale < 1 && OPENING.swellScale < 1, 'and it really is damped');
  for (let seed = 1; seed <= 12; seed += 1) {
    const world = summer(seed);
    run(world, OPENING.seconds, wander);
    world.hives.forEach((hive, i) => {
      assert.ok(hive.honey > 0, `seed ${seed}: hive ${i} still stands after the first minute`);
    });
  }
});

test('a fresh summer starts full, quiet and unbloomed', () => {
  const world = summer();
  assert.equal(world.hives.length, 3);
  assert.ok(world.hives.every((hive) => hive.honey === HIVE.honey));
  assert.equal(world.pests.length, 0);
  assert.equal(world.bees.length, BEE.count);
  assert.ok(world.flowers.length > 20);
  assert.equal(world.jar, 0);
  assert.equal(world.month, 0);
  assert.equal(summerFraction(world), 0);
});

test('a pest follows the keeper when the keeper is nearest, then gives up', () => {
  const world = summer(11);
  const nearestHive = Math.min(
    ...world.hives.map((hive) => Math.hypot(hive.x - world.keeper.x, hive.y - world.keeper.y)),
  );
  world.pests.push({
    id: 1,
    kind: 'aphid',
    x: world.keeper.x,
    // Below the keeper, on the far side from the hives.
    y: world.keeper.y + LURE.radius * 0.7,
    vx: 0,
    vy: 0,
    hp: 9999,
    maxHp: 9999,
    wobble: 0,
    biting: false,
    lured: false,
    patience: PEST.aphid.patience,
  });
  assert.ok(LURE.radius * 0.7 < nearestHive, 'the keeper really is the nearer thing');
  const pest = world.pests[0];
  step(world, DT, world.rng);
  assert.equal(pest.lured, true, 'it noticed the keeper');
  const honeyBefore = world.hives.map((hive) => hive.honey);
  run(world, 0.8);
  assert.equal(pest.lured, true, 'and kept following');
  world.hives.forEach((hive, i) => {
    assert.ok(hive.honey >= honeyBefore[i], `hive ${i} was not eaten`);
    assert.equal(hive.bitten, false);
  });
  run(world, 5);
  assert.equal(pest.lured, false, 'boredom wins and it goes back for the honey');
});

test('a bud opens as the keeper passes and its nectar flies to the jar', () => {
  const world = summer(3);
  const flower = world.flowers[0];
  // Stand just outside the flower, close enough to open it.
  world.keeper.x = flower.x;
  world.keeper.y = flower.y + FIELD.bloomRadius * 0.8;
  run(world, 0.2);
  assert.equal(flower.ready, true, 'the bud it walked past opened');
  assert.ok(world.motes.length >= FIELD.motes, 'it dropped nectar');
  run(world, 4);
  assert.equal(world.motes.length, 0, 'and the keeper gathered all of it');
  assert.equal(world.jar % FIELD.moteValue, 0);
  assert.ok(world.jar >= FIELD.moteValue, 'the jar has nectar in it');
});

test('a full jar offers three upgrades and stops the summer until one is taken', () => {
  const world = summer(5);
  const waited = runUntilOffer(world, 120, wander);
  assert.ok(waited > 0, `a jar filled after ${waited}s`);
  assert.equal(world.offer.length, 3, 'three cards');
  assert.equal(new Set(world.offer).size, 3, 'all different');
  assert.equal(world.paused, true, 'the meadow is holding its breath');
  const ids = UPGRADES.map((u) => u.id);
  assert.ok(world.offer.every((id) => ids.includes(id)));
  const swarm = world.bees.length;
  const pick = world.offer[0];
  take(world, pick);
  assert.equal(level(world, pick), 1);
  assert.ok(world.bees.length >= swarm, 'no bee is ever lost');
  assert.ok(world.jarMax > JAR.start, 'the jar asks for more next time');
});

test('guard bees leave the orbit for the hives they guard', () => {
  const world = summer(13);
  const orbit = world.bees.length;
  take(world, 'guard');
  const guards = world.bees.filter((bee) => bee.hive >= 0);
  const riders = world.bees.filter((bee) => bee.hive < 0);
  assert.equal(guards.length, 3, 'one guard per hive');
  assert.equal(riders.length, orbit, 'the orbit keeps every bee it had');
  assert.deepEqual([...new Set(guards.map((b) => b.hive))].sort(), [0, 1, 2]);
});

test('a hive nothing is biting mends, and a swarm eats it back down', () => {
  const world = summer(17);
  world.hives[0].honey = 60;
  run(world, 1);
  assert.ok(world.hives[0].honey > 60, 'mending while it is left alone');
  run(world, 10);
  assert.ok(world.pests.length > 0, 'June has a swarm by now');
  const aphid = world.pests.find((p) => p.kind === 'aphid');
  assert.ok(aphid, 'an aphid arrived');
  aphid.x = world.hives[1].x;
  aphid.y = world.hives[1].y;
  aphid.hp = 9999;
  aphid.patience = 0;
  const before = world.hives[1].honey;
  run(world, 1);
  assert.ok(world.hives[1].honey < before, 'honey goes down while it bites');
  assert.equal(world.hives[1].bitten, true, 'and the hive says so');
});

test('the summer ends in August, and running out of honey ends it sooner', () => {
  const kept = summer(23);
  // Nothing is allowed to reach the honey, so only the calendar can end it.
  run(kept, SUMMER.reduce((sum, m) => sum + m.seconds, 0) + 4, (world) => {
    world.pests = [];
  });
  assert.equal(kept.over, true);
  assert.equal(kept.won, true);
  assert.equal(kept.month, SUMMER.length - 1);
  assert.equal(summerFraction(kept), 1);

  const lost = summer(29);
  lost.hives.forEach((hive) => {
    hive.honey = 0;
  });
  run(lost, 0.1);
  assert.equal(lost.over, true);
  assert.equal(lost.won, false);
});

test('upgrades only ever come from the six, and stop at the top', () => {
  const world = summer(37);
  // Always take the first card, so levels climb quickly.
  run(world, 260, (w, frame) => {
    wander(w, frame);
    if (w.offer.length === 0) return;
    // Always take the first offer, so levels climb quickly.
    take(w, w.offer[0]);
    w.offer = [];
    w.paused = false;
  });
  for (const upgrade of UPGRADES) {
    assert.ok(level(world, upgrade.id) <= upgrade.max, `${upgrade.id} is capped`);
  }
  assert.ok(world.stats.jars > 3, `plenty of jars (${world.stats.jars})`);
});

class StubPen implements Pen {
  calls = 0;
  clear(): this { this.calls += 1; return this; }
  fillStyle(): this { this.calls += 1; return this; }
  lineStyle(): this { this.calls += 1; return this; }
  fillRect(): this { this.calls += 1; return this; }
  fillRoundedRect(): this { this.calls += 1; return this; }
  fillCircle(): this { this.calls += 1; return this; }
  fillEllipse(): this { this.calls += 1; return this; }
  strokeCircle(): this { this.calls += 1; return this; }
  lineBetween(): this { this.calls += 1; return this; }
}

test('the meadow draws with nothing in it, with a swarm, and in calm mode', () => {
  const world = summer(31);
  const pen = new StubPen();
  const tufts: Tuft[] = [{ x: 10, y: 10, len: 4 }];
  drawWorld(pen, world, tufts, false);
  const quiet = pen.calls;
  assert.ok(quiet > 20, `something was drawn (${quiet} calls)`);
  run(world, 90, wander);
  drawWorld(pen, world, tufts, false);
  const busy = pen.calls - quiet;
  assert.ok(busy > quiet, `a swarm draws more (${busy} calls)`);
  const before = pen.calls;
  drawWorld(pen, world, tufts, true);
  assert.ok(pen.calls > before, 'the calm pass still draws, it just leaves out the puffs');
});
