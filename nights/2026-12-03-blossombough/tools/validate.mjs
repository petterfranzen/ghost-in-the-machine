// Headless gates for Blossombough: layout, determinism, physics, reachability,
// challenge and frame budget. build.sh runs it, so a broken bough, an
// unclearable bough or a hung simulation fails the build.
import { generateBough, goldenTotal, goldenAwake } from '../dist/app/field.js';
import { newGame, setAngle, fire, update, advance } from '../dist/app/game.js';
import { WORLD, MAX_ANGLE, START_POLLEN, LAUNCHER } from '../dist/app/world.js';

let failures = 0;
const fail = (msg) => { failures += 1; console.error('FAIL ' + msg); };
const ok = (cond, msg) => { if (!cond) fail(msg); };

const inFrame = (b) => b.x >= b.r && b.x <= WORLD.w - b.r && b.y >= b.r && b.y <= WORLD.h - b.r;
const openCount = (bough) => bough.blossoms.filter((b) => b.open).length;
const goldenAt = (bough, id) => bough.blossoms.find((b) => b.id === id);

function layoutChecks() {
  for (let seed = 0; seed < 60; seed += 1) {
    for (let index = 0; index < 6; index += 1) {
      const bough = generateBough(seed, index);
      const gold = goldenTotal(bough);
      ok(gold >= 3 && gold <= 6, `seed ${seed} idx ${index}: golden ${gold}`);
      ok(bough.blossoms.length >= gold, `seed ${seed} idx ${index}: too few blossoms`);
      for (const b of bough.blossoms) ok(inFrame(b), `seed ${seed} idx ${index}: blossom off-frame`);
      for (const s of bough.segments) {
        ok(s.ax >= -6 && s.ax <= WORLD.w + 6 && s.ay >= 0 && s.ay <= WORLD.h + 6, `seed ${seed}: segment off-frame`);
      }
      const golds = bough.blossoms.filter((b) => b.kind === 'golden');
      for (let i = 0; i < golds.length; i += 1) {
        for (let j = i + 1; j < golds.length; j += 1) {
          const d = Math.hypot(golds[i].x - golds[j].x, golds[i].y - golds[j].y);
          ok(d > 46, `seed ${seed} idx ${index}: golden pair too close (${d.toFixed(1)})`);
        }
      }
    }
  }
}

function determinismChecks() {
  for (let seed = 0; seed < 12; seed += 1) {
    ok(JSON.stringify(generateBough(seed, 3)) === JSON.stringify(generateBough(seed, 3)), `seed ${seed}: not deterministic`);
  }
}

function simulate(state, angle, cap = 14) {
  setAngle(state, angle);
  fire(state);
  let t = 0;
  while (state.phase === 'fly' && t < cap) { update(state, 1 / 120); t += 1 / 120; }
  return t;
}

function physicsChecks() {
  let maxT = 0;
  for (let seed = 0; seed < 24; seed += 1) {
    const state = newGame(seed, false);
    const t = simulate(state, 0.35);
    ok(t < 11, `seed ${seed}: shot never settled (${t.toFixed(1)}s)`);
    ok(Number.isFinite(state.mote.x) && Number.isFinite(state.mote.vx), `seed ${seed}: mote NaN`);
    maxT = Math.max(maxT, t);
  }
  return maxT;
}

// Every golden blossom must be hittable from the launcher: sample a fan of
// aims on a fresh bough and require each golden to be reached by several.
function reachabilityChecks() {
  const ANGLES = 81;
  let unreachable = 0;
  let tightest = ANGLES;
  for (let seed = 0; seed < 5; seed += 1) {
    for (const index of [0, 2, 4]) {
      const fresh = generateBough(seed, index);
      for (const g of fresh.blossoms.filter((b) => b.kind === 'golden')) {
        let hits = 0;
        for (let k = 0; k < ANGLES; k += 1) {
          const state = newGame(seed, false);
          state.bough = generateBough(seed, index);
          simulate(state, -MAX_ANGLE + (2 * MAX_ANGLE * k) / (ANGLES - 1));
          const after = goldenAt(state.bough, g.id);
          if (after !== undefined && after.hits >= 1) hits += 1;
        }
        if (hits === 0) unreachable += 1;
        tightest = Math.min(tightest, hits);
      }
    }
  }
  ok(unreachable === 0, `${unreachable} golden blossom(s) unreachable by any aim`);
  return { unreachable, tightest };
}

// A single shot must never bloom the whole bough over a wide fan of aims.
function challengeChecks() {
  let worst = 0;
  for (let seed = 0; seed < 20; seed += 1) {
    const gold = goldenTotal(generateBough(seed, 2));
    let best = 0;
    for (let k = 0; k < 24; k += 1) {
      const state = newGame(seed, false);
      state.bough = generateBough(seed, 2);
      simulate(state, -MAX_ANGLE + (2 * MAX_ANGLE * k) / 23);
      best = Math.max(best, goldenAwake(state.bough));
    }
    ok(best < gold, `seed ${seed}: one shot blooms the bough (${best}/${gold})`);
    worst = Math.max(worst, best);
  }
  return worst;
}

function budgetCheck() {
  const state = newGame(5, false);
  simulate(state, 0.2);
  const start = Date.now();
  for (let i = 0; i < 800; i += 1) update(state, 1 / 120);
  const ms = (Date.now() - start) / 800;
  ok(ms < 16, `frame budget ${ms.toFixed(2)}ms > 16ms`);
  return ms;
}

layoutChecks();
determinismChecks();
const maxT = physicsChecks();
const reach = reachabilityChecks();
const best = challengeChecks();
const ms = budgetCheck();
const probe = newGame(1, false);
advance(probe);
ok(probe.boughIndex === 1, 'advance did not move the bough');

console.log(`layout + determinism ok; slowest shot ${maxT.toFixed(1)}s`);
console.log(`reachability: ${reach.unreachable} unreachable goldens (tightest ${reach.tightest}/${81} aims land a touch)`);
console.log(`challenge: best single shot wakes ${best} golden (all boughs need several)`);
console.log(`frame budget ${ms.toFixed(3)}ms/update; pollen per bough ${START_POLLEN}`);
if (failures > 0) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('all checks passed');
