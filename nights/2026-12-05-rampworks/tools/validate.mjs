// Headless proof for every hill, run through the real game loop (src/game.ts,
// the same Game class and fixed 60 Hz physics step the browser runs).
// build.sh bundles this file with esbuild first, so run it via build.sh.
//
// 1. Each stored solution, drawn through Game.draw within the hill's ink
//    budget, carries the pebble home; and with no ramps at all it does not.
// 2. Surfaces: the pebble resting or rolling on every terrain leg and on a
//    flat and a sloped ramp sits exactly BALL_R from the drawn line (within
//    1 px). The renderer fills the hill below the same polyline, so this is
//    "the pebble sits on the green, not inside it".
import { Game } from '../src/game.ts';
import { BALL_R } from '../src/physics.ts';
import levels from '../src/levels.json';

const DT = 1000 / 60;
const LIMIT_MS = 20000;
const TOLERANCE = 1;

const ends = (stroke) => [stroke[0], stroke[stroke.length - 1]];
const length = (strokes) => strokes.reduce((t, [a, b]) => t + Math.hypot(b.x - a.x, b.y - a.y), 0);

function play(level, strokes) {
  const game = new Game([level], () => undefined);
  for (const [a, b] of strokes) if (!game.draw(a, b)) return { won: false, why: 'ramp refused (over budget?)' };
  game.release();
  for (let t = 0; t < LIMIT_MS; t += DT) {
    game.update(DT);
    if (game.phase === 'won') return { won: true, ink: game.inkUsed };
    if (game.phase === 'plan') return { won: false, why: 'reset' };
  }
  return { won: false, why: 'timeout' };
}

function distToSegment(p, a, b) {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy));
}

/** Drop the pebble onto the middle of segment a-b; worst |gap - BALL_R| over 30 frames of contact. */
function surfaceError(ground, a, b, ramps = []) {
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const level = { id: 0, hint: '', budget: 99999, start: { x: mid.x, y: mid.y - 40 }, goal: { x: -999, y: 0 }, ground, solution: [] };
  const game = new Game([level], () => undefined);
  for (const [p, q] of ramps) game.draw(p, q);
  game.release();
  let contact = 0;
  let worst = 0;
  for (let t = 0; t < 3000 && contact < 30; t += DT) {
    game.update(DT);
    const gap = distToSegment(game.ballPos, a, b);
    if (gap > BALL_R + 3) continue;
    contact += 1;
    if (contact > 3) worst = Math.max(worst, Math.abs(gap - BALL_R));
  }
  return contact >= 30 ? worst : Infinity;
}

let failed = 0;
const fail = (msg) => {
  failed += 1;
  console.log(`FAIL  ${msg}`);
};

for (const level of levels) {
  const strokes = level.solution.map(ends);
  const solved = play(level, strokes);
  const bare = play(level, []);
  const ink = Math.round(length(strokes));
  if (!solved.won) fail(`hill ${level.id}: stored solution does not get home (${solved.why})`);
  else if (bare.won) fail(`hill ${level.id}: wins with no ramps at all`);
  else console.log(`PASS  hill ${level.id}  solution ${ink} ink of ${level.budget} (${(level.budget / ink).toFixed(2)}x)`);

  let worst = 0;
  for (let i = 0; i < level.ground.length - 1; i += 1) {
    const [a, b] = [level.ground[i], level.ground[i + 1]];
    // Cliff walls hold nothing up, and pit floors lie below the view (the pebble is lost there).
    if (a.x === b.x || Math.max(a.y, b.y) > 600) continue;
    worst = Math.max(worst, surfaceError(level.ground, a, b));
  }
  if (worst > TOLERANCE) fail(`hill ${level.id}: pebble sits ${worst.toFixed(2)}px off the drawn hill`);
  else console.log(`PASS  hill ${level.id}  pebble on drawn hill within ${worst.toFixed(2)}px`);
}

// Ramps: a flat and a sloped plank, drawn in both directions, over a deep floor.
const floor = [{ x: 0, y: 900 }, { x: 900, y: 900 }];
const planks = [
  [{ x: 300, y: 400 }, { x: 600, y: 400 }],
  [{ x: 600, y: 400 }, { x: 300, y: 400 }],
  [{ x: 250, y: 350 }, { x: 650, y: 420 }],
  [{ x: 650, y: 420 }, { x: 250, y: 350 }],
];
for (const [a, b] of planks) {
  const err = surfaceError(floor, a, b, [[a, b]]);
  if (err > TOLERANCE) fail(`ramp ${JSON.stringify([a, b])}: pebble sits ${err.toFixed(2)}px off it`);
  else console.log(`PASS  ramp (${a.x},${a.y})->(${b.x},${b.y})  pebble on drawn ramp within ${err.toFixed(2)}px`);
}

if (failed > 0) {
  console.error(`${failed} check(s) failed`);
  process.exit(1);
}
console.log(`all ${levels.length} hills beatable within budget; surfaces match`);
