// What a blow looks like. The rules leave a mark wherever something happened, with
// its age; every piece here is worked out from that age alone, so nothing is kept
// between frames and the same mark always looks the same.

import { C, LIGHT, hash } from './paint.ts';
import { hardest } from './punch.ts';
import { coloursOf } from './sprites.ts';
import type { Mark, Vec } from './types.ts';

type Ctx = CanvasRenderingContext2D;

/** How far from its middle a mark may draw, in rule units. */
export const spread = (m: Mark): number => (m.kind === 'bang' ? m.r + 8 : m.kind === 'halt' ? 190 : m.kind === 'wreck' ? (m.wagon === 'loco' ? 104 : 92) : 56);

/** 0 to 1 over `len` seconds, fast at first. */
export const out = (age: number, len: number): number => 1 - (1 - Math.min(1, age / len)) ** 2.4;

export function ring(c: Ctx, at: Vec, r: number, width: number, colour: string): void {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.beginPath();
  c.arc(at.x, at.y, Math.max(0.1, r), 0, Math.PI * 2);
  c.stroke();
}

export function puffs(c: Ctx, at: Vec, age: number, len: number, n: number, far: number, size: number, colour: string, seed: number): void {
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

/** Sparks struck off a wagon, most of them the way the blow was going: a dark
 *  streak under a bright one, so that they show on sand and on rail alike. */
function shower(c: Ctx, at: Vec, age: number, n: number, far: number, len: number, way: number, wide: number, tones: [string, string], seed: number): void {
  if (age > len) return;
  const t = out(age, len);
  c.lineCap = 'round';
  for (const [colour, more] of [[tones[0], 1.8], [tones[1], 0]] as const) {
    c.strokeStyle = colour;
    c.lineWidth = 2.6 * (1 - t) + 0.7 + more * (1 - t);
    c.beginPath();
    for (let i = 0; i < n; i += 1) {
      const a = way + wide * (2 * hash(seed + i, 3) - 1);
      const r = far * (0.45 + 0.55 * hash(seed + i, 4));
      c.moveTo(at.x + Math.cos(a) * r * t * 0.55, at.y + Math.sin(a) * r * t * 0.55);
      c.lineTo(at.x + Math.cos(a) * r * t, at.y + Math.sin(a) * r * t);
    }
    c.stroke();
  }
}

/** A flash where the blow fell, gone in a blink. */
function flash(c: Ctx, at: Vec, age: number, r: number, len = 0.07): void {
  if (age > len) return;
  c.fillStyle = '#FFF8E2';
  c.beginPath();
  for (let i = 0; i < 12; i += 1) {
    const a = (i * Math.PI) / 6;
    const far = i % 2 ? r * 0.5 : r;
    c.lineTo(at.x + Math.cos(a) * far, at.y + Math.sin(a) * far);
  }
  c.fill();
}

/** Plate broken off a wagon: grey shards, tumbling. */
function shards(c: Ctx, at: Vec, age: number, way: number, seed: number): void {
  const len = 0.45;
  if (age > len) return;
  const t = out(age, len);
  c.globalAlpha = Math.min(1, (len - age) * 7);
  for (let i = 0; i < 5; i += 1) {
    const a = way + 1.5 * (i / 2 - 1) + 0.5 * (hash(seed, i) - 0.5);
    const far = 10 + (24 + 12 * hash(seed + 1, i)) * t;
    c.save();
    c.translate(at.x + Math.cos(a) * far, at.y + Math.sin(a) * far);
    c.rotate(a + t * 6 * (hash(seed + 2, i) - 0.5));
    c.fillStyle = C.navy;
    c.fillRect(-5, -3.5, 10, 7);
    c.fillStyle = i % 2 ? '#C3CED3' : '#F2F6F7';
    c.fillRect(-4, -2.5, 8, 5);
    c.restore();
  }
  c.globalAlpha = 1;
}

/** One chevron, pointing the way `way` goes. */
function chevron(c: Ctx, at: Vec, way: number, size: number): void {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const [colour, width] of [['#14252D', 8], ['#F2B632', 4.5]] as const) {
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.beginPath();
    for (const [x, y] of [[-size * 0.6, -size], [size * 0.5, 0], [-size * 0.6, size]]) {
      c.lineTo(at.x + Math.cos(way) * x - Math.sin(way) * y, at.y + Math.sin(way) * x + Math.cos(way) * y);
    }
    c.stroke();
  }
}

