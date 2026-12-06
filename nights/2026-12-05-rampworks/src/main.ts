import { Game } from './game.js';
import { levels } from './levels.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { bindControls, grabEls, renderHud, type HudEls } from './ui.js';
import type { Draft } from './input.js';
import type { Vec } from './types.js';

const INTRO =
  'Draw wooden ramps with one thumb to guide the rolling pebble into the hollow. ' +
  'Tap a ramp to rub it out, and Release when you are ready. The ink bar is all you get.';

const draft = { value: null as Draft | null };
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const MAX_PASS = 12;
let awaitingEnd = false;

let remembered = '';

function remember(hill: number, pass: number): void {
  if (remembered === `${hill}/${pass}`) return;
  remembered = `${hill}/${pass}`;
  try {
    const key = 'rampworks.best';
    const prev = JSON.parse(window.localStorage.getItem(key) ?? '{"hill":1,"pass":1}') as { hill: number; pass: number };
    const better = pass > prev.pass || (pass === prev.pass && hill > prev.hill);
    if (better) window.localStorage.setItem(key, JSON.stringify({ hill, pass }));
  } catch {
    /* storage is a nicety, never a crash */
  }
}

function overlay(els: HudEls, title: string, text: string, label: string, go: () => void): void {
  els.panelTitle.textContent = title;
  els.panelText.textContent = text;
  els.panelBtn.textContent = label;
  els.overlay.hidden = false;
  els.panelBtn.onclick = () => {
    els.overlay.hidden = true;
    go();
  };
}

function advance(game: Game, els: HudEls): void {
  awaitingEnd = false;
  if (!game.isLast) {
    game.load(game.index + 1);
    return;
  }
  if (game.pass >= MAX_PASS) {
    overlay(els, 'Still standing', 'Twelve passes, every hill tighter than the last. The pebble is home for good.', 'Rest', () => undefined);
    return;
  }
  overlay(
    els,
    'Every hill cleared',
    'You guided the pebble down all eight. Walk them again with less ink each pass?',
    'Walk again (harder)',
    () => game.harder(),
  );
}

function frameLoop(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, game: Game, els: HudEls): void {
  let last = performance.now();
  const frame = (now: number): void => {
    const dt = now - last;
    last = now;
    game.update(dt);
    if (game.finished && !awaitingEnd) {
      awaitingEnd = true;
      advance(game, els);
    }
    render(ctx, game, { draft: draft.value, ground: game.groundPts as Vec[], goal: game.goal, reduced });
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  void canvas;
}

function main(): void {
  const canvas = document.getElementById('game') as HTMLCanvasElement | null;
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;
  const els = grabEls(document);

  const game = new Game(levels, (s) => {
    renderHud(els, s);
    remember(s.hill, s.pass);
  });

  bindInput({ canvas, game, onDraft: (d) => { draft.value = d; } });
  // Test hook for the play-test (tools/check.cjs): ?debug exposes the live game.
  if (new URLSearchParams(window.location.search).has('debug')) (window as unknown as { rampworks: Game }).rampworks = game;
  bindControls(els, game, () => overlay(els, 'How to play', INTRO, 'Got it', () => undefined));

  frameLoop(canvas, ctx, game, els);
}

main();
