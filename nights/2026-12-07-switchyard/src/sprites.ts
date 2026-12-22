// Every wagon, machine, shot and pop in the yard, as flat gouache shapes seen
// from above. Nothing here reads the rules; it is handed a placed point, an
// angle in screen space (0 = right) and how far through an animation it is.

import { C, LIGHT, cast } from './paint.ts';
import { stamp } from './stamps.ts';
import type { Box } from './stamps.ts';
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

/** The lit and shaded halves of a wagon's roof, for an effect in its own colours. */
export const wagonInk = (key: WagonKey, golden = false): { a: string; b: string } => (golden ? GOLD : { a: WAGON[key].a, b: WAGON[key].b });

/** Half a wagon's length, for laying several beside each other. */
export const halfLength = (key: WagonKey): number => WAGON[key].l / 2;

/** A wagon's shadow, always down and to the right of it whichever way it lies. */
function wagonShadow(ctx: CanvasRenderingContext2D, key: WagonKey, at: Vec, ang: number): void {
  const s = WAGON[key];
  ctx.save();
  ctx.translate(at.x + LIGHT.x * s.h, at.y + LIGHT.y * s.h);
  ctx.rotate(ang);
  ctx.fillStyle = C.shadow;
  ctx.beginPath();
  ctx.roundRect(-s.l / 2, -s.w / 2, s.l, s.w, 3);
  ctx.fill();
  ctx.restore();
}

/** Which long side faces the light: -1 or 1 across the wagon, as it lies. */
const litSide = (ang: number): number => (Math.sin(ang) * LIGHT.x - Math.cos(ang) * LIGHT.y < 0 ? -1 : 1);

const EDGE = 1.6;

/** A wagon's roof with its nose to the right and its middle at 0, 0. */
function wagonBody(ctx: CanvasRenderingContext2D, key: WagonKey, golden: boolean, lit: number): void {
  const { l: L, w: W, a, b } = golden ? { ...WAGON[key], ...GOLD } : WAGON[key];
  // A soft dark edge, so two wagons of one colour still read as two when a slow
  // one is caught up. It is under the body, never a line drawn round it.
  ctx.fillStyle = 'rgba(20,37,45,0.5)';
  ctx.beginPath();
  ctx.roundRect(-L / 2 - EDGE, -W / 2 - EDGE, L + 2 * EDGE, W + 2 * EDGE, 3 + EDGE);
  ctx.fill();
  // Four shoes, just outside the corners the wheels sit under.
  ctx.fillStyle = C.navy;
  ctx.fillRect(-L / 2 - 3, -W / 2 + 4, 3, 3);
  ctx.fillRect(-L / 2 - 3, W / 2 - 7, 3, 3);
  ctx.fillRect(L / 2, -W / 2 + 4, 3, 3);
  ctx.fillRect(L / 2, W / 2 - 7, 3, 3);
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
}

/**
 * One wagon, drawn from above: a flat body on a cast shadow, turned to lie
 * along the rails. `ang` is radians in screen space, 0 = towards the right.
 * With `scale` (device pixels to a unit) the body is stamped from a picture.
 */
export function drawWagon(ctx: CanvasRenderingContext2D, key: WagonKey, at: Vec, ang: number, golden: boolean, scale = 0): void {
  const lit = litSide(ang);
  const whole = (c: CanvasRenderingContext2D, turn: number): void => {
    wagonShadow(c, key, { x: 0, y: 0 }, turn);
    c.rotate(turn);
    wagonBody(c, key, golden, lit);
  };
  const { l, w, h } = WAGON[key];
  const long = l / 2 + 3;
  const across = w / 2 + EDGE;
  const quarter = Math.round(ang / (Math.PI / 2));
  if (scale > 0 && Math.abs(ang - quarter * (Math.PI / 2)) < 0.002) {
    // On a straight, which is most of the way: one upright picture, shadow and all.
    const [hx, hy] = quarter % 2 === 0 ? [long, across] : [across, long];
    const box = { x: -hx, y: -hy, w: 2 * hx + LIGHT.x * h, h: 2 * hy + LIGHT.y * h };
    stamp(ctx, scale, `${key}|${golden}|${quarter}`, at.x, at.y, 0, box, (c) => whole(c, quarter * (Math.PI / 2)));
    return;
  }
  if (scale > 0) {
    wagonShadow(ctx, key, at, ang);
    const box = { x: -long, y: -across, w: 2 * long, h: 2 * across };
    stamp(ctx, scale, `${key}|${golden}|bend${lit}`, at.x, at.y, ang, box, (c) => wagonBody(c, key, golden, lit));
    return;
  }
  ctx.save();
  ctx.translate(at.x, at.y);
  whole(ctx, ang);
  ctx.restore();
}

/** A wagon's health bar, drawn only once it has taken a hit. */
/** A wagon taking a hit: its own body tapped over in cream, for a sixth of a second. */
export function drawWagonFlash(ctx: CanvasRenderingContext2D, key: WagonKey, at: Vec, ang: number, alpha: number): void {
  const { l, w } = WAGON[key];
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(ang);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = C.cream;
  ctx.beginPath();
  ctx.roundRect(-l / 2, -w / 2, l, w, 3);
  ctx.fill();
  ctx.restore();
}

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
 * The part of a machine that never moves: its base, its brass bars (one a mark)
 * and whatever the turning part sits on. It goes in the still picture.
 */
