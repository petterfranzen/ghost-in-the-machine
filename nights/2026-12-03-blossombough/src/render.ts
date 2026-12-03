import { WORLD, LAUNCHER, GRAVITY } from './world.js';
import type { Blossom, Bough, GameState, Mote, Vec } from './types.js';

const SKY_TOP = '#b7dff0';
const SKY_MID = '#dff1ea';
const SKY_BOT = '#fdf3e0';
const HILL = '#cfe6d4';
const BARK_DARK = '#6b4226';
const BARK = '#8a5a34';
const LEAF = '#78b25f';
const LEAF_DARK = '#568a44';
const PETAL = '#ff9ec4';
const PETAL_CLOSED = '#f6b9cf';
const PETAL_EDGE = '#ffd9e7';
const GOLD = '#ffcc4d';
const GOLD_DORMANT = '#f0d79a';
const WHITE = '#ffffff';
const MOTE = '#fff7da';
const MOTE_GLOW = '#ffe9a0';

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  s: number;
  a: number;
}

let petals: Petal[] = [];

function rnd(lo: number, hi: number): number {
  return lo + Math.random() * (hi - lo);
}

function seedPetals(): void {
  petals = [];
  for (let i = 0; i < 16; i += 1) {
    petals.push({ x: rnd(0, WORLD.w), y: rnd(-90, WORLD.h + 90), vx: rnd(-14, 14), vy: rnd(8, 20), s: rnd(1.6, 3.2), a: rnd(0.2, 0.5) });
  }
}

// Painted across the whole canvas (device pixels, identity transform) so the
// letterbox beside the fixed 400x720 world never shows as bare bands.
export function backdrop(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, SKY_TOP);
  g.addColorStop(0.5, SKY_MID);
  g.addColorStop(1, SKY_BOT);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = HILL;
  ctx.beginPath();
  ctx.ellipse(w * 0.2, h - h * 0.12, w * 0.55, h * 0.17, 0, 0, Math.PI * 2);
  ctx.ellipse(w * 0.84, h - h * 0.085, w * 0.48, h * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();
}

