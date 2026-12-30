// What a blow looks like. The rules leave a mark wherever something happened, with
// its age; every piece here is worked out from that age alone, so nothing is kept
// between frames and the same mark always looks the same.

import { C, LIGHT, hash } from './paint.ts';
import { coloursOf } from './sprites.ts';
import type { Mark, Vec } from './types.ts';

type Ctx = CanvasRenderingContext2D;

/** How far from its middle a mark may draw, in rule units. */
export const spread = (m: Mark): number => (m.kind === 'bang' ? m.r + 8 : m.kind === 'halt' ? 190 : m.kind === 'wreck' ? 78 : 46);

/** 0 to 1 over `len` seconds, fast at first. */
const out = (age: number, len: number): number => 1 - (1 - Math.min(1, age / len)) ** 2.4;

function sparks(c: Ctx, at: Vec, age: number, n: number, far: number, len: number, colour: string, seed: number): void {
  if (age > len) return;
  const t = out(age, len);
  c.strokeStyle = colour;
  c.lineCap = 'round';
  c.lineWidth = 2.4 * (1 - t) + 0.6;
  c.beginPath();
  for (let i = 0; i < n; i += 1) {
    const a = hash(seed + i, 3) * Math.PI * 2;
    const r = far * (0.5 + 0.5 * hash(seed + i, 4));
    c.moveTo(at.x + Math.cos(a) * r * t * 0.6, at.y + Math.sin(a) * r * t * 0.6);
    c.lineTo(at.x + Math.cos(a) * r * t, at.y + Math.sin(a) * r * t);
  }
  c.stroke();
}

function ring(c: Ctx, at: Vec, r: number, width: number, colour: string): void {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.beginPath();
  c.arc(at.x, at.y, Math.max(0.1, r), 0, Math.PI * 2);
  c.stroke();
}

function puffs(c: Ctx, at: Vec, age: number, len: number, n: number, far: number, size: number, colour: string, seed: number): void {
  if (age > len) return;
  const t = out(age, len);
  c.fillStyle = colour;
  c.globalAlpha = 0.75 * (1 - age / len);
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 + hash(seed, i) * 1.2;
    c.beginPath();
    c.arc(at.x + Math.cos(a) * far * t, at.y + Math.sin(a) * far * t, size * (0.4 + 0.6 * t), 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
}

function pieces(c: Ctx, at: Vec, age: number, m: Mark, seed: number): void {
  const len = 0.55;
  if (!m.wagon || age > len) return;
  const t = out(age, len);
  const n = m.wagon === 'loco' ? 18 : m.golden ? 14 : 8;
  const [a, b] = coloursOf(m.wagon, m.golden);
  c.globalAlpha = Math.min(1, (len - age) * 6);
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = 0; i < n; i += 1) {
      const way = (i / n) * Math.PI * 2 + hash(seed, i);
      const far = (26 + 40 * hash(seed + 1, i)) * t;
      const w = 5 + 6 * hash(seed + 2, i);
      const lift = 7 * Math.sin(Math.PI * t);
      c.save();
      c.translate(at.x + Math.cos(way) * far + (pass ? 0 : LIGHT.x * (3 + lift)), at.y + Math.sin(way) * far + (pass ? 0 : LIGHT.y * (3 + lift)));
      c.rotate(way + t * 5 * (hash(seed + 3, i) - 0.5));
      c.fillStyle = pass ? (i % 2 ? a : b) : C.shadow;
      c.fillRect(-w / 2, -w / 3, w, w * 0.66);
      c.restore();
    }
  }
  c.globalAlpha = 1;
}

/** With reduced motion a mark is one still tint, gone after a moment. */
/** A brass star with eight points: a blow that two machines landed together. */
function star(c: Ctx, at: Vec, r: number): void {
  c.beginPath();
  for (let i = 0; i < 16; i++) {
    const far = i % 4 === 0 ? r : i % 2 === 0 ? r * 0.72 : r * 0.36;
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    c.lineTo(at.x + Math.cos(a) * far, at.y + Math.sin(a) * far);
  }
  c.closePath();
  c.lineJoin = 'round';
  c.strokeStyle = '#14252D';
  c.lineWidth = 4;
  c.stroke();
  c.fillStyle = C.brass;
  c.fill();
}

/** Two chevrons beside a machine that a lever is hurrying just now. `beat` is seconds, or 0 to hold still. */
export function drawHurry(c: Ctx, p: Vec, beat: number): void {
  const x = p.x + 22;
  const lift = beat === 0 ? 0 : 3 * Math.abs(Math.sin(beat * 5));
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const [colour, width] of [['#14252D', 7], [C.brass, 3.5]] as const) {
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.beginPath();
    for (const y of [p.y - 12 - lift, p.y - 4 - lift]) {
      c.moveTo(x - 5, y + 5);
      c.lineTo(x, y);
      c.lineTo(x + 5, y + 5);
    }
    c.stroke();
  }
}

