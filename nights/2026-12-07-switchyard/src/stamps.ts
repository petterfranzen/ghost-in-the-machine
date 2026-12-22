// Drawings kept as pictures. A wagon or a machine is a few dozen paths, and most
// of a frame went on filling the same ones again; here each is painted once at
// the board's own pixel size and stamped down after that. Also the bookkeeping
// for repainting only the parts of the board that something was drawn on.

/** The part of a drawing's own space its picture holds, in rule units. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Stamp {
  img: HTMLCanvasElement;
  box: Box;
}

let stampScale = 0;
const stamps = new Map<string, Stamp>();

/** Paint `name` once at `scale` device pixels to a unit, on whole pixels. */
function make(scale: number, want: Box, paint: (c: CanvasRenderingContext2D) => void): Stamp {
  const img = document.createElement('canvas');
  // One clear pixel all round, so an edge laid at an angle stays soft.
  img.width = Math.ceil(want.w * scale) + 2;
  img.height = Math.ceil(want.h * scale) + 2;
  const box = { x: want.x - 1 / scale, y: want.y - 1 / scale, w: img.width / scale, h: img.height / scale };
  const c = img.getContext('2d') as CanvasRenderingContext2D;
  c.setTransform(scale, 0, 0, scale, -box.x * scale, -box.y * scale);
  paint(c);
  return { img, box };
}

/**
 * Stamp `name` at a point and an angle, painting it first if this size of board
 * has not needed it yet. Keep `box` tight: turning a picture costs by its area.
 */
export function stamp(
  ctx: CanvasRenderingContext2D,
  scale: number,
  name: string,
  x: number,
  y: number,
  turn: number,
  box: Box,
  paint: (c: CanvasRenderingContext2D) => void,
): void {
  if (scale !== stampScale) {
    stamps.clear();
    stampScale = scale;
  }
  let s = stamps.get(name);
  if (!s) stamps.set(name, (s = make(scale, box, paint)));
  if (turn === 0 && scale >= 1.75) {
    // Upright on a sharp screen: lay it on whole pixels and it is a plain copy.
    // On a coarse one the jump from pixel to pixel would show, so it stays smooth.
    const m = ctx.getTransform();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(s.img, Math.round(m.e + (x + s.box.x) * scale), Math.round(m.f + (y + s.box.y) * scale));
    ctx.setTransform(m);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.drawImage(s.img, s.box.x, s.box.y, s.box.w, s.box.h);
  ctx.restore();
}

/** Side of one square of the repaint grid, in device pixels. */
export const PATCH = 32;

/**
 * Which patches of the board were drawn on. Each frame starts by putting the
 * still picture back over last frame's patches, and nowhere else.
 */
export class Patches {
  readonly cols: number;
  readonly rows: number;
  private readonly on: Uint8Array;

  constructor(w: number, h: number) {
    this.cols = Math.ceil(w / PATCH);
    this.rows = Math.ceil(h / PATCH);
    this.on = new Uint8Array(this.cols * this.rows);
  }

  /** Something was drawn inside this box, in device pixels. */
  mark(x0: number, y0: number, x1: number, y1: number): void {
    const c0 = Math.max(0, Math.floor(x0 / PATCH));
    const c1 = Math.min(this.cols - 1, Math.floor(x1 / PATCH));
    const r1 = Math.min(this.rows - 1, Math.floor(y1 / PATCH));
    for (let r = Math.max(0, Math.floor(y0 / PATCH)); r <= r1; r += 1) {
      for (let c = c0; c <= c1; c += 1) this.on[r * this.cols + c] = 1;
    }
  }

  /** Hand every marked patch to `put` as long flat boxes, and unmark them. */
  drain(put: (x: number, y: number, w: number, h: number) => void): void {
    for (let r = 0; r < this.rows; r += 1) {
      for (let c = 0; c < this.cols; c += 1) {
        if (!this.on[r * this.cols + c]) continue;
        const from = c;
        while (c < this.cols && this.on[r * this.cols + c]) c += 1;
        put(from * PATCH, r * PATCH, (c - from) * PATCH, PATCH);
      }
    }
    this.on.fill(0);
  }
}
