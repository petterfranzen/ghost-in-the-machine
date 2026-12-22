// Wiring: the frame loop, the HUD, the palette, the ledger and the walkthrough.
// The world itself lives in state.ts and update.ts; nothing here decides rules.

import { MACHINE_ORDER, MACHINES, MAX_LEVEL, WAGONS } from './config.ts';
import { choose, setRanges, tapField } from './input.ts';
import type { View } from './input.ts';
import * as fx from './fx.ts';
import { render } from './render.ts';
import type { Frame } from './render.ts';
import { dueWagons, sentences, waveLeft } from './page.ts';
import type { Due } from './page.ts';
import { drawMachine, drawWagon } from './sprites.ts';
import { BLEED, isWide } from './view.ts';
import { machineById, newGame, scrap, scrapValue, sendWave, upgrade, upgradeCostFor } from './state.ts';
import type { GameState } from './state.ts';
import { step } from './update.ts';
import type { MachineKey, WagonKey } from './types.ts';

const el = <T extends HTMLElement>(sel: string): T => document.querySelector(sel) as T;

const canvas = el<HTMLCanvasElement>('#stage');
const yard = el('.yard');
const ctx = canvas.getContext('2d', { alpha: false }) as CanvasRenderingContext2D;
const hud = { best: el('#hud-best'), wave: el('#hud-wave'), brass: el('#hud-brass'), sheds: el('#hud-sheds') };
const hintText = el('#hint-text');
const preview = el('#hint-preview');
const fastBtn = el<HTMLButtonElement>('#fast');
const palette = el('#palette');
const actions = el('#inspect');
const inspectName = el('#inspect-name');
const inspectMark = el('#inspect-mark');
const upgradeBtn = el<HTMLButtonElement>('#upgrade');
const scrapBtn = el<HTMLButtonElement>('#scrap');
const sendBtn = el<HTMLButtonElement>('#send');
const sendText = el('#send-text');
const sendFill = el('#send-fill');
const ledger = el('#ledger');
const tour = el('#tour');
const tourText = el('#tour-text');
const tourNext = el<HTMLButtonElement>('#tour-next');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** localStorage, but a browser that refuses it still gets a full game. */
function readStore(key: string, fallback: string): string {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStore(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode: the game is unaffected */
  }
}

const seed = new URLSearchParams(location.search).get('seed') ?? 'switchyard';
let best = Number(readStore('switchyard.best', '0')) || 0;
let fast = readStore('switchyard.fast', '0') === '1';
const state: GameState = newGame(seed, 0, best);
let held = false;
let holdTimer = 0;
let previewed = -1;

/** The logical canvas: the yard plus a bleed all round, turned on its side when wide. */
const logical = (wide: boolean): { w: number; h: number } => ({ w: (wide ? 660 : 420) + 2 * BLEED, h: (wide ? 420 : 660) + 2 * BLEED });

function view(): View {
  const rect = canvas.getBoundingClientRect();
  const wide = isWide();
  const { w, h } = logical(wide);
  const scale = Math.min(rect.width / w, rect.height / h);
  return { ox: (rect.width - w * scale) / 2, oy: (rect.height - h * scale) / 2, scale, wide };
}

/** Write to the page only what changed: paint runs every frame. */
function say(node: HTMLElement, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}

function flag(node: HTMLElement, name: string, on: boolean): void {
  if (node.classList.contains(name) !== on) node.classList.toggle(name, on);
}

function paintHud(): void {
  say(hud.best, String(state.best));
  say(hud.wave, String(state.wave));
  say(hud.brass, String(state.brass));
  say(hud.sheds, String(state.condition));
  flag(hud.sheds, 'is-low', state.condition <= 35);
  flag(hud.sheds, 'is-hit', fx.stain() > 0);
  say(hintText, state.hint);
}

