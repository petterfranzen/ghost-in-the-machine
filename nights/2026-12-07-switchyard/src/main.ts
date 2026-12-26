// Wiring: the frame loop, the HUD, the palette, the panel for a picked machine, the
// ledger, the walkthrough and the end of a run. The world itself lives in state.ts
// and update.ts; nothing here decides rules.

import { AIMS, EARLY_SECONDS, EVOLUTIONS, MACHINE_ORDER, MACHINES, MAX_LEVEL, WAGONS } from './config.ts';
import { cellAt, choose, letGo, setRanges, nextCell, tapCell } from './input.ts';
import type { View } from './input.ts';
import { fieldOf } from './field.ts';
import { paintYard, render } from './render.ts';
import type { Frame } from './render.ts';
import { nextStats, outlook, preview, record } from './page.ts';
import { drawAim, drawMachine, drawWagon } from './sprites.ts';
import { BLEED, isWide } from './view.ts';
import {
  canEvolve, canSend, costOf, earlyBonus, evolve, machineById, newGame, nextRun, nextWave, openYard, scrap, scrapValue, sendWave, setAim, upgrade,
  upgradeCostFor, wagonsLeft, wordsOf,
} from './state.ts';
import type { GameState } from './state.ts';
import { step } from './update.ts';
import { YARDS, YARD_ORDER } from './yards.ts';
import type { Aim, Cell, MachineKey, SpecKey, WagonKey, YardKey } from './types.ts';
import { Watch } from './sound/cues.ts';
import { Engine } from './sound/engine.ts';
import { RECIPES } from './sound/kit.ts';
import { Mixer } from './sound/mixer.ts';
import { SOUND_KEY, soundPref, soundValue } from './sound/preference.ts';

const el = <T extends HTMLElement>(sel: string): T => document.querySelector(sel) as T;

const canvas = el<HTMLCanvasElement>('#stage');
const yard = el('.yard');
const ctx = canvas.getContext('2d', { alpha: false }) as CanvasRenderingContext2D;
const hud = { best: el('#hud-best'), wave: el('#hud-wave'), brass: el('#hud-brass'), sheds: el('#hud-sheds') };
const hint = el('#hint');
const palette = el('#palette');
const panel = el('#inspect');
const panelPic = el('#inspect-pic');
const panelName = el('#inspect-name');
const panelMark = el('#inspect-mark');
const panelRecord = el('#inspect-record');
const panelText = el('#inspect-text');
const aimRow = el('#aims');
const upgradeBtn = el<HTMLButtonElement>('#upgrade');
const scrapBtn = el<HTMLButtonElement>('#scrap');
const next = el('#next');
const nextName = el('#next-name');
const nextList = el('#next-list');
const pauseBtn = el<HTMLButtonElement>('#pause');
const pausedNote = el('#paused');
const sheetNotes = document.querySelectorAll<HTMLElement>('.panel__wait');
const speedBtn = el<HTMLButtonElement>('#speed');
const soundBtn = el<HTMLButtonElement>('#sound');
const sendBtn = el<HTMLButtonElement>('#send');
const sendText = el('#send-text');
const sendSub = el('#send-sub');
const sendFill = el('#send-fill');
const ledger = el('#ledger');
const over = el('#over');
const yards = el('#yards');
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
/** The rules changed with the rework, so Best starts again and each yard has its own. */
const bestKey = (yard: YardKey): string => `switchyard.best2.${yard}`;
/** A saved count, or 0 when what is there is damaged. */
const saved = (key: string): number => {
  const n = Number(readStore(key, '0'));
  return Number.isInteger(n) && n > 0 && n < 1000 ? n : 0;
};
const bestOf = (yard: YardKey): number => saved(bestKey(yard));
const lastYard = YARD_ORDER.find((key) => key === readStore('switchyard.yard', '')) ?? 'hairpin';
const oldBest = saved('switchyard.best');
let best = bestOf(lastYard);

