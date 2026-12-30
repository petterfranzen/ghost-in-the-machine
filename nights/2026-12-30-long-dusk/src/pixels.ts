// Small tools for drawing whole pixels.

export type Ctx = CanvasRenderingContext2D;
export type RGB = readonly [number, number, number];

export const rgb = (hex: string): RGB => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};

export function sheet(w: number, h: number): { c: HTMLCanvasElement; g: Ctx } {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return { c, g };
}

/** The same number between 0 and 1 for the same place, every time. */
export function hash(x: number, y: number, k = 0): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(k + 1, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function noise(x: number, y: number, size: number, k: number): number {
  const u = x / size;
  const v = y / size;
  const i = Math.floor(u);
  const j = Math.floor(v);
  const s = (t: number): number => t * t * (3 - 2 * t);
  const a = s(u - i);
  const b = s(v - j);
  const top = hash(i, j, k) * (1 - a) + hash(i + 1, j, k) * a;
  const low = hash(i, j + 1, k) * (1 - a) + hash(i + 1, j + 1, k) * a;
  return top * (1 - b) + low * b;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const dither = (x: number, y: number): number => (BAYER[(y & 3) * 4 + (x & 3)]! + 0.5) / 16;

/** A round lump lit from the upper left. `ramp` runs from dark to light. */
export function lump(g: Ctx, cx: number, cy: number, rx: number, ry: number, ramp: readonly string[], seed = 0, rough = 0.12): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const u = (x + 0.5 - cx) / rx;
      const v = (y + 0.5 - cy) / ry;
      const d = u * u + v * v + (noise(x, y, 4, seed) - 0.5) * rough * 2;
      if (d > 1) continue;
      const lit = 0.5 - u * 0.32 - v * 0.5 + (noise(x, y, 3, seed + 9) - 0.5) * 0.35 + (dither(x, y) - 0.5) * 0.12;
      g.fillStyle = ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(lit * ramp.length)))]!;
      g.fillRect(x, y, 1, 1);
    }
  }
}

export function sprite(rows: readonly string[], colours: Record<string, string>): HTMLCanvasElement {
  const { c, g } = sheet(Math.max(...rows.map((r) => r.length)), rows.length);
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    if (!colours[ch]) return;
    g.fillStyle = colours[ch];
    g.fillRect(x, y, 1, 1);
  }));
  return c;
}

const glows = new Map<string, HTMLCanvasElement>();
/** A soft round light in dithered steps, so that it stays pixel art. */
export function glow(r: number, colour: RGB, strength: number, bands = 7): HTMLCanvasElement {
  const id = `${r},${colour},${strength},${bands}`;
  let c = glows.get(id);
  if (c) return c;
  const made = sheet(r * 2, r * 2);
  c = made.c;
  const img = made.g.createImageData(r * 2, r * 2);
  for (let y = 0; y < r * 2; y++) {
    for (let x = 0; x < r * 2; x++) {
      const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r;
      if (d >= 1) continue;
      const a = (1 - d) ** 1.6 * bands;
      const step = Math.min(bands, Math.floor(a + dither(x, y) * 0.8)) / bands;
      img.data.set([colour[0], colour[1], colour[2], step * strength * 255], (y * r * 2 + x) * 4);
    }
  }
  made.g.putImageData(img, 0, 0);
  glows.set(id, c);
  return c;
}

export function line(g: Ctx, x0: number, y0: number, x1: number, y1: number, w = 1): void {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), w, w);
}
