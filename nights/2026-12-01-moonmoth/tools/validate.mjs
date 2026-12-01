// Flies the moth through every sky, headless, with the same pure step() the
// game runs. Three things must hold, or the build fails:
//   1. every sky is climbable with an ordinary "aim and flutter" policy;
//   2. no sky is climbable by a lazy policy (idle, flutter-mash, drag-to-top,
//      hold-only, one long drag held anywhere, a key held down) -- each sky's
//      rule has to be played, and the reading player needs at least 3 actions;
//   3. the bat skies cost far more input when the bat is ignored.
import { SKIES } from '../dist/app/levels.js';
import * as C from '../dist/app/config.js';
import { batX, inThermal, makeLeaves, makeMoth, step } from '../dist/app/physics.js';

const DT = 1 / 60;
const idleIntent = () => ({ drag: null, flutter: false, dart: null, hold: false });
const holdIntent = () => ({ drag: null, flutter: false, dart: null, hold: true });
const steerIntent = (x, y) => ({ drag: { x, y, active: true }, flutter: false, dart: null, hold: false });

function leader(prev, intent) {
  const now = { drag: !!(intent.drag && intent.drag.active), flutter: !!intent.flutter, hold: !!intent.hold };
  const began = (now.drag && !prev.drag) || (now.flutter && !prev.flutter) || (now.hold && !prev.hold);
  return { now, actions: began ? 1 : 0 };
}

function simulate(sky, policy, maxSeconds) {
  const moth = makeMoth();
  const leaves = makeLeaves(sky);
  let actions = 0;
  let prev = { drag: false, flutter: false, hold: false };
  for (let i = 0; i < maxSeconds / DT; i += 1) {
    const time = i * DT;
    const intent = policy(sky, moth, time);
    const step1 = leader(prev, intent);
    actions += step1.actions;
    prev = step1.now;
    step({ moth, leaves, sky, time, dt: DT, intent });
    if (!Number.isFinite(moth.x) || !Number.isFinite(moth.y)) return { ok: false, why: 'NaN', actions };
    if (moth.x < -0.01 || moth.x > 1.01) return { ok: false, why: `x ${moth.x.toFixed(2)}`, actions };
    if (moth.y >= C.MOON_ALT) return { ok: true, seconds: time, actions };
  }
  return { ok: false, why: `stuck at y=${moth.y.toFixed(3)}`, actions };
}

