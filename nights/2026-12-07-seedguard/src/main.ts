// Seedguard — wire the DOM to the world and run the frame loop.

import { TOWERS, TOWER_ORDER } from './config.ts';
import type { TowerKey } from './types.ts';
import { H, W } from './field.ts';
import { choose, tapField, toggleRanges } from './input.ts';
import type { View } from './input.ts';
import { render } from './render.ts';
import { effect, enable, resume, scene, soundOn, toggle } from './sound.ts';
import { newGame, sell, sellValue, sendWave, towerById, upgrade, upgradeCost } from './state.ts';
import type { GameState } from './state.ts';
import { step } from './update.ts';

const $ = <T extends Element>(sel: string): T => document.querySelector(sel) as T;

const canvas = $('#stage') as HTMLCanvasElement;
const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
const dpr = Math.min(3, window.devicePixelRatio || 1);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const seedParam = new URLSearchParams(location.search).get('seed');
const seed = seedParam || 'seedguard';

function readBest(): number {
  try {
    return Number(localStorage.getItem('seedguard.best') || '0') || 0;
  } catch {
    return 0;
  }
}

function saveBest(value: number): void {
  try {
    localStorage.setItem('seedguard.best', String(value));
  } catch {
    /* storage blocked: the run still plays */
  }
}

function readSound(): boolean {
  try {
    return localStorage.getItem('seedguard.sound') === '1';
  } catch {
    return false;
  }
}

function saveSound(value: boolean): void {
  try {
    localStorage.setItem('seedguard.sound', value ? '1' : '0');
  } catch {
    /* storage blocked: sound still works for this visit */
  }
}

let run = 0;
let state: GameState = newGame(seed, run, readBest());
let view: View = { scale: 1, offX: 0, offY: 0 };

function layout(): void {
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(1, Math.round(rect.width * dpr));
  canvas.height = Math.max(1, Math.round(rect.height * dpr));
  const scale = Math.min(rect.width / W, rect.height / H);
  view = { scale, offX: (rect.width - W * scale) / 2, offY: (rect.height - H * scale) / 2 };
}

function paint(): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#a9c47f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(dpr * view.scale, 0, 0, dpr * view.scale, dpr * view.offX, dpr * view.offY);
  render(ctx, state, reduced);
}

// ------------------------------------------------------------ the controls

const palette = $('#palette') as HTMLElement;
const buttons = new Map<TowerKey, HTMLButtonElement>();
for (const key of TOWER_ORDER) {
  const spec = TOWERS[key];
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pal';
  button.dataset.key = key;
  button.setAttribute('aria-label', `${spec.name}: ${spec.role} Costs ${spec.cost} nectar.`);
  button.innerHTML = `<span class="pal__name">${spec.name}</span><span class="pal__cost label">${spec.cost}</span>`;
  button.addEventListener('click', () => choose(state, key));
  palette.append(button);
  buttons.set(key, button);
}

const send = $('#send') as HTMLButtonElement;
const grow = $('#grow') as HTMLButtonElement;
const dig = $('#dig') as HTMLButtonElement;
const over = $('#over') as HTMLElement;
const overTitle = $('#over-title') as HTMLElement;
const overBody = $('#over-body') as HTMLElement;
const hint = $('#hint') as HTMLElement;
const soundBtn = $('#sound') as HTMLButtonElement;

function paintSound(): void {
  const on = soundOn();
  soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  soundBtn.setAttribute('aria-label', on ? 'Sound: on. Tap to mute.' : 'Sound: off. Tap to hear the garden.');
}

soundBtn.addEventListener('click', () => {
  toggle();
  saveSound(soundOn());
  paintSound();
});

const wanted = readSound();
window.addEventListener('pointerdown', () => {
  if (wanted && !soundOn()) {
    enable();
    paintSound();
  }
}, { once: true });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) resume();
});
paintSound();

send.addEventListener('click', () => sendWave(state));
grow.addEventListener('click', () => { if (state.inspecting) upgrade(state, state.inspecting); });
dig.addEventListener('click', () => { if (state.inspecting) sell(state, state.inspecting); });
($('#again') as HTMLButtonElement).addEventListener('click', restart);

function restart(): void {
  const best = Math.max(state.best, readBest());
  saveBest(best);
  run += 1;
  state = newGame(seed, run, best);
  over.hidden = true;
}

// ------------------------------------------------------------ the pointer

let downAt: { x: number; y: number; t: number; id: number } | null = null;

canvas.addEventListener('pointerdown', (e) => {
  downAt = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointerup', (e) => {
  if (!downAt) return;
  const held = performance.now() - downAt.t;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
  const rect = canvas.getBoundingClientRect();
  downAt = null;
  if (moved > 16) return;
  if (held >= 480) return toggleRanges(state);
  tapField(state, view, e.clientX - rect.left, e.clientY - rect.top);
});

// A long press must not select or magnify: the canvas owns the gesture.
canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });

// ------------------------------------------------------------ the HUD

const text = (sel: string, value: string): void => { $(sel).textContent = value; };

function refreshPalette(): void {
  for (const [key, button] of buttons) {
    const spec = TOWERS[key];
    button.setAttribute('aria-disabled', state.nectar < spec.cost ? 'true' : 'false');
    button.classList.toggle('pal--ready', state.placing === key);
  }
}

function refreshActions(): void {
  const tower = state.inspecting === null ? undefined : towerById(state, state.inspecting);
  send.textContent = `Send wave ${state.wave}`;
  send.disabled = state.phase !== 'rest';
  grow.hidden = !tower || tower.level >= 4;
  dig.hidden = !tower;
  if (tower) {
    grow.textContent = `Grow · ${upgradeCost(state, tower.id)}`;
    grow.disabled = state.nectar < upgradeCost(state, tower.id);
    dig.textContent = `Dig · +${sellValue(state, tower.id)}`;
  }
}

function refreshOver(): void {
  if (state.phase !== 'lost') {
    over.hidden = true;
    return;
  }
  over.hidden = false;
  overTitle.textContent = `The meadow wilted at wave ${state.wave}`;
  overBody.textContent = `Waves cleared: ${state.best}. Best so far: ${Math.max(state.best, readBest())}. Plant a new hedge and hold the line.`;
  saveBest(Math.max(state.best, readBest()));
}

function refreshHud(): void {
  text('#hud-wave', String(state.wave));
  text('#hud-nectar', String(Math.floor(state.nectar)));
  text('#hud-vigor', String(Math.ceil(state.vigor)));
  hint.textContent = state.hint;
  refreshPalette();
  refreshActions();
  refreshOver();
}

// ------------------------------------------------------------ the loop

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(state, dt);
  for (const name of state.events) effect(name);
  state.events.length = 0;
  scene(state.wave, state.vigor, state.enemies.length);
  paint();
  refreshHud();
  requestAnimationFrame(frame);
}

layout();
window.addEventListener('resize', layout);
window.addEventListener('orientationchange', layout);
requestAnimationFrame((t) => { last = t; frame(t); });
