import { draw, backdrop } from './render.js';
import { newGame, update, advance, fire, restart, setAngle } from './game.js';
import { goldenAwake, goldenTotal } from './field.js';
import { grabHud, refresh } from './hud.js';
import { wirePointer, wireKeys } from './input.js';
import { WORLD, LAUNCHER } from './world.js';
import type { GameState } from './types.js';

interface Layout {
  scale: number;
  ox: number;
  oy: number;
  dpr: number;
}

function readSeed(): number {
  const raw = new URLSearchParams(location.search).get('seed');
  const n = raw === null ? NaN : Number(raw);
  return Number.isFinite(n) ? Math.floor(n) : Math.floor(Math.random() * 1e6);
}

function prefersReduced(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function measure(canvas: HTMLCanvasElement): Layout {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cw = canvas.clientWidth || WORLD.w;
  const ch = canvas.clientHeight || WORLD.h;
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);
  const scale = Math.min(cw / WORLD.w, ch / WORLD.h);
  return { scale, ox: (cw - WORLD.w * scale) / 2, oy: (ch - WORLD.h * scale) / 2, dpr };
}

function attach(state: GameState, canvas: HTMLCanvasElement, layout: () => Layout, onAdvance: () => void): void {
  wirePointer(canvas, () => state, () => layout());
  wireKeys(canvas, () => state, onAdvance);
}

function frameLoop(ctx: CanvasRenderingContext2D, state: GameState, layout: () => Layout): void {
  const hud = grabHud(document);
  let last = performance.now();
  const step = (now: number): void => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(state, dt);
    const l = layout();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    backdrop(ctx, ctx.canvas.width, ctx.canvas.height);
    ctx.setTransform(l.scale * l.dpr, 0, 0, l.scale * l.dpr, l.ox * l.dpr, l.oy * l.dpr);
    draw(ctx, state);
    refresh(hud, state);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function boot(): void {
  const canvas = document.getElementById('board');
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error('no canvas');
  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('no 2d context');
  const state = newGame(readSeed(), prefersReduced());
  const box = { layout: measure(canvas) };
  const grow = (): void => {
    box.layout = measure(canvas);
  };
  window.addEventListener('resize', grow);
  const next = document.getElementById('next');
  const restartBtn = document.getElementById('restart');
  const onAdvance = (): void => advance(state);
  if (next) next.addEventListener('click', onAdvance);
  if (restartBtn) restartBtn.addEventListener('click', () => restart(state));
  attach(state, canvas, () => box.layout, onAdvance);
  frameLoop(ctx, state, () => box.layout);
  (window as unknown as { Blossombough: unknown }).Blossombough = {
    read: () => ({
      bough: state.boughIndex, pollen: state.pollen, meter: state.meter, phase: state.phase,
      woken: goldenAwake(state.bough), golden: goldenTotal(state.bough),
      angle: state.aim.angle, wind: Math.round(state.wind), moteActive: state.mote.active,
      bounces: state.shot.bounces, reduced: state.reduced,
    }),
    setAngle: (a: number): void => setAngle(state, a),
    fire: (): boolean => fire(state),
    advance: (): void => advance(state),
    // Test/demo hook: bloom every golden at once, e.g. to show the cleared banner.
    wakeAll: (): void => {
      for (const b of state.bough.blossoms) {
        if (b.kind === 'golden') { b.awake = true; b.open = true; b.lit = 1; }
      }
    },
    restart: (): void => restart(state),
    world: WORLD,
    launcher: LAUNCHER,
    toScreen: (x: number, y: number): { x: number; y: number } => ({
      x: box.layout.ox + x * box.layout.scale, y: box.layout.oy + y * box.layout.scale,
    }),
    goldenPositions: (): { x: number; y: number; awake: boolean }[] =>
      state.bough.blossoms.filter((b) => b.kind === 'golden').map((b) => ({ x: b.x, y: b.y, awake: b.awake })),
  };
}

boot();
