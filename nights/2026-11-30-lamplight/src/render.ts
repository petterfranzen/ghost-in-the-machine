import { cellAt, coordOf, litMap } from "./garden.js";
import type { Cell, Ripple } from "./types.js";

const DIRS: ReadonlyArray<readonly [number, number]> = [[0, 1], [0, -1], [1, 0], [-1, 0]];

const COL = {
  panel: "#0a1322",
  panelEdge: "#26324f",
  path: "#2a4062",
  pathEdge: "#5b7bb0",
  litPath: "#6b5127",
  stone: "#1a2338",
  stoneTop: "#54689a",
  carve: "#dae3f6",
  beam: "255,206,120",
  lampCore: "#fff2cf",
  lampWarm: "#ffcf82",
  cursor: "#f0c274",
  warn: "#e08fa0",
  ripple: "255,214,150",
};

export interface Geo { cell: number; ox: number; oy: number; cols: number; rows: number; }

export interface BoardState {
  grid: Cell[][];
  lamps: ReadonlySet<string>;
  facing: ReadonlySet<string>;
  cursor: { row: number; col: number };
  ripples: Ripple[];
  time: number;
  reduced: boolean;
  solved: boolean;
}

interface View extends BoardState {
  geo: Geo;
  lit: boolean[][];
}

export function geometry(w: number, h: number, cols: number, rows: number, pad = 14): Geo {
  const cell = Math.max(18, Math.floor(Math.min((w - pad * 2) / cols, (h - pad * 2) / rows)));
  return { cell, ox: Math.round((w - cell * cols) / 2), oy: Math.round((h - cell * rows) / 2), cols, rows };
}

export function centerOf(geo: Geo, row: number, col: number): { x: number; y: number } {
  return { x: geo.ox + col * geo.cell + geo.cell / 2, y: geo.oy + row * geo.cell + geo.cell / 2 };
}

