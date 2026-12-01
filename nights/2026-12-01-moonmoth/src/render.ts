import { Star, View, paintSky, paintStars, screenX, screenY } from './background.js';
import { Leaf, MothState } from './types.js';
import { World } from './world.js';
import { MOON_ALT } from './config.js';

export interface Scene {
  ctx: CanvasRenderingContext2D;
  view: View;
  world: World;
  stars: Star[];
  clock: number;
  reduced: boolean;
}

export function drawScene(scene: Scene): void {
  const { ctx, view } = scene;
  paintSky(ctx, view.w, view.h);
  paintStars(ctx, view, scene.stars, scene.clock);
  paintThermals(scene);
  paintMoon(scene);
  paintBranches(scene);
  for (const leaf of scene.world.leaves) paintLeaf(scene, leaf);
  paintMotes(scene);
  paintBat(scene);
  if (scene.world.visitor > 0) paintVisitor(scene);
  paintMoth(scene, scene.world.moth, false);
  paintRings(scene);
}

function paintThermals(scene: Scene): void {
  const { ctx, view, world, clock } = scene;
  for (const t of world.sky.thermals) {
    const cx = screenX(view, t.x);
    const top = screenY(view, t.y1);
    const bot = screenY(view, t.y0);
    const hw = t.halfWidth * view.spanX;
    const mid = (top + bot) / 2;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(cx, mid);
    ctx.scale(1, (bot - top) / (hw * 2.2));
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, hw * 1.15);
    g.addColorStop(0, 'rgba(255, 190, 110, 0.22)');
    g.addColorStop(0.6, 'rgba(255, 170, 90, 0.10)');
    g.addColorStop(1, 'rgba(255, 160, 80, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, hw * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    paintRisers(scene, t.x, t.y0, t.y1, clock);
  }
}

function paintRisers(scene: Scene, tx: number, y0: number, y1: number, clock: number): void {
  const { ctx, view } = scene;
  ctx.fillStyle = 'rgba(255, 208, 140, 0.5)';
  for (let i = 0; i < 5; i += 1) {
    const seed = i * 0.37;
    const rise = (clock * 0.12 + seed) % 1;
    const y = y0 + (y1 - y0) * rise;
    const x = tx + Math.sin(seed * 9 + clock * 0.5) * 0.03;
    ctx.fillRect(screenX(view, x), screenY(view, y), 2, 2);
  }
}

function paintMoon(scene: Scene): void {
  const { ctx, view, world, clock } = scene;
  const cx = screenX(view, 0.5);
  const cy = screenY(view, MOON_ALT);
  const r = Math.min(Math.min(view.spanX, view.spanY) * 0.15, Math.max(26, cy - 88));
  const glow = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 3.4);
  const breathe = scene.reduced ? 0 : Math.sin(clock * 0.5) * 0.05;
  glow.addColorStop(0, `rgba(255, 244, 214, ${0.5 + world.progress * 0.25 + breathe})`);
  glow.addColorStop(0.4, 'rgba(240, 225, 180, 0.16)');
  glow.addColorStop(1, 'rgba(230, 220, 180, 0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#f4eccb';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(206, 194, 150, 0.55)';
  crater(ctx, cx - r * 0.32, cy - r * 0.24, r * 0.22);
  crater(ctx, cx + r * 0.28, cy + r * 0.1, r * 0.16);
  crater(ctx, cx - r * 0.05, cy + r * 0.34, r * 0.13);
}

function crater(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(Math.round(x), Math.round(y), Math.round(r), 0, Math.PI * 2);
  ctx.fill();
}

function paintBranches(scene: Scene): void {
  const { ctx, view, world } = scene;
  for (const b of world.sky.branches) {
    const sy = screenY(view, b.y);
    const barH = Math.max(6, view.h * 0.012);
    ctx.fillStyle = '#0d1526';
    roundBar(ctx, view.padX * 0.3, sy - barH / 2, screenX(view, b.gapStart) - view.padX * 0.3, barH);
    roundBar(ctx, screenX(view, b.gapEnd), sy - barH / 2, view.w - view.padX * 0.3 - screenX(view, b.gapEnd), barH);
    ctx.fillStyle = 'rgba(120, 150, 200, 0.18)';
    ctx.fillRect(view.padX * 0.3, sy - barH / 2, view.w * 0.94, 1);
  }
}

function roundBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  if (w <= 0) return;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function paintLeaf(scene: Scene, leaf: Leaf): void {
  const { ctx, view } = scene;
  const cx = screenX(view, leaf.x);
  const cy = screenY(view, leaf.y) + Math.sin(leaf.phase * 1.6 + leaf.scatter * 4) * 3;
  const r = 7 * leaf.size;
  ctx.fillStyle = leaf.scatter > 0 ? '#8fae7c' : '#6f8f66';
  ctx.beginPath();
  ctx.ellipse(cx, cy, r, r * 0.5, leaf.phase * 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(200, 220, 180, 0.35)';
  ctx.fillRect(cx - 2, cy - 1, 4, 1);
}

function paintMotes(scene: Scene): void {
  const { ctx, view, world } = scene;
  for (const m of world.motes) {
    const a = Math.max(0, Math.min(1, m.life / m.max)) * 0.7;
    ctx.fillStyle = m.kind > 0 ? `rgba(255, 214, 150, ${a})` : `rgba(200, 214, 245, ${a * 0.7})`;
    ctx.fillRect(screenX(view, m.x), screenY(view, m.y), 2, 2);
  }
}

function paintBat(scene: Scene): void {
  const bat = scene.world.sky.bat;
  if (!bat) return;
  const { ctx, view, clock } = scene;
  const bx = screenX(view, scene.world.batHere());
  const by = screenY(view, bat.y);
  const flap = Math.sin(clock * 7) * 0.5;
  ctx.fillStyle = '#0a0f1e';
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.quadraticCurveTo(bx - 12, by - 8 * flap - 2, bx - 18, by + 3);
  ctx.quadraticCurveTo(bx - 10, by + 1, bx, by + 4);
  ctx.quadraticCurveTo(bx + 10, by + 1, bx + 18, by + 3);
  ctx.quadraticCurveTo(bx + 12, by - 8 * flap - 2, bx, by);
  ctx.fill();
}

function paintVisitor(scene: Scene): void {
  const { world, clock } = scene;
  const x = world.moth.x + 0.08 + Math.sin(clock * 0.7) * 0.02;
  const y = world.moth.y + 0.04;
  paintMoth(scene, { ...world.moth, x, y }, true);
}

function paintMoth(scene: Scene, moth: MothState, pale: boolean): void {
  const { ctx, view } = scene;
  const cx = screenX(view, moth.x);
  const cy = screenY(view, moth.y);
  const flap = moth.wing > 0 ? moth.wing : 0.35;
  const body = pale ? '#e8eefc' : '#f2d9a6';
  const wing = pale ? '#c3d0ef' : '#e9a86a';
  const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 34);
  glow.addColorStop(0, pale ? 'rgba(210, 224, 255, 0.55)' : 'rgba(255, 244, 226, 0.55)');
  glow.addColorStop(0.55, pale ? 'rgba(190, 208, 255, 0.2)' : 'rgba(255, 226, 180, 0.18)');
  glow.addColorStop(1, 'rgba(255, 220, 170, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.fill();
  paintWings(ctx, cx, cy, wing, flap);
  ctx.fillStyle = body;
  ctx.fillRect(cx - 3, cy - 5, 6, 12);
  ctx.strokeStyle = body;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 5);
  ctx.lineTo(cx - 4, cy - 11);
  ctx.moveTo(cx, cy - 5);
  ctx.lineTo(cx + 4, cy - 11);
  ctx.stroke();
}

function paintWings(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  color: string,
  flap: number,
): void {
  const spread = 13 + flap * 4;
  const drop = 7 - flap * 6;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 1);
  ctx.quadraticCurveTo(cx - spread, cy - 4 - drop, cx - spread - 4, cy + 3);
  ctx.quadraticCurveTo(cx - 8, cy + 4, cx, cy + 3);
  ctx.moveTo(cx, cy - 1);
  ctx.quadraticCurveTo(cx + spread, cy - 4 - drop, cx + spread + 4, cy + 3);
  ctx.quadraticCurveTo(cx + 8, cy + 4, cx, cy + 3);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(28, 22, 20, 0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function paintRings(scene: Scene): void {
  const { ctx, view, world } = scene;
  for (const r of world.rings) {
    const cx = screenX(view, r.x);
    const cy = screenY(view, r.y);
    const rad = (1 - r.life) * 34 + 4;
    ctx.strokeStyle = `rgba(255, 230, 180, ${r.life * 0.5})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
  }
}

