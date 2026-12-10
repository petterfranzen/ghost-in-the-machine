// One tick of the summer. No Phaser here: this is what the tests and the
// headless simulator run, frame for frame, same as the browser does.

import { BEE, FIELD, HIVE, JAR, KEEPER, LURE, PEST } from './config.ts';
import { stepCalendar, stepSpawns } from './spawn.ts';
import { cloverRadius, drawOffer, orbitRadius, smokerRadius, stingDamage } from './upgrades.ts';
import type { Flower, Hive, Pest, World } from './types.ts';
import type { Rng } from './rng.ts';

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** Which hive the pests are heading for, and how far it is. */
function nearestHive(w: World, x: number, y: number): { index: number; dist: number } {
  let index = 0;
  let dist = Infinity;
  w.hives.forEach((hive, i) => {
    const d = Math.hypot(hive.x - x, hive.y - y);
    if (d < dist) {
      dist = d;
      index = i;
    }
  });
  return { index, dist };
}

function moveKeeper(w: World, dt: number): void {
  if (!w.move.active) return;
  const dx = w.move.x - w.keeper.x;
  const dy = w.move.y - w.keeper.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return;
  const length = Math.min(dist, KEEPER.speed * dt);
  w.keeper.x = clamp(w.keeper.x + (dx / dist) * length, 8, w.w - 8);
  w.keeper.y = clamp(w.keeper.y + (dy / dist) * length, 8, w.h - 8);
}

/** How much of its speed a pest keeps: smoke and clover both hold it back. */
function slowFactor(w: World, p: Pest, target: { x: number; y: number }): number {
  let slow = 1;
  const smoke = smokerRadius(w);
  if (smoke > 0 && Math.hypot(w.keeper.x - p.x, w.keeper.y - p.y) < smoke) slow *= 0.55;
  const clover = cloverRadius(w);
  if (clover > 0 && Math.hypot(target.x - p.x, target.y - p.y) < clover) slow *= 0.62;
  return slow;
}

/**
 * The heart of it: a pest follows whoever is nearest — the keeper, if you
 * stand between it and the hive, and only for as long as it can be bothered.
 */
function pickTarget(w: World, p: Pest, dt: number): { x: number; y: number; hive: Hive | null } {
  const near = nearestHive(w, p.x, p.y);
  const hive = w.hives[near.index];
  const toKeeper = Math.hypot(w.keeper.x - p.x, w.keeper.y - p.y);
  if (toKeeper > LURE.radius || toKeeper > near.dist) {
    p.lured = false;
    p.patience = PEST[p.kind].patience;
    return { x: hive.x, y: hive.y, hive };
  }
  if (!p.lured) {
    p.lured = true;
    p.patience = PEST[p.kind].patience;
  }
  if (p.patience <= 0) return { x: hive.x, y: hive.y, hive };
  const inertia = toKeeper < LURE.settle ? LURE.boredRate : 1;
  p.patience -= dt * inertia;
  return { x: w.keeper.x, y: w.keeper.y, hive: null };
}

function movePests(w: World, dt: number): void {
  w.hives.forEach((hive) => {
    hive.bitten = false;
  });
  for (const p of w.pests) {
    const target = pickTarget(w, p, dt);
    const profile = PEST[p.kind];
    const speed = profile.speed * slowFactor(w, p, target);
    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const dist = Math.hypot(dx, dy) || 1;
    p.wobble += dt * 2.6;
    const sway = Math.sin(p.wobble) * profile.wobble;
    const vx = (dx / dist) * speed - (dy / dist) * sway * speed;
    const vy = (dy / dist) * speed + (dx / dist) * sway * speed;
    p.vx = vx;
    p.vy = vy;
    p.x += vx * dt;
    p.y += vy * dt;
    p.biting = target.hive !== null && dist < HIVE.radius + profile.radius;
    if (p.biting && target.hive) {
      target.hive.honey = Math.max(0, target.hive.honey - profile.drain * dt);
      target.hive.bitten = true;
    }
  }
}

/** Where a bee is: on the keeper's orbit, or circling its own hive. */
export function beeAt(w: World, bee: { angle: number; hive: number }): { x: number; y: number } {
  if (bee.hive < 0) {
    const r = orbitRadius(w);
    return { x: w.keeper.x + Math.cos(bee.angle) * r, y: w.keeper.y + Math.sin(bee.angle) * r };
  }
  const hive = w.hives[bee.hive];
  return { x: hive.x + Math.cos(bee.angle) * 20, y: hive.y + Math.sin(bee.angle) * 20 };
}