function savedHabits(): GameState['habits'] {
  try {
    const saved: unknown = JSON.parse(readStore('switchyard.aims', '{}'));
    return saved && typeof saved === 'object' ? (saved as GameState['habits']) : {};
  } catch {
    return {};
  }
}

const state: GameState = newGame(seed, 0, { yard: lastYard, best, habits: savedHabits() });
let fast = readStore('switchyard.fast', '') === '1';
let wantsSound = soundPref(readStore(SOUND_KEY, ''));
let engine: Engine | null = null;
let watch: Watch | null = null;
const mixer = new Mixer();
let held = false;
/** Is there room on the send button for the bonus and the count? */
let roomy = true;
let hover: Cell | null = null;
let holdTimer = 0;
/** What a mark 2 machine would become if you tapped again, and whose choice it is. */
let pick: { id: number; spec: SpecKey } | null = null;
/** The step under the mouse or the keyboard, whose reach the board shows. */
let eyed: SpecKey | 'up' | null = null;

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
  flag(hud.sheds, 'is-hit', state.marks.some((m) => m.kind === 'leak' && m.age < 0.4));
  say(hint, state.hint);
}

function able(node: HTMLElement, on: boolean): void {
  if (node.getAttribute('aria-disabled') !== String(!on)) node.setAttribute('aria-disabled', String(!on));
}

function paintPalette(): void {
  for (const [key, { button, tag }] of cards) {
    const cost = costOf(state, key);
    const short = state.brass < cost;
    say(tag, String(cost));
    flag(button, 'card--arms', state.placing === key);
    if (button.getAttribute('aria-pressed') !== String(state.placing === key)) button.setAttribute('aria-pressed', String(state.placing === key));
    flag(button, 'card--short', short);
    able(button, !short);
    const label = `${MACHINES[key].name}, ${cost} brass. ${MACHINES[key].role}`;
    if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
  }
}

/** Swap a node's picture only when it should show something else. */
function show(node: HTMLElement, key: string, make: () => HTMLCanvasElement): void {
  if (node.dataset.shows === key) return;
  node.dataset.shows = key;
  node.replaceChildren(make());
}

function paintPanel(): void {
  const m = state.inspecting === null ? undefined : machineById(state, state.inspecting);
  if (pick && pick.id !== m?.id) pick = null;
  if (panel.hidden !== !m) {
    panel.hidden = !m;
    palette.classList.toggle('is-away', Boolean(m));
    eyed = null;
  }
  if (!m) return;
  const choosing = canEvolve(m);
  // Where the panel must lie over the foot of the board, go to its head for a low machine.
  flag(panel, 'inspect--high', m.cell.row >= LOW_ROW);
  flag(panel, 'inspect--choosing', choosing);
  show(panelPic, `${m.spec ?? m.key}${m.level}`, () => machinePicture(m.key, 72, m.spec, m.level));
  say(panelName, wordsOf(m).name);
  say(panelMark, `Mark ${m.level}`);
  say(panelRecord, record(m));
  say(panelText, outlook(m, pick?.spec ?? null));
  aimRow.hidden = wordsOf(m).aims.length === 0;
  for (const [aim, button] of aimButtons) {
    button.hidden = !wordsOf(m).aims.includes(aim);
    if (button.getAttribute('aria-pressed') !== String(m.aim === aim)) button.setAttribute('aria-pressed', String(m.aim === aim));
  }

  upgradeBtn.hidden = choosing;
  const cost = upgradeCostFor(m);
  say(upgradeBtn, cost === null ? 'Top mark' : `Mark ${m.level + 1} \u00b7 ${cost}`);
  const off = cost === null || state.brass < cost;
  if (upgradeBtn.disabled !== off) upgradeBtn.disabled = off;
  MACHINES[m.key].specs.forEach((spec, i) => {
    const c = choices[i];
    c.button.hidden = !choosing;
    if (!choosing) return;
    const { name, brief, costs } = EVOLUTIONS[spec];
    const picked = pick?.spec === spec;
    c.button.dataset.spec = spec;
    show(c.pic, spec, () => machinePicture(m.key, 56, spec, 3));
    say(c.name, name);
    say(c.brief, brief);
    say(c.cost, picked ? (state.brass < costs[0] ? `Need ${costs[0] - state.brass} more` : `Buy \u00b7 ${costs[0]}`) : String(costs[0]));
    flag(c.button, 'choice--picked', picked);
    flag(c.button, 'choice--short', state.brass < costs[0]);
    if (c.button.getAttribute('aria-pressed') !== String(picked)) c.button.setAttribute('aria-pressed', String(picked));
  });
  say(scrapBtn, `Scrap +${scrapValue(m)}`);
}

