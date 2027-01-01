// A machine going up, getting better, turning into something else or being sold, drawn
// in about half a second. Its slate lands, what it stands on drops in, then its own
// working part: a shoe slams in, a jib swings out, rods snap, caps screw down.

import { puffs, ring } from './fx.ts';
import { BUILD, WORK_SECONDS, easeOut, falling, part, settling } from './motion.ts';
import { C } from './paint.ts';
import { JIB, PIVOT, drawBadge, drawBrakeRods, drawCrane, drawFittings, drawMachineTop, drawSlate, drawStripe } from './sprites.ts';
import type { Work } from './motion.ts';
import type { Machine, Vec } from './types.ts';

type Ctx = CanvasRenderingContext2D;

/** How far from its square a piece of work may draw. */
export const WORK_ROOM = 48;

/** When each stage of raising a machine lands, in seconds. */
const SLATE = 0.12;
const FITTED = 0.25;
export const WORKING = 0.38;
const DUST = '#EBD9B4';

/** Draw something larger and fainter than it is, as seen from above: on its way down. */
function lifted(c: Ctx, p: Vec, size: number, alpha: number, draw: () => void): void {
  if (alpha <= 0) return;
  c.save();
  c.globalAlpha *= alpha;
  c.translate(p.x, p.y);
  c.scale(size, size);
  c.translate(-p.x, -p.y);
  draw();
  c.restore();
}

/** Its shadow on the ground, further off the higher it hangs. */
function shade(c: Ctx, p: Vec, half: number, up: number): void {
  c.fillStyle = C.shadow;
  c.globalAlpha = 0.5 * (1 - 0.5 * up);
  c.beginPath();
  c.roundRect(p.x - half + 14 * up, p.y - half + 14 * up, half * 2, half * 2, 6);
  c.fill();
  c.globalAlpha = 1;
}

/** The working part, `k` of the way into place. */
function working(c: Ctx, m: Machine, p: Vec, aim: number, k: number): void {
  if (m.key === 'crane') return drawCrane(c, m.spec, p, aim - 1.5 * (1 - easeOut(k)), 6 + (JIB - 6) * easeOut(k), k < 0.9 ? null : 1);
  if (m.key === 'brake') {
    // The rods shoot out as far as they go, then come home.
    if (m.spec !== 'sand' && k > 0 && k < 1) drawBrakeRods(c, m.spec, p, Math.sin(k * Math.PI));
    return;
  }
  const look = m.spec ?? m.key;
  if (look === 'shoe' || look === 'twin' || look === 'derail') {
    const back = 24 * (1 - falling(k));
    lifted(c, p, 1, Math.min(1, k * 4), () => drawMachineTop(c, m, { x: p.x - Math.cos(aim) * back, y: p.y - Math.sin(aim) * back }, aim));
    return;
  }
  // Caps come down turning, like a screw.
  lifted(c, { x: p.x, y: p.y + PIVOT }, 1.6 - 0.6 * falling(k), Math.min(1, k * 4), () => drawMachineTop(c, m, p, aim + (look === 'charge' ? 0 : 4.5 * (1 - easeOut(k)))));
}

/** Four bolts driven home, one after another, each a spark that is gone again. */
function bolts(c: Ctx, p: Vec, t: number): void {
  for (const [i, [x, y]] of [[-17, -17], [17, 17], [17, -17], [-17, 17]].entries()) {
    const k = part(t, i * 0.03, i * 0.03 + 0.09);
    if (k <= 0 || k >= 1) continue;
    c.fillStyle = k < 0.5 ? C.cream : C.brass;
    c.beginPath();
    c.arc(p.x + x, p.y + y, 4.5 * (1 - k) + 1, 0, Math.PI * 2);
    c.fill();
  }
}

/** The newest brass bar, struck into the slate. */
function bar(c: Ctx, m: Machine, p: Vec, t: number): void {
  const k = part(t, 0, 0.16);
  if (k >= 1) return;
  const x = p.x - 12 + (m.level - 1) * 8;
  const grow = 1 + 1.3 * (1 - easeOut(k));
  c.fillStyle = k < 0.45 ? '#FFF8E2' : C.brass;
  c.fillRect(x - 3 * grow, p.y + 17 - 1.5 * grow, 6 * grow, 3 * grow);
}

const extras = (c: Ctx, m: Machine, p: Vec, veteran: boolean): void => {
  if (m.aim) drawBadge(c, m.aim, p);
  if (veteran) drawStripe(c, p);
};

