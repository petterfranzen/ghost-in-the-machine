import Matter from 'matter-js';
import type { Plank, Stone, Vec } from './types.js';

export const BALL_R = 12;
const SOIL = 26;
export const PLANK = 12;
/** Gravity and the pebble's feel, tuned in the real frame loop (see tools/validate.mjs). */
export const GRAVITY = 1.3;

export function createEngine(): Matter.Engine {
  const engine = Matter.Engine.create();
  engine.gravity.y = GRAVITY;
  return engine;
}

/** Turn a polyline of terrain corners into one thick static slab per leg. */
export function groundBodies(points: readonly Vec[]): Matter.Body[] {
  const bodies: Matter.Body[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    bodies.push(leg(points[i], points[i + 1], SOIL));
  }
  return bodies;
}

/** A plank's top surface always sits on the drawn line, whichever way it was drawn. */
export function plankBody(plank: Plank): Matter.Body {
  const [a, b] = plank.a.x <= plank.b.x ? [plank.a, plank.b] : [plank.b, plank.a];
  return leg(a, b, PLANK);
}

/** A static slab whose top surface runs from a to b; used for terrain and ramps. */
export function leg(a: Vec, b: Vec, thickness: number): Matter.Body {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const body = Matter.Bodies.rectangle(
    (a.x + b.x) / 2 + nx * (thickness / 2),
    (a.y + b.y) / 2 + ny * (thickness / 2),
    len,
    thickness,
    { isStatic: true, angle: Math.atan2(dy, dx), friction: 0.9 },
  );
  body.label = 'ridge';
  return body;
}

export function stoneBody(stone: Stone): Matter.Body {
  const body = Matter.Bodies.rectangle(stone.x, stone.y, stone.w, stone.h, {
    isStatic: true,
    friction: 0.9,
    chamfer: { radius: Math.min(6, stone.w / 4) },
  });
  body.label = 'stone';
  return body;
}

export function ballBody(start: Vec): Matter.Body {
  const ball = Matter.Bodies.circle(start.x, start.y, BALL_R, {
    restitution: 0.2,
    friction: 0,
    frictionStatic: 0,
    frictionAir: 0.008,
    density: 0.0025,
  });
  ball.label = 'pebble';
  return ball;
}

export function step(engine: Matter.Engine, ms: number): void {
  Matter.Engine.update(engine, ms);
}

export function add(world: Matter.World, body: Matter.Body | Matter.Body[]): void {
  Matter.Composite.add(world, body);
}

export function remove(world: Matter.World, body: Matter.Body): void {
  Matter.Composite.remove(world, body);
}

export function setStatic(body: Matter.Body, isStatic: boolean): void {
  Matter.Body.setStatic(body, isStatic);
}

export function place(body: Matter.Body, x: number, y: number): void {
  Matter.Body.setPosition(body, { x, y });
}

