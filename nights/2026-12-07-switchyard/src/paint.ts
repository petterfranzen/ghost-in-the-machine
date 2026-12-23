// The yard's palette and its flat drawing helpers. A 1930s railway poster seen
// straight from above: gouache shapes, no black outlines, one hard shadow falling
// down and to the right.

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

/** A stretch of a route to lay track on, in tiles. */
export interface Run {
  points: Vec[];
  from: number;
  to: number;
}

/** The rail ribbon along every run at once, layer by layer, so that where two ways
 *  part or meet the rails run into each other. A `bridge` has square ends. */
export function paintTrack(c: CanvasRenderingContext2D, runs: Run[], wide: boolean, bridge = false): void {
  const lines = runs.map(({ points, from, to }) => {
    const pts: Vec[] = [];
    for (let d = from; d <= to + 1e-9; d += 0.05) pts.push(place(railPoint(points, d), wide));
    return pts;
  });
  const all = (off: number, colour: string, width: number, dx = 0, dy = dx): void => {
    c.strokeStyle = colour;
    c.lineWidth = width;
    for (const pts of lines) {
      c.beginPath();
      pts.forEach((p, i) => {
        const q = pts[Math.min(i + 1, pts.length - 1)];
        const o = pts[Math.max(i - 1, 0)];
        const l = Math.hypot(q.x - o.x, q.y - o.y) || 1;
        const x = p.x - ((q.y - o.y) / l) * off + dx;
        const y = p.y + ((q.x - o.x) / l) * off + dy;
        if (i) c.lineTo(x, y);
        else c.moveTo(x, y);
      });
      c.stroke();
    }
  };
  c.lineJoin = 'round';
  c.lineCap = bridge ? 'butt' : 'round';
  if (bridge) {
    all(0, C.shadow, 46, 7);
    all(0, '#8D9CA4', 46);
    all(0, C.navy, 40);
  } else all(0, 'rgba(120,88,52,0.55)', 38, 2, 3);
  all(0, C.bed, 36);
  all(0, C.bedLit, 28);
  c.strokeStyle = C.sleeper;
  c.lineWidth = 5;
  c.lineCap = 'butt';
  c.beginPath();
  for (const { points, from, to } of runs) {
    for (let d = from + 0.1; d < to; d += 0.2) {
      const p = place(railPoint(points, d), wide);
      const q = place(railPoint(points, d + 0.02), wide);
      const l = Math.hypot(q.x - p.x, q.y - p.y) || 1;
      const nx = (-(q.y - p.y) / l) * 12;
      const ny = ((q.x - p.x) / l) * 12;
      c.moveTo(p.x - nx, p.y - ny);
      c.lineTo(p.x + nx, p.y + ny);
    }
  }
  c.stroke();
  c.lineCap = bridge ? 'butt' : 'round';
  for (const off of [-7, 7]) all(off, C.railDark, 3, 1.5);
  for (const off of [-7, 7]) all(off, C.rail, 2.2);
}

/** A hill seen from above: grass in three steps, trees, and a stone mouth where each
 *  rail goes in. `mouths` say where, and whether the rail runs across the page. */
