// Replays each hill's stored solution through the real physics to prove it is beatable.
// Runs headless in node with the same matter.js build the browser uses.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Matter from '../src/vendor/matter.cjs';

const SOIL = 26;
const PLANK = 9;
const BALL_R = 12;
const WIN_R = 26;
const STEP = 16;
const LIMIT_MS = 12000;

const here = path.dirname(fileURLToPath(import.meta.url));
const levels = JSON.parse(fs.readFileSync(path.join(here, '..', 'src', 'levels.json'), 'utf8'));

/** A static slab whose top surface runs from a to b. */
function leg(a, b, thickness) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const body = Matter.Bodies.rectangle((a.x + b.x) / 2 + nx * (thickness / 2), (a.y + b.y) / 2 + ny * (thickness / 2), len, thickness, {
    isStatic: true,
    angle: Math.atan2(dy, dx),
    friction: 0.9,
  });
  return body;
}

/** A plank's surface sits on the line whichever way it was drawn (see physics.ts). */
const facing = (a, b) => (a.x <= b.x ? [a, b] : [b, a]);

function ground(points) {
  const out = [];
  for (let i = 0; i < points.length - 1; i += 1) out.push(leg(points[i], points[i + 1], SOIL));
  return out;
}

function build(level) {
  const engine = Matter.Engine.create();
  engine.gravity.y = 1;
  const world = engine.world;
  Matter.Composite.add(world, ground(level.ground));

  for (const stone of level.stones ?? []) {
    Matter.Composite.add(world, Matter.Bodies.rectangle(stone.x, stone.y, stone.w, stone.h, { isStatic: true, friction: 0.9 }));
  }

  for (const stroke of level.solution) {
    for (let i = 0; i < stroke.length - 1; i += 1) {
      Matter.Composite.add(world, leg(...facing(stroke[i], stroke[i + 1]), PLANK));
    }
  }

  const ball = Matter.Bodies.circle(level.start.x, level.start.y, BALL_R, {
    restitution: 0.16,
    friction: 0.05,
    frictionStatic: 0.9,
    frictionAir: 0.002,
    density: 0.0025,
  });
  Matter.Composite.add(world, ball);
  return { engine, ball };
}

function nearest(level, ball) {
  return Math.hypot(ball.position.x - level.goal.x, ball.position.y - level.goal.y);
}

function simulate(level) {
  const { engine, ball } = build(level);
  let best = Infinity;
  for (let t = 0; t < LIMIT_MS; t += STEP) {
    Matter.Engine.update(engine, STEP);
    best = Math.min(best, nearest(level, ball));
    if (best < WIN_R) return { ok: true, best };
  }
  return { ok: false, best };
}

let failed = 0;
for (const level of levels) {
  const { ok, best } = simulate(level);
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  hill ${level.id}  closest ${best.toFixed(1)}px`);
}
if (failed > 0) {
  console.error(`${failed} hill(s) not provably beatable`);
  process.exit(1);
}
console.log(`all ${levels.length} hills beatable`);