/** Between waves the message line leads with what the next one brings. */
function paintPreview(): void {
  const rest = state.phase === 'rest';
  if (preview.hidden !== !rest) preview.hidden = !rest;
  if (!rest) return;
  const at = state.run * 1000 + state.wave;
  if (previewed === at) return;
  previewed = at;
  preview.replaceChildren(...dueWagons(state.wave).map(dueItem));
}

function dueItem(due: Due): HTMLElement {
  const span = document.createElement('span');
  span.className = 'due';
  span.setAttribute('role', 'img');
  span.setAttribute('aria-label', `${WAGONS[due.key].name}, ${due.count} due`);
  span.append(wagonPicture(due.key, 28, due.golden));
  const n = document.createElement('span');
  n.className = 'due__n';
  n.setAttribute('aria-hidden', 'true');
  n.textContent = String(due.count);
  span.append(n);
  return span;
}

/** The 2x switch, its state kept in the store like the best score. */
function paintFast(): void {
  const on = String(fast);
  if (fastBtn.getAttribute('aria-checked') !== on) fastBtn.setAttribute('aria-checked', on);
}

function paintPalette(): void {
  for (const [key, button] of cards) {
    const short = state.brass < MACHINES[key].cost;
    flag(button, 'card--arms', state.placing === key);
    flag(button, 'card--short', short);
    if (button.getAttribute('aria-disabled') !== String(short)) button.setAttribute('aria-disabled', String(short));
  }
}

function paintActions(): void {
  const machine = state.inspecting === null ? undefined : machineById(state, state.inspecting);
  if (actions.hidden !== !machine) actions.hidden = !machine;
  if (!machine) return;
  // On a short phone the bar would lie on the lowest plots: go to the top for those.
  flag(actions, 'inspect--high', machine.cell.row >= LOW_ROW);
  const cost = upgradeCostFor(machine);
  const full = machine.level >= MAX_LEVEL;
  say(inspectName, MACHINES[machine.key].name);
  say(inspectMark, `Mark ${machine.level} of ${MAX_LEVEL}`);
  say(upgradeBtn, full ? 'Top mark' : `Upgrade \u00b7 ${cost}`);
  const off = full || state.brass < cost;
  if (upgradeBtn.disabled !== off) upgradeBtn.disabled = off;
  say(scrapBtn, `Scrap \u00b7 +${scrapValue(machine)}`);
}

/** Between waves the button sends one; during a wave it counts the wagons down. */
function paintSend(): void {
  const rest = state.phase === 'rest';
  const left = waveLeft(state);
  if (sendBtn.disabled !== !rest) sendBtn.disabled = !rest;
  say(sendText, rest ? `Send wave ${state.wave}` : `Wave ${state.wave}: ${left} left`);
  const share = rest ? 0 : left / Math.max(1, state.spawns.length);
  const fill = `scaleX(${share.toFixed(3)})`;
  if (sendFill.style.transform !== fill) sendFill.style.transform = fill;
}

function paint(): void {
  paintHud();
  paintPreview();
  paintPalette();
  paintActions();
  paintSend();
  if (state.best > best) {
    best = state.best;
    writeStore('switchyard.best', String(best));
  }
}

// ---- the printed margin: pictures of the things themselves

/** A small canvas holding one drawing, `units` rule units across at `css` pixels. */
function picture(css: number, units: number, paint: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const pic = document.createElement('canvas');
  // Twice the pixels at least, so the phone's smaller size and a sharp screen both look crisp.
  const px = Math.round(css * Math.max(2, Math.min(3, window.devicePixelRatio || 1)));
  pic.width = pic.height = px;
  pic.className = 'pic';
  pic.setAttribute('aria-hidden', 'true');
  const c = pic.getContext('2d') as CanvasRenderingContext2D;
  c.scale(px / units, px / units);
  paint(c);
  return pic;
}

/** Machines are drawn a little wider than they look on the board: their jibs
 *  reach the edge of the card, and the magnet's drum has to fit inside it. */
const MACHINE_UNITS = 64;

const machinePicture = (key: MachineKey, css: number): HTMLCanvasElement =>
  picture(css, MACHINE_UNITS, (c) => drawMachine(c, key, { x: 24, y: 32 }, 1, -0.6));

