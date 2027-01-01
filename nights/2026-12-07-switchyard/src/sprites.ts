// Every wagon, machine, shot and pop in the yard, as flat gouache shapes seen
// from above. Nothing here reads the rules; it is handed a placed point, an
// angle in screen space (0 = right) and how far through an animation it is.

import { C, LIGHT, cast, hash } from './paint.ts';
import { stamp } from './stamps.ts';
import type { Box } from './stamps.ts';
import type { Aim, Machine, MachineKey, Pop, Shot, SpecKey, Vec, WagonKey } from './types.ts';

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

/** The wagon classes, each with its own length, colour and roof. The lengths over
 *  the shoes are the ones the rules keep them apart by (`len` in config.ts). */
const WAGON: Record<WagonKey, WagonShape> = {
  skate: { l: 30, w: 16, h: 4, a: '#2E9C95', b: '#1F746F' },
  box: { l: 42, w: 22, h: 8, a: '#C0623A', b: '#94452A' },
  plate: { l: 44, w: 22, h: 9, a: '#C3CED3', b: '#8D9CA4' },
  well: { l: 51, w: 22, h: 5, a: '#5B6F7C', b: '#465865' },
  oil: { l: 46, w: 20, h: 10, a: '#3A3F4A', b: '#23272F' },
  shop: { l: 54, w: 24, h: 11, a: '#4F7F55', b: '#355C3C' },
  loco: { l: 72, w: 26, h: 14, a: '#39454C', b: '#222B31' },
  mail: { l: 42, w: 20, h: 8, a: '#D8433B', b: '#A62C2C' },
  straw: { l: 50, w: 26, h: 9, a: '#E8C65A', b: '#C79E35' },
  powder: { l: 42, w: 22, h: 9, a: '#2B2B33', b: '#1A1A20' },
  plough: { l: 52, w: 24, h: 10, a: '#E9793A', b: '#B9551F' },
  ghost: { l: 44, w: 22, h: 7, a: '#EAF3F5', b: '#BFD3DA' },
};

const GOLD = { a: '#F6C445', b: '#C98A14' };

/** Half a wagon's length, for marking the board it covers. */
export const halfLength = (key: WagonKey): number => WAGON[key].l / 2;

