// Shared drawing helpers and the garden's palette.

export const GRASS = '#cfe1a5';
export const GRASS_DARK = '#bcd28e';
export const SOIL = '#a9805a';
export const SOIL_DARK = '#8b664a';
export const PATH = '#ecd9ac';
export const PATH_EDGE = '#d9bf8d';
export const INK = '#3c4a2e';
export const CREAM = '#f6e27a';

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A cheap stable 0..1 from two integers, for scatter that never crawls. */
export const hash = (a: number, b: number): number => ((Math.sin(a * 12.9898 + b * 78.233) * 43758.5453) % 1 + 1) % 1;
