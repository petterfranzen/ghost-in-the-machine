// Every object in the yard, drawn as flat shapes. Nothing here reads the rules;
// it is handed an object and paints it.

import { MACHINES, WAGONS } from './config.ts';
import { pointAt } from './field.ts';
import { BRASS, INK, PAPER, SLEEPER, centre, hash, roundRect } from './paint.ts';
import type { Machine, Pop, Shot, Vec, Wagon } from './types.ts';

const STEEL = '#57616a';
const WHEEL = '#454d53';
const WHEEL_HUB = '#8b959f';

const wheel = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void => {
  ctx.fillStyle = WHEEL;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = WHEEL_HUB;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.35, 0, Math.PI * 2);
  ctx.fill();
};

function wheels(ctx: CanvasRenderingContext2D, half: number, y: number, gap: number): void {
  for (const side of [-1, 1]) {
    wheel(ctx, side * half, y, 3.4);
    if (gap > 0) wheel(ctx, side * (half - gap), y, 3.4);
  }
}

/** Small brass pips under a machine, one per level. */
function pips(ctx: CanvasRenderingContext2D, m: Machine, p: Vec): void {
  for (let i = 0; i < m.level; i += 1) {
    ctx.fillStyle = BRASS;
    ctx.beginPath();
    ctx.arc(p.x - 9 + i * 6, p.y + 24, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function body(ctx: CanvasRenderingContext2D, w: number, h: number, y: number, colour: string): void {
  ctx.fillStyle = colour;
  roundRect(ctx, -w / 2, y - h / 2, w, h, 3);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function drawChock(ctx: CanvasRenderingContext2D, m: Machine, p: Vec): void {
  for (let i = 0; i < Math.min(m.level, 3); i += 1) {
    const y = p.y + 14 - i * 7;
    ctx.fillStyle = i === 2 && m.level > 3 ? BRASS : MACHINES[m.key].colour;
    ctx.beginPath();
    ctx.moveTo(p.x - 13, y);
    ctx.lineTo(p.x + 13, y);
    ctx.lineTo(p.x + 4, y - 9);
    ctx.lineTo(p.x - 4, y - 9);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
}

function drawMagnet(ctx: CanvasRenderingContext2D, p: Vec, aim: number): void {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = STEEL;
  roundRect(ctx, -11, 0, 22, 24, 4);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.rotate(aim);
  ctx.fillStyle = '#5f8fbe';
  roundRect(ctx, -4.5, -44, 9, 44, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c2544a';
  ctx.beginPath();
  ctx.arc(0, -46, 7, Math.PI, 0);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = BRASS;
  ctx.fillRect(-3, -50, 6, 4);
  ctx.restore();
}

function drawSand(ctx: CanvasRenderingContext2D, p: Vec, t: number, level: number): void {
  ctx.fillStyle = '#b0895a';
  ctx.beginPath();
  ctx.moveTo(p.x - 14, p.y - 6);
  ctx.lineTo(p.x + 14, p.y - 6);
  ctx.lineTo(p.x + 8, p.y - 22);
  ctx.lineTo(p.x - 8, p.y - 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#d8c39a';
  for (let i = 0; i < 5 + level * 2; i += 1) {
    const drift = ((t * 24 + hash(i, level) * 200) % 200) / 2 - 50;
    ctx.beginPath();
    ctx.arc(p.x + drift * 0.3, p.y + 4 + hash(i + 9, level) * 18, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFog(ctx: CanvasRenderingContext2D, p: Vec, t: number): void {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  for (const lean of [-1, 0, 1]) {
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + 18);
    ctx.lineTo(p.x + lean * 11, p.y - 8);
    ctx.stroke();
  }
  ctx.fillStyle = '#c2544a';
  roundRect(ctx, p.x - 7, p.y - 14, 14, 10, 3);
  ctx.fill();
  ctx.stroke();
  ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 3);
  ctx.fillStyle = PAPER;
  ctx.beginPath();
  ctx.arc(p.x + 6, p.y - 20 - 3 * Math.sin(t * 2), 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** One machine, drawn at its cell. `aim` is the angle from the machine to the
 *  nearest wagon, for the crane's jib. */
export function drawMachine(ctx: CanvasRenderingContext2D, m: Machine, aim: number, t: number): void {
  const p = centre(m.cell.col, m.cell.row, 60);
  ctx.save();
  if (m.key === 'chock') drawChock(ctx, m, p);
  if (m.key === 'magnet') drawMagnet(ctx, p, aim);
  if (m.key === 'sander') drawSand(ctx, p, t, m.level);
  if (m.key === 'fog') drawFog(ctx, p, t);
  pips(ctx, m, p);
  ctx.restore();
}

/** How far along the rails a wagon has a bearing, in radians. */
export function wagonAngle(dist: number): number {
  const a = pointAt(dist);
  const b = pointAt(dist + 0.25);
  return Math.atan2(b.y - a.y, b.x - a.x);
}

function drawWagonBody(ctx: CanvasRenderingContext2D, w: Wagon, at: Vec): void {
  const spec = WAGONS[w.key];
  const colour = w.golden ? BRASS : spec.colour;
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(wagonAngle(w.dist));
  if (w.key === 'skate') {
    body(ctx, 30, 12, -4, colour);
    wheels(ctx, 11, 4, 0);
  } else if (w.key === 'box') {
    body(ctx, 42, 22, -1, colour);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-6, -11);
    ctx.lineTo(-6, 10);
    ctx.stroke();
    wheels(ctx, 15, 13, 6);
  } else if (w.key === 'plate') {
    body(ctx, 46, 9, 0, STEEL);
    ctx.fillStyle = colour;
    roundRect(ctx, -20, -16, 40, 14, 2);
    ctx.fill();
    ctx.stroke();
    wheels(ctx, 16, 8, 7);
    ctx.fillStyle = WHEEL_HUB;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.arc(-15 + i * 10, -13, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    body(ctx, 52, 24, -2, colour);
    ctx.fillStyle = SLEEPER;
    ctx.fillRect(-26, -14, 52, 3);
    wheels(ctx, 18, 13, 10);
  }
  ctx.restore();
}

function health(ctx: CanvasRenderingContext2D, w: Wagon, at: Vec): void {
  if (w.hp >= w.maxHp) return;
  const share = Math.max(0, w.hp / w.maxHp);
  ctx.fillStyle = 'rgba(46, 51, 54, 0.5)';
  ctx.fillRect(at.x - 14, at.y - 26, 28, 4);
  ctx.fillStyle = share > 0.4 ? '#7fae6b' : '#d96a5a';
  ctx.fillRect(at.x - 14, at.y - 26, 28 * share, 4);
}

export function drawWagon(ctx: CanvasRenderingContext2D, w: Wagon, t: number): void {
  const at = pointAt(w.dist);
  drawWagonBody(ctx, w, at);
  health(ctx, w, at);
  if (!w.golden) return;
  ctx.globalAlpha = 0.5 + 0.4 * Math.sin(t * 5);
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(at.x, at.y - 20, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawShoe(ctx: CanvasRenderingContext2D, s: Shot): void {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(Math.atan2(s.ty - s.y, s.tx - s.x) + Math.PI / 2);
  ctx.fillStyle = s.colour;
  ctx.beginPath();
  ctx.moveTo(-6, 5);
  ctx.lineTo(6, 5);
  ctx.lineTo(2, -4);
  ctx.lineTo(-2, -4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawArc(ctx: CanvasRenderingContext2D, s: Shot): void {
  const angle = Math.atan2(s.ty - s.y, s.tx - s.x);
  ctx.strokeStyle = s.colour;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(s.x, s.y);
  for (let i = 1; i <= 3; i += 1) {
    const r = i * 5;
    const wobble = (hash(i, s.dmg) - 0.5) * 5;
    ctx.lineTo(s.x + Math.cos(angle) * r - Math.sin(angle) * wobble, s.y + Math.sin(angle) * r + Math.cos(angle) * wobble);
  }
  ctx.stroke();
}

export function drawShot(ctx: CanvasRenderingContext2D, s: Shot, t: number): void {
  if (s.kind === 'magnet') return drawArc(ctx, s);
  if (s.kind === 'fog') {
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = PAPER;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 3.5 + Math.sin(t * 12), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = s.colour;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  drawShoe(ctx, s);
}

export function drawPop(ctx: CanvasRenderingContext2D, p: Pop): void {
  ctx.globalAlpha = Math.min(1, p.life);
  ctx.fillStyle = p.colour;
  ctx.font = '600 13px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(p.text, p.x, p.y);
  ctx.globalAlpha = 1;
}