function stingOnce(w: World, beeIndex: number, damage: Float64Array): void {
  const bee = w.bees[beeIndex];
  const at = beeAt(w, bee);
  let best = -1;
  let bestDist = BEE.range;
  for (const i of w.grid.near(at.x, at.y, BEE.range)) {
    const d = Math.hypot(w.pests[i].x - at.x, w.pests[i].y - at.y);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  if (best < 0) return;
  bee.cooldown = BEE.cooldown;
  damage[best] += stingDamage(w);
  w.stats.stung += 1;
  w.puffs.push({ x: w.pests[best].x, y: w.pests[best].y, age: 0, life: 0.35, r: BEE.range * 0.5, kind: 0 });
}

function moveBees(w: World, dt: number): void {
  for (const bee of w.bees) {
    bee.angle += bee.speed * dt;
    bee.cooldown -= dt;
  }
}

function stepBees(w: World, dt: number): void {
  moveBees(w, dt);
  const damage = new Float64Array(w.pests.length);
  w.grid.clear();
  w.pests.forEach((p, i) => w.grid.insert(i, p.x, p.y));
  w.bees.forEach((bee, i) => {
    if (bee.cooldown <= 0) stingOnce(w, i, damage);
  });
  let died = false;
  w.pests.forEach((p, i) => {
    if (damage[i] <= 0) return;
    p.hp -= damage[i];
    if (p.hp > 0) return;
    died = true;
    w.puffs.push({ x: p.x, y: p.y, age: 0, life: 0.5, r: PEST[p.kind].radius * 2.2, kind: 1 });
  });
  if (died) w.pests = w.pests.filter((p) => p.hp > 0);
}

function bloom(w: World, flower: Flower): void {
  flower.ready = true;
  flower.open = Math.max(flower.open, 0.15);
  flower.pulse = 1;
  flower.cool = FIELD.regrow;
  w.stats.bloomed += 1;
  for (let i = 0; i < FIELD.motes; i += 1) {
    w.motes.push({
      x: flower.x + w.rng.range(-5, 5),
      y: flower.y,
      vx: w.rng.range(-16, 16),
      vy: w.rng.range(-24, -8),
      life: FIELD.moteLife,
      taken: false,
    });
  }
}

function stepFlowers(w: World, dt: number): void {
  for (const f of w.flowers) {
    if (f.pulse > 0) f.pulse = Math.max(0, f.pulse - dt * 1.8);
    if (f.ready) {
      f.open = Math.min(1, f.open + dt * 2.5);
      f.cool -= dt;
      if (f.cool <= 0) {
        f.ready = false;
        f.open = Math.max(f.open, 0.9);
      }
    } else {
      f.open = Math.max(0, f.open - dt * 1.2);
      const near = Math.hypot(w.keeper.x - f.x, w.keeper.y - f.y) < FIELD.bloomRadius;
      if (near && f.open === 0) bloom(w, f);
    }
  }
}

function stepMotes(w: World, dt: number): void {
  for (const m of w.motes) {
    m.life -= dt;
    const dx = w.keeper.x - m.x;
    const dy = w.keeper.y - m.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < FIELD.pull) {
      m.vx += (dx / dist) * FIELD.pull * 2 * dt;
      m.vy += (dy / dist) * FIELD.pull * 2 * dt;
    } else {
      m.vx *= 0.96;
      m.vy *= 0.96;
    }
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    if (dist < FIELD.collect) {
      m.taken = true;
      w.jar = Math.min(w.jarMax, w.jar + FIELD.moteValue);
      w.nectarSaved += FIELD.moteValue;
      w.stats.motes += 1;
    }
  }
  w.motes = w.motes.filter((m) => !m.taken && m.life > 0);
}

/** A hive nothing is biting mends, slowly. That is what good play buys. */
function mendHives(w: World, dt: number): void {
  for (const hive of w.hives) {
    if (hive.bitten) continue;
    // A hive that has been eaten dry stays dry: that is what ends a summer.
    if (hive.honey <= 0) continue;
    hive.honey = Math.min(hive.max, hive.honey + HIVE.mend * dt);
  }
}

function stepPuffs(w: World, dt: number): void {
  w.puffs.forEach((p) => {
    p.age += dt;
  });
  w.puffs = w.puffs.filter((p) => p.age < p.life);
}

function finish(w: World, won: boolean): void {
  w.over = true;
  w.won = won;
  w.paused = true;
}

function stepJar(w: World): void {
  if (w.over || w.offer.length > 0) return;
  if (w.jar < w.jarMax) return;
  w.offer = drawOffer(w, w.rng);
  w.paused = true;
  w.jar = 0;
  w.jarMax = Math.min(JAR.max, Math.round(w.jarMax * JAR.growth));
  w.stats.jars += 1;
}

export function step(w: World, dt: number, rng: Rng): void {
  if (w.over) return;
  w.t += dt;
  moveKeeper(w, dt);
  stepSpawns(w, dt, rng);
  if (stepCalendar(w, dt)) finish(w, true);
  movePests(w, dt);
  stepBees(w, dt);
  stepFlowers(w, dt);
  stepMotes(w, dt);
  mendHives(w, dt);
  stepPuffs(w, dt);
  stepJar(w);
  if (w.hives.every((h) => h.honey <= 0)) finish(w, false);
}
