// Painting the yard, back to front: ground, ballast, rails, sheds, machines,
// wagons, shots and floating numbers.

import { MACHINES, SHED_CONDITION, cellCentre } from './config.ts';
import { PATH_TILES, W, H, plots, pointAt, routePoints, shedsCentre } from './field.ts';
import { BALLAST, BALLAST_EDGE, BRASS, INK, RAIL, RAIL_LIGHT, RUST, SLEEPER, YARD, YARD_DARK, centre, hash, roundRect } from './paint.ts';
import { drawMachine, drawPop, drawShot, drawWagon } from './sprites.ts';
import type { GameState } from './state.ts';
import type { Machine, Vec } from './types.ts';

type Ctx = CanvasRenderingContext2D;

function paintGround(ctx: Ctx): void {
  ctx.fillStyle = YARD;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = YARD_DARK;
  for (let row = 0; row < H; row += 30) {
    if (Math.round(row / 30) % 2 === 0) ctx.fillRect(0, row, W, 15);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  for (let i = 0; i < 40; i += 1) {
    ctx.beginPath();
    ctx.arc(hash(i, 3) * W, hash(i, 11) * H, 1.5 + hash(i, 5) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintBallastCell(ctx: Ctx, col: number, row: number, faint: boolean): void {
  const p = centre(col, row, 60);
  ctx.fillStyle = faint ? 'rgba(118, 112, 97, 0.25)' : BALLAST;
  roundRect(ctx, p.x - 27, p.y - 27, 54, 54, 7);
  ctx.fill();
  ctx.strokeStyle = BALLAST_EDGE;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  if (faint) return;
  ctx.fillStyle = 'rgba(46, 51, 54, 0.22)';
  for (let i = 0; i < 7; i += 1) {
    ctx.beginPath();
    ctx.arc(p.x - 20 + hash(col * 7 + i, row) * 40, p.y - 20 + hash(col, row * 5 + i) * 40, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintBallast(ctx: Ctx): void {
  for (const cell of plots()) paintBallastCell(ctx, cell.col, cell.row, false);
}

function sleepers(ctx: Ctx, a: Vec, b: Vec): void {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const nx = -(b.y - a.y) / length;
  const ny = (b.x - a.x) / length;
  ctx.strokeStyle = SLEEPER;
  ctx.lineWidth = 3;
  for (let d = 9; d < length; d += 13) {
    const x = a.x + ((b.x - a.x) / length) * d;
    const y = a.y + ((b.y - a.y) / length) * d;
    ctx.beginPath();
    ctx.moveTo(x - nx * 9, y - ny * 9);
    ctx.lineTo(x + nx * 9, y + ny * 9);
    ctx.stroke();
  }
}

function railLine(ctx: Ctx, a: Vec, b: Vec, offset: number): void {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const nx = (-(b.y - a.y) / length) * offset;
  const ny = ((b.x - a.x) / length) * offset;
  ctx.strokeStyle = RAIL;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(a.x + nx, a.y + ny);
  ctx.lineTo(b.x + nx, b.y + ny);
  ctx.stroke();
  ctx.strokeStyle = RAIL_LIGHT;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(a.x + nx - nx * 0.3, a.y + ny - ny * 0.3);
  ctx.lineTo(b.x + nx - nx * 0.3, b.y + ny - ny * 0.3);
  ctx.stroke();
}

/** The rails: sleepers, then the two running lines on top. */
function paintRails(ctx: Ctx): void {
  const route = routePoints();
  for (let i = 1; i < route.length; i += 1) sleepers(ctx, route[i - 1], route[i]);
  for (let i = 1; i < route.length; i += 1) {
    railLine(ctx, route[i - 1], route[i], 6);
    railLine(ctx, route[i - 1], route[i], -6);
  }
}

/** The incline the wagons are pushed over, at the top of the entry line. */
function paintIncline(ctx: Ctx): void {
  const top = routePoints()[1];
  ctx.fillStyle = RUST;
  ctx.beginPath();
  ctx.moveTo(top.x - 30, -4);
  ctx.lineTo(top.x + 30, -4);
  ctx.lineTo(top.x + 20, 26);
  ctx.lineTo(top.x - 20, 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = BRASS;
  ctx.beginPath();
  ctx.arc(top.x, 6, 4, 0, Math.PI * 2);
  ctx.fill();
}

/** The sheds at the foot of the yard. Their lamp goes red as they fill up. */
function paintSheds(ctx: Ctx, state: GameState): void {
  const at = shedsCentre;
  const health = state.condition / SHED_CONDITION;
  ctx.fillStyle = '#5b6b52';
  roundRect(ctx, at.x - 52, at.y - 26, 104, 52, 5);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#43513c';
  for (const door of [-28, 28]) {
    roundRect(ctx, at.x + door - 12, at.y - 12, 24, 38, 3);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = health > 0.35 ? '#7fae6b' : '#d96a5a';
  ctx.beginPath();
  ctx.arc(at.x, at.y - 34, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function paintRanges(ctx: Ctx, state: GameState): void {
  for (const m of state.machines) {
    const spec = MACHINES[m.key];
    if (spec.range <= 0) continue;
    const p = cellCentre(m.cell.col, m.cell.row);
    ctx.fillStyle = 'rgba(95, 143, 190, 0.16)';
    ctx.strokeStyle = 'rgba(242, 239, 230, 0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, spec.range * (1 + 0.12 * (m.level - 1)) * 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function paintSelected(ctx: Ctx, state: GameState): void {
  if (!state.selected) return;
  const p = centre(state.selected.col, state.selected.row, 60);
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 3;
  roundRect(ctx, p.x - 28, p.y - 28, 56, 56, 8);
  ctx.stroke();
}

function aimFor(state: GameState, m: Machine): number {
  const p = cellCentre(m.cell.col, m.cell.row);
  let nearest = -1;
  let bestDist = Infinity;
  for (const w of state.wagons) {
    const q = pointAt(w.dist);
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < bestDist) {
      bestDist = d;
      nearest = w.dist;
    }
  }
  if (nearest < 0) return 0;
  const q = pointAt(nearest);
  return Math.atan2(q.y - p.y, q.x - p.x) - Math.PI / 2;
}

/** Draw the whole yard. `reduced` drops the time-based wobble, nothing else. */
export function render(ctx: Ctx, state: GameState, reduced: boolean): void {
  const t = reduced ? 0 : state.elapsed;
  paintGround(ctx);
  paintBallast(ctx);
  paintRails(ctx);
  paintIncline(ctx);
  paintSheds(ctx, state);
  paintSelected(ctx, state);
  if (state.showRanges) paintRanges(ctx, state);
  for (const m of state.machines) drawMachine(ctx, m, aimFor(state, m), t);
  for (const w of state.wagons) drawWagon(ctx, w, t);
  for (const s of state.shots) drawShot(ctx, s, t);
  for (const p of state.pops) drawPop(ctx, p);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, W - 2, H - 2);
}

export const pathLengthInTiles = PATH_TILES;
