import { CREATURES } from './world.js';
import { descend, newRun } from './state.js';
import { finishTurn, tryMove } from './rules.js';
import { draw, layout, tileAt, type View } from './render.js';
import { attachInput } from './input.js';
import { refresh } from './hud.js';
import type { Dir, Game } from './types.js';

const canvas = document.getElementById('board') as HTMLCanvasElement;
let game: Game = newRun((Date.now() ^ 0x5f3759df) >>> 0);
let view: View = layout(canvas, game);

function resize(): void {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
  canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
  view = layout(canvas, game);
}

function step(dir: Dir): void {
  if (game.over) return;
  const out = tryMove(game, dir);
  if (out === 'gate') descend(game);
  else if (out !== 'wall') finishTurn(game);
  view = layout(canvas, game);
  refresh(game);
}

function rest(): void {
  if (game.over) return;
  game.message = 'You hold still, listening to the hedge.';
  finishTurn(game);
  refresh(game);
}

function restart(): void {
  game = newRun((Math.random() * 0x7fffffff) >>> 0);
  resize();
  refresh(game);
}

function inspect(x: number, y: number): void {
  const at = tileAt(view, x, y);
  const c = game.floor.creatures.find((o) => o.x === at.x && o.y === at.y);
  game.message = c ? CREATURES[c.kind].blurb : 'A quiet stretch of hedge.';
  refresh(game);
}

attachInput(canvas, {
  onDir: step,
  onTap: inspect,
  onPeek: (on) => {
    game.peek = on;
  },
  onRest: rest,
  onNew: restart,
});

document.getElementById('rest')?.addEventListener('click', rest);
document.getElementById('new')?.addEventListener('click', restart);
document.getElementById('again')?.addEventListener('click', restart);

window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);
resize();
refresh(game);

const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function frame(now: number): void {
  draw(canvas, game, view, still ? 0 : now);
  requestAnimationFrame(frame);
}

// Draw once immediately, then animate the small bobs and flutters.
draw(canvas, game, view, 0);
requestAnimationFrame(frame);

// A tiny test seam: it lets a browser test read the state and drive a real
// swipe-through of a whole floor (the win path), which a screenshot cannot.
(window as unknown as { sunberry: unknown }).sunberry = {
  state: () => game,
  view: () => view,
  step,
};
