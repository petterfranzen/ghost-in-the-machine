import type { Game } from './types.js';

const el = (id: string): HTMLElement => document.getElementById(id) as HTMLElement;

function hintFor(game: Game): string {
  if (game.over) return 'The hedge closed over. Grow a new maze when you are ready.';
  if (game.gateOpen) return 'The gap in the hedge is open — step onto it to go deeper.';
  if (game.turn === 0) return 'Swipe one tile a turn. Gather every sun-berry, then step through the gap.';
  return 'Hold to peek at the hedge folk. Tap one to learn what it does.';
}

function showBanner(game: Game): void {
  el('banner').hidden = !game.over;
  if (game.over) {
    el('banner-text').textContent =
      `The hedge closed over you at depth ${game.endedDepth}. Every maze is new — grow another.`;
  }
}

export function refresh(game: Game): void {
  el('depth').textContent = `Depth ${game.depth}`;
  el('berries').textContent = `Sun-berries ${game.collected} of ${game.goal}`;
  el('hearts').textContent = '♥'.repeat(game.hearts) + '♡'.repeat(Math.max(0, game.maxHearts - game.hearts));
  el('message').textContent = game.message;
  el('hint').textContent = hintFor(game);
  showBanner(game);
}
