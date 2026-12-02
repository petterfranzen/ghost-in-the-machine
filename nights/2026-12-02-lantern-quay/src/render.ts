import { cellsOf } from "./board.js";
import type { Boat, Parsed } from "./types.js";
import type { View } from "./view.js";

/** Everything the board painter needs for one frame. */
export interface Scene {
  readonly parsed: Parsed;
  readonly boats: readonly Boat[];
  readonly view: View;
  readonly heldId: number;
  readonly lane: ReadonlySet<number>;
  readonly glow: number;
  readonly motion: boolean;
  readonly time: number;
}

const HULL = ["#6a5038", "#5c4632", "#74553a", "#63513c"];
const DECK = ["#8a6a46", "#7a5c40", "#93714c", "#82694a"];

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function drawScene(ctx: CanvasRenderingContext2D, scene: Scene): void {
  const { view, parsed } = scene;
  drawWater(ctx, scene);
  drawLane(ctx, scene);
  drawJetties(ctx, parsed, view);
  scene.boats.forEach((boat) => drawBoat(ctx, scene, boat));
  drawMouth(ctx, scene);
}

function drawWater(ctx: CanvasRenderingContext2D, scene: Scene): void {
  const { view } = scene;
  ctx.fillStyle = "#1a2a39";
  roundRect(ctx, view.ox - 34, view.oy - 34, view.w + 68, view.h + 68, 26);
  ctx.fill();
  ctx.fillStyle = "#26374a";
  roundRect(ctx, view.ox - 30, view.oy - 30, view.w + 60, view.h + 60, 24);
  ctx.fill();
  const grad = ctx.createLinearGradient(0, view.oy, 0, view.oy + view.h);
  grad.addColorStop(0, "#0b1c2c");
  grad.addColorStop(1, "#123349");
  ctx.fillStyle = grad;
  roundRect(ctx, view.ox - 22, view.oy - 22, view.w + 44, view.h + 44, 20);
  ctx.fill();
  drawGridLines(ctx, view);
  drawMoorings(ctx, view);
}

function drawGridLines(ctx: CanvasRenderingContext2D, view: View): void {
  ctx.strokeStyle = "rgba(150,200,230,0.10)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= view.w / view.cell; x += 1) drawLine(ctx, view.ox + x * view.cell, view.oy, view.ox + x * view.cell, view.oy + view.h);
  for (let y = 0; y <= view.h / view.cell; y += 1) drawLine(ctx, view.ox, view.oy + y * view.cell, view.ox + view.w, view.oy + y * view.cell);
}

function drawLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number): void {
  ctx.beginPath();
  ctx.moveTo(x1 + 0.5, y1 + 0.5);
  ctx.lineTo(x2 + 0.5, y2 + 0.5);
  ctx.stroke();
}

