// Every wagon, machine, shot and pop in the yard, as flat gouache shapes seen
// from above. Nothing here reads the rules; it is handed a placed point, an
// angle in screen space (0 = right) and how far through an animation it is.

import { C, LIGHT, cast } from './paint.ts';
import type { MachineKey, Pop, Shot, Vec, WagonKey } from './types.ts';

interface WagonShape {
  /** Length along the rails, in rule units. */
  l: number;
  /** Width across the rails. */
  w: number;
  /** How tall it stands: its shadow steps down-right by this much. */
  h: number;
  /** The lit half. */
  a: string;
  /** The shaded half. */
  b: string;
}

/** Four wagon classes, four colours and four different roofs. */
const WAGON: Record<WagonKey, WagonShape> = {
  skate: { l: 30, w: 16, h: 4, a: '#2E9C95', b: '#1F746F' },
  box: { l: 42, w: 22, h: 8, a: '#C0623A', b: '#94452A' },
  plate: { l: 44, w: 22, h: 9, a: '#C3CED3', b: '#8D9CA4' },
  bogie: { l: 54, w: 24, h: 11, a: '#4F7F55', b: '#355C3C' },
};

const GOLD = { a: '#F6C445', b: '#C98A14' };

/**
 * One wagon, drawn from above: a flat body on a cast shadow, turned to lie
 * along the rails. `ang` is radians in screen space, 0 = towards the right.
 * `hurt` is 1 on the frame a shot lands and falls to 0 over 120 ms.
 */