function stillMark(c: Ctx, at: Vec, m: Mark): void {
  if (m.kind === 'boost') {
    if (m.age < 0.3) star(c, at, 20);
    return;
  }
  if (m.age > 0.16) return;
  c.fillStyle = m.kind === 'bang' ? 'rgba(245,233,207,0.45)' : 'rgba(245,233,207,0.7)';
  c.beginPath();
  c.arc(at.x, at.y, m.kind === 'bang' ? m.r : 12, 0, Math.PI * 2);
  c.fill();
}

/** Heat in a wagon's wheels: the board and the tickets draw it the same way. */
export function drawHeat(c: Ctx, at: Vec, half: number, ang: number, flicker: number): void {
  c.save();
  c.translate(at.x, at.y);
  c.rotate(ang);
  for (const [x, y, k] of [[-half * 0.6, -13, 0], [half * 0.6, -13, 1], [-half * 0.6, 13, 2], [half * 0.6, 13, 3]]) {
    const r = 4.4 + 1.6 * Math.sin(flicker * 13 + k * 1.9);
    c.fillStyle = '#D2452F';
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    c.fillStyle = '#FFD36B';
    c.beginPath();
    c.arc(x, y, r * 0.5, 0, 7);
    c.fill();
  }
  c.restore();
}

/** A stop board: this wagon stands still. */
export function drawStop(c: Ctx, at: Vec, alpha: number): void {
  c.globalAlpha = alpha;
  c.fillStyle = C.red;
  c.beginPath();
  for (let i = 0; i < 8; i += 1) c.lineTo(at.x + 13 * Math.cos(Math.PI / 8 + (i * Math.PI) / 4), at.y + 13 * Math.sin(Math.PI / 8 + (i * Math.PI) / 4));
  c.fill();
  c.fillStyle = C.cream;
  c.fillRect(at.x - 7.5, at.y - 2.5, 15, 5);
  c.globalAlpha = 1;
}

export function drawMark(c: Ctx, at: Vec, m: Mark, reduced: boolean): void {
  if (reduced) return stillMark(c, at, m);
  const { age } = m;
  if (m.kind === 'stop') return drawStop(c, { x: at.x, y: at.y - 24 - 6 * out(age, 0.2) }, age < 0.45 ? 1 : Math.max(0, 1 - (age - 0.45) / 0.25));
  if (m.kind === 'halt') {
    c.globalAlpha = Math.max(0, 1 - age / 0.7);
    ring(c, at, 30 + 150 * out(age, 0.7), 6, C.red);
    c.globalAlpha = 1;
    return;
  }
  if (m.kind === 'boost') {
    if (age < 0.4) {
      c.globalAlpha = Math.min(1, (0.4 - age) / 0.15);
      star(c, at, 12 + 14 * out(age, 0.14));
      c.globalAlpha = 1;
    }
    return;
  }
  const seed = Math.round(m.x * 3 + m.y * 7);
  if (m.kind === 'spark') sparks(c, at, age, 7, 24, 0.22, '#FFE7A3', seed);
  if (m.kind === 'derail') {
    sparks(c, at, age, 12, 34, 0.3, '#FFE7A3', seed);
    if (age < 0.2) ring(c, at, 8 + 90 * age, 3, C.brass);
  }
  if (m.kind === 'thud' || m.kind === 'set') {
    if (age < 0.3) {
      c.globalAlpha = 1 - age / 0.3;
      ring(c, at, 10 + 26 * out(age, 0.3), 4 * (1 - age / 0.3) + 1, '#FFF3D6');
      c.globalAlpha = 1;
    }
    puffs(c, at, age, 0.42, 7, 26, 7, '#EBD9B4', seed);
  }
  if (m.kind === 'build') puffs(c, at, age, 0.4, 9, 32, 6, '#EBD9B4', seed);
  if (m.kind === 'bang') {
    const grow = out(age, 0.16);
    const fade = age < 0.16 ? 1 : Math.max(0, 1 - (age - 0.16) / 0.28);
    if (fade > 0) {
      c.globalAlpha = fade * 0.42;
      c.fillStyle = age < 0.07 ? '#FFFFFF' : '#FFE1A0';
      c.beginPath();
      c.arc(at.x, at.y, m.r * grow, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = fade;
      ring(c, at, m.r * grow, 3, C.red);
      c.globalAlpha = 1;
    }
    puffs(c, at, Math.max(0, age - 0.08), 0.5, 8, m.r * 0.62, m.r * 0.2, C.cream, seed);
  }
  if (m.kind === 'wreck') {
    puffs(c, at, age, 0.4, 5, 24, 13, C.cream, seed);
    pieces(c, at, age, m, seed);
  }
}