function drawMoorings(ctx: CanvasRenderingContext2D, view: View): void {
  ctx.fillStyle = "rgba(210,225,240,0.16)";
  const step = view.cell;
  for (let x = view.ox + step; x < view.ox + view.w; x += step) {
    ctx.beginPath();
    ctx.arc(x, view.oy - 26, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, view.oy + view.h + 26, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLane(ctx: CanvasRenderingContext2D, scene: Scene): void {
  if (scene.lane.size === 0) return;
  const { view } = scene;
  ctx.fillStyle = "rgba(255,217,138,0.14)";
  scene.lane.forEach((key) => {
    const x = key % scene.parsed.w;
    const y = Math.floor(key / scene.parsed.w);
    ctx.fillRect(view.ox + x * view.cell + 1, view.oy + y * view.cell + 1, view.cell - 2, view.cell - 2);
  });
}

function drawJetties(ctx: CanvasRenderingContext2D, parsed: Parsed, view: View): void {
  ctx.fillStyle = "#46525e";
  ctx.strokeStyle = "#2f3844";
  ctx.lineWidth = 1;
  parsed.jetties.forEach((key) => {
    const x = key % parsed.w;
    const y = Math.floor(key / parsed.w);
    const px = view.ox + x * view.cell + 2;
    const py = view.oy + y * view.cell + 2;
    roundRect(ctx, px, py, view.cell - 4, view.cell - 4, 5);
    ctx.fill();
    ctx.stroke();
  });
}

function drawBoat(ctx: CanvasRenderingContext2D, scene: Scene, boat: Boat): void {
  const { view } = scene;
  const bob = scene.motion && boat.id !== scene.heldId ? Math.round(Math.sin(scene.time * 1.4 + boat.id) * 1.6) : 0;
  const x = view.ox + boat.x * view.cell + 2;
  const y = view.oy + boat.y * view.cell + 2 + bob;
  const w = (boat.axis === "h" ? boat.len : 1) * view.cell - 4;
  const h = (boat.axis === "h" ? 1 : boat.len) * view.cell - 4;
  ctx.fillStyle = boat.moored ? "#3a4650" : HULL[boat.id % HULL.length];
  roundRect(ctx, x, y, w, h, Math.max(4, view.cell * 0.22));
  ctx.fill();
  drawDeck(ctx, scene, boat, { x, y, w, h });
  if (boat.moored) drawRope(ctx, x, y, w, h);
  if (boat.lantern) drawLantern(ctx, scene, x, y, w, h);
  if (boat.id === scene.heldId) {
    ctx.strokeStyle = "rgba(255,236,190,0.9)";
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, Math.max(4, view.cell * 0.22));
    ctx.stroke();
  }
}

function drawDeck(ctx: CanvasRenderingContext2D, scene: Scene, boat: Boat, box: { x: number; y: number; w: number; h: number }): void {
  if (boat.moored) return;
  const { x, y, w, h } = box;
  ctx.fillStyle = DECK[boat.id % DECK.length];
  const inset = Math.max(3, scene.view.cell * 0.18);
  if (boat.axis === "h") roundRect(ctx, x + inset, y + inset, w - inset * 2, h * 0.34, 3);
  else roundRect(ctx, x + inset, y + inset, w * 0.34, h - inset * 2, 3);
  ctx.fill();
}

function drawRope(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.strokeStyle = "#8a7a5a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.2, y + h * 0.2);
  ctx.lineTo(x + w * 0.8, y + h * 0.8);
  ctx.moveTo(x + w * 0.8, y + h * 0.2);
  ctx.lineTo(x + w * 0.2, y + h * 0.8);
  ctx.stroke();
}

function drawLantern(ctx: CanvasRenderingContext2D, scene: Scene, x: number, y: number, w: number, h: number): void {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const r = Math.max(3, scene.view.cell * 0.16);
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 4);
  halo.addColorStop(0, "rgba(255,217,138,0.55)");
  halo.addColorStop(1, "rgba(255,217,138,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffd98a";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawMouth(ctx: CanvasRenderingContext2D, scene: Scene): void {
  const { view, parsed } = scene;
  const cy = view.oy + parsed.exit * view.cell + view.cell / 2;
  const grad = ctx.createRadialGradient(view.ox + view.w + 8, cy, 2, view.ox + view.w + 8, cy, view.cell * 2.4);
  grad.addColorStop(0, `rgba(184,224,255,${0.22 + scene.glow * 0.5})`);
  grad.addColorStop(1, "rgba(184,224,255,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(view.ox + view.w + 8, cy, view.cell * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(184,224,255,${0.5 + scene.glow * 0.5})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(view.ox + view.w + 1, cy);
  ctx.lineTo(view.ox + view.w + 14, cy);
  ctx.stroke();
}

/** Cell keys a boat covers at its current position, for hit-testing. */
export function boatAt(parsed: Parsed, boats: readonly Boat[], cellX: number, cellY: number): Boat | null {
  const key = cellY * parsed.w + cellX;
  return boats.find((b) => cellsOf(parsed.w, b).includes(key)) ?? null;
}