/** The button sends a wave when it may, says what sending early pays, and while the
 *  last wave is still rolling on it counts the wagons down. */
function paintSend(): void {
  const ready = canSend(state) && !state.paused;
  const left = wagonsLeft(state);
  const bonus = earlyBonus(state);
  if (sendBtn.disabled !== !ready) sendBtn.disabled = !ready;
  say(sendText, state.paused ? 'Paused' : ready ? `Send wave ${nextWave(state)}` : `Wave ${state.wave}`);
  const early = bonus > 0 ? `+${bonus} brass now${roomy ? `, ${left} left` : ''}` : `${left} left`;
  say(sendSub, state.paused ? 'Resume to send' : state.phase === 'rest' ? 'When ready' : ready ? early : `${left} left`);
  flag(sendBtn, 'send--early', state.phase === 'wave' && ready);
  const share = state.phase === 'rest' || state.sinceOut === null ? 0 : Math.max(0, 1 - state.sinceOut / EARLY_SECONDS);
  const fill = `scaleX(${share.toFixed(3)})`;
  if (sendFill.style.transform !== fill) sendFill.style.transform = fill;
}

function paintPause(): void {
  const label = state.paused ? 'Resume' : 'Pause';
  if (pauseBtn.getAttribute('aria-label') !== label) {
    pauseBtn.setAttribute('aria-label', label);
    pauseBtn.title = `${label} (P)`;
    pauseBtn.dataset.paused = String(state.paused);
  }
  const off = state.phase === 'over';
  if (pauseBtn.disabled !== off) pauseBtn.disabled = off;
  say(pausedNote, state.paused ? 'Paused' : '');
  const wait = off || !state.paused ? '' : heldBySheet ? 'The yard waits while this is open.' : 'Paused. The yard stays still when you close this.';
  for (const note of sheetNotes) say(note, wait);
}

/** The yard is only held because a sheet lies over it, and rolls on when that closes. */
let heldBySheet = false;

/** The Ledger or Yards is opened: nothing should reach the sheds behind it. */
function openSheet(sheet: HTMLElement): void {
  if (!state.paused && state.phase !== 'over') {
    setPaused(true);
    heldBySheet = true;
  }
  sheet.hidden = false;
  paint();
}

function closeSheet(sheet: HTMLElement): void {
  sheet.hidden = true;
  if (heldBySheet) setPaused(false);
}

/** The player's own pause. With a sheet open it settles whether the yard waits after it too. */
function togglePause(): void {
  if (ledger.hidden && yards.hidden) return setPaused(!state.paused);
  if (state.phase === 'over') return;
  heldBySheet = !heldBySheet;
  paint();
}

/** Hold the yard still, or let it roll again. The sounds stop with it. */
function setPaused(on: boolean): void {
  if (state.phase === 'over' || state.paused === on) return;
  state.paused = on;
  heldBySheet = false;
  if (on) {
    mixer.clear();
    watch = null;
    engine?.hush();
  } else if (wantsSound && engine) {
    // A fresh watch, so what was built meanwhile is not all heard at once.
    watch = new Watch();
    engine.open();
  }
  paint();
}

