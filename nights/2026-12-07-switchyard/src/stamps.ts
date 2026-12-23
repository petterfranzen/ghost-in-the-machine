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
  /** Mostly empty: keep only the part the drawing used. */
  loose?: boolean;
}

interface Stamp {
  img: HTMLCanvasElement;
  box: Box;
}

let stampScale = 0;
const stamps = new Map<string, Stamp>();

/** The part of a picture that has anything in it, in whole pixels. */
function used(c: CanvasRenderingContext2D, w: number, h: number): Box {
  const { data } = c.getImageData(0, 0, w, h);
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (data[(y * w + x) * 4 + 3] === 0) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x + 1);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y + 1);
    }
  }
  return x1 > x0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : { x: 0, y: 0, w: 1, h: 1 };
}

/** Paint a drawing once at `scale` device pixels to a unit. */
function make(scale: number, want: Box, paint: (c: CanvasRenderingContext2D) => void): Stamp {
  const all = document.createElement('canvas');
  all.width = Math.ceil(want.w * scale) + 2;
  all.height = Math.ceil(want.h * scale) + 2;
  const c = all.getContext('2d', { willReadFrequently: want.loose }) as CanvasRenderingContext2D;
  c.setTransform(scale, 0, 0, scale, 1 - want.x * scale, 1 - want.y * scale);
  paint(c);
  if (!want.loose) return { img: all, box: { x: want.x - 1 / scale, y: want.y - 1 / scale, w: all.width / scale, h: all.height / scale } };
  const part = used(c, all.width, all.height);
  const img = document.createElement('canvas');
  img.width = part.w;
  img.height = part.h;
  (img.getContext('2d') as CanvasRenderingContext2D).drawImage(all, -part.x, -part.y);
  return { img, box: { x: want.x + (part.x - 1) / scale, y: want.y + (part.y - 1) / scale, w: part.w / scale, h: part.h / scale } };
}

/** Told where every stamp lands, in device pixels. */
let landed: (x0: number, y0: number, x1: number, y1: number) => void = () => {};
export const onStamp = (tell: typeof landed): void => { landed = tell; };

/** Stamp `name` at a point, painting it first if this size of board has not needed
 *  it yet. A thing that turns has a picture for each angle, never a turned picture. */
export function stamp(ctx: CanvasRenderingContext2D, scale: number, name: string, x: number, y: number, box: Box, paint: (c: CanvasRenderingContext2D) => void): void {
  if (scale !== stampScale) {
    stamps.clear();
    stampScale = scale;
  }
  let s = stamps.get(name);
  if (!s) stamps.set(name, (s = make(scale, box, paint)));
  const m = ctx.getTransform();
  let px = m.e + (x + s.box.x) * m.a;
  let py = m.f + (y + s.box.y) * m.d;
  // On a sharp screen, lay it on whole pixels and it is a plain copy. On a coarse
  // one the jump from pixel to pixel would show.
  const sharp = scale >= 1.75;
  if (sharp) [px, py] = [Math.round(px), Math.round(py)];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = !sharp;
  ctx.drawImage(s.img, px, py);
  ctx.imageSmoothingEnabled = true;
  ctx.setTransform(m);
  landed(px - 1, py - 1, px + s.img.width + 1, py + s.img.height + 1);
}

/** Side of one square of the repaint grid, in device pixels. */
export const PATCH = 16;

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

  /** Hand every marked patch to `put` as a few flat boxes, and unmark them. */
  drain(put: (x: number, y: number, w: number, h: number) => void): void {
    const { on, cols, rows } = this;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (!on[r * cols + c]) continue;
        const from = c;
        while (c < cols && on[r * cols + c]) c += 1;
        // Take the rows below with it for as long as they are marked all the way.
        let to = r + 1;
        while (to < rows && on.subarray(to * cols + from, to * cols + c).every((v) => v === 1)) to += 1;
        for (let q = r; q < to; q += 1) on.fill(0, q * cols + from, q * cols + c);
        put(from * PATCH, r * PATCH, (c - from) * PATCH, (to - r) * PATCH);
      }
    }
  }
}