// --- reachability: an ordinary player aiming at the warm air --------------
function nearestThermal(sky, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const t of sky.thermals) {
    const d = Math.abs(t.x - x) + Math.max(0, t.y0 - y) * 0.5;
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

function gapAhead(sky, moth) {
  for (const b of sky.branches) {
    if (b.y > moth.y && b.y - moth.y < 0.28 && (moth.x < b.gapStart || moth.x > b.gapEnd)) {
      return (b.gapStart + b.gapEnd) / 2;
    }
  }
  return null;
}

function batDanger(sky, moth, time) {
  if (!sky.bat) return false;
  return Math.abs(batX(sky.bat, time) - moth.x) < C.BAT_RADIUS * 2.0
    && Math.abs(moth.y - sky.bat.y) < 0.16;
}

function aimPolicy(sky, moth, time) {
  const hold = batDanger(sky, moth, time);
  const target = gapAhead(sky, moth) ?? nearestThermal(sky, moth.x, moth.y)?.x ?? 0.5;
  const drag = hold ? null : { x: target, y: Math.min(1, moth.y + 0.06), active: true };
  const flutter = !hold && !inThermal(sky, moth.x, moth.y) && moth.vy < 0.1;
  return { drag, flutter, dart: null, hold };
}

// --- the lazy policies that a whole sky must resist -----------------------
// A held key, as src/input.ts turns it into intent: arrows steer a fixed
// offset from the moth, and Space/Enter flutters once per press (auto-repeat
// is ignored), so only the first frame of the hold carries a flutter.
function heldKeys(kx, ky, space) {
  return (s, moth, time) => ({
    drag: kx || ky ? { x: moth.x + kx * 0.25, y: moth.y + ky * 0.25, active: true } : null,
    flutter: space && time === 0,
    dart: null,
    hold: false,
  });
}

const LAZY = {
  idle: idleIntent,
  flutterMash: () => ({ drag: null, flutter: true, dart: null, hold: false }),
  dragToTop: () => steerIntent(0.5, 1.4),
  holdOnly: holdIntent,
  holdUp: heldKeys(0, 1, false),
  holdSpace: heldKeys(0, 0, true),
  holdUpSpace: heldKeys(0, 1, true),
};
// One drag held at the same spot for the whole sky, anywhere across it.
for (let i = 2; i <= 48; i += 1) {
  const x = i / 50;
  LAZY[`longDrag@${x.toFixed(2)}`] = () => steerIntent(x, 1);
}

// --- a player who reads the sky: steer in bursts, hold when the bat nears --
function nearestColumn(sky, y) {
  let best = null;
  let score = Infinity;
  for (const t of sky.thermals) {
    const pen = y < t.y0 ? (t.y0 - y) * 1.4 : y > t.y1 ? (y - t.y1) * 3.0 : -0.02;
    if (pen < score) {
      score = pen;
      best = t;
    }
  }
  return best ? best.x : 0.5;
}

function makePulse(sky, useHold) {
  let engaged = false;
  return (s, moth, time) => {
    if (useHold && batDanger(sky, moth, time)) {
      engaged = false;
      return holdIntent();
    }
    const target = nearestColumn(sky, moth.y);
    engaged = engaged ? Math.abs(target - moth.x) > 0.03 : Math.abs(target - moth.x) > 0.06;
    return engaged ? steerIntent(target, moth.y + 0.15) : idleIntent();
  };
}

function geometryIssues(sky) {
  const out = [];
  for (const t of sky.thermals) {
    if (t.halfWidth <= 0 || t.y0 >= t.y1 || t.y0 < 0 || t.y1 > 1) out.push(`thermal ${t.x}`);
    if (t.x - t.halfWidth < 0 || t.x + t.halfWidth > 1) out.push(`thermal span ${t.x}`);
  }
  for (const b of sky.branches) {
    if (b.gapStart <= 0 || b.gapEnd >= 1 || b.gapStart >= b.gapEnd) out.push(`branch ${b.y}`);
  }
  return out;
}

function checkClimbable(sky, tag) {
  const issues = geometryIssues(sky);
  if (issues.length) { console.log(`FAIL ${tag}: geometry ${issues.join(', ')}`); return 1; }
  const run = simulate(sky, aimPolicy, 150);
  if (!run.ok) { console.log(`FAIL ${tag}: ${run.why}`); return 1; }
  console.log(`ok   ${tag}: climbable in ${run.seconds.toFixed(1)}s`);
  return 0;
}

function checkLazy(sky, tag) {
  let failures = 0;
  for (const [name, policy] of Object.entries(LAZY)) {
    const run = simulate(sky, policy, 200);
    if (run.ok) { console.log(`FAIL ${tag}: clears with the lazy "${name}" policy`); failures += 1; }
  }
  if (!failures) console.log(`ok   ${tag}: no lazy policy clears it`);
  return failures;
}

function checkRule(sky, tag) {
  const played = simulate(sky, makePulse(sky, true), 240);
  if (!played.ok) { console.log(`FAIL ${tag}: not climbable by the reading player (${played.why})`); return { failures: 1, actions: 0 }; }
  if (played.actions < 3) { console.log(`FAIL ${tag}: clears in ${played.actions} actions, too few`); return { failures: 1, actions: 0 }; }
  console.log(`ok   ${tag}: needs ${played.actions} actions (played)`);
  return { failures: 0, actions: played.actions };
}

function checkBat(sky, tag, played) {
  const blind = simulate(sky, makePulse(sky, false), 240);
  const cost = blind.ok ? blind.actions : 999;
  if (cost < played * 2) { console.log(`FAIL ${tag}: ignoring the bat is not costly (${cost} vs ${played})`); return 1; }
  console.log(`ok   ${tag}: ignoring the bat costs ${blind.ok ? blind.actions : 'the sky'} vs ${played}`);
  return 0;
}

let failures = 0;
SKIES.forEach((sky, i) => {
  const tag = `${i + 1}. ${sky.name}`;
  failures += checkClimbable(sky, tag);
  failures += checkLazy(sky, tag);
  const rule = checkRule(sky, tag);
  failures += rule.failures;
  if (sky.bat && rule.actions) failures += checkBat(sky, tag, rule.actions);
});

if (failures) {
  console.log(`\n${failures} check(s) failed.`);
  process.exit(1);
}
console.log('\nAll skies climbable, none trivially so.');