function paintNext(): void {
  const key = `${state.yard}|${state.run}|${nextWave(state)}`;
  if (next.dataset.shows === key) return;
  next.dataset.shows = key;
  const { n, name, groups } = preview(state);
  say(nextName, `${n}: ${name}`);
  flag(next, 'next--many', groups.length > 5);
  nextList.replaceChildren(...groups.map((g) => {
    const item = document.createElement('li');
    const name = g.golden ? 'Brass skate, worth extra' : WAGONS[g.key].name;
    item.append(wagonPicture(g.key, 32, g.golden), String(g.count));
    item.title = name;
    item.setAttribute('aria-label', `${g.count} ${name}`);
    return item;
  }));
}

/** The end of a run: how far it got, what got through and what worked hardest. */
function paintOver(): void {
  const done = state.phase === 'over';
  if (over.hidden !== done) return;
  over.hidden = !done;
  if (!done) return;
  const { cleared, through, wrecked, early, top, record: isRecord } = state.tally;
  say(el('#over-waves'), cleared === 1 ? '1 wave cleared' : `${cleared} waves cleared`);
  say(el('#over-best'), isRecord ? `Your best in ${YARDS[state.yard].name}.` : `Best in ${YARDS[state.yard].name}: ${state.best}.`);
  const list = (Object.keys(WAGONS) as WagonKey[]).filter((k) => through[k]).map((k) => {
    const item = document.createElement('li');
    item.append(wagonPicture(k, 40), String(through[k]));
    item.title = WAGONS[k].name;
    item.setAttribute('aria-label', `${through[k]} ${WAGONS[k].name}`);
    return item;
  });
  el('#over-through').replaceChildren(...list);
  el('#over-worker').hidden = !top;
  if (top) {
    el('#over-pic').replaceChildren(machinePicture(top.key, 72, top.spec, top.level));
    say(el('#over-name'), `${wordsOf(top).name}, mark ${top.level}`);
    say(el('#over-work'), record(top));
  }
  say(el('#over-rest'), `${wrecked} wagons wrecked in all.${early > 0 ? ` ${early} brass earned by sending early.` : ''}`);
  el('#again').focus();
}

/** The reach the board shows next to the present one. */
function nextRange(): number | null {
  const m = state.inspecting === null ? undefined : machineById(state, state.inspecting);
  if (!m) return null;
  const spec = eyed && eyed !== 'up' ? eyed : pick?.spec ?? null;
  return canEvolve(m) ? nextStats(m, spec)?.range ?? null : eyed === 'up' ? nextStats(m, null)?.range ?? null : null;
}