/** The part of the work that lies on the ground. `top` draws the working part later. */
export function drawWorkBase(c: Ctx, w: Work<Machine>, p: Vec, veteran: boolean): void {
  const { age: t, m } = w;
  if (w.kind === 'raise') {
    const down = falling(t / SLATE);
    if (down < 1) shade(c, p, 21, 1 - down);
    if (t > SLATE) puffs(c, p, t - SLATE, 0.3, 9, 31, 6, DUST, m.id * 7);
    lifted(c, p, 1.34 - 0.34 * down - 0.05 * settling(t - SLATE), 0.55 + 0.45 * down, () => drawSlate(c, m, p));
    const k = part(t, 0.1, FITTED);
    lifted(c, p, 1.5 - 0.5 * falling(k) - 0.07 * settling(t - FITTED), Math.min(1, k * 3), () => drawFittings(c, m, p));
    if (t > WORKING) extras(c, m, p, veteran);
    return;
  }
  if (w.kind === 'better') {
    if (t > 0.16) puffs(c, p, t - 0.16, 0.2, 7, 29, 5, DUST, m.id * 7 + m.level);
    lifted(c, p, 1 - 0.05 * settling(t - 0.16), 1, () => drawSlate(c, t < 0.16 && w.was ? w.was : m, p));
    lifted(c, p, hop(t), 1, () => drawFittings(c, m, p));
    if (t > 0.16) bar(c, m, p, t - 0.16);
    return extras(c, m, p, veteran);
  }
  if (w.kind === 'turn') {
    const old = w.was as Machine;
    const after = t > 0.16;
    lifted(c, p, 1 - 0.06 * settling(t - 0.3), 1, () => drawSlate(c, after ? m : old, p));
    if (after) {
      const k = part(t, 0.16, 0.3);
      lifted(c, p, 1.55 - 0.55 * falling(k), Math.min(1, k * 3), () => drawFittings(c, m, p));
      if (t > 0.3) puffs(c, p, t - 0.3, 0.2, 9, 32, 6, DUST, m.id * 7 + 3);
    }
    return extras(c, m, p, veteran);
  }
  // Sold: the slate comes up last, and leaves a little dust.
  const k = part(t, 0.1, WORK_SECONDS.gone);
  if (t > 0.1) puffs(c, p, t - 0.1, 0.24, 7, 26, 5, DUST, m.id * 7 + 5);
  lifted(c, p, 1 - 0.35 * easeOut(k), 1 - k, () => drawSlate(c, m, p));
}

/** A small jump and back down hard, for what is already in place. */
const hop = (t: number): number => (t < 0.16 ? 1 + 0.2 * Math.sin((t / 0.16) ** 0.7 * Math.PI) : 1 - 0.08 * settling(t - 0.16));

/** The working part of the work, drawn where machines' working parts are drawn. */
export function drawWorkTop(c: Ctx, w: Work<Machine>, p: Vec, aim: number): void {
  const { age: t, m } = w;
  if (w.kind === 'raise') {
    if (t > 0.18) working(c, m, p, aim, m.key === 'brake' ? part(t, 0.2, BUILD - 0.06) : part(t, 0.18, WORKING));
    if (t > WORKING && t < WORKING + 0.1 && m.key !== 'brake') ring(c, p, 16 + 12 * part(t, WORKING, WORKING + 0.1), 2, 'rgba(255,248,226,0.6)');
    return bolts(c, p, t - 0.33);
  }
  if (w.kind === 'better') {
    lifted(c, p, hop(t), 1, () => working(c, m, p, aim, 1));
    if (t > 0.16 && t < 0.28) ring(c, p, 20 + 12 * part(t, 0.16, 0.28), 3 * (1 - part(t, 0.16, 0.28)) + 0.5, C.brass);
    return;
  }
  if (w.kind === 'turn') {
    const up = part(t, 0, 0.2);
    if (up < 1) lifted(c, p, 1 + 0.55 * easeOut(up), 1 - up, () => { drawFittings(c, w.was as Machine, p); working(c, w.was as Machine, p, aim, 1); });
    if (t > 0.24) working(c, m, p, aim, part(t, 0.24, 0.4));
    if (t > 0.3 && t < 0.46) {
      c.globalAlpha = 1 - part(t, 0.3, 0.46);
      ring(c, p, 24 + 16 * easeOut(part(t, 0.3, 0.46)), 4, C.brass);
      c.globalAlpha = 1;
    }
    return bolts(c, p, t - 0.32);
  }
  const up = part(t, 0, 0.2);
  if (up < 1) lifted(c, p, 1 + 0.5 * easeOut(up), 1 - up, () => { drawFittings(c, m, p); working(c, m, p, aim, 1); });
  // What it fetched, on its way to the till.
  for (let i = 0; i < 3; i += 1) {
    const k = part(t, 0.06 + i * 0.04, 0.26 + i * 0.04);
    if (k <= 0 || k >= 1) continue;
    c.globalAlpha = 1 - falling(k);
    c.fillStyle = C.brass;
    c.beginPath();
    c.arc(p.x - 9 + i * 9, p.y - 26 * easeOut(k), 4, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
  }
}
