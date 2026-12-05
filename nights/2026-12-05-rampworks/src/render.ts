import { BALL_R } from './physics.js';
import { PAL } from './palette.js';
import type { Game } from './game.js';
import { VIEW } from './types.js';
import type { Plank, Stone, Vec } from './types.js';

const W = VIEW.w;
const H = VIEW.h;

export interface RenderState {
  draft: Plank | null;
  ground: readonly Vec[];
  goal: Vec;
  reduced: boolean;
}

function sky(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, PAL.skyTop);
  g.addColorStop(1, PAL.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function hills(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = PAL.hillFar;
  ctx.beginPath();
  ctx.moveTo(-40, 300);
  ctx.quadraticCurveTo(180, 180, 420, 290);
  ctx.quadraticCurveTo(660, 380, 960, 250);
  ctx.lineTo(960, H);
  ctx.lineTo(-40, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PAL.hillMid;
  ctx.beginPath();
  ctx.moveTo(-40, 400);
  ctx.quadraticCurveTo(260, 320, 520, 400);
  ctx.quadraticCurveTo(760, 460, 960, 380);
  ctx.lineTo(960, H);
  ctx.lineTo(-40, H);
  ctx.closePath();
  ctx.fill();
}

function terrain(ctx: CanvasRenderingContext2D, pts: readonly Vec[]): void {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = PAL.soilDark;
  ctx.lineWidth = 40;
  stroke(ctx, pts);
  ctx.strokeStyle = PAL.soil;
  ctx.lineWidth = 30;
  stroke(ctx, pts);
  ctx.strokeStyle = PAL.grassDark;
  ctx.lineWidth = 16;
  stroke(ctx, pts);
  ctx.strokeStyle = PAL.grass;
  ctx.lineWidth = 10;
  ctx.translate(0, -3);
  stroke(ctx, pts);
  ctx.translate(0, 3);
}

function stroke(ctx: CanvasRenderingContext2D, pts: readonly Vec[]): void {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
}

function pocket(ctx: CanvasRenderingContext2D, goal: Vec): void {
  ctx.fillStyle = PAL.pocketRim;
  ctx.beginPath();
  ctx.arc(goal.x, goal.y, 26, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = PAL.pocket;
  ctx.beginPath();
  ctx.arc(goal.x, goal.y + 2, 20, Math.PI, 0);
  ctx.fill();
}

function ramp(ctx: CanvasRenderingContext2D, plank: Plank, ghost: boolean): void {
  const { a, b } = plank;
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  ctx.save();
  ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
  ctx.rotate(ang);
  ctx.globalAlpha = ghost ? 0.45 : 1;
  ctx.fillStyle = PAL.wood;
  ctx.strokeStyle = PAL.woodEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, -len / 2, -5, len, 14, 6);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function pebble(ctx: CanvasRenderingContext2D, pos: Vec, held: boolean): void {
  ctx.fillStyle = 'rgba(60,60,60,0.18)';
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y + BALL_R, BALL_R * 1.1, BALL_R * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(pos.x - 4, pos.y - 5, 2, pos.x, pos.y, BALL_R);
  g.addColorStop(0, PAL.pebbleLight);
  g.addColorStop(1, PAL.pebble);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  if (held) {
    ctx.strokeStyle = PAL.ink;
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, BALL_R + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function stones(ctx: CanvasRenderingContext2D, list: readonly Stone[]): void {
  for (const s of list) {
    ctx.fillStyle = PAL.stone;
    ctx.strokeStyle = PAL.stoneEdge;
    ctx.lineWidth = 3;
    roundRect(ctx, s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 8);
    ctx.fill();
    ctx.stroke();
  }
}

export function render(ctx: CanvasRenderingContext2D, game: Game, s: RenderState): void {
  ctx.clearRect(0, 0, W, H);
  sky(ctx);
  ctx.save();
  ctx.translate(0, VIEW.worldY);
  hills(ctx);
  terrain(ctx, s.ground);
  pocket(ctx, s.goal);
  stones(ctx, game.stones);
  for (const plank of game.drawnPlanks) ramp(ctx, plank, false);
  if (s.draft) ramp(ctx, s.draft, true);
  pebble(ctx, game.ballPos, game.phase === 'plan');
  ctx.restore();
}