function paint(): void {
  paintHud();
  paintPalette();
  paintPanel();
  paintSend();
  paintPause();
  paintNext();
  paintOver();
  if (state.best > best) {
    best = state.best;
    writeStore(bestKey(state.yard), String(best));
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

const machinePicture = (key: MachineKey, css: number, spec: SpecKey | null = null, level = 1): HTMLCanvasElement =>
  picture(css, 62, (c) => drawMachine(c, { key, spec, level }, { x: 24, y: 33 }));

const wagonPicture = (key: WagonKey, css: number, golden = false): HTMLCanvasElement =>
  picture(css, key === 'loco' ? 80 : 60, (c) => drawWagon(c, key, key === 'loco' ? { x: 38, y: 38 } : { x: 28, y: 28 }, 0, golden));

/** The colour each machine wears on the board, for the edge of its card. */
const EDGE: Record<MachineKey, string> = { shoe: '#F2B632', crane: '#4C8FC9', brake: '#DE7A35', caps: '#D2452F' };

/** From this row down, a machine may be under the panel on a short phone. */
const LOW_ROW = 9;

const cards = new Map<MachineKey, { button: HTMLButtonElement; tag: HTMLElement }>();
const aimButtons = new Map<Aim, HTMLButtonElement>();

function buildPalette(): void {
  for (const key of MACHINE_ORDER) {
    const spec = MACHINES[key];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'card';
    button.dataset.key = key;
    button.style.setProperty('--edge', EDGE[key]);
    button.innerHTML = `<span class="card__label">${spec.name}</span><span class="card__tag"></span><span class="card__brief">${spec.brief}</span>`;
    button.prepend(machinePicture(key, 80));
    button.addEventListener('click', () => {
      choose(state, key, window.matchMedia('(pointer: coarse)').matches);
      paint();
    });
    cards.set(key, { button, tag: button.querySelector('.card__tag') as HTMLElement });
    palette.append(button);
  }
}

function buildAims(): void {
  for (const aim of Object.keys(AIMS) as Aim[]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'aim';
    button.append(picture(14, 12, (c) => drawAim(c, aim, 6, 6)), AIMS[aim].label);
    button.setAttribute('aria-label', `Go for ${AIMS[aim].says}`);
    button.addEventListener('click', () => {
      if (state.inspecting !== null && setAim(state, state.inspecting, aim)) writeStore('switchyard.aims', JSON.stringify(state.habits));
      paint();
    });
    aimButtons.set(aim, button);
    aimRow.append(button);
  }
}

/** The two things a mark 2 machine can become. The first tap shows, the second buys. */
const choices = [0, 1].map(() => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'choice';
  button.hidden = true;
  const part = (cls: string): HTMLElement => {
    const span = document.createElement('span');
    span.className = `choice__${cls}`;
    button.append(span);
    return span;
  };
  const parts = { button, pic: part('pic'), name: part('name'), cost: part('cost'), brief: part('brief') };
  button.addEventListener('click', () => {
    const spec = button.dataset.spec as SpecKey;
    const id = state.inspecting;
    if (id === null) return;
    if (pick?.spec === spec) evolve(state, id, spec);
    else pick = { id, spec };
    paint();
  });
  const eye = (on: boolean) => (): void => { eyed = on ? (button.dataset.spec as SpecKey) : null; };
  button.addEventListener('pointerenter', eye(true));
  button.addEventListener('pointerleave', eye(false));
  upgradeBtn.before(button);
  return parts;
});

function ledgerRows(rows: { pic: HTMLCanvasElement; name: string; tag: string; role: string; sub?: boolean }[]): HTMLElement {
  const list = document.createElement('ul');
  list.className = 'rows';
  for (const { pic, name, tag, role, sub } of rows) {
    const row = document.createElement('li');
    row.className = sub ? 'row row--sub' : 'row';
    row.innerHTML = `<span class="row__name">${name}</span><span class="row__tag">${tag}</span><span class="row__role">${role}</span>`;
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
  const text = (words: string): HTMLElement => {
    const p = document.createElement('p');
    p.className = 'panel__p';
    p.textContent = words;
    return p;
  };
  const machines = MACHINE_ORDER.flatMap((key) => [
    { pic: machinePicture(key, 56), name: MACHINES[key].name, tag: `${MACHINES[key].cost} brass`, role: MACHINES[key].role },
    ...MACHINES[key].specs.map((spec) => ({
      pic: machinePicture(key, 56, spec, 3), name: EVOLUTIONS[spec].name, tag: `${EVOLUTIONS[spec].costs[0]} brass`, role: EVOLUTIONS[spec].role, sub: true,
    })),
  ]);
  const wagons = (Object.keys(WAGONS) as WagonKey[]).map((key) => {
    const spec = WAGONS[key];
    const plate = spec.armor > 0 ? ` \u00b7 armour ${spec.armor}` : '';
    return { pic: wagonPicture(key, 56), name: spec.name, tag: `${spec.hp} hp${plate}`, role: spec.role };
  });
  const old = oldBest > 0 ? [heading('Before the rework'), text(`Your best was ${oldBest} waves. The rules are new, so Best counts from the start again.`)] : [];
  el('#ledger-body').append(
    heading('How the yard works'),
    text(`Every machine improves to mark 2. At mark 3 it becomes one of two things, for good. Mark ${MAX_LEVEL} is the last. Each machine of a kind makes the next one of that kind dearer.`),
    text('Wagons cannot pass each other, so quick ones bunch up behind slow ones. Two brakes on the same rail work no harder than one.'),
    text('Once the last wagon of a wave is on the rails you may send the next. The sooner you do, the more brass it pays.'),
    heading('Machines you build'), ledgerRows(machines), heading('What rolls down the rails'), ledgerRows(wagons), ...old,
  );
}

const TOUR: { text: string; target: string | null }[] = [
  { text: 'Runaway wagons roll down the rails to your sheds. Each one that gets there costs you some. At none the run is over.', target: '#hud-sheds' },
  { text: 'Tap a square beside the rails, then a machine. Hold a finger on the yard to see what every machine reaches.', target: '#palette' },
  { text: 'Brass pays for machines. You get it for wrecking wagons and clearing waves. Tap a machine to improve it. At mark 3 you choose what it becomes.', target: '#hud-brass' },
  { text: 'A picked machine can also be told what to go for: the first wagon, the heaviest, the weakest. It matters more each wave.', target: '.yard' },
  { text: 'Send a wave when you are ready. Send the next one before this one is done and it pays extra, if you can hold both.', target: '#send' },
  { text: 'There are five yards, each with its own trick and its own best. Start wherever you like.', target: '#yards-btn' },
];
// ---- choosing a yard

/** A yard's own ground, rails and sheds, painted small, lying as the board lies. */
function map(yard: YardKey): HTMLCanvasElement {
  const wide = isWide();
  const { w, h } = logical(wide);
  const pic = document.createElement('canvas');
  const k = 0.55;
  pic.width = Math.round(w * k);
  pic.height = Math.round(h * k);
  pic.className = 'map';
  pic.setAttribute('aria-hidden', 'true');
  const c = pic.getContext('2d') as CanvasRenderingContext2D;
  c.scale(k, k);
  paintYard(c, fieldOf(yard), wide, w, h);
  return pic;
}

function openYards(): void {
  const busy = state.phase !== 'over' && (state.wave > 1 || state.phase === 'wave' || state.machines.length > 0);
  el('#yards-note').textContent = busy ? 'Going to another yard ends the run you are in.' : 'Each yard keeps its own best.';
  el('#yards-list').replaceChildren(...YARD_ORDER.map((key) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'plan';
    const here = key === state.yard;
    button.innerHTML = `<span class="plan__name">${YARDS[key].name}</span><span class="plan__best">${here ? 'You are here \u00b7 ' : ''}Best ${here ? state.best : bestOf(key)}</span><span class="plan__idea">${YARDS[key].idea}</span>`;
    if (here) button.setAttribute('aria-current', 'true');
    button.prepend(map(key));
    button.addEventListener('click', () => goTo(key));
    return button;
  }));
  openSheet(yards);
  el('#yards-close').focus();
}

function closeYards(): void {
  if (yards.hidden) return;
  closeSheet(yards);
  el('#yards-btn').focus();
}

function goTo(key: YardKey): void {
  if (key !== state.yard) {
    best = bestOf(key);
    // Through `setPaused`, not just the new run's flag: the sound has to come back too.
    setPaused(false);
    openYard(state, key, best);
    writeStore('switchyard.yard', key);
    state.hint = YARDS[key].idea;
  } else if (state.phase === 'over') nextRun(state);
  closeYards();
  paint();
}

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
  openSheet(ledger);
  el('#ledger-close').focus();
}