/** A wagon's two colours, for the pieces it breaks into. */
export const coloursOf = (key: WagonKey, golden: boolean): [string, string] => (golden ? [GOLD.a, GOLD.b] : [WAGON[key].a, WAGON[key].b]);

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
  if (key === 'well') {
    // A low frame with a skate riding at each end.
    ctx.fillStyle = 'rgba(20,37,45,0.55)';
    ctx.fillRect(-L / 2 + 3, -W / 2 + 3, L - 6, W - 6);
    for (const x of [-12, 12]) {
      ctx.fillStyle = WAGON.skate.b;
      ctx.fillRect(x - 10, -7, 20, 14);
      ctx.fillStyle = WAGON.skate.a;
      ctx.fillRect(x - 10, lit < 0 ? -7 : 0, 20, 7);
      ctx.fillStyle = C.sand;
      ctx.fillRect(x - 4, -3.5, 7, 7);
    }
  }
  if (key === 'oil') {
    // A barrel on its side: round ends, a yellow band, a hatch, a streak of light.
    ctx.fillStyle = 'rgba(245,233,207,0.28)';
    ctx.fillRect(-L / 2 + 4, lit < 0 ? -W / 2 + 3 : W / 2 - 5, L - 8, 2);
    ctx.fillStyle = '#F2B632';
    ctx.fillRect(-L / 2 + 5, -W / 2, 4, W);
    ctx.fillRect(L / 2 - 9, -W / 2, 4, W);
    ctx.fillStyle = C.navy;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F2B632';
    ctx.beginPath();
    ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (key === 'shop') {
    // The fitters' van: brass ends and a cream spanner painted on the roof.
    ctx.fillStyle = C.brass;
    ctx.fillRect(-L / 2 + 2, -W / 2, 3, W);
    ctx.fillRect(L / 2 - 5, -W / 2, 3, W);
    ctx.fillStyle = C.cream;
    ctx.fillRect(-10, -2, 20, 4);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(side * 11, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = b;
    for (const side of [-1, 1]) ctx.fillRect(side > 0 ? 11 : -17, -2, 6, 4);
  }
  if (key === 'mail') {
    // A white envelope on a red roof.
    ctx.fillStyle = '#FFF8E6';
    ctx.fillRect(-11, -7, 22, 14);
    ctx.strokeStyle = '#A62C2C';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-11, -7);
    ctx.lineTo(0, 2);
    ctx.lineTo(11, -7);
    ctx.stroke();
  }
  if (key === 'straw') {
    // Three round bales, tied across.
    for (const x of [-16, 0, 16]) {
      ctx.fillStyle = 'rgba(122,84,20,0.5)';
      ctx.fillRect(x - 0.9, -W / 2, 1.8, W);
      ctx.fillStyle = 'rgba(255,244,190,0.75)';
      for (const y of [-8, -2, 4, 9]) ctx.fillRect(x - 6, y, 4, 1.4);
      for (const y of [-6, 1, 7]) ctx.fillRect(x + 2, y, 4, 1.4);
    }
    for (const x of [-8, 8]) {
      ctx.fillStyle = 'rgba(80,52,10,0.75)';
      ctx.fillRect(x - 1.2, -W / 2, 2.4, W);
    }
  }
  if (key === 'powder') {
    // A black van with a yellow warning sign and a flash on it.
    ctx.fillStyle = '#FFD23C';
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(12, 0);
    ctx.lineTo(0, 11);
    ctx.lineTo(-12, 0);
    ctx.fill();
    ctx.fillStyle = '#D8332A';
    ctx.beginPath();
    for (let i = 0; i < 12; i += 1) {
      const r = i % 2 ? 2.8 : 6.6;
      ctx.lineTo(Math.cos((i / 12) * Math.PI * 2) * r, Math.sin((i / 12) * Math.PI * 2) * r);
    }
    ctx.fill();
  }
  if (key === 'plough') {
    // A steel blade wider than the wagon, pointing ahead, on an orange body.
    ctx.fillStyle = C.navy;
    for (const x of [-20, -11, -2]) ctx.fillRect(x, -W / 2 + 4, 4, W - 8);
    ctx.fillStyle = '#F4F8F9';
    ctx.strokeStyle = C.navy;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(L / 2 + 2, 0);
    ctx.lineTo(L / 2 - 14, -W / 2 - 4);
    ctx.lineTo(L / 2 - 19, -W / 2 - 4);
    ctx.lineTo(L / 2 - 9, 0);
    ctx.lineTo(L / 2 - 19, W / 2 + 4);
    ctx.lineTo(L / 2 - 14, W / 2 + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  if (key === 'ghost') {
    // Pale all over, with two dark windows for eyes and a ragged tail.
    ctx.fillStyle = '#2C4450';
    for (const y of [-5, 5]) {
      ctx.beginPath();
      ctx.ellipse(9, y, 4.4, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const y of [-7.5, 0, 7.5]) {
      ctx.beginPath();
      ctx.moveTo(-L / 2, y - 2.6);
      ctx.lineTo(-L / 2 + 9, y);
      ctx.lineTo(-L / 2, y + 2.6);
      ctx.fill();
    }
  }
  if (key === 'loco') {
    // Boiler ahead, cab behind, a chimney and a brass dome.
    ctx.fillStyle = C.red;
    ctx.beginPath();
    ctx.roundRect(-L / 2, -W / 2, 24, W, 2);
    ctx.fill();
    ctx.fillStyle = C.redDim;
    ctx.fillRect(-L / 2, lit < 0 ? 0 : -W / 2, 24, W / 2);
    ctx.fillStyle = 'rgba(245,233,207,0.85)';
    ctx.fillRect(-L / 2 + 4, -1, 16, 2);
    ctx.fillStyle = C.brass;
    for (const x of [-8, 22]) ctx.fillRect(x, -W / 2, 2.4, W);
    ctx.beginPath();
    ctx.arc(5, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.navy;
    ctx.beginPath();
    ctx.arc(29, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8D9CA4';
    ctx.beginPath();
    ctx.arc(29, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.red;
    ctx.fillRect(L / 2 - 2, -W / 2 + 2, 3, W - 4);
  }
}

/** Turning a picture costs far more than copying one, so each is painted at the
 *  nearest of these many angles and copied from then on. */
const TURNS = 64;
function nearest(ang: number): [number, number] {
  const step = ((Math.round((ang / (Math.PI * 2)) * TURNS) % TURNS) + TURNS) % TURNS;
  return [step, (step / TURNS) * Math.PI * 2];
}

/** Half the width and height of a box of `long` by `across` once it is turned. */
const extent = (turn: number, long: number, across: number): Vec => {
  const [c, d] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))];
  return { x: c * long + d * across, y: d * long + c * across };
};

/**
 * One wagon, drawn from above: a flat body on a cast shadow, turned to lie
 * along the rails. `ang` is radians in screen space, 0 = towards the right.
 * With `scale` (device pixels to a unit) the body is stamped from a picture.
 */
export function drawWagon(ctx: CanvasRenderingContext2D, key: WagonKey, at: Vec, ang: number, golden: boolean, scale = 0): void {
  const whole = (c: CanvasRenderingContext2D, turn: number): void => {
    wagonShadow(c, key, { x: 0, y: 0 }, turn);
    c.rotate(turn);
    wagonBody(c, key, golden, litSide(turn));
  };
  if (scale > 0) {
    const { l, w, h } = WAGON[key];
    const [step, turn] = nearest(ang);
    const { x, y } = extent(turn, l / 2 + 4, w / 2 + (key === 'plough' ? 5 : EDGE));
    const box = { x: -x, y: -y, w: 2 * x + LIGHT.x * h, h: 2 * y + LIGHT.y * h };
    stamp(ctx, scale, `${key}|${golden}|${step}`, at.x, at.y, box, (c) => whole(c, turn));
    return;
  }
  ctx.save();
  ctx.translate(at.x, at.y);
  whole(ctx, ang);
  ctx.restore();
}

/** A wagon lit up for a blink by a hard blow. */
export function drawFlash(ctx: CanvasRenderingContext2D, key: WagonKey, at: Vec, ang: number, size: number): void {
  const { l, w } = WAGON[key];
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(ang);
  ctx.fillStyle = 'rgba(255,248,226,0.72)';
  ctx.beginPath();
  ctx.roundRect((-l / 2) * size, (-w / 2) * size, l * size, w * size, 4);
  ctx.fill();
  ctx.restore();
}

/** A wagon's health bar, drawn only once it has taken a hit. What it had a moment
 *  ago, `from`, stays pale beside what is left. */
export function drawHealth(ctx: CanvasRenderingContext2D, at: Vec, share: number, scale = 0, from = share): void {
  if (scale > 0) {
    const part = Math.max(1, Math.ceil(share * 30));
    stamp(ctx, scale, `bar|${part}`, at.x, at.y, { x: -16, y: -23, w: 32, h: 6 }, (c) => drawHealth(c, { x: 0, y: 0 }, part / 30));
    if (from * 30 > part) {
      ctx.fillStyle = '#FFF8E2';
      ctx.fillRect(at.x - 15 + part, at.y - 22, from * 30 - part, 4);
    }
    return;
  }
  ctx.fillStyle = C.navy;
  ctx.beginPath();
  ctx.roundRect(at.x - 16, at.y - 23, 32, 6, 3);
  ctx.fill();
  ctx.fillStyle = share > 0.5 ? '#6FCF7C' : share > 0.25 ? '#F2B632' : '#FF5A3C';
  ctx.beginPath();
  ctx.roundRect(at.x - 15, at.y - 22, 30 * share, 4, 2);
  ctx.fill();
}

// ---- machines

/** What a machine looks like: its kind and what it has become. */
export type Look = Pick<Machine, 'key' | 'spec'>;

/** What turns on a machine sits this far above the middle of its square. */
export const PIVOT = -2;
/** How far a crane's hook hangs out when it has nothing to do. */
export const JIB = 28;

const YELLOW = '#F2B632';
const STEEL = '#8D9CA4';
const IRON = '#3A464D';

type Ctx = CanvasRenderingContext2D;

function disc(c: Ctx, x: number, y: number, r: number, colour: string): void {
  c.fillStyle = colour;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

function poly(c: Ctx, colour: string, pts: number[][]): void {
  c.fillStyle = colour;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}

/** Yellow and navy warning stripes inside a box. */
function hazard(c: Ctx, x: number, y: number, w: number, h: number): void {
  c.save();
  c.fillStyle = YELLOW;
  c.beginPath();
  c.rect(x, y, w, h);
  c.fill();
  c.clip();
  c.fillStyle = C.navy;
  for (let i = -h; i < w + h; i += 9) {
    c.beginPath();
    c.moveTo(x + i, y + h);
    c.lineTo(x + i + 4.5, y + h);
    c.lineTo(x + i + 4.5 + h, y);
    c.lineTo(x + i + h, y);
    c.fill();
  }
  c.restore();
}

/** The mark on a machine's corner that says what it goes for. */
export function drawAim(c: Ctx, aim: Aim, x: number, y: number, colour: string = C.cream): void {
  c.fillStyle = colour;
  const tri = (dx: number, way: number): void => {
    c.beginPath();
    c.moveTo(x + dx - 2.6 * way, y - 3.6);
    c.lineTo(x + dx + 2.6 * way, y);
    c.lineTo(x + dx - 2.6 * way, y + 3.6);
    c.fill();
  };
  if (aim === 'first') {
    tri(-1.5, 1);
    c.fillRect(x + 2, y - 3.6, 1.8, 7.2);
  }
  if (aim === 'last') {
    tri(1.5, -1);
    c.fillRect(x - 3.8, y - 3.6, 1.8, 7.2);
  }
  if (aim === 'heavy') c.fillRect(x - 3.8, y - 3.8, 7.6, 7.6);
  if (aim === 'weak') {
    c.fillRect(x - 3.8, y - 3.8, 7.6, 1.5);
    c.fillRect(x - 3.8, y + 2.3, 7.6, 1.5);
    c.fillRect(x - 3.8, y - 3.8, 1.5, 7.6);
    c.fillRect(x + 2.3, y - 3.8, 1.5, 7.6);
  }
  if (aim === 'fast') {
    tri(-2.2, 1);
    tri(2.2, 1);
  }
  if (aim === 'crowd') for (const [dx, dy] of [[0, -2.6], [-2.8, 2.2], [2.8, 2.2]]) disc(c, x + dx, y + dy, 1.9, colour);
  if (aim === 'helper') {
    c.fillRect(x - 3.8, y - 1.2, 7.6, 2.4);
    c.fillRect(x - 1.2, y - 3.8, 2.4, 7.6);
  }
}

/** The badge in a machine's top left corner, over whatever turns there. */
export function drawBadge(c: Ctx, aim: Aim, p: Vec): void {
  c.fillStyle = C.navy;
  c.beginPath();
  c.roundRect(p.x - 22, p.y - 22, 13, 13, [6, 0, 5, 0]);
  c.fill();
  drawAim(c, aim, p.x - 15.5, p.y - 15.5);
}

/** The yard's one lamp, hung on the top right corner of the machine that carries it. */
export function drawLamp(c: Ctx, p: Vec): void {
  const [x, y] = [p.x + 17, p.y - 17];
  c.fillStyle = C.navy;
  c.beginPath();
  c.arc(x, y, 8.5, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#FFD877';
  c.beginPath();
  c.arc(x, y, 5.5, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#FFF6DC';
  c.beginPath();
  c.arc(x - 1.2, y - 1.2, 2.2, 0, Math.PI * 2);
  c.fill();
}

/**
 * The part of a machine that never moves: its slate, its brass bars (one a mark)
 * and whatever the moving part sits on. It goes in the still picture.
 */
export function drawMachineBase(c: Ctx, m: Look & { level: number }, p: Vec): void {
  drawSlate(c, m, p);
  drawFittings(c, m, p);
}

/** The slate a machine stands on, with its brass bars. */
export function drawSlate(c: Ctx, m: Look & { level: number }, p: Vec): void {
  cast(c, 4, () => c.roundRect(p.x - 21, p.y - 21, 42, 42, 6));
  c.fillStyle = C.slate;
  c.beginPath();
  c.roundRect(p.x - 21, p.y - 21, 42, 42, 6);
  c.fill();
  c.fillStyle = 'rgba(52,88,100,0.56)';
  c.beginPath();
  c.roundRect(p.x - 21, p.y - 21, 42, 3, [6, 6, 0, 0]);
  c.fill();
  if (m.spec) {
    // What has evolved wears a brass edge, so it stands out from across the yard.
    c.strokeStyle = C.brass;
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(p.x - 21, p.y - 21, 42, 42, 6);
    c.stroke();
  }
  for (let i = 0; i < 4; i += 1) {
    c.fillStyle = i < m.level ? C.brass : C.navy;
    c.fillRect(p.x - 15 + i * 8, p.y + 15.5, 6, 3);
  }
}

/** What is bolted to the slate for the moving part to sit on. */
export function drawFittings(c: Ctx, m: Look, p: Vec): void {
  c.save();
  c.translate(p.x, p.y + PIVOT);
  const look = m.spec ?? m.key;
  if (look === 'shoe' || look === 'twin' || look === 'derail') {
    cast(c, 4, () => c.arc(0, 0, 12, 0, Math.PI * 2));
    disc(c, 0, 0, 12, C.navy);
  }
  if (m.key === 'crane') {
    cast(c, 5, () => c.arc(0, 0, 14, 0, Math.PI * 2));
    disc(c, 0, 0, 14, C.blue);
    disc(c, -2, -2, 9, C.blueLit);
  }
  if (look === 'brake' || look === 'clasp') {
    // A pressure cylinder and the rods that work the beams on either side.
    const big = look === 'clasp';
    c.fillStyle = STEEL;
    c.fillRect(-19, -2, 38, 4);
    c.fillRect(-2, -17, 4, 32);
    cast(c, 7, () => c.arc(0, 0, big ? 13 : 10, 0, Math.PI * 2));
    disc(c, 0, 0, big ? 13 : 10, '#A9521D');
    disc(c, -1, -1, big ? 11 : 8, C.orange);
    disc(c, -1, -1, big ? 4 : 3, C.navy);
    if (big) for (let i = 0; i < 6; i += 1) disc(c, -1 + Math.cos(i * 1.047) * 7.6, -1 + Math.sin(i * 1.047) * 7.6, 1.4, C.navy);
  }
  if (look === 'sand') {
    cast(c, 8, () => c.rect(-15, -15, 30, 28));
    poly(c, '#A9521D', [[-15, -15], [15, -15], [6, -6], [-6, -6]]);
    poly(c, '#A9521D', [[-15, -15], [-6, -6], [-6, 5], [-15, 13]]);
    poly(c, '#F09A52', [[15, -15], [15, 13], [6, 5], [6, -6]]);
    poly(c, C.orange, [[-15, 13], [15, 13], [6, 5], [-6, 5]]);
    c.fillStyle = C.sand;
    c.beginPath();
    c.roundRect(-9, -9, 18, 17, 5);
    c.fill();
    disc(c, 1, 0, 4, '#D9B871');
  }
  if (look === 'caps') {
    cast(c, 6, () => c.rect(-13, -12, 26, 24));
    c.fillStyle = C.red;
    c.fillRect(-13, -12, 26, 24);
    c.fillStyle = C.redDim;
    c.fillRect(-13, 0, 26, 12);
  }
  if (look === 'row') {
    cast(c, 6, () => c.arc(0, 0, 14, 0, Math.PI * 2));
    disc(c, 0, 0, 14, C.redDim);
    disc(c, -1, -1, 12.5, C.red);
    for (let i = 0; i < 7; i += 1) drawCapDisc(c, -1 + Math.cos(i * 0.898) * 8.4, -1 + Math.sin(i * 0.898) * 8.4, 2.8);
  }
  if (look === 'charge') {
    // A crate with a plunger box on it.
    cast(c, 8, () => c.rect(-15, -14, 30, 27));
    c.fillStyle = C.red;
    c.fillRect(-15, -14, 30, 27);
    c.fillStyle = C.redDim;
    for (const y of [-7, 0, 7]) c.fillRect(-15, y - 0.8, 30, 1.6);
    hazard(c, -15, -14, 30, 5);
  }
  c.restore();
}

function drawCapDisc(c: Ctx, x: number, y: number, r: number): void {
  disc(c, x, y, r, C.cream);
  disc(c, x, y, r * 0.62, C.redDim);
}

/** A drag shoe seen from above: the sole on the rail and the ramp the wheel climbs. */
function drawShoe(c: Ctx, s = 1): void {
  c.fillStyle = C.navy;
  c.fillRect(-9 * s, -5 * s, 18 * s, 10 * s);
  c.fillStyle = YELLOW;
  c.fillRect(-8 * s, -4 * s, 10 * s, 8 * s);
  poly(c, '#C98A14', [[2 * s, -4 * s], [9 * s, -1.6 * s], [9 * s, 1.6 * s], [2 * s, 4 * s]]);
  c.fillStyle = C.navy;
  c.fillRect(-5 * s, -4 * s, 2 * s, 8 * s);
}

const TOP_BOX: Record<string, Box> = {
  shoe: { x: -15, y: -8, w: 32, h: 16 },
  twin: { x: -14, y: -15, w: 31, h: 30 },
  derail: { x: -15, y: -12, w: 34, h: 24 },
  caps: { x: -8, y: -6, w: 30, h: 12 },
  row: { x: -5, y: -5, w: 27, h: 10 },
  charge: { x: -11, y: -5, w: 22, h: 10 },
};

/** The part that turns, pointing right with its pivot at 0, 0. */
function machineTop(c: Ctx, look: MachineKey | SpecKey): void {
  if (look === 'shoe') {
    // A slide with one shoe on it.
    c.fillStyle = STEEL;
    c.fillRect(-14, -7, 28, 2.6);
    c.fillRect(-14, 4.4, 28, 2.6);
    c.fillStyle = IRON;
    c.fillRect(-15, -7, 4, 14);
    c.save();
    c.translate(4, 0);
    drawShoe(c, 1.1);
    c.restore();
  }
  if (look === 'twin') {
    c.fillStyle = IRON;
    c.fillRect(-14, -14.5, 4, 29);
    for (const y of [-9.5, 0, 9.5]) {
      c.fillStyle = STEEL;
      c.fillRect(-12, y - 0.9, 26, 1.8);
      c.save();
      c.translate(5 + (y === 0 ? 3 : 0), y);
      drawShoe(c, 0.86);
      c.restore();
    }
  }
  if (look === 'derail') {
    // A striped block on a hinge, its lip raised to lift a wheel over the rail.
    c.fillStyle = STEEL;
    c.fillRect(-15, -4, 10, 8);
    hazard(c, -8, -11, 16, 22);
    poly(c, C.cream, [[8, -11], [18, -4], [18, 2], [8, 11]]);
    poly(c, STEEL, [[8, 0], [18, -1], [18, 2], [8, 11]]);
  }
  if (look === 'caps' || look === 'row') {
    c.fillStyle = C.cream;
    c.fillRect(-4, -2, 18, 4);
    disc(c, -3, 0, look === 'row' ? 3 : 5, C.navy);
    if (look === 'caps') {
      c.fillStyle = C.brass;
      c.fillRect(-8, -1.4, 8, 2.8);
    }
    drawCapDisc(c, 16, 0, look === 'row' ? 4.6 : 5.4);
  }
  if (look === 'charge') {
    // The plunger's T, pushed when it goes off.
    c.fillStyle = C.navy;
    c.fillRect(-9, -4, 18, 8);
    c.fillStyle = C.brass;
    c.fillRect(-11, -1.8, 22, 3.6);
  }
}

/**
 * The turning part of a machine on its base. `aim` is the angle to the wagon it is
 * striking (0 is right), `push` how far along it the part has moved, `sway` how
 * far it is knocked round.
 */
export function drawMachineTop(c: Ctx, m: Look, p: Vec, aim: number, scale = 0, push = 0, sway = 0): void {
  const look = m.spec ?? m.key;
  if (m.key === 'crane') return drawCrane(c, m.spec, p, aim, JIB, 1);
  const box = TOP_BOX[look];
  if (!box) return;
  const plunger = look === 'charge';
  const turn = plunger ? 0 : aim + sway;
  const x = p.x + (plunger ? 0 : Math.cos(turn) * push);
  const y = p.y + PIVOT + (plunger ? 1 + push * 0.6 : Math.sin(turn) * push);
  if (scale > 0) {
    const [step, at] = nearest(turn);
    const far = Math.hypot(Math.max(-box.x, box.x + box.w), Math.max(-box.y, box.y + box.h));
    return stamp(c, scale, `top|${look}|${step}`, x, y, { x: -far, y: -far, w: 2 * far, h: 2 * far, loose: true }, (k) => {
      k.rotate(at);
      machineTop(k, look);
    });
  }
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  machineTop(c, look);
  c.restore();
}

/** The four rods of a brake, pushed out by its cylinder: `grip` is 0 slack, 1 tight. */
export function drawBrakeRods(c: Ctx, spec: SpecKey | null, p: Vec, grip: number): void {
  const big = spec === 'clasp';
  const far = (big ? 13 : 11) + 6 * grip;
  const y = p.y + PIVOT;
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const [w, h] = dx ? [5, 12] : [12, 5];
    c.fillStyle = C.navy;
    c.fillRect(p.x + dx * far - w / 2 - 1, y + dy * far - h / 2 - 1, w + 2, h + 2);
    c.fillStyle = big ? C.red : C.cream;
    c.fillRect(p.x + dx * far - w / 2, y + dy * far - h / 2, w, h);
  }
  disc(c, p.x - 1, y - 1, (big ? 4 : 3) + 2.5 * grip, grip > 0.5 ? C.brass : C.navy);
}

/** What hangs from a crane's hook, at `h` above the rails: 1 is up at the jib. */
export function drawLoad(c: Ctx, spec: SpecKey | null, at: Vec, h: number): void {
  const size = 1 + 0.45 * h;
  const r = (spec === 'ball' ? 11 : spec === 'grab' ? 8 : 7.5) * size;
  c.fillStyle = C.shadow;
  c.beginPath();
  if (spec) c.arc(at.x + 4 + 14 * h, at.y + 4 + 14 * h, r, 0, Math.PI * 2);
  else c.rect(at.x + 4 + 14 * h - r, at.y + 4 + 14 * h - r, r * 2, r * 2);
  c.fill();
  if (spec === 'ball') {
    disc(c, at.x, at.y, r, IRON);
    disc(c, at.x - r * 0.22, at.y - r * 0.22, r * 0.68, '#5B6A72');
    disc(c, at.x - r * 0.36, at.y - r * 0.36, r * 0.26, STEEL);
    return;
  }
  if (spec === 'grab') {
    c.strokeStyle = C.red;
    c.lineCap = 'round';
    c.lineWidth = 4 * size;
    c.beginPath();
    for (let i = 0; i < 4; i += 1) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      c.moveTo(at.x, at.y);
      c.lineTo(at.x + Math.cos(a) * r * 1.25, at.y + Math.sin(a) * r * 1.25);
    }
    c.stroke();
    disc(c, at.x, at.y, 4.4 * size, C.cream);
    return;
  }
  c.fillStyle = IRON;
  c.fillRect(at.x - r, at.y - r, r * 2, r * 2);
  c.fillStyle = '#5B6A72';
  c.fillRect(at.x - r, at.y - r, r * 2, r);
  disc(c, at.x, at.y, 2.6 * size, C.brass);
}

/**
 * A crane: counterweight, cab and a lattice jib that luffs out to `reach`. Seen from
 * above that is a jib getting longer. `h` is where the load hangs, or null when it
 * has let go of it and the hook is bare.
 */
export function drawCrane(c: Ctx, spec: SpecKey | null, p: Vec, aim: number, reach: number, h: number | null, scale = 0): void {
  if (scale > 0 && h !== null && h > 0.98 && Math.abs(reach - JIB) < 0.4) {
    // With nothing to do it is a picture like the rest.
    const [step, at] = nearest(aim);
    return stamp(c, scale, `crane|${spec}|${step}`, p.x, p.y, { x: -50, y: -50, w: 114, h: 114, loose: true }, (k) => drawCrane(k, spec, { x: 0, y: 0 }, at, JIB, 1));
  }
  const y = p.y + PIVOT;
  const at = { x: p.x + Math.cos(aim) * reach, y: y + Math.sin(aim) * reach };
  c.lineCap = 'round';
  c.strokeStyle = C.shadow;
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(p.x + 9 + Math.cos(aim) * 8, y + 9 + Math.sin(aim) * 8);
  c.lineTo(at.x + 14, at.y + 14);
  c.stroke();
  if (h !== null && spec !== 'grab') drawLoad(c, spec, at, h);
  c.save();
  c.translate(p.x, y);
  c.rotate(aim);
  c.fillStyle = C.navy;
  c.fillRect(-18, -8, 10, 16);
  c.fillStyle = spec === 'grab' ? C.red : spec === 'ball' ? YELLOW : C.cream;
  poly(c, c.fillStyle, [[-9, -7], [reach, -2.4], [reach, -0.4], [-9, -4.4]]);
  poly(c, c.fillStyle, [[-9, 7], [reach, 2.4], [reach, 0.4], [-9, 4.4]]);
  c.strokeStyle = c.fillStyle;
  c.lineWidth = 1.4;
  c.beginPath();
  const bays = Math.max(3, Math.round(reach / 11));
  for (let i = 0; i <= bays; i += 1) {
    const x = -8 + ((reach + 4) * i) / bays;
    const half = 6 - (4 * i) / bays;
    if (i) c.lineTo(x, i % 2 ? half : -half);
    else c.moveTo(x, -half);
  }
  c.stroke();
  c.fillStyle = C.navy;
  c.fillRect(-6, -5, 9, 10);
  c.fillStyle = C.blueLit;
  c.fillRect(-1, -3.4, 3, 6.8);
  c.restore();
  if (h !== null && spec === 'grab') drawLoad(c, spec, at, h);
  disc(c, at.x, at.y, 3, C.navy);
  disc(c, at.x, at.y, 1.5, C.brass);
}

/** A whole machine at once, for the cards, the panel and the ledger. */
export function drawMachine(c: Ctx, m: Look & { level: number }, at: Vec, aim = -0.6): void {
  drawMachineBase(c, m, at);
  if (m.key === 'crane') drawCrane(c, m.spec, at, aim, 24, 0.1);
  else drawMachineTop(c, m, at, aim);
}

// ---- on the rails

/** Brake beams either side of a stretch of rail, `gap` out from its middle. They
 *  stop wherever `blocked` says another line is in the way. */
export function drawBeams(c: Ctx, pts: Vec[], gap: number, heavy: boolean, blocked: (x: number, y: number) => boolean = () => false): void {
  if (pts.length < 2) return;
  c.lineCap = 'butt';
  c.lineJoin = 'round';
  for (const side of [-gap, gap]) {
    const line = (): void => {
      let down = false;
      c.beginPath();
      pts.forEach((p, i) => {
        const a = pts[Math.max(0, i - 1)];
        const b = pts[Math.min(pts.length - 1, i + 1)];
        const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        const x = p.x - ((b.y - a.y) / l) * side;
        const y = p.y + ((b.x - a.x) / l) * side;
        const off = blocked(x, y);
        if (down && !off) c.lineTo(x, y);
        else c.moveTo(x, y);
        down = !off;
      });
    };
    line();
    c.strokeStyle = C.navy;
    c.lineWidth = heavy ? 8 : 6;
    c.stroke();
    c.strokeStyle = heavy ? C.red : C.orange;
    c.lineWidth = heavy ? 5 : 3.4;
    c.stroke();
  }
}

/** Sand over a stretch of rail. */
export function drawSand(c: Ctx, pts: Vec[]): void {
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
  c.strokeStyle = 'rgba(241,217,160,0.62)';
  c.lineWidth = 27;
  c.stroke();
  pts.forEach((p, i) => {
    for (let k = 0; k < 7; k += 1) {
      const u = hash(i * 7 + k, 21) - 0.5;
      const v = hash(i * 7 + k, 22) - 0.5;
      c.fillStyle = k % 3 ? '#E9CB8B' : '#C9A35F';
      c.fillRect(p.x + u * 26, p.y + v * 26, 2.4, 2);
    }
  });
}

/** A cap strapped to the rail, waiting. */
export function drawCap(c: Ctx, at: Vec, ang: number, scale = 0): void {
  if (scale > 0) {
    const [step, turn] = nearest(ang);
    return stamp(c, scale, `cap|${step}`, at.x, at.y, { x: -12, y: -12, w: 24, h: 24 }, (k) => drawCap(k, { x: 0, y: 0 }, turn));
  }
  c.save();
  c.translate(at.x, at.y);
  c.rotate(ang);
  c.fillStyle = STEEL;
  c.fillRect(-1.5, -11, 3, 22);
  c.restore();
  disc(c, at.x + 1.5, at.y + 1.5, 5.6, C.shadow);
  disc(c, at.x, at.y, 5.6, C.cream);
  disc(c, at.x, at.y, 3.8, C.red);
}

/** Something slung low across the yard: a shoe, a wedge or a cap. */
export function drawShot(c: Ctx, s: Shot): void {
  c.save();
  c.translate(s.x, s.y);
  c.rotate(Math.atan2(s.ty - s.y, s.tx - s.x));
  if (s.kind === 'caps') {
    disc(c, 2, 2, 6, C.shadow);
    drawCapDisc(c, 0, 0, s.spec === 'charge' ? 8 : 6);
  } else if (s.spec === 'derail') {
    hazard(c, -8, -6, 12, 12);
    poly(c, C.cream, [[4, -6], [11, 0], [4, 6]]);
  } else drawShoe(c, 0.95);
  c.restore();
}

export const POP_FONT = '700 20px "Barlow Condensed", "Arial Narrow", sans-serif';
const POP_INK = '#14252D';
const POP_CREAM = '#FFF6DC';
/** The one colour the rules hand a pop for bad news; drawn as the signal red. */
const POP_LOSS_IN = '#d96a5a';
const POP_LOSS_OUT = '#FF5A3C';

/** A reward or a loss, rising and fading: a cream number over a dark edge. */
export function drawPop(ctx: CanvasRenderingContext2D, p: Pop): void {
  // Solid while it is being read, then gone in the last third of a second.
  ctx.globalAlpha = Math.min(1, p.life * 3);
  ctx.font = POP_FONT;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = p.name ? 6 : 4;
  ctx.strokeStyle = POP_INK;
  ctx.strokeText(p.text, p.x, p.y);
  ctx.fillStyle = p.colour === POP_LOSS_IN ? POP_LOSS_OUT : p.name ? p.colour : POP_CREAM;
  ctx.fillText(p.text, p.x, p.y);
  ctx.globalAlpha = 1;
}

/** A coupling between two machines that help each other: brass where a lever names the pair. */
export function drawLink(c: Ctx, a: Vec, b: Vec, strong: boolean): void {
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const half = strong ? 11 : 7;
  c.save();
  c.translate(mid.x, mid.y);
  c.rotate(ang);
  c.lineCap = 'round';
  for (const [colour, more] of [['#0b161b', 4], [strong ? C.brass : C.cream, 0]] as const) {
    c.strokeStyle = colour;
    c.fillStyle = colour;
    c.lineWidth = (strong ? 5 : 3) + more;
    c.beginPath();
    c.moveTo(-half, 0);
    c.lineTo(half, 0);
    c.stroke();
    if (strong) for (const x of [-half, half]) {
      c.beginPath();
      c.arc(x, 0, 4 + more / 2, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
}

/** The stripe of a machine that Old hands has made better. */
export function drawStripe(c: Ctx, p: Vec): void {
  for (const [colour, width] of [['#0b161b', 8], [C.brass, 4]] as const) {
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.beginPath();
    c.arc(p.x, p.y, 23, Math.PI * 0.22, Math.PI * 0.78);
    c.stroke();
  }
}
