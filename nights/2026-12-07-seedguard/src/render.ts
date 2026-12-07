// The scene: ground, path, plots, heart, and everything laid on top.

import { GRID, HEART, cellCentre } from './config.ts';
import { isPath, pointAt, routePoints } from './field.ts';
import { CREAM, GRASS, GRASS_DARK, PATH, PATH_EDGE, SOIL, hash, roundRect } from './paint.ts';
import { drawEnemy, drawPods, drawPops, drawShots, drawTower } from './sprites.ts';
import type { GameState } from './state.ts';
import type { Cell, Vec } from './types.ts';

function drawGround(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = GRASS;
  ctx.fillRect(0, 0, GRID.cols * GRID.tile, GRID.rows * GRID.tile);
  for (let col = 0; col < GRID.cols; col += 1) {
    for (let row = 0; row < GRID.rows; row += 1) drawTuft(ctx, col, row);
  }
}

function drawTuft(ctx: CanvasRenderingContext2D, col: number, row: number): void {
  const h = hash(col, row);
  if (h < 0.45) return;
  const c = cellCentre(col, row);
  ctx.fillStyle = GRASS_DARK;
  ctx.globalAlpha = 0.4;
  ctx.beginPath();
  ctx.arc(c.x + (h - 0.5) * 34, c.y + (h - 0.7) * 34, 2 + h * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawPath(ctx: CanvasRenderingContext2D): void {
  const pts = routePoints();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const widths: [number, string][] = [[GRID.tile * 0.88, PATH_EDGE], [GRID.tile * 0.68, PATH]];
  for (const [w, colour] of widths) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
}

function drawPlot(ctx: CanvasRenderingContext2D, cell: Cell, selected: boolean): void {
  const c = cellCentre(cell.col, cell.row);
  const s = GRID.tile * 0.72;
  roundRect(ctx, c.x - s / 2, c.y - s / 2, s, s, 9);
  ctx.globalAlpha = selected ? 0.95 : 0.32;
  ctx.fillStyle = selected ? SOIL : '#8b664a';
  ctx.fill();
  ctx.globalAlpha = selected ? 1 : 0.55;
  ctx.lineWidth = selected ? 3 : 1.5;
  ctx.strokeStyle = selected ? CREAM : '#7c5a40';
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawPlots(ctx: CanvasRenderingContext2D, state: GameState): void {
  for (let col = 0; col < GRID.cols; col += 1) {
    for (let row = 0; row < GRID.rows; row += 1) {
      if (isPath(col, row)) continue;
      const selected = state.selected?.col === col && state.selected?.row === row;
      drawPlot(ctx, { col, row }, selected);
    }
  }
}

function drawSprout(ctx: CanvasRenderingContext2D, c: Vec): void {
  ctx.strokeStyle = '#5f9a4c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(c.x, c.y + 8);
  ctx.lineTo(c.x, c.y - 6);
  ctx.stroke();
  ctx.fillStyle = '#7fc06a';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(c.x + side * 6, c.y - 7, 7, 4, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHeart(ctx: CanvasRenderingContext2D, state: GameState): void {
  const c = cellCentre(HEART.col, HEART.row);
  const frac = Math.max(0, state.vigor) / 100;
  ctx.fillStyle = SOIL;
  ctx.beginPath();
  ctx.arc(c.x, c.y, 25, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#efe9cd';
  ctx.beginPath();
  ctx.arc(c.x, c.y, 23, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = frac > 0.5 ? '#7fc06a' : frac > 0.25 ? '#e2b23e' : '#d96a5a';
  ctx.beginPath();
  ctx.arc(c.x, c.y, 23, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
  ctx.stroke();
  drawSprout(ctx, c);
}

export function render(ctx: CanvasRenderingContext2D, state: GameState, reduced: boolean): void {
  drawGround(ctx);
  drawPath(ctx);
  drawPlots(ctx, state);
  drawPods(ctx, state, reduced);
  for (const t of state.towers) drawTower(ctx, state, t.id, reduced, state.showRanges);
  for (const e of state.enemies) drawEnemy(ctx, e, pointAt(e.dist), reduced);
  drawShots(ctx, state);
  drawHeart(ctx, state);
  drawPops(ctx, state);
}
