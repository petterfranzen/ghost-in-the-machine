import type { Dir } from './types.js';

export interface Input {
  onDir: (dir: Dir) => void;
  onTap: (x: number, y: number) => void;
  onPeek: (on: boolean) => void;
  onRest: () => void;
  onNew: () => void;
}

const DRAG = 22;
const PEEK_MS = 480;

const KEYS: Record<string, Dir> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right',
};

const swipe = (dx: number, dy: number): Dir =>
  Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');

// One thumb: a short drag steps one tile, a tap inspects, a long press peeks.
export function attachInput(canvas: HTMLCanvasElement, input: Input): void {
  let sx = 0;
  let sy = 0;
  let active = false;
  let moved = false;
  let peek = 0;
  const clear = () => window.clearTimeout(peek);
  canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  canvas.addEventListener('pointerdown', (e) => {
    active = true;
    moved = false;
    sx = e.clientX;
    sy = e.clientY;
    peek = window.setTimeout(() => {
      if (!moved) input.onPeek(true);
    }, PEEK_MS);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!active || moved) return;
    const dx = e.clientX - sx;
    const dy = e.clientY - sy;
    if (Math.hypot(dx, dy) < DRAG) return;
    moved = true;
    clear();
    input.onDir(swipe(dx, dy));
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!active) return;
    active = false;
    clear();
    input.onPeek(false);
    if (!moved) input.onTap(e.clientX, e.clientY);
  });
  canvas.addEventListener('pointercancel', () => {
    active = false;
    clear();
    input.onPeek(false);
  });
  window.addEventListener('keydown', (e) => {
    if (KEYS[e.key]) {
      input.onDir(KEYS[e.key]);
      e.preventDefault();
    } else if (e.key === ' ') {
      input.onRest();
      e.preventDefault();
    }
  });
}