const wagonPicture = (key: WagonKey, css: number, golden = false): HTMLCanvasElement =>
  picture(css, 60, (c) => drawWagon(c, key, { x: 28, y: 28 }, 0, golden));

/** The colour each machine wears on the board, for the edge of its card. */
const EDGE: Record<MachineKey, string> = { chock: '#F2B632', magnet: '#4C8FC9', sander: '#DE7A35', fog: '#D2452F' };

/** From this row down, a machine is under the phone's inspect bar on a short screen. */
const LOW_ROW = 9;

const cards = new Map<MachineKey, HTMLButtonElement>();

function buildPalette(): void {
  for (const key of MACHINE_ORDER) {
    const spec = MACHINES[key];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'card';
    button.dataset.key = key;
    button.style.setProperty('--edge', EDGE[key]);
    button.innerHTML = `<span class="card__label">${spec.name}</span><span class="card__tag">${spec.cost}</span><span class="card__brief">${sentences(spec.brief)}</span>`;
    button.prepend(machinePicture(key, 64));
    button.setAttribute('aria-label', `${spec.name}, ${spec.cost} brass. ${spec.role}`);
    button.addEventListener('click', () => {
      choose(state, key);
      paint();
    });
    cards.set(key, button);
    palette.append(button);
  }
}

function ledgerRows(rows: { pic: HTMLCanvasElement; name: string; tag: string; role: string }[]): HTMLElement {
  const list = document.createElement('ul');
  list.className = 'rows';
  for (const { pic, name, tag, role } of rows) {
    const row = document.createElement('li');
    row.className = 'row';
    row.innerHTML = `<span class="row__name">${name}</span><span class="row__tag">${tag}</span><span class="row__role">${sentences(role)}</span>`;
    row.prepend(pic);
    list.append(row);
  }
  return list;
}

function buildLedger(): void {
  const heading = (text: string): HTMLElement => {
    const h = document.createElement('h2');
    h.className = 'panel__h';
    h.textContent = text;
    return h;
  };
  const machines = MACHINE_ORDER.map((key) => ({ pic: machinePicture(key, 56), name: MACHINES[key].name, tag: `${MACHINES[key].cost} brass`, role: MACHINES[key].role }));
  const wagons = (Object.keys(WAGONS) as WagonKey[]).map((key) => {
    const spec = WAGONS[key];
    const plate = spec.armor > 0 ? ` \u00b7 armour ${spec.armor}` : '';
    return { pic: wagonPicture(key, 56), name: spec.name, tag: `${spec.hp} hp${plate}`, role: spec.role };
  });
  el('#ledger-body').append(heading('Machines you build'), ledgerRows(machines), heading('What rolls down the rails'), ledgerRows(wagons));
}

const TOUR: { text: string; target: string | null }[] = [
  { text: 'This is the yard. Anything that gets past your machines takes a bite out of Sheds; when that is empty the sheds refill and the next run waits for you to send a wave, while Best keeps your high-water mark.', target: '#hud-sheds' },
  { text: 'Brass is what you build with. It comes from wrecking wagons and from clearing waves \u2014 there is nothing to pick up off the ground.', target: '#hud-brass' },
  { text: 'Tap a square of ballast, then a machine \u2014 or pick the machine first and tap squares after. Long press the yard to see every machine\u2019s reach.', target: '#palette' },
  { text: 'Every wagon is different: some are armoured, some are fast, some are just heavy. The Ledger lists them, and the game names each one the first time it rolls on.', target: '#ledger-btn' },
  { text: 'When you are ready, send the wave. The gap between waves is yours to spend.', target: '#send' },
];
let tourAt = -1;

function tourStep(at: number): void {
  document.querySelectorAll('.touring').forEach((node) => node.classList.remove('touring'));
  if (at >= TOUR.length) return closeTour();
  tourAt = at;
  tourText.textContent = TOUR[at].text;
  tourNext.textContent = at === TOUR.length - 1 ? 'Start' : 'Next';
  if (TOUR[at].target) document.querySelector(TOUR[at].target)?.classList.add('touring');
}