function closeLedger(): void {
  if (ledger.hidden) return;
  closeSheet(ledger);
  el('#ledger-btn').focus();
}

/** Sound is made here and nowhere else, and only ever from a tap or a key:
 *  the browser would not let a page start one on its own anyway. */
function startSound(): void {
  if (!engine) engine = new Engine(new AudioContext({ latencyHint: 'interactive' }));
  watch = new Watch();
  mixer.clear();
  engine.open();
}

/** The sound button: silent until it is asked for, remembered after that. */
function setSound(wanted: boolean): void {
  wantsSound = wanted;
  writeStore(SOUND_KEY, soundValue(wanted));
  paintSound();
  if (wanted) startSound();
  else {
    mixer.clear();
    watch = null;
    engine?.hush();
  }
}

function paintSound(): void {
  soundBtn.setAttribute('aria-pressed', String(wantsSound));
}

/** A remembered setting waits for the player's first touch: no AudioContext
 *  is made until a gesture asks for one. */
function armSound(): void {
  const go = (): void => { if (wantsSound) startSound(); };
  window.addEventListener('pointerdown', go, { once: true, capture: true });
  window.addEventListener('keydown', go, { once: true, capture: true });
}

/** Everything the yard did this frame worth hearing, through the mixer, so
 *  twenty machines at double speed stay a yard and not a din. */