/** Two jaws shut on a wagon that a clasp brake holds. `open` is 1 wide, 0 shut. */
export function drawJaws(c: Ctx, at: Vec, half: number, ang: number, open: number): void {
  c.save();
  c.translate(at.x, at.y);
  c.rotate(ang);
  c.lineCap = 'square';
  c.lineJoin = 'miter';
  for (const [colour, width] of [['#14252D', 7], [C.red, 4]] as const) {
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.beginPath();
    for (const side of [-1, 1]) {
      const x = side * (half + 5 + 12 * open);
      c.moveTo(x - side * 7, -13);
      c.lineTo(x, -13);
      c.lineTo(x, 13);
      c.lineTo(x - side * 7, 13);
    }
    c.stroke();
  }
  c.restore();
}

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

/** With reduced motion a mark is one still shape, bigger for a harder blow, gone
 *  after a moment: a disc for a shoe, a square for a crane, a ring for a cap, a
 *  chevron for a derail wedge, and a small bar for a blow that slid off. */
function stillMark(c: Ctx, at: Vec, m: Mark, way: number): void {
  if (m.kind === 'boost') {
    if (m.age < 0.3) star(c, at, 20);
    return;
  }
  if (m.age > 0.2 || m.kind === 'lay') return;
  const { power, glance } = hardest(m);
  c.fillStyle = m.kind === 'bang' ? 'rgba(245,233,207,0.45)' : 'rgba(245,233,207,0.75)';
  if (glance && m.kind !== 'bang') return c.fillRect(at.x - 7, at.y - 2, 14, 4);
  const r = m.hits.length > 0 ? 6 + 9 * power : 10;
  if (m.kind === 'derail') return chevron(c, at, way, 9);
  if (m.kind === 'thud' || m.kind === 'set') return c.fillRect(at.x - r, at.y - r, 2 * r, 2 * r);
  c.beginPath();
  c.arc(at.x, at.y, m.kind === 'bang' ? m.r : r, 0, Math.PI * 2);
  c.fill();
  if (m.kind === 'bang') ring(c, at, m.r, 3, C.red);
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

/** How a mark is drawn beside what it says itself: the way the blow went and the way
 *  the rails lie there, on the screen, and how much of its show there is room for. */
export interface Scene { way?: number; rail?: number; room?: number; rolling?: Vec }

/** A slung shoe, a wedge or a clasp's jaws on a wagon: sparks the way it went. */
function strikeMark(c: Ctx, at: Vec, m: Mark, way: number, room: number, seed: number): void {
  const { age } = m;
  const { power, glance, cracked } = hardest(m);
  if (glance) {
    // It slid off: a few grey sparks away to one side, and nothing else.
    shower(c, at, age, 3, 26, 0.2, way + (seed % 2 ? 1.1 : -1.1), 0.25, ['#5B6A72', '#F2F6F7'], seed);
  } else if (m.look === 'clasp') {
    for (const side of [-1, 1]) shower(c, at, age, Math.round(5 * room), 22 + 10 * power, 0.24, way + side * (Math.PI / 2), 0.5, ['#A53323', '#FFE7A3'], seed + side);
  } else {
    const p = m.hits.length > 0 ? power : 0.15;
    flash(c, at, age, 9 + 15 * p);
    shower(c, at, age, Math.round((5 + 10 * p) * room), 24 + 28 * p, 0.2 + 0.14 * p, way, 0.85, ['#B9551F', '#FFF0B8'], seed);
    if (p > 0.6 && age < 0.2) {
      c.globalAlpha = 1 - age / 0.2;
      ring(c, at, 10 + 24 * out(age, 0.2), 3, '#FFF8E2');
      c.globalAlpha = 1;
    }
  }
  if (cracked) shards(c, at, age, way, seed);
}

/** A weight coming down: a hard ring, and dust out along the ground. */
function weightMark(c: Ctx, at: Vec, m: Mark, scene: Scene, room: number, seed: number): void {
  const { age } = m;
  const { power, glance, cracked } = hardest(m);
  const ball = m.look === 'ball';
  if (m.look === 'grab') {
    // A wagon put back on the rails: dust along them, both ways.
    if (age < 0.36) {
      const t = out(age, 0.36);
      const rail = scene.rail ?? 0;
      c.fillStyle = '#F3E3C0';
      c.globalAlpha = 0.85 * (1 - age / 0.36);
      for (const side of [-1, 1]) for (const off of [-1, 1]) for (let i = 1; i < 4; i += 1) {
        const [x, y] = [side * (14 + 9 * i * t), off * (12 + 3 * t)];
        c.beginPath();
        c.arc(at.x + Math.cos(rail) * x - Math.sin(rail) * y, at.y + Math.sin(rail) * x + Math.cos(rail) * y, (6 - i) * (0.5 + 0.5 * t), 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
    }
    return;
  }
  const p = glance ? 0 : m.hits.length > 0 ? power : 0.3;
  const len = 0.24 + 0.12 * p;
  const far = glance ? 20 : (ball ? 34 : 26) + 12 * p;
  if (!glance) puffs(c, at, age, 0.45, Math.round((ball ? 9 : 7) * room), far - 6, 6 + 4 * p, '#F3E3C0', seed);
  if (age < len) {
    c.globalAlpha = 1 - (age / len) ** 2;
    const r = 11 + (far - 11) * out(age, len);
    ring(c, at, r, (glance ? 2.5 : (ball ? 7 : 5) + 2 * p) * (1 - 0.6 * (age / len)), C.navy);
    ring(c, at, r, (glance ? 1.2 : (ball ? 4.5 : 3) + 1.5 * p) * (1 - 0.6 * (age / len)), '#FFF8E2');
    c.globalAlpha = 1;
  }
  if (cracked) shards(c, at, age, 0.4, seed);
}

/** A cap going off. Its ring is as wide as the bang truly reaches. */
function bangMark(c: Ctx, at: Vec, m: Mark, room: number, seed: number): void {
  const { age } = m;
  const big = m.look === 'charge';
  const { power } = hardest(m);
  const quick = big ? 0.2 : 0.13;
  const grow = out(age, quick);
  const fade = age < quick ? 1 : Math.max(0, 1 - (age - quick) / 0.28);
  if (fade > 0) {
    c.globalAlpha = fade * (0.3 + 0.2 * power);
    c.fillStyle = age < 0.07 ? '#FFFFFF' : '#FFD98A';
    c.beginPath();
    c.arc(at.x, at.y, m.r * grow, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = fade;
    ring(c, at, m.r * grow, big ? 5 : 3, C.red);
    if (big) ring(c, at, m.r * 0.62 * out(Math.max(0, age - 0.05), quick), 4, '#FFF8E2');
    c.globalAlpha = 1;
  }
  flash(c, at, age, (big ? 30 : 17) * (0.7 + 0.5 * power), big ? 0.12 : 0.08);
  shower(c, at, age, Math.round((big ? 14 : 8) * room), m.r * 0.95, 0.24, 0, Math.PI, [C.redDim, '#FFF0B8'], seed);
  if (big) puffs(c, at, Math.max(0, age - 0.08), 0.5, Math.round(8 * room), m.r * 0.62, m.r * 0.2, C.cream, seed);
  else puffs(c, at, Math.max(0, age - 0.05), 0.36, Math.round(5 * room), m.r * 0.5, m.r * 0.16, C.cream, seed);
}

export function drawMark(c: Ctx, at: Vec, m: Mark, reduced: boolean, scene: Scene = {}): void {
  const way = scene.way ?? -0.7;
  const room = scene.room ?? 1;
  if (reduced) return stillMark(c, at, m, way);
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
  if (m.kind === 'spark') strikeMark(c, at, m, way, room, seed);
  if (m.kind === 'derail') {
    strikeMark(c, at, m, way, room, seed);
    if (age < 0.3 && !hardest(m).glance) chevron(c, { x: at.x + Math.cos(way) * 26 * out(age, 0.12), y: at.y + Math.sin(way) * 26 * out(age, 0.12) }, way, 9);
  }
  if (m.kind === 'thud' || m.kind === 'set') weightMark(c, at, m, scene, room, seed);
  if (m.kind === 'lay' && age < 0.14) ring(c, at, 20 - 12 * (age / 0.14), 2.5, C.red);
  if (m.kind === 'build') puffs(c, at, age, 0.4, 9, 32, 6, '#EBD9B4', seed);
  if (m.kind === 'bang') bangMark(c, at, m, room, seed);
  if (m.kind === 'wreck') {
    flash(c, at, age, 30, 0.08);
    if (age < 0.26) {
      c.globalAlpha = 1 - age / 0.26;
      ring(c, at, 14 + 42 * out(age, 0.26), 4, '#FFF8E2');
      c.globalAlpha = 1;
    }
    puffs(c, at, age, 0.4, 5, 24, 13, C.cream, seed);
    // It was rolling when it broke, so what is left of it rolls on.
    const on = m.wagon === 'loco' ? 30 * out(age, 0.5) : 20 * out(age, 0.4);
    pieces(c, scene.rolling ? { x: at.x + scene.rolling.x * on, y: at.y + scene.rolling.y * on } : at, age, m, seed);
  }
}
