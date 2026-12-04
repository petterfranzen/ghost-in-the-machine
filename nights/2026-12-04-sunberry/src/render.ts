import type { Game, Point } from './types.js';
import { index, WALL } from './maze.js';
import { BOARD_PAD, MAX_TILE, MIN_TILE } from './world.js';
import { drawGate, drawHedge, drawItem, drawPath, type Cell, type Pen } from './sprites.js';
import { drawCreature, drawPlayer } from './critters.js';

export interface View {
  tile: number;
  ox: number;
  oy: number;
}

export function layout(canvas: HTMLCanvasElement, game: Game): View {
  const { w, h } = game.floor;
  const fitW = Math.floor((canvas.clientWidth - BOARD_PAD * 2) / w);
  const fitH = Math.floor((canvas.clientHeight - BOARD_PAD * 2) / h);
  const tile = Math.max(MIN_TILE, Math.min(MAX_TILE, fitW, fitH));
  return {
    tile,
    ox: Math.round((canvas.clientWidth - tile * w) / 2),
    oy: Math.round((canvas.clientHeight - tile * h) / 2),
  };
}

export const cellAt = (view: View, p: Point): Cell => ({
  px: view.ox + p.x * view.tile,
  py: view.oy + p.y * view.tile,
  s: view.tile,
});

export const tileAt = (view: View, x: number, y: number): Point => ({
  x: Math.floor((x - view.ox) / view.tile),
  y: Math.floor((y - view.oy) / view.tile),
});

export function draw(canvas: HTMLCanvasElement, game: Game, view: View, t: number): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#e9dfc6';
  ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  const pen: Pen = { ctx, t };
  drawTiles(pen, game, view);
  drawGate(pen, cellAt(view, game.floor.gate), game.gateOpen);
  for (const item of game.floor.items) drawItem(pen, item, cellAt(view, item));
  for (const c of game.floor.creatures) drawCreature(pen, c, cellAt(view, c));
  if (!game.over) drawPlayer(pen, cellAt(view, game.player), facingX(game));
  if (game.peek) drawPeek(pen, game, view);
}

const facingX = (game: Game): number => (game.facing === 'left' ? -1 : game.facing === 'right' ? 1 : 0);

function drawTiles(pen: Pen, game: Game, view: View): void {
  const { floor } = game;
  for (let y = 0; y < floor.h; y += 1) {
    for (let x = 0; x < floor.w; x += 1) {
      const cell: Cell = { px: view.ox + x * view.tile, py: view.oy + y * view.tile, s: view.tile };
      if (floor.tiles[index(floor.w, x, y)] === WALL) drawHedge(pen, cell);
      else drawPath(pen, cell, (x + y) % 2 === 0);
    }
  }
}

// A long press dims the maze and names what is close, so a plan is possible.
function drawPeek(pen: Pen, game: Game, view: View): void {
  const { ctx } = pen;
  ctx.fillStyle = 'rgba(38, 50, 30, 0.32)';
  ctx.fillRect(0, 0, ctx.canvas.clientWidth, ctx.canvas.clientHeight);
  ctx.font = `${Math.round(view.tile * 0.42)}px ui-rounded, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fffbe8';
  for (const c of game.floor.creatures) {
    const cell = cellAt(view, c);
    ctx.fillText(c.kind, cell.px + cell.s / 2, cell.py - 2);
  }
}
