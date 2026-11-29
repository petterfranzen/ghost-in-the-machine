import { lift, toCss } from "./colour.js";
import type { Firefly, RGB, Ripple } from "./types.js";

export interface Scene {
  water: RGB;
  target: RGB;
  closeness: number;
  matched: boolean;
  time: number;
  ripples: Ripple[];
  fireflies: Firefly[];
}

export interface Pond { cx: number; cy: number; rx: number; ry: number; }

const STONES = [
  { a: -2.75, k: 1.2, s: 0.075 },
  { a: -2.1, k: 1.36, s: 0.1 },
  { a: -1.35, k: 1.22, s: 0.06 },
  { a: -0.55, k: 1.32, s: 0.09 },
  { a: 0.5, k: 1.24, s: 0.07 },
  { a: 1.25, k: 1.38, s: 0.11 },
  { a: 2.0, k: 1.22, s: 0.065 },
  { a: 2.7, k: 1.32, s: 0.095 },
];

const LILIES = [
  { a: -2.9, k: 0.86, s: 0.05 },
  { a: -1.9, k: 0.78, s: 0.045 },
  { a: -0.9, k: 0.9, s: 0.055 },
  { a: 0.15, k: 0.8, s: 0.045 },
  { a: 1.1, k: 0.88, s: 0.05 },
  { a: 2.1, k: 0.8, s: 0.048 },
];

export function pondShape(w: number, h: number): Pond {
  const rx = Math.min(w * 0.44, h * 0.68);
  return { cx: w * 0.5, cy: h * 0.62, rx, ry: rx * 0.6 };
}

export function drawBoard(ctx: CanvasRenderingContext2D, w: number, h: number, scene: Scene): void {
  const pond = pondShape(w, h);
  drawGround(ctx, w, h);
  drawStones(ctx, pond);
  drawBasin(ctx, pond);
  drawWater(ctx, pond, scene);
  drawRipples(ctx, pond, scene.ripples);
  drawLilies(ctx, pond, scene.time, scene.matched);
  if (scene.matched) drawKoi(ctx, pond, scene.time);
  drawLantern(ctx, w, h, scene);
  drawFireflies(ctx, scene.fireflies, scene.time);
}

function drawGround(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const ground = ctx.createLinearGradient(0, 0, 0, h);
  ground.addColorStop(0, "#0b1529");
  ground.addColorStop(0.55, "#081020");
  ground.addColorStop(1, "#050911");
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, w, h);
}

