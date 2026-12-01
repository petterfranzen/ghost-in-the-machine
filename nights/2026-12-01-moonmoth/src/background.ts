export interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
}

export function makeStars(count: number): Star[] {
  const stars: Star[] = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: Math.random(),
      y: Math.random() * 0.92,
      r: Math.random() < 0.82 ? 1 : 2,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return stars;
}

export interface SkyPalette {
  top: string;
  mid: string;
  low: string;
  horizon: string;
}

export const PALETTE: SkyPalette = {
  top: '#0a1024',
  mid: '#141d3a',
  low: '#22304f',
  horizon: '#33456a',
};

export function paintSky(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, PALETTE.top);
  g.addColorStop(0.55, PALETTE.mid);
  g.addColorStop(0.85, PALETTE.low);
  g.addColorStop(1, PALETTE.horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

export function paintStars(
  ctx: CanvasRenderingContext2D,
  view: View,
  stars: Star[],
  clock: number,
): void {
  for (const s of stars) {
    const tw = 0.55 + Math.sin(clock * 0.8 + s.phase) * 0.35;
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#dfe9ff';
    const sx = Math.round(view.padX + s.x * view.spanX);
    const sy = Math.round(view.padY * 0.4 + s.y * (view.h - view.padY * 0.8));
    ctx.fillRect(sx, sy, s.r, s.r);
  }
  ctx.globalAlpha = 1;
}

export interface View {
  w: number;
  h: number;
  padX: number;
  padY: number;
  spanX: number;
  spanY: number;
}

// The climb is a vertical column: on wide screens the play area is capped and
// centred so the moth never has a whole field to wander across.
export function makeView(w: number, h: number): View {
  const spanX = Math.min(w - 2 * Math.max(18, w * 0.06), 720);
  const padX = (w - spanX) / 2;
  const padY = Math.max(96, h * 0.12);
  return { w, h, padX, padY, spanX, spanY: h - padY * 2 };
}

export function screenX(view: View, x: number): number {
  return Math.round(view.padX + x * view.spanX);
}

export function screenY(view: View, y: number): number {
  return Math.round(view.h - view.padY - y * view.spanY);
}
