// Wiring: the frame loop, the HUD, the palette, the ledger and the walkthrough.
// The world itself lives in state.ts and update.ts; nothing here decides rules.

import { MACHINE_ORDER, MACHINES, WAGONS } from './config.ts';
import { choose, setRanges, tapField } from './input.ts';
import type { View } from './input.ts';
import { render } from './render.ts';
import type { Frame } from './render.ts';
import { BLEED, isWide } from './view.ts';
import { machineById, newGame, scrap, scrapValue, sendWave, upgrade, upgradeCostFor } from './state.ts';
import type { GameState } from './state.ts';
import { step } from './update.ts';
import type { MachineKey, WagonKey } from './types.ts';

const el = <T extends HTMLElement>(sel: string): T => document.querySelector(sel) as T;

const canvas = el<HTMLCanvasElement>('#stage');
const yard = el('.yard');
const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
const hud = { best: el('#hud-best'), wave: el('#hud-wave'), brass: el('#hud-brass'), sheds: el('#hud-sheds') };
const hint = el('#hint');
const palette = el('#palette');
const actions = el('#inspect');
const upgradeBtn = el<HTMLButtonElement>('#upgrade');
const scrapBtn = el<HTMLButtonElement>('#scrap');
const sendBtn = el<HTMLButtonElement>('#send');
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
const state: GameState = newGame(seed, 0, best);
let held = false;
let holdTimer = 0;

/** The logical canvas: the yard plus a bleed all round, turned on its side when wide. */
const logical = (wide: boolean): { w: number; h: number } => ({ w: (wide ? 660 : 420) + 2 * BLEED, h: (wide ? 420 : 660) + 2 * BLEED });

function view(): View {
  const rect = canvas.getBoundingClientRect();
  const wide = isWide();
  const { w, h } = logical(wide);
  const scale = Math.min(rect.width / w, rect.height / h);
  return { ox: (rect.width - w * scale) / 2, oy: (rect.height - h * scale) / 2, scale, wide };
}

function paintHud(): void {
  hud.best.textContent = String(state.best);
  hud.wave.textContent = String(state.wave);
  hud.brass.textContent = String(state.brass);
  hud.sheds.textContent = String(state.condition);
  hud.sheds.dataset.low = state.condition <= 35 ? 'yes' : 'no';
  hint.textContent = state.hint;
}

function paintCard(button: HTMLButtonElement, key: MachineKey): void {
  const spec = MACHINES[key];
  button.classList.toggle('card--arms', state.placing === key);
  button.classList.toggle('card--short', state.brass < spec.cost);
  button.setAttribute('aria-disabled', String(state.brass < spec.cost));
}

function paintActions(): void {
  const machine = state.inspecting === null ? undefined : machineById(state, state.inspecting);
  actions.hidden = !machine;
  if (!machine) return;
  const cost = upgradeCostFor(machine);
  upgradeBtn.textContent = machine.level >= 4 ? 'Fully upgraded' : `Upgrade \u00b7 ${cost}`;
  upgradeBtn.disabled = machine.level >= 4 || state.brass < cost;
  scrapBtn.textContent = `Scrap \u00b7 +${scrapValue(machine)}`;
}

function paintPalette(): void {
  for (const button of palette.querySelectorAll<HTMLButtonElement>('button')) {
    paintCard(button, button.dataset.key as MachineKey);
  }
}

function paintSend(): void {
  sendBtn.disabled = state.phase !== 'rest';
  sendBtn.textContent = state.phase === 'rest' ? `Send wave ${state.wave}` : `Wave ${state.wave} rolling`;
}

function paint(): void {
  paintHud();
  paintPalette();
  paintActions();
  paintSend();
  if (state.best > best) {
    best = state.best;
    writeStore('switchyard.best', String(best));
  }
}

function buildPalette(): void {
  for (const key of MACHINE_ORDER) {
    const spec = MACHINES[key];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'card';
    button.dataset.key = key;
    button.innerHTML = `<span class="card__swatch" style="background:${spec.colour}"></span><span class="card__label">${spec.name}</span><span class="card__tag">${spec.cost}</span>`;
    button.setAttribute('aria-label', `${spec.name}, ${spec.cost} brass. ${spec.role}`);
    button.addEventListener('click', () => {
      choose(state, key);
      paint();
    });
    button.addEventListener('mouseenter', () => {
      hint.textContent = `${spec.name} \u2014 ${spec.brief}`;
    });
    button.addEventListener('focus', () => {
      hint.textContent = `${spec.name} \u2014 ${spec.brief}`;
    });
    palette.append(button);
  }
}

function ledgerRow(name: string, tag: string, role: string, colour: string): string {
  return `<li class="row"><span class="card__swatch" style="background:${colour}"></span><span class="row__name">${name}</span><span class="row__tag">${tag}</span><span class="row__role">${role}</span></li>`;
}

function buildLedger(): void {
  const machines = MACHINE_ORDER.map((key) => ledgerRow(MACHINES[key].name, `${MACHINES[key].cost} brass`, MACHINES[key].role, MACHINES[key].colour)).join('');
  const wagons = (Object.keys(WAGONS) as WagonKey[]).map((key) => {
    const spec = WAGONS[key];
    const plate = spec.armor > 0 ? ` \u00b7 armour ${spec.armor}` : '';
    return ledgerRow(spec.name, `${spec.hp} hp${plate}`, spec.role, spec.colour);
  }).join('');
  el('#ledger-body').innerHTML =
    `<h2 class="panel__h">Machines you build</h2><ul class="rows">${machines}</ul>` +
    `<h2 class="panel__h">What rolls down the rails</h2><ul class="rows">${wagons}</ul>`;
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

function wire(): void {
  tourNext.addEventListener('click', () => tourStep(tourAt + 1));
  el('#tour-skip').addEventListener('click', closeTour);
  el('#ledger-btn').addEventListener('click', openLedger);
  el('#ledger-close').addEventListener('click', () => { ledger.hidden = true; });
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
function sizeCanvas(): void {
  const box = yard.getBoundingClientRect();
  const { w, h } = logical(isWide());
  const scale = Math.min(box.width / w, box.height / h);
  const cw = `${Math.max(1, Math.round(w * scale))}px`;
  const ch = `${Math.max(1, Math.round(h * scale))}px`;
  if (canvas.style.width !== cw || canvas.style.height !== ch) {
    canvas.style.width = cw;
    canvas.style.height = ch;
  }
}

function fit(): Frame {
  sizeCanvas();
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const width = Math.max(1, Math.round(rect.width * dpr));
  const height = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const v = view();
  const { w, h } = logical(v.wide);
  return { wide: v.wide, lw: w, lh: h, scale: v.scale, ox: v.ox, oy: v.oy, dpr };
}

function frame(now: number, last = { t: now }): void {
  const dt = Math.min(0.05, (now - last.t) / 1000);
  last.t = now;
  step(state, dt);
  render(ctx, state, reduced, fit());
  paint();
  requestAnimationFrame((t) => frame(t, last));
}

buildPalette();
buildLedger();
wire();
paint();
if (readStore('switchyard.toured', '') === '') openTour();
fit();
requestAnimationFrame((t) => frame(t));
