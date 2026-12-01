// Flies the moth through every sky with an ordinary policy and checks that the
// moon is reachable, that the geometry is sane, and that nothing goes NaN.
import { SKIES } from '../dist/app/levels.js';
import * as C from '../dist/app/config.js';
import { batX, inThermal, makeLeaves, makeMoth, step } from '../dist/app/physics.js';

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

function policy(sky, moth, time) {
  const hold = danger(sky, moth, time);
  const t = nearestThermal(sky, moth.x, moth.y);
  const gap = gapAhead(sky, moth);
  const target = gap !== null ? gap : t ? t.x : 0.5;
  return {
    drag: { x: target, y: Math.min(1, moth.y + 0.06), active: !hold },
    flutter: !hold && !inThermal(sky, moth.x, moth.y) && moth.vy < 0.1,
    dart: null,
    hold,
  };
}

function danger(sky, moth, time) {
  if (!sky.bat) return false;
  const bx = batX(sky.bat, time);
  return Math.abs(bx - moth.x) < C.BAT_RADIUS * 2.0 && Math.abs(moth.y - sky.bat.y) < 0.16;
}

function fly(sky, maxSeconds) {
  const moth = makeMoth();
  const leaves = makeLeaves(sky);
  const dt = 1 / 60;
  for (let i = 0; i < maxSeconds / dt; i += 1) {
    const time = i * dt;
    step({ moth, leaves, sky, time, dt, intent: policy(sky, moth, time) });
    if (!Number.isFinite(moth.x) || !Number.isFinite(moth.y)) return { ok: false, why: 'NaN' };
    if (moth.x < -0.01 || moth.x > 1.01) return { ok: false, why: `x ${moth.x.toFixed(2)}` };
    if (moth.y >= C.MOON_ALT) return { ok: true, seconds: time };
  }
  return { ok: false, why: `stuck at y=${moth.y.toFixed(3)}` };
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

let failures = 0;
SKIES.forEach((sky, i) => {
  const issues = geometryIssues(sky);
  const run = fly(sky, 150);
  const tag = `${i + 1}. ${sky.name}`;
  if (issues.length) {
    failures += 1;
    console.log(`FAIL ${tag}: geometry ${issues.join(', ')}`);
  } else if (!run.ok) {
    failures += 1;
    console.log(`FAIL ${tag}: ${run.why}`);
  } else {
    console.log(`ok   ${tag}: reached the moon in ${run.seconds.toFixed(1)}s`);
  }
});
if (failures) {
  console.log(`\n${failures} sky/skies failed.`);
  process.exit(1);
}
console.log('\nAll skies climbable.');
