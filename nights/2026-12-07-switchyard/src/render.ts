// Draws the yard. The ground, the plots, the track and the sheds never change
// between frames, so they are painted once into an off-screen layer and stamped
// down with a single drawImage; only the lamp, machines, wagons, shots and pops
// are drawn fresh each frame.

import { MACHINES, SHED_CONDITION, cellCentre } from './config.ts';
import { PATH_TILES, plots, pointAt, routePoints, shedsCentre } from './field.ts';
import { C, paintGround, paintPlot, paintShedLamp, paintSheds, paintTrack, roundRect } from './paint.ts';
import { drawMachine, drawPop, drawShot, drawWagon } from './sprites.ts';
import { BLEED, place, railPoint } from './view.ts';
import type { GameState } from './state.ts';
import type { Machine, Pop, Shot } from './types.ts';

/** The canvas fits the logical board into the page: where it sits and how big. */
export interface Frame {
  wide: boolean;
  lw: number;
  lh: number;
  scale: number;
  ox: number;
  oy: number;
  dpr: number;
}

let layer: HTMLCanvasElement | null = null;
let layerKey = '';

function paintStatic(c: CanvasRenderingContext2D, wide: boolean, lw: number, lh: number): void {
  paintGround(c, lw, lh);
  c.save();
  c.translate(BLEED, BLEED);
  for (const cell of plots()) paintPlot(c, place(cellCentre(cell.col, cell.row), wide), false);
  paintTrack(c, routePoints(), PATH_TILES, wide);
  paintSheds(c, place(shedsCentre, wide), wide);
  c.restore();
}

/** Rebuild the static layer only when the board turns or its size changes. */
function layerFor(wide: boolean, lw: number, lh: number, w: number, h: number): HTMLCanvasElement {
  const canvas = layer ?? (layer = document.createElement('canvas'));
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d') as CanvasRenderingContext2D;
  c.setTransform(w / lw, 0, 0, h / lh, 0, 0);
  c.clearRect(0, 0, lw, lh);
  paintStatic(c, wide, lw, lh);
  return canvas;
}

const placeShot = (s: Shot, wide: boolean): Shot => (wide ? { ...s, x: s.y, y: s.x, tx: s.ty, ty: s.tx } : s);
const placePop = (p: Pop, wide: boolean): Pop => (wide ? { ...p, x: p.y, y: p.x } : p);

function aimFor(state: GameState, m: Machine, wide: boolean): number {
  const p = place(cellCentre(m.cell.col, m.cell.row), wide);
  let nearest = -1;
  let best = Infinity;
  for (const w of state.wagons) {
    const q = pointAt(w.dist);
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < best) {
      best = d;
      nearest = w.dist;
    }
  }
  if (nearest < 0) return 0;
  const q = place(pointAt(nearest), wide);
  return Math.atan2(q.y - p.y, q.x - p.x) - Math.PI / 2;
}

function paintRanges(ctx: CanvasRenderingContext2D, state: GameState, wide: boolean): void {
  for (const m of state.machines) {
    const spec = MACHINES[m.key];
    if (spec.range <= 0) continue;
    const p = place(cellCentre(m.cell.col, m.cell.row), wide);
    ctx.fillStyle = 'rgba(95, 143, 190, 0.16)';
    ctx.strokeStyle = 'rgba(245, 233, 207, 0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, spec.range * (1 + 0.12 * (m.level - 1)) * 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function paintSelected(ctx: CanvasRenderingContext2D, state: GameState, wide: boolean): void {
  if (!state.selected) return;
  const p = place(cellCentre(state.selected.col, state.selected.row), wide);
  ctx.strokeStyle = C.brass;
  ctx.lineWidth = 3;
  roundRect(ctx, p.x - 28, p.y - 28, 56, 56, 8);
  ctx.stroke();
}

function paintDynamic(ctx: CanvasRenderingContext2D, state: GameState, t: number, wide: boolean): void {
  ctx.save();
  ctx.translate(BLEED, BLEED);
  paintSelected(ctx, state, wide);
  if (state.showRanges) paintRanges(ctx, state, wide);
  for (const m of state.machines) drawMachine(ctx, m, place(cellCentre(m.cell.col, m.cell.row), wide), aimFor(state, m, wide), t);
  const route = routePoints();
  for (const w of state.wagons) {
    const at = place(railPoint(route, w.dist), wide);
    const next = place(railPoint(route, w.dist + 0.1), wide);
    drawWagon(ctx, w, at, Math.atan2(next.y - at.y, next.x - at.x), t);
  }
  for (const s of state.shots) drawShot(ctx, placeShot(s, wide), t);
  for (const p of state.pops) drawPop(ctx, placePop(p, wide));
  paintShedLamp(ctx, place(shedsCentre, wide), wide, state.condition / SHED_CONDITION);
  ctx.restore();
}

/** Draw one frame. `reduced` drops the time-based wobble, nothing else. */
export function render(ctx: CanvasRenderingContext2D, state: GameState, reduced: boolean, frame: Frame): void {
  const t = reduced ? 0 : state.elapsed;
  const w = Math.max(1, Math.round(frame.lw * frame.scale * frame.dpr));
  const h = Math.max(1, Math.round(frame.lh * frame.scale * frame.dpr));
  const key = `${frame.wide}|${w}|${h}`;
  if (key !== layerKey) {
    layerFor(frame.wide, frame.lw, frame.lh, w, h);
    layerKey = key;
  }
  const dx = frame.ox * frame.dpr;
  const dy = frame.oy * frame.dpr;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  if (layer) ctx.drawImage(layer, dx, dy, w, h);
  ctx.setTransform(frame.scale * frame.dpr, 0, 0, frame.scale * frame.dpr, dx, dy);
  paintDynamic(ctx, state, t, frame.wide);
}