export function paintHill(c: CanvasRenderingContext2D, a: Vec, b: Vec, mouths: { at: Vec; across: boolean }[]): void {
  const [w, h] = [b.x - a.x, b.y - a.y];
  cast(c, 13, () => c.roundRect(a.x, a.y, w, h, 18));
  ['#7D8C55', '#8D9C61', '#9CAA70'].forEach((colour, i) => {
    const by = i * Math.min(w, h) * 0.13;
    c.fillStyle = colour;
    c.beginPath();
    c.roundRect(a.x + by * 0.8, a.y + by * 0.7, w - by * 2, h - by * 2, 18 + i * 14);
    c.fill();
  });
  for (let i = 0; i < 26; i += 1) {
    const x = a.x + 16 + hash(i, 31) * (w - 34);
    const y = a.y + 16 + hash(i, 32) * (h - 34);
    const r = 5 + hash(i, 33) * 5;
    if (mouths.some((m) => Math.hypot(m.at.x - x, m.at.y - y) < 34)) continue;
    c.fillStyle = C.shadow;
    c.beginPath();
    c.arc(x + 4, y + 4, r, 0, 7);
    c.fill();
    c.fillStyle = '#4F6B42';
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    c.fillStyle = '#6A8653';
    c.beginPath();
    c.arc(x - r * 0.25, y - r * 0.25, r * 0.55, 0, 7);
    c.fill();
  }
  for (const { at, across } of mouths) {
    const [mw, mh] = across ? [12, 54] : [54, 12];
    c.fillStyle = '#C9BFA8';
    c.fillRect(at.x - mw / 2, at.y - mh / 2, mw, mh);
    c.fillStyle = C.navy;
    if (across) c.fillRect(at.x - mw / 2, at.y - 18, mw, 36);
    else c.fillRect(at.x - 18, at.y - mh / 2, 36, mh);
  }
}

/** The signal by a way in: green for the way the next bunch takes. */
export function paintSignal(c: CanvasRenderingContext2D, p: Vec, ang: number, on: boolean): void {
  c.save();
  c.translate(p.x, p.y);
  c.rotate(ang);
  c.fillStyle = C.navy;
  c.beginPath();
  c.arc(0, 0, 11, 0, 7);
  c.fill();
  c.fillStyle = on ? '#6FCF7C' : '#8A4A40';
  c.beginPath();
  c.moveTo(-5, -6);
  c.lineTo(6, 0);
  c.lineTo(-5, 6);
  c.fill();
  c.restore();
}

/** Where the sheds stand. With rails from one side they reach away from it. */
const shedBox = (p: Vec, wide: boolean, ends: Vec[]): { x: number; y: number; w: number; h: number } => {
  if (ends.length > 1) return { x: p.x - 26, y: p.y - 26, w: 52, h: 52 };
  const w = wide ? 48 : 58;
  const h = wide ? 58 : 48;
  return { x: wide ? p.x - 20 : p.x - 29, y: wide ? p.y - 29 : p.y - 20, w, h };
};

/** A sawtooth roof seen from above. `ends` are the ways the rails come in, as steps
 *  from the sheds to the rail: a door for each. */
export function paintSheds(c: CanvasRenderingContext2D, p: Vec, wide: boolean, ends: Vec[]): void {
  const { x, y, w, h } = shedBox(p, wide, ends);
  const across = ends[0].x !== 0;
  cast(c, 12, () => c.rect(x, y, w, h));
  const n = 4;
  for (let i = 0; i < n; i += 1) {
    const s = (across ? w : h) / n;
    c.fillStyle = i % 2 ? C.redDim : '#E2603F';
    if (across) c.fillRect(x + i * s, y, s, h);
    else c.fillRect(x, y + i * s, w, s);
    c.fillStyle = 'rgba(245,233,207,0.85)';
    if (across) c.fillRect(x + i * s + 2, y + 8, 3, h - 16);
    else c.fillRect(x + 8, y + i * s + 2, w - 16, 3);
  }
  c.fillStyle = C.navy;
  for (const e of ends) {
    if (e.x) c.fillRect(e.x < 0 ? x - 4 : x + w - 2, p.y - 15, 6, 30);
    else c.fillRect(p.x - 15, e.y < 0 ? y - 4 : y + h - 2, 30, 6);
  }
}

/** The colour of the sheds' lamp: green, amber then red as they fill. */
export const lampFor = (health: number): string => (health > 0.6 ? '#6FCF7C' : health > 0.35 ? '#F2B632' : '#FF5A3C');

export function paintShedLamp(c: CanvasRenderingContext2D, p: Vec, wide: boolean, lamp: string, ends: Vec[]): void {
  const { x, y } = shedBox(p, wide, ends);
  // A single line ends at a door; the lamp stands on the post beside it.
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
