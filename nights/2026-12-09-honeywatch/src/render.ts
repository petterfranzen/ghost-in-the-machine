// Everything you see, drawn from the world. It only asks for a pen with the
// few calls Phaser's Graphics has, so the tests can hand it a stub.

import { COLOURS, HIVE, LURE, PEST, VIEW } from './config.ts';
import { beeAt } from './update.ts';
import { cloverRadius, smokerRadius } from './upgrades.ts';
import type { World } from './types.ts';

export interface Pen {
  clear(): Pen;
  fillStyle(color: number, alpha?: number): Pen;
  lineStyle(width: number, color: number, alpha?: number): Pen;
  fillRect(x: number, y: number, w: number, h: number): Pen;
  fillRoundedRect(x: number, y: number, w: number, h: number, r: number): Pen;
  fillCircle(x: number, y: number, r: number): Pen;
  fillEllipse(x: number, y: number, w: number, h: number): Pen;
  strokeCircle(x: number, y: number, r: number): Pen;
  lineBetween(x1: number, y1: number, x2: number, y2: number): Pen;
}

export interface Tuft {
  x: number;
  y: number;
  len: number;
}

/** Honey reads green, then amber, then red, as a hive is eaten into. */
function honeyColour(frac: number): number {
  if (frac > 0.6) return 0x7fb04a;
  if (frac > 0.3) return 0xe0a63a;
  return 0xd4553f;
}

const BAND = 74;

function drawField(pen: Pen, w: World, tufts: Tuft[]): void {
  pen.fillStyle(COLOURS.meadow, 1).fillRect(0, 0, w.w, w.h);
  pen.fillStyle(COLOURS.mown, 1);
  for (let y = 0; y < w.h; y += BAND * 2) pen.fillRect(0, y, w.w, BAND);
  const clover = cloverRadius(w);
  if (clover > 0) {
    pen.fillStyle(COLOURS.clover, 0.34);
    for (const hive of w.hives) pen.fillCircle(hive.x, hive.y, clover);
  }
  pen.lineStyle(2, COLOURS.tuft, 0.75);
  for (const tuft of tufts) pen.lineBetween(tuft.x, tuft.y, tuft.x + tuft.len * 0.4, tuft.y - tuft.len);
}

function drawHives(pen: Pen, w: World): void {
  for (const hive of w.hives) {
    const frac = Math.max(0, Math.min(1, hive.honey / hive.max));
    pen.fillStyle(0x2c3a22, 0.09).fillEllipse(hive.x, hive.y + 20, HIVE.radius * 2.1, 9);
    pen.fillStyle(COLOURS.hive, 1).fillRoundedRect(hive.x - 24, hive.y - 26, 48, 52, 7);
    pen.fillStyle(COLOURS.hiveEdge, 1).fillRoundedRect(hive.x - 28, hive.y - 31, 56, 9, 4);
    pen.fillStyle(COLOURS.entrance, 1).fillRoundedRect(hive.x - 7, hive.y + 8, 14, 9, 3);
    pen.fillStyle(0xfffdf6, 0.55).fillRoundedRect(hive.x - 22, hive.y - 44, 44, 6, 3);
    pen.fillStyle(honeyColour(frac), 1).fillRoundedRect(hive.x - 22, hive.y - 44, 44 * frac, 6, 3);
    if (hive.bitten) {
      pen.lineStyle(3, COLOURS.hurt, 0.7).strokeCircle(hive.x, hive.y - 4, HIVE.radius + 12);
    }
  }
}

function drawFlowers(pen: Pen, w: World, calm: boolean): void {
  for (const f of w.flowers) {
    const petal = COLOURS.petal[f.kind % COLOURS.petal.length];
    if (f.open <= 0.02) {
      pen.fillStyle(COLOURS.stem, 0.9).fillRect(f.x - 1, f.y - 3, 2, 4);
      pen.fillStyle(petal, 0.8).fillCircle(f.x, f.y - 5, 2.2);
      continue;
    }
    const size = (3.2 + f.open * 1.4) * (calm || f.pulse <= 0 ? 1 : 1 + f.pulse * 0.5);
    pen.fillStyle(COLOURS.stem, 1).fillRect(f.x - 1, f.y - 2, 2, 8);
    pen.fillStyle(petal, 1);
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 + f.kind;
      pen.fillCircle(f.x + Math.cos(a) * size, f.y - 3 + Math.sin(a) * size, size * 0.72);
    }
    pen.fillStyle(COLOURS.heart, 1).fillCircle(f.x, f.y - 3, size * 0.55);
  }
}

function drawMotes(pen: Pen, w: World): void {
  for (const m of w.motes) {
    const fade = Math.min(1, m.life / 3);
    pen.fillStyle(COLOURS.nectar, 0.85 * fade).fillCircle(m.x, m.y, 3.4);
    pen.fillStyle(0xfffdf6, 0.7 * fade).fillCircle(m.x, m.y, 1.4);
  }
}

/** Pests and bees are drawn bigger on a phone, where the field is small to read. */
function viewScale(w: World): number {
  return w.w < VIEW.narrow ? VIEW.phoneScale : 1;
}