function closeTour(): void {
  document.querySelectorAll('.touring').forEach((node) => node.classList.remove('touring'));
  tour.hidden = true;
  tourAt = -1;
  writeStore('switchyard.toured', '1');
}

function openTour(): void {
  tour.hidden = false;
  tourStep(0);
}

function openLedger(): void {
  ledger.hidden = false;
  el('#ledger-close').focus();
}

function closeLedger(): void {
  if (ledger.hidden) return;
  ledger.hidden = true;
  el('#ledger-btn').focus();
}

function wire(): void {
  tourNext.addEventListener('click', () => tourStep(tourAt + 1));
  el('#tour-skip').addEventListener('click', closeTour);
  el('#ledger-btn').addEventListener('click', openLedger);
  fastBtn.addEventListener('click', () => {
    fast = !fast;
    writeStore('switchyard.fast', fast ? '1' : '0');
    paintFast();
  });
  el('#ledger-close').addEventListener('click', closeLedger);
  ledger.addEventListener('click', (event) => { if (event.target === ledger) closeLedger(); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeLedger(); });
  sendBtn.addEventListener('click', () => {
    sendWave(state);
    paint();
  });
  upgradeBtn.addEventListener('click', () => {
    if (state.inspecting !== null) upgrade(state, state.inspecting);
    paint();
  });
  scrapBtn.addEventListener('click', () => {
    if (state.inspecting !== null) scrap(state, state.inspecting);
    paint();
  });
  canvas.addEventListener('pointerdown', () => {
    held = false;
    holdTimer = window.setTimeout(() => {
      held = true;
      setRanges(state, true);
    }, 420);
  });
  canvas.addEventListener('pointerup', (event) => {
    window.clearTimeout(holdTimer);
    setRanges(state, false);
    if (held) return;
    const box = canvas.getBoundingClientRect();
    tapField(state, view(), event.clientX - box.left, event.clientY - box.top);
    paint();
  });
  canvas.addEventListener('pointerleave', () => {
    window.clearTimeout(holdTimer);
    setRanges(state, false);
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });
}

/** The board keeps its own proportions: fit the whole canvas into the space it has. */
function fit(): Frame {
  const wide = isWide();
  const { w, h } = logical(wide);
  const room = yard.getBoundingClientRect();
  const scale = Math.max(0.1, Math.min(room.width / w, room.height / h));
  const cw = Math.round(w * scale);
  const ch = Math.round(h * scale);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const width = Math.round(cw * dpr);
  const height = Math.round(ch * dpr);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    canvas.style.width = `${cw}px`;
    canvas.style.height = `${ch}px`;
  }
  return { wide, lw: w, lh: h };
}

/** A leak shifts the whole board. The canvas itself moves, so nothing smears. */
function sway(): void {
  const shift = fx.quake();
  const out = shift === 0 ? '' : `translate(${(Math.sin(state.elapsed * 48) * shift).toFixed(2)}px, ${(Math.cos(state.elapsed * 41) * shift).toFixed(2)}px)`;
  if (canvas.style.transform !== out) canvas.style.transform = out;
}

function frame(now: number, last = { t: now }): void {
  const dt = Math.min(0.05, (now - last.t) / 1000);
  last.t = now;
  // 2x runs the same rules twice a frame at the same dt: never a longer step.
  step(state, dt);
  if (fast) step(state, dt);
  fx.update(state, dt * (fast ? 2 : 1), reduced);
  render(ctx, state, reduced, board);
  sway();
  paint();
  requestAnimationFrame((t) => frame(t, last));
}

let board = fit();
new ResizeObserver(() => { board = fit(); }).observe(yard);
window.addEventListener('resize', () => { board = fit(); });

buildPalette();
buildLedger();
wire();
paintFast();
paint();
if (readStore('switchyard.toured', '') === '') openTour();
requestAnimationFrame((t) => frame(t));