function hear(step: number): void {
  if (!engine || !watch) return;
  for (const cue of watch.hear(state, step)) {
    const recipe = RECIPES[cue.key];
    if (!recipe) continue;
    const play = mixer.ask(engine.now(), cue.key, recipe.span, recipe.weight);
    if (play) engine.play(cue.key, play, cue.pitch);
  }
}

function wire(): void {
  tourNext.addEventListener('click', () => tourStep(tourAt + 1));
  el('#tour-skip').addEventListener('click', closeTour);
  el('#ledger-btn').addEventListener('click', openLedger);
  el('#ledger-close').addEventListener('click', closeLedger);
  ledger.addEventListener('click', (event) => { if (event.target === ledger) closeLedger(); });
  pauseBtn.addEventListener('click', togglePause);
  document.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    // Space presses a focused button and scrolls an open sheet, so it only pauses from the board or nowhere.
    const space = event.key === ' ' && ledger.hidden && yards.hidden && (event.target === canvas || event.target === document.body);
    if (!space && event.key.toLowerCase() !== 'p') return;
    event.preventDefault();
    togglePause();
  });
  // A right click puts down whatever is in hand. (Not `contextmenu`: a long press raises that too.)
  document.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 2) return;
    letGo(state);
    paint();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (ledger.hidden && yards.hidden) letGo(state);
    closeLedger();
    closeYards();
  });
  el('#yards-btn').addEventListener('click', openYards);
  el('#over-yards').addEventListener('click', openYards);
  el('#yards-close').addEventListener('click', closeYards);
  yards.addEventListener('click', (event) => { if (event.target === yards) closeYards(); });
  el('#inspect-back').addEventListener('click', () => {
    letGo(state);
    paint();
  });
  el('#again').addEventListener('click', () => {
    nextRun(state);
    paint();
    sendBtn.focus();
  });
  speedBtn.addEventListener('click', () => {
    fast = !fast;
    writeStore('switchyard.fast', fast ? '1' : '');
    speedBtn.setAttribute('aria-checked', String(fast));
  });
  speedBtn.setAttribute('aria-checked', String(fast));
  soundBtn.addEventListener('click', () => setSound(!wantsSound));
  paintSound();
  if (wantsSound) armSound();
  sendBtn.addEventListener('click', () => {
    sendWave(state);
    paint();
  });
  upgradeBtn.addEventListener('click', () => {
    if (state.inspecting !== null) upgrade(state, state.inspecting);
    paint();
  });
  for (const [type, on] of [['pointerenter', true], ['pointerleave', false], ['focus', true], ['blur', false]] as const) {
    upgradeBtn.addEventListener(type, () => { eyed = on ? 'up' : null; });
  }
  scrapBtn.addEventListener('click', () => {
    if (state.inspecting !== null) scrap(state, state.inspecting);
    paint();
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    held = false;
    holdTimer = window.setTimeout(() => {
      held = true;
      setRanges(state, true);
    }, 420);
  });
  canvas.addEventListener('pointerup', (event) => {
    window.clearTimeout(holdTimer);
    setRanges(state, false);
    if (held || event.button !== 0) return;
    const box = canvas.getBoundingClientRect();
    const at = view();
    tapCell(state, cellAt(at, event.clientX - box.left, event.clientY - box.top), at.wide, event.shiftKey);
    paint();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    const box = canvas.getBoundingClientRect();
    hover = cellAt(view(), event.clientX - box.left, event.clientY - box.top);
  });
  canvas.addEventListener('pointerleave', () => {
    hover = null;
    window.clearTimeout(holdTimer);
    setRanges(state, false);
  });
  canvas.addEventListener('keydown', (event) => {
    const way = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[event.key];
    const { wide } = board;
    if (way) {
      event.preventDefault();
      const picked = state.inspecting === null ? undefined : machineById(state, state.inspecting);
      const to = nextCell(state, picked?.cell ?? state.selected ?? hover, ...way, wide);
      // With a machine in hand the square only shows what it would reach there.
      if (state.placing) hover = to;
      else if (to && to !== picked?.cell && to !== state.selected) tapCell(state, to, wide);
    } else if (event.key === 'Enter' && state.placing && hover) tapCell(state, hover, wide, event.shiftKey);
    paint();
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
  // At most two pixels to one, and never more than a big screen can fill in time.
  const dpr = Math.min(2, window.devicePixelRatio || 1, Math.max(1, Math.sqrt(4.5e6 / (cw * ch))));
  const width = Math.round(cw * dpr);
  const height = Math.round(ch * dpr);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
    canvas.style.width = `${cw}px`;
    canvas.style.height = `${ch}px`;
  }
  roomy = sendBtn.clientWidth > 180;
  return { wide, lw: w, lh: h };
}