/** The three puffs of an aphid cloud: one table, so a silhouette and its rim agree. */
const APHID_PUFFS = [
  { dx: 0, dy: 0, r: 1 },
  { dx: -1.1, dy: -0.5, r: 0.7 },
  { dx: 1.1, dy: 0.4, r: 0.7 },
];

function drawPest(pen: Pen, w: World, index: number): void {
  const p = w.pests[index];
  const profile = PEST[p.kind];
  const r = profile.radius * viewScale(w);
  pen.fillStyle(0x2c3a22, 0.12).fillEllipse(p.x, p.y + r * 0.6, r * 2.2, r * 0.9);
  if (p.kind === 'beetle') {
    pen.fillStyle(COLOURS.pestOutline, 1).fillEllipse(p.x, p.y, r * 2.3 + 4, r * 1.7 + 4);
    pen.fillStyle(profile.body, 1).fillEllipse(p.x, p.y, r * 2.3, r * 1.7);
    pen.fillStyle(profile.trim, 1).fillRect(p.x - r * 1.05, p.y - r * 0.15, r * 2.1, r * 0.3);
    pen.lineStyle(1.5, profile.trim, 1);
    pen.lineBetween(p.x - r * 0.6, p.y - r * 0.9, p.x - r * 1.1, p.y - r * 1.6);
    pen.lineBetween(p.x + r * 0.6, p.y - r * 0.9, p.x + r * 1.1, p.y - r * 1.6);
    return;
  }
  // An aphid cloud: a dark rim behind, then the body puffs on top of it.
  pen.fillStyle(COLOURS.pestOutline, 1);
  for (const puff of APHID_PUFFS) pen.fillCircle(p.x + puff.dx * r, p.y + puff.dy * r, puff.r * r + 2);
  pen.fillStyle(profile.body, 1);
  for (const puff of APHID_PUFFS) pen.fillCircle(p.x + puff.dx * r, p.y + puff.dy * r, puff.r * r);
  pen.fillStyle(profile.trim, 0.85).fillCircle(p.x - r * 0.3, p.y + r * 0.3, r * 0.5);
}

function drawBee(pen: Pen, x: number, y: number, angle: number, scale: number): void {
  const wobble = Math.sin(angle * 3) * 1.2;
  pen.fillStyle(COLOURS.wing, 0.85).fillEllipse(x, y - 4 * scale + wobble, 8 * scale, 5 * scale);
  pen.fillStyle(COLOURS.bee, 1).fillEllipse(x, y, 9 * scale, 7 * scale);
  pen.fillStyle(COLOURS.beeTrim, 1).fillRect(x - 1.6 * scale, y - 3.5 * scale, 3.2 * scale, 7 * scale);
}

function drawBees(pen: Pen, w: World): void {
  const scale = viewScale(w);
  for (const bee of w.bees) {
    const at = beeAt(w, bee);
    drawBee(pen, at.x, at.y, bee.angle, scale);
  }
}

function drawKeeper(pen: Pen, w: World): void {
  const { x, y } = w.keeper;
  const smoke = smokerRadius(w);
  if (smoke > 0) {
    pen.fillStyle(COLOURS.puff, 0.1).fillCircle(x, y, smoke);
    pen.lineStyle(2, COLOURS.puff, 0.22).strokeCircle(x, y, smoke);
  }
  const lured = w.pests.some((p) => p.lured);
  if (lured) pen.lineStyle(2, 0xfffdf6, 0.16).strokeCircle(x, y, LURE.radius);
  pen.fillStyle(0x2c3a22, 0.16).fillEllipse(x, y + 12, 24, 8);
  pen.fillStyle(0xfffdf6, 0.9).fillEllipse(x, y - 9, 26, 8);
  pen.fillStyle(COLOURS.hat, 1).fillEllipse(x, y - 12, 20, 11);
  pen.fillStyle(COLOURS.skin, 1).fillCircle(x, y - 4, 6);
  pen.fillStyle(COLOURS.veil, 0.75).fillEllipse(x, y - 4, 15, 15);
  pen.fillStyle(COLOURS.keeper, 1).fillRoundedRect(x - 8, y + 1, 16, 15, 6);
}

function drawPuffs(pen: Pen, w: World, calm: boolean): void {
  if (calm) return;
  for (const p of w.puffs) {
    const t = p.age / p.life;
    pen.fillStyle(COLOURS.puff, 0.5 * (1 - t)).fillCircle(p.x, p.y, p.r * (0.6 + t * 1.6));
  }
}

/** All of it, in one pass. */
export function drawWorld(pen: Pen, w: World, tufts: Tuft[], calm: boolean): void {
  pen.clear();
  drawField(pen, w, tufts);
  drawHives(pen, w);
  drawFlowers(pen, w, calm);
  drawMotes(pen, w);
  w.pests.forEach((_, i) => drawPest(pen, w, i));
  drawBees(pen, w);
  drawKeeper(pen, w);
  drawPuffs(pen, w, calm);
}
