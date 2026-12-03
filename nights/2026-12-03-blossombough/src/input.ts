import { LAUNCHER, MAX_ANGLE } from './world.js';
import { setAngle, fire, advance } from './game.js';
import type { GameState, Vec } from './types.js';

export interface Viewport {
  scale: number;
  ox: number;
  oy: number;
}

export function toWorld(vp: Viewport, sx: number, sy: number): Vec {
  return { x: (sx - vp.ox) / vp.scale, y: (sy - vp.oy) / vp.scale };
}

export function aimAngle(p: Vec): number {
  const a = Math.atan2(p.x - LAUNCHER.x, p.y - LAUNCHER.y);
  return Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, a));
}

export function wirePointer(canvas: HTMLCanvasElement, state: () => GameState, vp: () => Viewport): void {
  let dragging = false;
  const aim = (e: PointerEvent): void => {
    const rect = canvas.getBoundingClientRect();
    setAngle(state(), aimAngle(toWorld(vp(), e.clientX - rect.left, e.clientY - rect.top)));
  };
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    dragging = true;
    canvas.setPointerCapture(e.pointerId);
    aim(e);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (dragging) aim(e);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;
    aim(e);
    fire(state());
  });
  canvas.addEventListener('pointercancel', () => {
    dragging = false;
  });
  // iOS selects and magnifies on a long press unless a non-passive touchstart
  // eats the gesture (LOG.md lessons: Dune Drift, Seedfall).
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
  }, { passive: false });
  for (const ev of ['touchmove', 'contextmenu', 'selectstart', 'dragstart']) {
    canvas.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
  }
}

export function wireKeys(canvas: HTMLCanvasElement, state: () => GameState, onAdvance: () => void): void {
  canvas.addEventListener('keydown', (e) => {
    const s = state();
    const step = e.shiftKey ? 0.02 : 0.06;
    if (e.key === 'ArrowLeft') setAngle(s, s.aim.angle - step);
    else if (e.key === 'ArrowRight') setAngle(s, s.aim.angle + step);
    else if (e.key === ' ' || e.key === 'Enter') {
      if (s.phase === 'cleared') onAdvance();
      else fire(s);
    } else return;
    e.preventDefault();
  });
}

export { advance };
