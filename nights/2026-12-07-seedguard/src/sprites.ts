// The towers, the insects, the darts, the pods and the floating numbers.

import { ENEMIES, GRID, TOWERS, cellCentre } from './config.ts';
import { CREAM } from './paint.ts';
import type { Enemy, Vec } from './types.ts';
import type { GameState } from './state.ts';

function drawThorn(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#6fae54';
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4e8a3c';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 9, Math.sin(a) * 9);
    ctx.lineTo(Math.cos(a) * 18, Math.sin(a) * 18);
    ctx.stroke();
  }
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawSundew(ctx: CanvasRenderingContext2D): void {
  ctx.strokeStyle = '#4e8a3c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 16);
  ctx.lineTo(0, -2);
  ctx.stroke();
  ctx.fillStyle = '#c65f74';
  ctx.beginPath();
  ctx.arc(0, -8, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd7e0';
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2 - 0.6;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 11, -8 + Math.sin(a) * 11, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBramble(ctx: CanvasRenderingContext2D): void {
  ctx.strokeStyle = '#7a6a3a';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(-Math.cos(a) * 12, -Math.sin(a) * 12);
    ctx.quadraticCurveTo(0, 0, Math.cos(a) * 12, Math.sin(a) * 12);
    ctx.stroke();
  }
  ctx.fillStyle = '#9fd08a';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawWasp(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8b6f42';
  ctx.beginPath();
  ctx.arc(0, 2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3c3a2a';
  ctx.beginPath();
  ctx.arc(9, -9, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

const GLYPHS: Record<string, (ctx: CanvasRenderingContext2D) => void> = {
  thorn: drawThorn,
  sundew: drawSundew,
  bramble: drawBramble,
  wasp: drawWasp,
};

function drawPips(ctx: CanvasRenderingContext2D, c: Vec, level: number): void {
  for (let i = 0; i < level; i += 1) {
    ctx.fillStyle = CREAM;
    ctx.beginPath();
    ctx.arc(c.x - 12 + i * 8, c.y + 20, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawTower(ctx: CanvasRenderingContext2D, state: GameState, id: number, reduced: boolean, showRange: boolean): void {
  const t = state.towers.find((x) => x.id === id);
  if (!t) return;
  const c = cellCentre(t.cell.col, t.cell.row);
  const bob = reduced ? 0 : Math.sin(state.elapsed * 1.4 + t.id) * 1.2;
  if (state.inspecting === t.id || showRange) {
    ctx.fillStyle = 'rgba(246,226,122,0.16)';
    ctx.beginPath();
    ctx.arc(c.x, c.y, TOWERS[t.key].range * (1 + 0.12 * (t.level - 1)) * GRID.tile, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(c.x, c.y + bob);
  GLYPHS[t.key](ctx);
  ctx.restore();
  drawPips(ctx, c, t.level);
}

function drawHealth(ctx: CanvasRenderingContext2D, e: Enemy, at: Vec): void {
  const w = 22;
  const frac = Math.max(0, e.hp / e.maxHp);
  ctx.fillStyle = 'rgba(60,74,46,0.35)';
  ctx.fillRect(at.x - w / 2, at.y - 15, w, 4);
  ctx.fillStyle = frac > 0.4 ? '#7fc06a' : '#d96a5a';
  ctx.fillRect(at.x - w / 2, at.y - 15, w * frac, 4);
}

export function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, at: Vec, reduced: boolean): void {
  const spec = ENEMIES[e.key];
  const wob = reduced ? 0 : Math.sin(e.dist * 6) * 1.5;
  ctx.save();
  ctx.translate(at.x, at.y + wob);
  if (e.golden) {
    ctx.fillStyle = 'rgba(242,193,78,0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = e.golden ? '#f2c14e' : spec.colour;
  ctx.beginPath();
  ctx.ellipse(0, 0, 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3c4a2e';
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(side * 8, 10);
    ctx.stroke();
  }
  ctx.restore();
  if (e.hp < e.maxHp) drawHealth(ctx, e, at);
}

export function drawShots(ctx: CanvasRenderingContext2D, state: GameState): void {
  for (const s of state.shots) {
    ctx.fillStyle = s.colour;
    ctx.strokeStyle = 'rgba(60,74,46,0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

export function drawPods(ctx: CanvasRenderingContext2D, state: GameState, reduced: boolean): void {
  for (const p of state.pods) {
    const c = cellCentre(p.cell.col, p.cell.row);
    const bob = reduced ? 0 : Math.sin(state.elapsed * 2 + p.id) * 2;
    ctx.globalAlpha = Math.min(1, p.life / 2.5);
    ctx.fillStyle = '#8b664a';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + bob, 7, 11, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7fc06a';
    ctx.beginPath();
    ctx.ellipse(c.x + 5, c.y - 9 + bob, 6, 3, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

export function drawPops(ctx: CanvasRenderingContext2D, state: GameState): void {
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px system-ui, sans-serif';
  for (const p of state.pops) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.colour;
    ctx.fillText(p.text, p.x, p.y);
    ctx.globalAlpha = 1;
  }
}