/** A wagon in the sheds shakes the whole board for a moment. The canvas itself
 *  moves, so nothing has to be painted again. */
function sway(): void {
  const hits = reduced ? [] : state.marks.filter((m) => m.kind === 'leak' && m.age < 0.22).map((m) => 1 - m.age / 0.22);
  const by = 4 * Math.max(0, ...hits);
  const to = by === 0 ? '' : `translate(${(Math.sin(state.elapsed * 48) * by).toFixed(1)}px, ${(Math.cos(state.elapsed * 41) * by).toFixed(1)}px)`;
  if (canvas.style.transform !== to) canvas.style.transform = to;
}

function frame(now: number, last = { t: now }): void {
  const dt = Math.min(0.05, (now - last.t) / 1000);
  last.t = now;
  // Nothing rolls while nobody can see it.
  if (document.hidden) return void requestAnimationFrame((t) => frame(t, last));
  const speed = fast ? 2 : 1;
  for (let i = 0; i < speed; i += 1) step(state, dt);
  if (wantsSound && !state.paused) hear(dt * speed);
  render(ctx, state, reduced, { ...board, hover, nextRange: nextRange() });
  sway();
  paint();
  requestAnimationFrame((t) => frame(t, last));
}

let board = fit();
new ResizeObserver(() => { board = fit(); }).observe(yard);
window.addEventListener('resize', () => { board = fit(); });
// The yard is quiet while the tab is away, and picks up where it left off.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    mixer.clear();
    watch = null;
    engine?.hush();
    // A wave under way waits, and still waits when the player comes back.
    if (state.phase === 'wave') {
      heldBySheet = false;
      setPaused(true);
    }
  } else if (state.paused) return;
  else if (wantsSound && !engine) startSound();
  else if (wantsSound) { watch = new Watch(); engine?.open(); }
});

buildPalette();
buildAims();
buildLedger();
wire();
paint();
if (readStore('switchyard.toured', '') === '') openTour();
requestAnimationFrame((t) => frame(t));