function drawStones(ctx: CanvasRenderingContext2D, pond: Pond): void {
  for (const stone of STONES) {
    const x = pond.cx + Math.cos(stone.a) * pond.rx * stone.k;
    const y = pond.cy + Math.sin(stone.a) * pond.ry * stone.k;
    ctx.fillStyle = "#16223a";
    ctx.beginPath();
    ctx.ellipse(x, y, pond.rx * stone.s, pond.rx * stone.s * 0.7, stone.a, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBasin(ctx: CanvasRenderingContext2D, pond: Pond): void {
  ellipse(ctx, pond, 1.16, 1.22);
  ctx.fillStyle = "#121b2e";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "rgba(120, 150, 200, 0.35)";
  ctx.stroke();
  ellipse(ctx, pond, 1.04, 1.07);
  ctx.strokeStyle = "rgba(90, 120, 170, 0.22)";
  ctx.stroke();
}

function drawWater(ctx: CanvasRenderingContext2D, pond: Pond, scene: Scene): void {
  ctx.save();
  ellipse(ctx, pond, 1, 1);
  ctx.clip();
  ctx.fillStyle = "#04070f";
  ctx.fill();
  const glow = ctx.createRadialGradient(pond.cx, pond.cy, pond.rx * 0.04, pond.cx, pond.cy, pond.rx * 0.98);
  glow.addColorStop(0, toCss(lift(scene.water, 0.22), 0.96));
  glow.addColorStop(0.65, toCss(scene.water, 0.7));
  glow.addColorStop(1, toCss(scene.water, 0.16));
  ctx.fillStyle = glow;
  ellipse(ctx, pond, 1.02, 1.04);
  ctx.fill();
  drawSheen(ctx, pond, scene.time);
  ctx.restore();
}

function drawSheen(ctx: CanvasRenderingContext2D, pond: Pond, time: number): void {
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = "rgba(210, 230, 255, 0.9)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const y = pond.cy - pond.ry * 0.35 + i * pond.ry * 0.35 + Math.sin(time / 3000 + i) * 3;
    const sway = Math.sin(time / 2600 + i) * pond.rx * 0.2;
    ctx.beginPath();
    ctx.moveTo(pond.cx - pond.rx * 0.6 + sway, y);
    ctx.quadraticCurveTo(pond.cx, y - 6, pond.cx + pond.rx * 0.6 - sway, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawRipples(ctx: CanvasRenderingContext2D, pond: Pond, ripples: Ripple[]): void {
  ctx.save();
  ellipse(ctx, pond, 1, 1);
  ctx.clip();
  for (const ripple of ripples) {
    const t = ripple.age / ripple.life;
    const grow = 1 + t * 3.6;
    ctx.globalAlpha = (1 - t) * 0.5;
    ctx.strokeStyle = "rgba(190, 216, 250, 0.9)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, pond.rx * ripple.size * grow, pond.ry * ripple.size * grow, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawLilies(ctx: CanvasRenderingContext2D, pond: Pond, time: number, matched: boolean): void {
  for (let i = 0; i < LILIES.length; i += 1) {
    const spot = LILIES[i];
    const x = pond.cx + Math.cos(spot.a) * pond.rx * spot.k;
    const y = pond.cy + Math.sin(spot.a) * pond.ry * spot.k;
    const r = pond.rx * spot.s;
    ctx.fillStyle = "#1c3a2d";
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.72, spot.a, 0, Math.PI * 2);
    ctx.fill();
    if (matched && i % 2 === 0) drawBloom(ctx, { x, y, r, time });
  }
}

interface Bloom { x: number; y: number; r: number; time: number; }

function drawBloom(ctx: CanvasRenderingContext2D, bloom: Bloom): void {
  const open = 1 + Math.sin(bloom.time / 900) * 0.06;
  ctx.fillStyle = "rgba(242, 244, 252, 0.85)";
  ctx.beginPath();
  ctx.arc(bloom.x, bloom.y, bloom.r * 0.5 * open, 0, Math.PI * 2);
  ctx.fill();
}

function drawKoi(ctx: CanvasRenderingContext2D, pond: Pond, time: number): void {
  for (let i = 0; i < 2; i += 1) drawKoiAt(ctx, pond, time / 3400 + i * Math.PI, i);
}

function drawKoiAt(ctx: CanvasRenderingContext2D, pond: Pond, angle: number, index: number): void {
  const x = pond.cx + Math.cos(angle) * pond.rx * 0.6;
  const y = pond.cy + Math.sin(angle) * pond.ry * 0.5;
  const s = pond.rx * 0.07;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(Math.cos(angle + 0.2) >= 0 ? 1 : -1, 1);
  ctx.fillStyle = index === 0 ? "rgba(246, 234, 212, 0.95)" : "rgba(240, 202, 218, 0.95)";
  ctx.beginPath();
  ctx.ellipse(0, 0, s, s * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-s * 0.9, 0);
  ctx.lineTo(-s * 1.7, -s * 0.5);
  ctx.lineTo(-s * 1.7, s * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLantern(ctx: CanvasRenderingContext2D, w: number, h: number, scene: Scene): void {
  const x = w * 0.5;
  const y = h * 0.2;
  const r = Math.min(w, h) * 0.075;
  ctx.strokeStyle = "rgba(150, 170, 210, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.lineTo(x, y - r);
  ctx.stroke();
  const halo = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 2.6);
  halo.addColorStop(0, toCss(lift(scene.target, 0.2), 0.5));
  halo.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = toCss(lift(scene.target, 0.25), 0.98);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  const ring = { x, y, radius: r * 1.5, closeness: scene.closeness, matched: scene.matched };
  drawRing(ctx, ring);
  if (scene.matched) drawRestingFly(ctx, { ...ring, time: scene.time });
}

// A settled pond earns a visitor: one firefly walks the lantern rim, slowly.
interface Rim { x: number; y: number; radius: number; time: number; }

function drawRestingFly(ctx: CanvasRenderingContext2D, rim: Rim): void {
  const angle = rim.time / 5200;
  const fx = rim.x + Math.cos(angle) * rim.radius;
  const fy = rim.y + Math.sin(angle) * rim.radius;
  const pulse = 0.6 + 0.4 * Math.sin(rim.time / 620);
  const halo = ctx.createRadialGradient(fx, fy, 0, fx, fy, 11);
  halo.addColorStop(0, `rgba(244, 232, 168, ${0.5 * pulse})`);
  halo.addColorStop(1, "rgba(244, 232, 168, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(fx, fy, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(250, 242, 190, ${pulse})`;
  ctx.beginPath();
  ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

interface Ring { x: number; y: number; radius: number; closeness: number; matched: boolean; }

function drawRing(ctx: CanvasRenderingContext2D, ring: Ring): void {
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(120, 150, 200, 0.25)";
  ctx.beginPath();
  ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = ring.matched ? "#a8f0d8" : "#7fd6c0";
  ctx.beginPath();
  ctx.arc(ring.x, ring.y, ring.radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ring.closeness);
  ctx.stroke();
}

function drawFireflies(ctx: CanvasRenderingContext2D, flies: Firefly[], time: number): void {
  for (const fly of flies) {
    const y = fly.y + Math.sin(time / 1400 + fly.phase) * fly.bob;
    const pulse = 0.55 + 0.45 * Math.sin(time / 700 + fly.phase);
    ctx.fillStyle = `rgba(240, 226, 150, ${0.55 * pulse})`;
    ctx.beginPath();
    ctx.arc(fly.x, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
    const halo = ctx.createRadialGradient(fly.x, y, 0, fly.x, y, 12);
    halo.addColorStop(0, `rgba(240, 226, 150, ${0.28 * pulse})`);
    halo.addColorStop(1, "rgba(240, 226, 150, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(fly.x, y, 12, 0, Math.PI * 2);
    ctx.fill();
  }
}

function ellipse(ctx: CanvasRenderingContext2D, pond: Pond, kx: number, ky: number): void {
  ctx.beginPath();
  ctx.ellipse(pond.cx, pond.cy, pond.rx * kx, pond.ry * ky, 0, 0, Math.PI * 2);
}
