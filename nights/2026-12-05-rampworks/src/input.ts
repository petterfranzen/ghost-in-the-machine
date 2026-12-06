import type { Fit, Game } from './game.js';
import { VIEW } from './types.js';
import type { Vec } from './types.js';

/** The ramp being drafted: what would be laid, plus where the thumb really is. */
export interface Draft extends Fit {
  tip: Vec;
}

export interface InputOptions {
  canvas: HTMLCanvasElement;
  game: Game;
  onDraft: (draft: Draft | null) => void;
}

const TAP_MOVE = 8;
const MIN_DRAW = 24;

function toVirtual(canvas: HTMLCanvasElement, x: number, y: number): Vec {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((x - r.left) / r.width) * canvas.width,
    y: ((y - r.top) / r.height) * canvas.height - VIEW.worldY,
  };
}

/** Wire one-thumb drawing: drag to lay a ramp, tap a ramp to rub it out. */
export function bindInput({ canvas, game, onDraft }: InputOptions): void {
  let start: Vec | null = null;
  let moved = 0;

  const down = (e: PointerEvent): void => {
    if (game.phase !== 'plan') return;
    canvas.setPointerCapture(e.pointerId);
    start = toVirtual(canvas, e.clientX, e.clientY);
    moved = 0;
  };

  const move = (e: PointerEvent): void => {
    if (!start) return;
    const now = toVirtual(canvas, e.clientX, e.clientY);
    moved = Math.hypot(now.x - start.x, now.y - start.y);
    const fit = moved >= MIN_DRAW ? game.fit(start, now) : null;
    game.preview(fit);
    onDraft(fit ? { ...fit, tip: now } : null);
  };

  const up = (e: PointerEvent): void => {
    if (!start) return;
    const end = toVirtual(canvas, e.clientX, e.clientY);
    if (moved >= MIN_DRAW) game.draw(start, end);
    else if (moved <= TAP_MOVE) game.eraseAt(start);
    start = null;
    game.preview(null);
    onDraft(null);
  };

  // iOS long-press: a non-passive touchstart cancels the default, so a held
  // thumb never selects or magnifies the page.
  const swallow = (e: TouchEvent): void => {
    e.preventDefault();
  };
  canvas.addEventListener('touchstart', swallow, { passive: false });
  canvas.addEventListener('touchmove', swallow, { passive: false });

  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
}