export function drawMachineBase(ctx: CanvasRenderingContext2D, key: MachineKey, p: Vec, level: number): void {
  cast(ctx, 4, () => ctx.roundRect(p.x - 21, p.y - 21, 42, 42, 6));
  ctx.fillStyle = C.slate;
  ctx.beginPath();
  ctx.roundRect(p.x - 21, p.y - 21, 42, 42, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(52,88,100,0.56)';
  ctx.beginPath();
  ctx.roundRect(p.x - 21, p.y - 21, 42, 3, [6, 6, 0, 0]);
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = i < level ? C.brass : C.navy;
    ctx.fillRect(p.x - 15 + i * 8, p.y + 16.5, 6, 3);
  }

  const disc = (x: number, y: number, r: number, colour: string): void => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  ctx.save();
  ctx.translate(p.x, p.y + PIVOT);
  if (key === 'chock') {
    cast(ctx, 6, () => ctx.arc(0, 0, 13, 0, Math.PI * 2));
    disc(0, 0, 13, C.navy);
  }
  if (key === 'magnet') {
    disc(0, 0, 14, C.blue);
    disc(-2, -2, 9, C.blueLit);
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
    disc(1, 1, 4, '#D9B871');
  }
  if (key === 'fog') {
    cast(ctx, 8, () => ctx.arc(0, 0, 15, 0, Math.PI * 2));
    disc(0, 0, 15, C.redDim);
    disc(-1, -1, 13, C.red);
    ctx.strokeStyle = C.cream;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-1, -1, 9, 0, Math.PI * 2);
    ctx.stroke();
    disc(-1, -1, 5, C.navy);
  }
  ctx.restore();
}

/** What turns on a machine sits this far above the middle of its square. */
export const PIVOT = -2;
/** How far the crane's magnet hangs out from the pivot. */
export const JIB = 30;

const TOP_BOX: Record<MachineKey, Box> = {
  chock: { x: -10, y: -11, w: 27, h: 22 },
  magnet: { x: -17, y: -8, w: JIB + 25, h: 16 },
  sander: { x: 0, y: 0, w: 1, h: 1 },
  fog: { x: 10, y: -4, w: 9, h: 8 },
};

/** The part that turns, pointing right with its pivot at 0, 0. */
function machineTop(ctx: CanvasRenderingContext2D, key: MachineKey): void {
  if (key === 'chock') {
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
    ctx.arc(JIB, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.cream;
    ctx.beginPath();
    ctx.arc(JIB, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (key === 'fog') {
    ctx.fillStyle = C.brass;
    ctx.fillRect(10, -4, 9, 8);
  }
}

/**
 * The turning part of a machine on its base. `aim` is the angle to the wagon it
 * is firing at (0 is right). With `scale` it is stamped from a picture.
 */
export function drawMachineTop(ctx: CanvasRenderingContext2D, key: MachineKey, p: Vec, aim: number, scale = 0): void {
  if (key === 'sander') return;
  const y = p.y + PIVOT;
  if (key === 'magnet') {
    // The jib's own shadow; the drum hides the end of it, as it did when drawn first.
    ctx.lineCap = 'round';
    ctx.strokeStyle = C.shadow;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(p.x + 9 + Math.cos(aim) * 8, y + 9 + Math.sin(aim) * 8);
    ctx.lineTo(p.x + 9 + Math.cos(aim) * JIB, y + 9 + Math.sin(aim) * JIB);
    ctx.stroke();
  }
  if (scale > 0) {
    stamp(ctx, scale, `top|${key}`, p.x, y, aim, TOP_BOX[key], (c) => machineTop(c, key));
    return;
  }
  ctx.save();
  ctx.translate(p.x, y);
  ctx.rotate(aim);
  machineTop(ctx, key);
  ctx.restore();
}

/** A whole machine at once, for the cards and the ledger. */
export function drawMachine(ctx: CanvasRenderingContext2D, key: MachineKey, at: Vec, level: number, aim: number): void {
  drawMachineBase(ctx, key, at, level);
  drawMachineTop(ctx, key, at, aim);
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

/** The magnet's pull: one straight beam from the crane's magnet to its wagon. */
export function drawBeam(ctx: CanvasRenderingContext2D, from: Vec, to: Vec): void {
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.strokeStyle = 'rgba(76,143,201,0.5)';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.strokeStyle = '#CFE6F7';
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** A thrown shot in flight. `t` is the run's clock, for the chock's spin. */
export function drawShot(ctx: CanvasRenderingContext2D, s: Shot, t: number): void {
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
  // Solid while it is being read, then gone in the last third of a second.
  ctx.globalAlpha = Math.min(1, p.life * 3);
  ctx.font = '700 20px "Barlow Condensed", "Arial Narrow", sans-serif';
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = POP_INK;
  ctx.strokeText(p.text, p.x, p.y);
  ctx.fillStyle = p.colour === POP_LOSS_IN ? POP_LOSS_OUT : POP_CREAM;
  ctx.fillText(p.text, p.x, p.y);
  ctx.globalAlpha = 1;
}
