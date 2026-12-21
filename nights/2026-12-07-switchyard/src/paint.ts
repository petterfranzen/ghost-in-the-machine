// The yard's palette and its flat drawing helpers. A 1930s railway poster seen
// straight from above: gouache shapes, no black outlines, one hard shadow falling
// down and to the right. The old sprite colours at the foot of the file are still
// worn by sprites.ts until the sprite pass.

import { place, railPoint } from './view.ts';
import type { Vec } from './types.ts';

/** The board's colours. */
export const C = {
  ground: '#D9BC8C', groundLit: '#E4CB9F', groundDim: '#C9A876', bed: '#5A5450', bedLit: '#6E675F', sleeper: '#352B28',
  rail: '#F1E7D0', railDark: '#26262A', bracket: '#A5855A', navy: '#14252D', slate: '#24404B', cream: '#F5E9CF', red: '#D2452F',
  redDim: '#A53323', brass: '#E8A92C', blue: '#2F6FA8', blueLit: '#4C8FC9', orange: '#DE7A35', sand: '#F1D9A0', shadow: 'rgba(32,34,56,0.34)',
};

/** Light comes from the upper left; the shadow never turns with the object. */
export const LIGHT = { x: 0.7, y: 0.7 };

export function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

/** A cast shadow: the same path filled once, moved down-right by how tall the object is. */
export function cast(c: CanvasRenderingContext2D, height: number, path: () => void): void {
  c.fillStyle = C.shadow;
  c.beginPath();
  c.save();
  c.translate(LIGHT.x * height, LIGHT.y * height);
  path();
  c.restore();
  c.fill();
}

/** A stable 0..1 wobble per (a, b) pair, for scattering ground and rivets. */
export const hash = (a: number, b: number): number => (((Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1) + 1) % 1;

/** Warm sand, a few long drifts, a scatter of grit. `W` and `H` include the bleed. */
export function paintGround(c: CanvasRenderingContext2D, W: number, H: number): void {
  c.fillStyle = C.ground;
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i += 1) {
    c.fillStyle = i % 2 ? 'rgba(228,203,159,0.55)' : 'rgba(201,168,118,0.40)';
    c.beginPath();
    c.ellipse(hash(i, 1) * W, hash(i, 2) * H, 40 + hash(i, 3) * 70, 18 + hash(i, 4) * 26, -0.6, 0, 7);
    c.fill();
  }
  for (let i = 0; i < 260; i += 1) {
    c.fillStyle = i % 3 ? 'rgba(120,92,58,0.30)' : 'rgba(255,246,220,0.55)';
    c.fillRect(hash(i, 7) * W, hash(i, 8) * H, 1 + hash(i, 9) * 1.6, 1 + hash(i, 10) * 1.2);
  }
}

/** One square you may build on: a faint wash and two corner brackets. */
export function paintPlot(c: CanvasRenderingContext2D, p: Vec, lit: boolean): void {
  c.fillStyle = lit ? 'rgba(232,169,44,0.34)' : 'rgba(255,244,214,0.26)';
  rr(c, p.x - 25, p.y - 25, 50, 50, 4);
  c.fill();
  c.strokeStyle = lit ? '#A56A00' : C.bracket;
  c.lineWidth = 2;
  c.beginPath();
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    c.moveTo(p.x + sx * 25, p.y + sy * 15);
    c.lineTo(p.x + sx * 25, p.y + sy * 25);
    c.lineTo(p.x + sx * 15, p.y + sy * 25);
  }
  c.stroke();
}