function ambientPetal(ctx: CanvasRenderingContext2D, p: Petal, t: number): void {
  const x = p.x;
  const span = WORLD.h + 180;
  const y = (((p.y + t * p.vy + 90) % span) + span) % span - 90;
  ctx.save();
  ctx.globalAlpha = p.a;
  ctx.fillStyle = PETAL_EDGE;
  ctx.beginPath();
  ctx.ellipse(Math.round(x), Math.round(y), p.s, p.s * 0.6, Math.sin(t + p.x) * 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBough(ctx: CanvasRenderingContext2D, bough: Bough): void {
  ctx.lineCap = 'round';
  for (const s of bough.segments) {
    ctx.strokeStyle = BARK_DARK;
    ctx.lineWidth = s.thick + 3;
    ctx.beginPath();
    ctx.moveTo(s.ax, s.ay);
    ctx.lineTo(s.bx, s.by);
    ctx.stroke();
  }
  for (const s of bough.segments) {
    ctx.strokeStyle = BARK;
    ctx.lineWidth = s.thick;
    ctx.beginPath();
    ctx.moveTo(s.ax, s.ay);
    ctx.lineTo(s.bx, s.by);
    ctx.stroke();
  }
}

function leaf(ctx: CanvasRenderingContext2D, l: { x: number; y: number; r: number; rot: number }): void {
  ctx.save();
  ctx.translate(Math.round(l.x), Math.round(l.y));
  ctx.rotate(l.rot);
  ctx.fillStyle = LEAF_DARK;
  ctx.beginPath();
  ctx.ellipse(0, 0, l.r + 1.2, l.r * 0.55 + 1.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = LEAF;
  ctx.beginPath();
  ctx.ellipse(0, 0, l.r, l.r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function flowerColours(b: Blossom): { petal: string; centre: string; glow: string | null } {
  if (b.kind === 'golden') {
    const stirred = b.open && !b.awake;
    return {
      petal: b.awake ? GOLD : stirred ? '#f6c163' : GOLD_DORMANT,
      centre: b.awake ? '#fff0b0' : '#e6cf93',
      glow: b.awake ? 'rgba(255,214,110,0.55)' : stirred ? 'rgba(246,193,99,0.35)' : null,
    };
  }
  if (b.kind === 'white') {
    return { petal: b.revealed ? WHITE : '#e4eef1', centre: '#ffe6a0', glow: b.revealed ? 'rgba(255,255,255,0.5)' : null };
  }
  return { petal: b.open ? PETAL : PETAL_CLOSED, centre: '#ff7fae', glow: null };
}

function flower(ctx: CanvasRenderingContext2D, b: Blossom): void {
  const c = flowerColours(b);
  ctx.save();
  ctx.translate(Math.round(b.x), Math.round(b.y));
  if (c.glow) {
    ctx.fillStyle = c.glow;
    ctx.beginPath();
    ctx.arc(0, 0, b.r + 5 + b.lit * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  const scale = b.open || b.awake || b.revealed ? 1 : 0.72;
  ctx.fillStyle = c.petal;
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 + b.phase;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * b.r * 0.62 * scale, Math.sin(a) * b.r * 0.62 * scale, b.r * 0.5 * scale, b.r * 0.38 * scale, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = c.centre;
  ctx.beginPath();
  ctx.arc(0, 0, b.r * 0.34 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBlossoms(ctx: CanvasRenderingContext2D, bough: Bough): void {
  for (const l of bough.leaves) leaf(ctx, l);
  for (const b of bough.blossoms) flower(ctx, b);
}

function previewPath(state: GameState): Vec[] {
  const pts: Vec[] = [];
  let x = LAUNCHER.x;
  let y = LAUNCHER.y;
  let vx = Math.sin(state.aim.angle) * 545;
  let vy = Math.cos(state.aim.angle) * 545;
  for (let i = 0; i < 26; i += 1) {
    const dt = 0.03;
    vy += GRAVITY * dt;
    vx += state.wind * dt;
    x += vx * dt;
    y += vy * dt;
    if (y > WORLD.h || x < 0 || x > WORLD.w) break;
    pts.push({ x, y });
  }
  return pts;
}

function drawAim(ctx: CanvasRenderingContext2D, state: GameState): void {
  if (state.phase !== 'aim') return;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const pts = previewPath(state);
  for (let i = 0; i < pts.length; i += 2) {
    ctx.beginPath();
    ctx.arc(pts[i].x, pts[i].y, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLauncher(ctx: CanvasRenderingContext2D, state: GameState): void {
  ctx.save();
  ctx.fillStyle = '#c68a4e';
  ctx.beginPath();
  ctx.arc(LAUNCHER.x, LAUNCHER.y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath();
  ctx.arc(LAUNCHER.x, LAUNCHER.y, 9, 0, Math.PI * 2);
  ctx.fill();
  if (state.phase === 'aim') {
    ctx.strokeStyle = 'rgba(255,247,218,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(LAUNCHER.x, LAUNCHER.y);
    ctx.lineTo(LAUNCHER.x + Math.sin(state.aim.angle) * 26, LAUNCHER.y + Math.cos(state.aim.angle) * 26);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMote(ctx: CanvasRenderingContext2D, mote: Mote): void {
  if (!mote.active) return;
  ctx.save();
  ctx.fillStyle = 'rgba(255,236,170,0.35)';
  for (let i = 0; i < mote.trail.length; i += 1) {
    const p = mote.trail[i];
    ctx.globalAlpha = (i / mote.trail.length) * 0.4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, mote.r * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.fillStyle = MOTE_GLOW;
  ctx.beginPath();
  ctx.arc(Math.round(mote.x), Math.round(mote.y), mote.r + 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = MOTE;
  ctx.beginPath();
  ctx.arc(Math.round(mote.x), Math.round(mote.y), mote.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function draw(ctx: CanvasRenderingContext2D, state: GameState): void {
  if (petals.length === 0) seedPetals();
  drawBough(ctx, state.bough);
  drawBlossoms(ctx, state.bough);
  for (const p of petals) ambientPetal(ctx, p, state.time * (state.reduced ? 0.35 : 1));
  drawAim(ctx, state);
  drawLauncher(ctx, state);
  drawMote(ctx, state.mote);
}

export function moteSpeed(mote: Mote): number {
  return Math.hypot(mote.vx, mote.vy);
}
