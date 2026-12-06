import { BALL_R, PLANK } from './physics.js';
import { PAL } from './palette.js';
import type { Game } from './game.js';
import type { Draft } from './input.js';
import { VIEW } from './types.js';
import type { Plank, Stone, Vec } from './types.js';

const W = VIEW.w;
const H = VIEW.h;

export interface RenderState {
  draft: Draft | null;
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

/**
 * The hill is filled *below* its polyline, and the grass is stroked inside
 * that fill, so the drawn surface is the polyline itself: exactly where the
 * physics slabs put their top faces (physics.ts `leg`).
 */
function terrain(ctx: CanvasRenderingContext2D, pts: readonly Vec[]): void {
  ctx.save();
  outline(ctx, pts);
  ctx.fillStyle = PAL.soil;
  ctx.fill();
  ctx.clip();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = PAL.soilDark;
  ctx.lineWidth = 44;
  line(ctx, pts);
  ctx.strokeStyle = PAL.grassDark;
  ctx.lineWidth = 28;
  line(ctx, pts);
  ctx.strokeStyle = PAL.grass;
  ctx.lineWidth = 16;
  line(ctx, pts);
  ctx.restore();
}

function outline(ctx: CanvasRenderingContext2D, pts: readonly Vec[]): void {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  const floor = Math.max(H, ...pts.map((p) => p.y)) + 40;
  ctx.lineTo(pts[pts.length - 1].x, floor);
  ctx.lineTo(pts[0].x, floor);
  ctx.closePath();
}

function line(ctx: CanvasRenderingContext2D, pts: readonly Vec[]): void {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
}

/** The hollow is dug into the surface the pebble rests on (BALL_R + 3 below the goal point). */
function pocket(ctx: CanvasRenderingContext2D, goal: Vec): void {
  const y = goal.y + BALL_R + 3;
  ctx.fillStyle = PAL.pocketRim;
  ctx.beginPath();
  ctx.ellipse(goal.x, y, 26, 14, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = PAL.pocket;
  ctx.beginPath();
  ctx.ellipse(goal.x, y, 20, 9, 0, 0, Math.PI);
  ctx.fill();
}

/** A plank drawn on the same side of its line as its physics slab, outer edge on the line. */
function ramp(ctx: CanvasRenderingContext2D, plank: Plank, ghost: boolean, edge: string = PAL.woodEdge): void {
  const [a, b] = plank.a.x <= plank.b.x ? [plank.a, plank.b] : [plank.b, plank.a];
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  ctx.save();
  ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
  ctx.rotate(ang);
  ctx.globalAlpha = ghost ? 0.55 : 1;
  ctx.fillStyle = PAL.wood;
  ctx.strokeStyle = edge;
  ctx.lineWidth = 3;
  roundRect(ctx, -len / 2 + 1.5, 1.5, len - 3, PLANK - 3, 4);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** The draft: a ghost of what will be laid; past the ink left, a dashed warning tail to the thumb. */
function draftRamp(ctx: CanvasRenderingContext2D, d: Draft): void {
  if (d.placeable) ramp(ctx, d.plank, true, d.over ? PAL.warn : PAL.woodEdge);
  if (!d.over) return;
  ctx.save();
  ctx.strokeStyle = PAL.warn;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(d.plank.b.x, d.plank.b.y);
  ctx.lineTo(d.tip.x, d.tip.y);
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
    // Inset by half the edge stroke so the outer edge is the physics box (chamfer 6, physics.ts).
    roundRect(ctx, s.x - s.w / 2 + 1.5, s.y - s.h / 2 + 1.5, s.w - 3, s.h - 3, 6);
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
  stones(ctx, game.stones);
  pocket(ctx, s.goal); // after the stones: hill 8's hollow is dug into its perch
  for (const plank of game.drawnPlanks) ramp(ctx, plank, false);
  if (s.draft) draftRamp(ctx, s.draft);
  pebble(ctx, game.ballPos, game.phase === 'plan');
  ctx.restore();
}