/** The rail ribbon along the whole route, in the `wide` frame. */
export function paintTrack(c: CanvasRenderingContext2D, route: Vec[], tiles: number, wide: boolean): void {
  const at = (d: number): Vec => place(railPoint(route, d), wide);
  const pts: Vec[] = [];
  for (let d = 0; d <= tiles; d += 0.05) pts.push(at(d));
  const line = (off: number): void => {
    c.beginPath();
    pts.forEach((p, i) => {
      const q = pts[Math.min(i + 1, pts.length - 1)];
      const o = pts[Math.max(i - 1, 0)];
      const l = Math.hypot(q.x - o.x, q.y - o.y) || 1;
      const x = p.x - ((q.y - o.y) / l) * off;
      const y = p.y + ((q.x - o.x) / l) * off;
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    });
  };
  c.lineJoin = c.lineCap = 'round';
  c.save();
  c.translate(2, 3);
  line(0);
  c.strokeStyle = 'rgba(120,88,52,0.55)';
  c.lineWidth = 38;
  c.stroke();
  c.restore();
  line(0);
  c.strokeStyle = C.bed;
  c.lineWidth = 36;
  c.stroke();
  c.strokeStyle = C.bedLit;
  c.lineWidth = 28;
  c.stroke();
  c.strokeStyle = C.sleeper;
  c.lineWidth = 5;
  c.lineCap = 'butt';
  for (let d = 0.1; d < tiles; d += 0.2) {
    const p = at(d);
    const q = at(Math.min(tiles, d + 0.02));
    const l = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const nx = (-(q.y - p.y) / l) * 12;
    const ny = ((q.x - p.x) / l) * 12;
    c.beginPath();
    c.moveTo(p.x - nx, p.y - ny);
    c.lineTo(p.x + nx, p.y + ny);
    c.stroke();
  }
  for (const off of [-7, 7]) {
    c.save();
    c.translate(1.5, 1.5);
    line(off);
    c.strokeStyle = C.railDark;
    c.lineWidth = 3;
    c.stroke();
    c.restore();
    line(off);
    c.strokeStyle = C.rail;
    c.lineWidth = 2.2;
    c.stroke();
  }
}

const shedBox = (p: Vec, wide: boolean): { x: number; y: number; w: number; h: number } => {
  const w = wide ? 48 : 58;
  const h = wide ? 58 : 48;
  return { x: wide ? p.x - 20 : p.x - 29, y: wide ? p.y - 29 : p.y - 20, w, h };
};

/** A sawtooth roof seen from above, filling its own cell and the bleed only. */
export function paintSheds(c: CanvasRenderingContext2D, p: Vec, wide: boolean): void {
  const { x, y, w, h } = shedBox(p, wide);
  cast(c, 12, () => c.rect(x, y, w, h));
  c.fillStyle = C.red;
  c.fillRect(x, y, w, h);
  for (let i = 0; i < 4; i += 1) {
    c.fillStyle = i % 2 ? C.redDim : '#E2603F';
    if (wide) c.fillRect(x + i * 12, y, 12, h);
    else c.fillRect(x, y + i * 12, w, 12);
    c.fillStyle = 'rgba(245,233,207,0.85)';
    if (wide) c.fillRect(x + i * 12 + 2, y + 8, 3, h - 16);
    else c.fillRect(x + 8, y + i * 12 + 2, w - 16, 3);
  }
  c.fillStyle = C.navy;
  if (wide) c.fillRect(x - 4, p.y - 15, 6, 30);
  else c.fillRect(p.x - 15, y - 4, 30, 6);
}

/** The shed's lamp, redrawn every frame: green, amber then red as the sheds fill. */
export function paintShedLamp(c: CanvasRenderingContext2D, p: Vec, wide: boolean, health: number): void {
  const { x, y } = shedBox(p, wide);
  const lamp = health > 0.6 ? '#6FCF7C' : health > 0.35 ? '#F2B632' : '#FF5A3C';
  const lx = wide ? x - 6 : p.x + 22;
  const ly = wide ? p.y - 22 : y - 6;
  c.fillStyle = C.navy;
  c.beginPath();
  c.arc(lx, ly, 6, 0, 7);
  c.fill();
  c.fillStyle = lamp;
  c.beginPath();
  c.arc(lx, ly, 3.6, 0, 7);
  c.fill();
}

// --- Worn by sprites.ts until the sprite pass; keep the look intact for now. ---
export const INK = '#2e3336';
export const PAPER = '#f4f1e8';
export const BRASS = '#d9a03a';
export const SLEEPER = '#6f6250';

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