export function cellAtPoint(geo: Geo, x: number, y: number): { row: number; col: number } | null {
  const col = Math.floor((x - geo.ox) / geo.cell);
  const row = Math.floor((y - geo.oy) / geo.cell);
  if (row < 0 || col < 0 || row >= geo.rows || col >= geo.cols) return null;
  return { row, col };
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

export function drawBoard(ctx: CanvasRenderingContext2D, w: number, h: number, state: BoardState): void {
  ctx.clearRect(0, 0, w, h);
  const geo = geometry(w, h, state.grid[0].length, state.grid.length);
  const view: View = { ...state, geo, lit: litMap(state.grid, state.lamps) };
  drawPanel(ctx, view);
  drawCells(ctx, view);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  drawBeams(ctx, view);
  drawRipples(ctx, view);
  ctx.restore();
  drawLamps(ctx, view);
  drawCursor(ctx, view);
}

function drawPanel(ctx: CanvasRenderingContext2D, view: View): void {
  const { geo } = view;
  const x = geo.ox - 8;
  const y = geo.oy - 8;
  const w = geo.cell * geo.cols + 16;
  const h = geo.cell * geo.rows + 16;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = COL.panel;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = view.solved ? COL.cursor : COL.panelEdge;
  ctx.stroke();
}

function drawCells(ctx: CanvasRenderingContext2D, view: View): void {
  view.grid.forEach((line, r) => line.forEach((cell, c) => drawCell(ctx, view, r, c, cell)));
}

function drawCell(ctx: CanvasRenderingContext2D, view: View, r: number, c: number, cell: Cell): void {
  const { geo } = view;
  const x = geo.ox + c * geo.cell;
  const y = geo.oy + r * geo.cell;
  const size = geo.cell - 3;
  if (cell.kind === "stone") {
    drawStone(ctx, view, x, y, size, cell);
    return;
  }
  roundRect(ctx, x + 1.5, y + 1.5, size, size, 7);
  ctx.fillStyle = view.lit[r][c] ? COL.litPath : COL.path;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = COL.pathEdge;
  ctx.stroke();
}

function drawStone(ctx: CanvasRenderingContext2D, view: View, x: number, y: number, size: number, cell: Cell): void {
  roundRect(ctx, x + 1.5, y + 1.5, size, size, 7);
  ctx.fillStyle = COL.stone;
  ctx.fill();
  ctx.fillStyle = COL.stoneTop;
  ctx.fillRect(x + 6, y + 4, size - 9, 2);
  if (cell.number === null) return;
  ctx.fillStyle = COL.carve;
  ctx.font = `${Math.round(size * 0.42)}px ui-rounded, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(cell.number), view.geo.ox + x - view.geo.ox + 1.5 + size / 2, y + 2 + size / 2);
}

function beamLength(grid: Cell[][], r: number, c: number, dr: number, dc: number): number {
  let n = 0;
  let rr = r + dr;
  let cc = c + dc;
  while (cellAt(grid, rr, cc)?.kind === "path") {
    n += 1;
    rr += dr;
    cc += dc;
  }
  return n;
}

function drawBeams(ctx: CanvasRenderingContext2D, view: View): void {
  for (const key of view.lamps) {
    const [r, c] = coordOf(key);
    const p = centerOf(view.geo, r, c);
    for (const [dr, dc] of DIRS) {
      const n = beamLength(view.grid, r, c, dr, dc);
      if (n > 0) drawBeam(ctx, view, p, dr, dc, n);
    }
  }
}

function drawBeam(ctx: CanvasRenderingContext2D, view: View, p: { x: number; y: number }, dr: number, dc: number, n: number): void {
  const cell = view.geo.cell;
  const len = n * cell;
  const half = cell * 0.3;
  const x0 = Math.min(p.x, p.x + dr * len);
  const x1 = Math.max(p.x, p.x + dr * len);
  const y0 = Math.min(p.y, p.y + dc * len);
  const y1 = Math.max(p.y, p.y + dc * len);
  const swell = view.reduced ? 0 : 0.04 * Math.sin(view.time * 0.0013 + p.x * 0.06);
  const grad = ctx.createLinearGradient(p.x, p.y, p.x + dr * len, p.y + dc * len);
  grad.addColorStop(0, `rgba(${COL.beam},${0.3 + swell})`);
  grad.addColorStop(1, `rgba(${COL.beam},0.04)`);
  ctx.fillStyle = grad;
  const rx = dr === 0 ? x0 - half : x0;
  const ry = dc === 0 ? y0 - half : y0;
  ctx.fillRect(rx, ry, dr === 0 ? half * 2 : x1 - x0, dc === 0 ? half * 2 : y1 - y0);
}

function drawLamps(ctx: CanvasRenderingContext2D, view: View): void {
  for (const key of view.lamps) {
    const [r, c] = coordOf(key);
    const p = centerOf(view.geo, r, c);
    const radius = view.geo.cell * (view.solved && !view.reduced ? 0.46 + 0.02 * Math.sin(view.time * 0.002) : 0.42);
    const warn = view.facing.has(key);
    const halo = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, radius * 2.4);
    halo.addColorStop(0, warn ? "rgba(240,110,140,0.75)" : "rgba(255,214,150,0.62)");
    halo.addColorStop(1, "rgba(255,214,150,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = warn ? "#ffd9e2" : COL.lampCore;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = warn ? COL.warn : COL.lampWarm;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius + 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawRipples(ctx: CanvasRenderingContext2D, view: View): void {
  for (const ripple of view.ripples) {
    const t = Math.min(1, ripple.age / ripple.life);
    const alpha = (1 - t) * (ripple.warm ? 0.5 : 0.34);
    ctx.strokeStyle = `rgba(${COL.ripple},${alpha})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ripple.x, ripple.y, ripple.size + t * ripple.size * 3.4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawCursor(ctx: CanvasRenderingContext2D, view: View): void {
  const { geo } = view;
  const x = geo.ox + view.cursor.col * geo.cell;
  const y = geo.oy + view.cursor.row * geo.cell;
  roundRect(ctx, x + 2.5, y + 2.5, geo.cell - 5, geo.cell - 5, 7);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = COL.cursor;
  ctx.stroke();
}
