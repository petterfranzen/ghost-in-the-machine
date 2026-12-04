import type { Item } from './types.js';

export const PALETTE = {
  path: '#f6eeda',
  pathAlt: '#f0e7cd',
  hedge: '#6f9f52',
  hedgeTop: '#8cba6b',
  hedgeEdge: '#4f7a3c',
  gate: '#c79a55',
  gateDark: '#a97f3f',
  ink: '#3d3223',
  berry: '#e0533f',
  berryHi: '#ff9d88',
  dew: '#79c3e0',
  dewHi: '#c8ecf7',
  stone: '#f3b53a',
  stoneHi: '#ffe08a',
  player: '#b1694a',
  playerHi: '#d98f6b',
  dark: '#3a322611',
  bee: '#f2c14e',
  lady: '#d64545',
  wing: '#ffffff',
};

export interface Pen {
  ctx: CanvasRenderingContext2D;
  t: number;
}

export interface Cell {
  px: number;
  py: number;
  s: number;
}

const TAU = Math.PI * 2;

export function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawPath(pen: Pen, cell: Cell, alt: boolean): void {
  const { ctx } = pen;
  const { px, py, s } = cell;
  ctx.fillStyle = alt ? PALETTE.pathAlt : PALETTE.path;
  ctx.fillRect(px, py, s, s);
}

export function drawHedge(pen: Pen, cell: Cell): void {
  const { ctx } = pen;
  const { px, py, s } = cell;
  const pad = s * 0.06;
  ctx.fillStyle = PALETTE.hedge;
  rounded(ctx, px + pad, py + pad, s - pad * 2, s - pad * 2, s * 0.28);
  ctx.fill();
  ctx.fillStyle = PALETTE.hedgeTop;
  rounded(ctx, px + pad + s * 0.08, py + pad + s * 0.06, s * 0.52, s * 0.3, s * 0.14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hedgeEdge;
  ctx.lineWidth = Math.max(1, s * 0.05);
  rounded(ctx, px + pad, py + pad, s - pad * 2, s - pad * 2, s * 0.28);
  ctx.stroke();
}

export function drawGate(pen: Pen, cell: Cell, open: boolean): void {
  const { ctx, t } = pen;
  const { px, py, s } = cell;
  const cx = px + s / 2;
  const cy = py + s / 2;
  if (open) {
    const pulse = 0.5 + 0.5 * Math.sin(t / 500);
    ctx.fillStyle = `rgba(255, 214, 110, ${0.35 + 0.3 * pulse})`;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.62, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = open ? PALETTE.stone : PALETTE.gate;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.34, Math.PI, 0);
  ctx.lineTo(cx + s * 0.34, py + s * 0.86);
  ctx.lineTo(cx - s * 0.34, py + s * 0.86);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = open ? PALETTE.stoneHi : PALETTE.gateDark;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.16, Math.PI, 0);
  ctx.fill();
}

export function drawItem(pen: Pen, item: Item, cell: Cell): void {
  const { ctx, t } = pen;
  const cx = cell.px + cell.s / 2;
  const cy = cell.py + cell.s / 2;
  const breathe = 1 + 0.06 * Math.sin(t / 420);
  ctx.fillStyle = PALETTE.dark;
  ctx.beginPath();
  ctx.ellipse(cx, cy + cell.s * 0.26, cell.s * 0.24, cell.s * 0.09, 0, 0, TAU);
  ctx.fill();
  if (item.kind === 'dew') drawDew(pen, cx, cy, cell.s);
  else if (item.kind === 'sunstone') drawStone(pen, cx, cy, cell.s, breathe);
  else drawBerry(pen, cx, cy, cell.s * breathe);
}

function drawBerry(pen: Pen, cx: number, cy: number, s: number): void {
  const { ctx } = pen;
  ctx.fillStyle = PALETTE.berry;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.22, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PALETTE.berryHi;
  ctx.beginPath();
  ctx.arc(cx - s * 0.06, cy - s * 0.07, s * 0.07, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hedge;
  ctx.lineWidth = Math.max(1, s * 0.05);
  ctx.beginPath();
  ctx.moveTo(cx, cy - s * 0.2);
  ctx.lineTo(cx + s * 0.1, cy - s * 0.34);
  ctx.stroke();
}

function drawDew(pen: Pen, cx: number, cy: number, s: number): void {
  const { ctx } = pen;
  ctx.fillStyle = PALETTE.dew;
  ctx.beginPath();
  ctx.arc(cx, cy + s * 0.04, s * 0.2, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx, cy - s * 0.26);
  ctx.lineTo(cx + s * 0.16, cy + s * 0.06);
  ctx.lineTo(cx - s * 0.16, cy + s * 0.06);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.dewHi;
  ctx.beginPath();
  ctx.arc(cx - s * 0.05, cy + s * 0.02, s * 0.06, 0, TAU);
  ctx.fill();
}

function drawStone(pen: Pen, cx: number, cy: number, s: number, scale: number): void {
  const { ctx } = pen;
  const r = s * 0.26 * scale;
  ctx.fillStyle = PALETTE.stone;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * TAU - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.5;
    ctx[i === 0 ? 'moveTo' : 'lineTo'](cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.stoneHi;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.34, 0, TAU);
  ctx.fill();
}
