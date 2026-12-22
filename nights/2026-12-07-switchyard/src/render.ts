// Draws the yard. The ground, the plots, the track and the sheds never change
// between frames, so they are painted once into an off-screen layer and stamped
// down with a single drawImage; only the lamp, machines, wagons, shots and pops
// are drawn fresh each frame.

import { MACHINES, SHED_CONDITION, cellCentre } from './config.ts';
import { PATH_TILES, plots, pointAt, routePoints, shedsCentre } from './field.ts';
import { C, paintGround, paintPlot, paintShedLamp, paintSheds, paintTrack, roundRect } from './paint.ts';
import { drawHealth, drawMachine, drawPop, drawShot, drawWagon } from './sprites.ts';
import { BLEED, place, railPoint } from './view.ts';
import type { GameState } from './state.ts';
import type { Machine, Pop, Shot, Wagon } from './types.ts';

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

/** How fast a machine swings round, in radians a second. */
const TURN_RATE = 8;
/** Where each machine is pointing, kept between frames, keyed by machine id. */
const aims = new Map<number, number>();
let clock = 0;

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
const placePop = (p: Pop, wide: boolean): Pop => (wide ? { ...p, y: p.x, x: p.y } : p);

/** How far a machine reaches, in rule units: the same reach `update.ts` fires at. */
const reachOf = (m: Machine): number => MACHINES[m.key].range * (1 + 0.12 * (m.level - 1)) * 60;

/**
 * The wagon a machine is firing at: the furthest one along the line that is
 * inside its reach. This mirrors `pickTarget` in `update.ts`, so the machine
 * turns towards the wagon its shot actually goes to.
 */
export function aimTarget(state: GameState, m: Machine): Wagon | null {
  const p = cellCentre(m.cell.col, m.cell.row);
  const r = reachOf(m);
  let best: Wagon | null = null;
  for (const w of state.wagons) {
    if (w.hp <= 0) continue;
    const q = pointAt(w.dist);
    if (Math.hypot(q.x - p.x, q.y - p.y) > r) continue;
    if (!best || w.dist > best.dist) best = w;
  }
  return best;
}

/**
 * The angle the machine should point at, in screen space (0 = right), worked out
 * from the two points as they are *drawn* — the board is turned on a wide screen,
 * so both points go through `place` first.
 */
export function placedAim(state: GameState, m: Machine, wide: boolean): number | null {
  const target = aimTarget(state, m);
  if (!target) return null;
  const p = place(cellCentre(m.cell.col, m.cell.row), wide);
  const q = place(pointAt(target.dist), wide);
  return Math.atan2(q.y - p.y, q.x - p.x);
}

/** The shorter way round from one angle to another, at most `max` radians. */
function turnTowards(from: number, to: number, max: number): number {
  let step = (to - from) % (Math.PI * 2);
  if (step > Math.PI) step -= Math.PI * 2;
  if (step < -Math.PI) step += Math.PI * 2;
  return from + Math.max(-max, Math.min(max, step));
}

/**
 * Where a machine points on this frame: it swings towards its target no faster
 * than TURN_RATE, and holds still when nothing is in reach. With reduced motion
 * it is already there.
 */
function aimFor(state: GameState, m: Machine, wide: boolean, dt: number): number {
  const want = placedAim(state, m, wide);
  const held = aims.get(m.id);
  if (want === null) return held ?? 0;
  if (held === undefined) {
    aims.set(m.id, want);
    return want;
  }
  const turn = turnTowards(held, want, TURN_RATE * dt);
  aims.set(m.id, turn);
  return turn;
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

/** Wagons, machines, health bars, shots and pops, in that order. */
function paintDynamic(ctx: CanvasRenderingContext2D, state: GameState, t: number, wide: boolean, dt: number): void {
  ctx.save();
  ctx.translate(BLEED, BLEED);
  paintSelected(ctx, state, wide);
  if (state.showRanges) paintRanges(ctx, state, wide);

  const route = routePoints();
  const rolling = [...state.wagons].sort((a, b) => a.dist - b.dist);
  for (const w of rolling) {
    const at = place(railPoint(route, w.dist), wide);
    const next = place(railPoint(route, w.dist + 0.1), wide);
    drawWagon(ctx, w.key, at, Math.atan2(next.y - at.y, next.x - at.x), w.golden, 0);
  }
  for (const m of state.machines) {
    drawMachine(ctx, m.key, place(cellCentre(m.cell.col, m.cell.row), wide), m.level, aimFor(state, m, wide, dt), 0);
  }
  for (const w of rolling) {
    if (w.hp >= w.maxHp) continue;
    drawHealth(ctx, place(railPoint(route, w.dist), wide), Math.max(0, w.hp / w.maxHp));
  }
  for (const s of state.shots) drawShot(ctx, placeShot(s, wide), t);
  paintShedLamp(ctx, place(shedsCentre, wide), wide, state.condition / SHED_CONDITION);
  for (const p of state.pops) drawPop(ctx, placePop(p, wide));
  ctx.restore();
}

/** Draw one frame. `reduced` drops the time-based wobble, nothing else. */
export function render(ctx: CanvasRenderingContext2D, state: GameState, reduced: boolean, frame: Frame): void {
  const t = reduced ? 0 : state.elapsed;
  const dt = reduced ? Infinity : Math.max(0, Math.min(0.1, state.elapsed - clock));
  clock = state.elapsed;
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
  paintDynamic(ctx, state, t, frame.wide, dt);
}
