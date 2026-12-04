import type { Creature } from './types.js';
import { PALETTE, type Cell, type Pen } from './sprites.js';

const TAU = Math.PI * 2;

function shadow(pen: Pen, cx: number, cy: number, s: number): void {
  pen.ctx.fillStyle = PALETTE.dark;
  pen.ctx.beginPath();
  pen.ctx.ellipse(cx, cy + s * 0.28, s * 0.26, s * 0.09, 0, 0, TAU);
  pen.ctx.fill();
}

function beetle(pen: Pen, cx: number, cy: number, s: number): void {
  const { ctx, t } = pen;
  const wig = Math.sin(t / 160) * s * 0.03;
  ctx.strokeStyle = PALETTE.dark;
  ctx.lineWidth = Math.max(1, s * 0.06);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + side * s * 0.18, cy - s * 0.04);
    ctx.lineTo(cx + side * s * 0.34, cy - s * 0.14 + wig * side);
    ctx.moveTo(cx + side * s * 0.2, cy + s * 0.06);
    ctx.lineTo(cx + side * s * 0.36, cy + s * 0.16 - wig * side);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.dark;
  ctx.beginPath();
  ctx.ellipse(cx, cy, s * 0.24, s * 0.3, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PALETTE.hedgeEdge;
  ctx.beginPath();
  ctx.ellipse(cx, cy - s * 0.03, s * 0.17, s * 0.2, 0, 0, TAU);
  ctx.fill();
}

function bee(pen: Pen, cx: number, cy: number, s: number): void {
  const { ctx, t } = pen;
  const flutter = 0.4 + 0.6 * Math.abs(Math.sin(t / 90));
  for (const side of [-1, 1]) {
    ctx.fillStyle = PALETTE.wing;
    ctx.beginPath();
    ctx.ellipse(cx, cy - s * 0.22, s * 0.2 * flutter, s * 0.16, side * 0.7, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.bee;
  ctx.beginPath();
  ctx.ellipse(cx, cy, s * 0.24, s * 0.18, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  for (const off of [-0.08, 0.04]) {
    ctx.beginPath();
    ctx.ellipse(cx + s * off, cy, s * 0.035, s * 0.17, 0, 0, TAU);
    ctx.fill();
  }
}

function lady(pen: Pen, cx: number, cy: number, s: number): void {
  const { ctx } = pen;
  ctx.fillStyle = PALETTE.lady;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.24, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PALETTE.dark;
  ctx.beginPath();
  ctx.arc(cx, cy - s * 0.2, s * 0.09, 0, TAU);
  ctx.fill();
  for (const [dx, dy] of [[-0.11, -0.02], [0.11, -0.02], [-0.06, 0.12], [0.08, 0.13]]) {
    ctx.beginPath();
    ctx.arc(cx + s * dx, cy + s * dy, s * 0.045, 0, TAU);
    ctx.fill();
  }
}

function thorn(pen: Pen, cx: number, cy: number, s: number): void {
  const { ctx } = pen;
  ctx.fillStyle = '#5a6b3a';
  ctx.beginPath();
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * TAU - Math.PI / 2;
    const rad = i % 2 === 0 ? s * 0.32 : s * 0.13;
    ctx[i === 0 ? 'moveTo' : 'lineTo'](cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3f4a28';
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.08, 0, TAU);
  ctx.fill();
}

const DRAWN: Record<string, (pen: Pen, cx: number, cy: number, s: number) => void> = {
  beetle,
  bee,
  ladybird: lady,
  thorn,
};

export function drawCreature(pen: Pen, c: Creature, cell: Cell): void {
  const cx = cell.px + cell.s / 2;
  const cy = cell.py + cell.s / 2;
  shadow(pen, cx, cy, cell.s);
  DRAWN[c.kind](pen, cx, cy, cell.s);
}

export function drawPlayer(pen: Pen, cell: Cell, facing: number): void {
  const { ctx, t } = pen;
  const cx = cell.px + cell.s / 2;
  const bob = Math.sin(t / 320) * cell.s * 0.03;
  const cy = cell.py + cell.s / 2 + bob;
  shadow(pen, cx, cell.py + cell.s / 2, cell.s);
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.arc(cx, cy, cell.s * 0.28, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PALETTE.playerHi;
  ctx.beginPath();
  ctx.arc(cx - cell.s * 0.08, cy - cell.s * 0.09, cell.s * 0.1, 0, TAU);
  ctx.fill();
  ctx.fillStyle = PALETTE.hedge;
  ctx.beginPath();
  ctx.ellipse(cx + cell.s * 0.1, cy - cell.s * 0.28, cell.s * 0.12, cell.s * 0.06, -0.6, 0, TAU);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.fillStyle = PALETTE.dark;
    ctx.beginPath();
    ctx.arc(cx + side * cell.s * 0.09 + facing * cell.s * 0.03, cy - cell.s * 0.02, cell.s * 0.035, 0, TAU);
    ctx.fill();
  }
}