export function drawWagon(
  ctx: CanvasRenderingContext2D,
  key: WagonKey,
  at: Vec,
  ang: number,
  golden: boolean,
  hurt: number,
): void {
  const s = WAGON[key];
  const a = golden ? GOLD.a : s.a;
  const b = golden ? GOLD.b : s.b;
  const L = s.l;
  const W = s.w;
  ctx.save();
  ctx.translate(at.x + LIGHT.x * s.h, at.y + LIGHT.y * s.h);
  ctx.rotate(ang);
  ctx.fillStyle = C.shadow;
  ctx.beginPath();
  ctx.roundRect(-L / 2, -W / 2, L, W, 3);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(ang);
  // Four shoes, just outside the corners the wheels sit under.
  ctx.fillStyle = C.navy;
  ctx.fillRect(-L / 2 - 3, -W / 2 + 4, 3, 3);
  ctx.fillRect(-L / 2 - 3, W / 2 - 7, 3, 3);
  ctx.fillRect(L / 2, -W / 2 + 4, 3, 3);
  ctx.fillRect(L / 2, W / 2 - 7, 3, 3);
  // Which long side faces the light: the lit half is the one at the top-left of
  // the screen, and the shadow below it does not turn with the wagon.
  const lit = Math.sin(ang) * LIGHT.x - Math.cos(ang) * LIGHT.y < 0 ? -1 : 1;
  ctx.fillStyle = b;
  ctx.beginPath();
  ctx.roundRect(-L / 2, -W / 2, L, W, 3);
  ctx.fill();
  ctx.fillStyle = a;
  ctx.beginPath();
  ctx.roundRect(-L / 2, lit < 0 ? -W / 2 : 0, L, W / 2, 3);
  ctx.fill();

  if (key === 'skate') {
    ctx.fillStyle = C.sleeper;
    for (let x = -L / 2 + 5; x < L / 2 - 2; x += 6) ctx.fillRect(x, -W / 2, 1.4, W);
    ctx.fillStyle = C.sand;
    ctx.fillRect(-7, -5, 9, 9);
    ctx.fillStyle = '#C8A868';
    ctx.fillRect(3, -3, 7, 7);
  }
  if (key === 'box') {
    ctx.fillStyle = 'rgba(20,37,45,0.35)';
    for (let x = -14; x <= 14; x += 7) ctx.fillRect(x - 0.6, -W / 2, 1.3, W);
    ctx.fillStyle = C.cream;
    ctx.fillRect(-L / 2 + 3, -0.8, L - 6, 1.6);
  }
  if (key === 'plate') {
    ctx.strokeStyle = C.navy;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-L / 2 + 4, -W / 2 + 4, L - 8, W - 8, 1);
    ctx.stroke();
    ctx.fillStyle = C.navy;
    for (let x = -16; x <= 16; x += 8) {
      ctx.fillRect(x - 0.9, -W / 2 + 1.4, 1.8, 1.8);
      ctx.fillRect(x - 0.9, W / 2 - 3.2, 1.8, 1.8);
    }
    ctx.fillStyle = C.red;
    ctx.fillRect(-4, -W / 2 + 4, 8, W - 8);
  }
  if (key === 'bogie') {
    ctx.fillStyle = C.navy;
    for (const x of [-15, 0, 15]) {
      ctx.beginPath();
      ctx.arc(x, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8FB58B';
    for (const x of [-15, 0, 15]) {
      ctx.beginPath();
      ctx.arc(x, 0, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = C.brass;
    ctx.fillRect(-L / 2 + 2, -W / 2, 3, W);
    ctx.fillRect(L / 2 - 5, -W / 2, 3, W);
  }
  if (hurt > 0) {
    ctx.globalAlpha = 0.75 * hurt;
    ctx.fillStyle = '#FFF8E4';
    ctx.beginPath();
    ctx.roundRect(-L / 2, -W / 2, L, W, 3);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** A wagon's health bar, drawn only once it has taken a hit. */
export function drawHealth(ctx: CanvasRenderingContext2D, at: Vec, share: number): void {
  ctx.fillStyle = C.navy;
  ctx.beginPath();
  ctx.roundRect(at.x - 16, at.y - 23, 32, 6, 3);
  ctx.fill();
  ctx.fillStyle = share > 0.5 ? '#6FCF7C' : share > 0.25 ? '#F2B632' : '#FF5A3C';
  ctx.beginPath();
  ctx.roundRect(at.x - 15, at.y - 22, 30 * share, 4, 2);
  ctx.fill();
}

/**
 * One machine, from above. `aim` is the angle to the wagon it is firing at (0 is
 * right), `kick` is 1 on the frame it fires and falls to 0 over the recoil.
 * `level` (mk 1 to mk 4) shows as brass bars under the base.
 */
export function drawMachine(
  ctx: CanvasRenderingContext2D,
  key: MachineKey,
  at: Vec,
  level: number,
  aim: number,
  kick: number,
): void {
  const p = at;
  cast(ctx, 4, () => ctx.roundRect(p.x - 21, p.y - 21, 42, 42, 6));
  ctx.fillStyle = C.slate;
  ctx.beginPath();
  ctx.roundRect(p.x - 21, p.y - 21, 42, 42, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(52,88,100,0.56)';
  ctx.beginPath();
  ctx.roundRect(p.x - 21, p.y - 21, 42, 3, [6, 6, 0, 0]);
  ctx.fill();

  ctx.save();
  ctx.translate(p.x, p.y - 2);
  if (key === 'chock') {
    cast(ctx, 6, () => ctx.arc(0, 0, 13, 0, Math.PI * 2));
    ctx.rotate(aim);
    ctx.fillStyle = C.navy;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(-4 * kick, 0);
    ctx.fillStyle = '#F2B632';
    ctx.beginPath();
    ctx.moveTo(-10, -11);
    ctx.lineTo(6, -11);
    ctx.lineTo(17, 0);
    ctx.lineTo(6, 11);
    ctx.lineTo(-10, 11);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = C.navy;
    for (const x of [-9, -1, 7]) {
      ctx.beginPath();
      ctx.moveTo(x, -12);
      ctx.lineTo(x + 4, -12);
      ctx.lineTo(x + 10, 0);
      ctx.lineTo(x + 4, 12);
      ctx.lineTo(x, 12);
      ctx.lineTo(x + 6, 0);
      ctx.fill();
    }
    ctx.restore();
  }
  if (key === 'magnet') {
    const ex = Math.cos(aim) * 30;
    const ey = Math.sin(aim) * 30;
    ctx.lineCap = 'round';
    ctx.strokeStyle = C.shadow;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(9, 9);
    ctx.lineTo(ex + 9, ey + 9);
    ctx.stroke();
    ctx.fillStyle = C.blue;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.blueLit;
    ctx.beginPath();
    ctx.arc(-2, -2, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(aim);
    ctx.fillStyle = C.navy;
    ctx.fillRect(-17, -7, 9, 14);
    ctx.fillStyle = C.cream;
    ctx.fillRect(-8, -4, 38, 2.4);
    ctx.fillRect(-8, 1.6, 38, 2.4);
    ctx.strokeStyle = C.cream;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let x = -6; x < 28; x += 6) {
      ctx.moveTo(x, -3);
      ctx.lineTo(x + 6, 3);
    }
    ctx.stroke();
    ctx.fillStyle = C.red;
    ctx.beginPath();
    ctx.arc(30, 0, 8 + 2 * kick, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.cream;
    ctx.beginPath();
    ctx.arc(30, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (key === 'sander') {
    cast(ctx, 8, () => ctx.rect(-15, -15, 30, 30));
    const face = (col: string, pts: number[][]): void => {
      ctx.fillStyle = col;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.fill();
    };
    face('#A9521D', [[-15, -15], [15, -15], [6, -6], [-6, -6]]);
    face('#A9521D', [[-15, -15], [-6, -6], [-6, 6], [-15, 15]]);
    face('#F09A52', [[15, -15], [15, 15], [6, 6], [6, -6]]);
    face(C.orange, [[-15, 15], [15, 15], [6, 6], [-6, 6]]);
    ctx.fillStyle = C.sand;
    ctx.beginPath();
    ctx.roundRect(-9, -9, 18, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#D9B871';
    ctx.beginPath();
    ctx.arc(1, 1, 4 + kick * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (key === 'fog') {
    cast(ctx, 8, () => ctx.arc(0, 0, 15, 0, Math.PI * 2));
    ctx.fillStyle = C.redDim;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.red;
    ctx.beginPath();
    ctx.arc(-1, -1, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = C.cream;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-1, -1, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = C.navy;
    ctx.beginPath();
    ctx.arc(-1, -1, 5 + 3 * kick, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(aim);
    ctx.fillStyle = C.brass;
    ctx.fillRect(10, -4, 9, 8);
  }
  ctx.restore();

  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = i < level ? C.brass : C.navy;
    ctx.fillRect(p.x - 15 + i * 8, p.y + 16.5, 6, 3);
  }
}

/** The chock's wedge, turning over and over as it flies. */
function drawChock(ctx: CanvasRenderingContext2D, s: Shot, t: number): void {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(t * 12);
  ctx.fillStyle = '#F2B632';
  ctx.beginPath();
  ctx.moveTo(-5, 3.5);
  ctx.lineTo(5, 3.5);
  ctx.lineTo(2.5, -3.5);
  ctx.lineTo(-2.5, -3.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The magnet's arc: a straight beam from the jib tip to the wagon it has hold of. */
function drawBeam(ctx: CanvasRenderingContext2D, s: Shot): void {
  const aim = Math.atan2(s.ty - s.y, s.tx - s.x);
  const tipX = s.x + Math.cos(aim) * 30;
  const tipY = s.y + Math.sin(aim) * 30;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#4C8FC9';
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(s.tx, s.ty);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#CFE6F7';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(s.tx, s.ty);
  ctx.stroke();
}

/** One shot in flight. `t` is the run's clock, for the chock's spin. */
export function drawShot(ctx: CanvasRenderingContext2D, s: Shot, t: number): void {
  if (s.kind === 'magnet') {
    drawBeam(ctx, s);
    return;
  }
  if (s.kind === 'fog') {
    ctx.fillStyle = '#D2452F';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = C.cream;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 5, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }
  drawChock(ctx, s, t);
}

const POP_INK = '#14252D';
const POP_CREAM = '#FFF6DC';
/** The one colour the rules hand a pop for bad news; drawn as the signal red. */
const POP_LOSS_IN = '#d96a5a';
const POP_LOSS_OUT = '#FF5A3C';

/** A reward or a loss, rising and fading: a cream number over a dark edge. */
export function drawPop(ctx: CanvasRenderingContext2D, p: Pop): void {
  ctx.globalAlpha = Math.min(1, p.life);
  ctx.font = '700 18px "Arial Narrow", sans-serif';
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = POP_INK;
  ctx.strokeText(p.text, p.x, p.y);
  ctx.fillStyle = p.colour === POP_LOSS_IN ? POP_LOSS_OUT : POP_CREAM;
  ctx.fillText(p.text, p.x, p.y);
  ctx.globalAlpha = 1;
}
