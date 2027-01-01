// Wiring: the frame loop, the HUD, the palette, the panel for a picked machine, the
// ledger, the walkthrough and the end of a run. The world itself lives in state.ts
// and update.ts; nothing here decides rules.

import { AIMS, EVOLUTIONS, HEAVY_SAY, MACHINE_ORDER, MACHINES, MAX_LEVEL, RARE, RARE_FROM, WAGONS } from './config.ts';
import { cellAt, choose, letGo, reread, setRanges, shown, nextCell, tapCell } from './input.ts';
import { reachOf } from './pairs.ts';
import type { View } from './input.ts';
import { Count, EASE, MOVE } from './motion.ts';
import { render } from './render.ts';
import type { Frame } from './render.ts';
import { ENDLESS_KEY, readOpen, writeOpen } from './endless.ts';
import { broke, lampSay, nextStats, outlook, preview, record } from './page.ts';
import { EDGE, aimPicture, logical, machinePicture, wagonPicture, yardMap } from './pictures.ts';
import { GRADES, TOP_GRADE, shortOf } from './grades.ts';
import { CAREER_KEY, SHIFT_KEY, keepOnly, openedBy, payOwed, payWin, payYard, noLess, purse, readCareer, readShift, throwNow, toldOf, writeCareer, writeShift } from './save.ts';
import { crewList, el, gradeList, kitList, node, paintChoices, paintDepot, paintEnd } from './screens.ts';
import { leverList, lookAt, paintLines, paintPaid, suggested, swing, swipeLines } from './frame.ts';
import { ranWith, report } from './gave.ts';
import type { Gift } from './gave.ts';
import { LEGS, closeLeg, newShift, openLeg, promote, reroll, shedsAt, take } from './shift.ts';
import { RANKS, rankOf } from './crews.ts';
import { isWide } from './view.ts';
import { allSent, canEvolve, canSend, costOf, earlyBonus, earlyShare, evolve, evolveCost, machineById, news as sayNews, newGame, nextRun, nextWave, noRoom, openYard, scrap, scrapValue, sendWave, setAim, stakeOf, statsOf, sureOfNext, untilNext, upgrade, upgradeCostFor, wagonsLeft, wordsOf } from './state.ts';
import type { GameState } from './state.ts';
import type { Paid, Purse } from './frame.ts';
import type { Shift } from './shift.ts';
import { engineAlone, step } from './update.ts';
import type { Left } from './yardsave.ts';
import { YARD_KEY, readYard, worthKeeping, writeYard } from './yardsave.ts';
import { YARDS, YARD_ORDER } from './yards.ts';
import type { Aim, Cell, MachineKey, SpecKey, WagonKey, YardKey } from './types.ts';
import { Watch } from './sound/cues.ts';
import { Engine } from './sound/engine.ts';
import { RECIPES } from './sound/kit.ts';
import { Mixer } from './sound/mixer.ts';
import { SOUND_KEY, soundPref, soundValue } from './sound/preference.ts';

const canvas = el<HTMLCanvasElement>('#stage');
const yard = el('.yard');
const ctx = canvas.getContext('2d', { alpha: false }) as CanvasRenderingContext2D;
const hud = { best: el('#hud-best'), bestLabel: el('#hud-best-label'), wave: el('#hud-wave'), brass: el('#hud-brass'), sheds: el('#hud-sheds') };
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
const news = el('#news');
const sheetNotes = document.querySelectorAll<HTMLElement>('.panel__wait');
const speedBtn = el<HTMLButtonElement>('#speed');
const soundBtn = el<HTMLButtonElement>('#sound');
const sendBtn = el<HTMLButtonElement>('#send');
const sendText = el('#send-text');
const sendSub = el('#send-sub');
const sendFill = el('#send-fill');
const ledger = el('#ledger');
const over = el('#over');
const depot = el('#depot');
const between = el('#between');
const end = el('#end');
const frames = el('#frame');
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
  if (last.has(key)) note(key);
}

/** What this tab last read or wrote of the shift and its yard. Anything else there now is from another tab. */
const last = new Map<string, string>();
const note = (key: string): string => {
  const text = readStore(key, '');
  last.set(key, text);
  return text;
};
/** Has another tab written this since? A store that was emptied has nothing to go by. */
const elsewhere = (key: string): boolean => {
  const now = readStore(key, '\0');
  return now !== '\0' && now !== last.get(key);
};

const seed = new URLSearchParams(location.search).get('seed') ?? 'switchyard';
/** The rules changed with the rework, so Best starts again and each yard has its own. */
const bestKey = (yard: YardKey): string => `switchyard.best2.${yard}`;
/** What only somebody who has played before has saved. */
const PLAYED = [CAREER_KEY, SHIFT_KEY, 'switchyard.toured', 'switchyard.yard', 'switchyard.best', ...YARD_ORDER.map(bestKey)];
/** A saved count, or 0 when what is there is damaged. */
const saved = (key: string): number => {
  const n = Number(readStore(key, '0'));
  return Number.isInteger(n) && n > 0 && n < 1000 ? n : 0;
};
const bestOf = (yard: YardKey): number => saved(bestKey(yard));
/** The yards that are open in Endless. Written down at once, so that a first shift is not taken for an old save later. */
let openYards = readOpen(readStore(ENDLESS_KEY, ''), PLAYED.some((key) => readStore(key, '') !== ''));
writeStore(ENDLESS_KEY, writeOpen(openYards));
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
/** The shift under way, or the last one while its page is up. */
let shift: Shift | null = readShift(note(SHIFT_KEY));
let career = readCareer(note(CAREER_KEY));
if (shift && payOwed(career, shift)) {
  writeStore(CAREER_KEY, writeCareer(career));
  writeStore(SHIFT_KEY, writeShift(shift));
}
note(YARD_KEY);
/** The yard of it on the board, and whether that yard has been taken into the shift. */
let shiftLeg = 0;
let settled = false;
let behind: { sheds: number; full: number } | null = null;
let furthestYet = false;
/** The yard that has just opened in Endless, or null. */
let newYard: YardKey | null = null;
/** The grade chosen for the next shift; null for the hardest there is open. */
let wished: number | null = null;
/** The grade the last shift opened, or null. */
let newGrade: number | null = null;
const gradeNow = (): number => wished ?? openedBy(career);
/** What the yard that just ended paid, and the win if it was one. */
let paid: Paid | null = null;
/** What the levers did in the yard that is over. */
let did: Gift[] = [];
/** The page the lever frame was opened from, and goes back to. */
let frameFrom: HTMLElement | null = null;
/** What the slip at the head of the board says, for a phone where a machine's panel
 *  lies over the message line, and until when. */
let slip = { text: '', until: 0 };
let met = 0;
/** Has anything been opened yet? Until then there is no yard to go back to. */
let begun = false;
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

const counts = { brass: new Count(), sheds: new Count() };
let countedIn = -1;
let wavesIn = 0;

const words = (text: string): string => text.replace(/\d+/g, '');

/** Let something that was just changed come from here to where it is. */
function soften(node: HTMLElement, from: Keyframe): void {
  if (!reduced) node.animate([from, {}], { duration: 1000 * MOVE, easing: EASE });
}

function paintHud(): void {
  say(hud.bestLabel, state.leg ? 'Yard' : 'Best');
  say(hud.best, state.leg && shift ? `${Math.min(shiftLeg + 1, LEGS.length)}/${LEGS.length}` : String(state.best));
  say(hud.wave, state.leg ? `${Math.min(state.wave, state.leg.waves)}/${state.leg.waves}` : String(state.wave));
  // Another yard starts with its own numbers; within one they run.
  const now = performance.now();
  const same = countedIn === state.run && !reduced;
  countedIn = state.run;
  // What there really is, for whoever must not wait for the count.
  if (hud.brass.dataset.is !== String(state.brass)) hud.brass.dataset.is = String(state.brass);
  say(hud.brass, String(counts.brass.show(state.brass, now, same)));
  say(hud.sheds, String(counts.sheds.show(state.condition, now, same)));
  if (same && wavesIn !== state.wave) soften(hud.wave, { transform: 'scale(1.25)' });
  wavesIn = state.wave;
  flag(hud.sheds, 'is-low', state.condition <= 35);
  flag(hud.sheds, 'is-hit', state.marks.some((m) => m.kind === 'leak' && m.age < 0.4));
  reread(state);
  // New words come in softly. A count inside the same words just counts.
  if (words(hint.textContent ?? '') !== words(state.hint)) soften(hint, { opacity: 0 });
  say(hint, state.hint);
}

function able(node: HTMLElement, on: boolean): void {
  if (node.getAttribute('aria-disabled') !== String(!on)) node.setAttribute('aria-disabled', String(!on));
}

function paintPalette(): void {
  for (const [key, { button, tag, rank }] of cards) {
    const cost = costOf(state, key);
    const at = state.leg ? rankOf(learnedNow(key)) : -1;
    if (rank.dataset.rank !== String(at)) rank.dataset.rank = String(at);
    const short = state.brass < cost || noRoom(state) !== null;
    say(tag, String(cost));
    flag(button, 'card--arms', shown(state) === key);
    if (button.getAttribute('aria-pressed') !== String(shown(state) === key)) button.setAttribute('aria-pressed', String(shown(state) === key));
    flag(button, 'card--short', short);
    able(button, !short);
    const label = `${MACHINES[key].name}, ${cost} brass${at > 0 ? `, crew of ${RANKS[at].toLowerCase()}` : ''}. ${MACHINES[key].role}`;
    if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
  }
}

const SLIP = 9000;
function tell(text: string): void {
  slip = { text, until: performance.now() + SLIP };
}

/** News of a wagon never seen before, where it can be read over an open panel. */
function paintNews(): void {
  if (state.seen.length > met && state.phase === 'wave') tell(state.told);
  met = state.seen.length;
  if (state.paused && slip.text) slip.until = Math.max(slip.until, performance.now() + 1000);
  say(news, !panel.hidden && performance.now() < slip.until ? slip.text : '');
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
  say(panelMark, `Level ${m.level}`);
  const lamp = lampSay(state, m);
  say(panelRecord, record(m));
  say(panelText, `${lamp ? `${lamp}. ` : ''}${outlook(m, pick?.spec ?? null, state.rules)}`);
  aimRow.hidden = wordsOf(m).aims.length === 0;
  for (const [aim, button] of aimButtons) {
    button.hidden = !wordsOf(m).aims.includes(aim);
    if (button.getAttribute('aria-pressed') !== String(m.aim === aim)) button.setAttribute('aria-pressed', String(m.aim === aim));
  }

  upgradeBtn.hidden = choosing;
  const cost = upgradeCostFor(m, state.rules);
  say(upgradeBtn, cost === null ? 'Top level' : `Level ${m.level + 1} \u00b7 ${cost}`);
  const off = cost === null || state.brass < cost;
  if (upgradeBtn.disabled !== off) upgradeBtn.disabled = off;
  MACHINES[m.key].specs.forEach((spec, i) => {
    const c = choices[i];
    c.button.hidden = !choosing;
    if (!choosing) return;
    const { name, brief } = EVOLUTIONS[spec];
    const price = evolveCost(spec, state.rules);
    const picked = pick?.spec === spec;
    c.button.dataset.spec = spec;
    show(c.pic, spec, () => machinePicture(m.key, 56, spec, 3));
    say(c.name, name);
    say(c.brief, brief);
    say(c.cost, picked ? (state.brass < price ? `Need ${price - state.brass} more` : `Buy \u00b7 ${price}`) : String(price));
    flag(c.button, 'choice--picked', picked);
    flag(c.button, 'choice--short', state.brass < price);
    if (c.button.getAttribute('aria-pressed') !== String(picked)) c.button.setAttribute('aria-pressed', String(picked));
  });
  say(scrapBtn, `Sell +${scrapValue(m, state.rules)}`);
}

/** What sending the next wave now does. */
function sendSay(bonus: number): string {
  const stake = stakeOf(state, bonus);
  if (stake > 0) return roomy ? `Send now: +${bonus - stake}, +${stake} if none get through` : `+${bonus - stake}, +${stake} if clean`;
  return bonus > 0 ? `Send now: +${bonus}${roomy ? ' brass' : ''}` : 'Send now';
}

/** The button is the clock: it says which wave comes next, in how many seconds once that is
 *  certain and only that it is next until then, what
 *  sending it now pays, and, while the last wave is still rolling on, how many wagons are left. */
function paintSend(): void {
  // Send goes deaf, and shows it, for a moment after a page closes: the second tap
  // of the double tap that closed it must not send a wave. It must still take and
  // keep focus over that moment, so it is only marked not-ready (aria-disabled),
  // never really disabled: a disabled button drops focus, so a keyboard that pressed
  // Take would land on the body. The click handler guards with settling(); a real
  // "cannot send" (no wave, paused) still disables it as before.
  const can = canSend(state) && !state.paused;
  const ready = can && !settling();
  const left = wagonsLeft(state);
  const bonus = earlyBonus(state);
  if (sendBtn.disabled !== !can) sendBtn.disabled = !can;
  able(sendBtn, ready);
  const until = untilNext(state);
  const comes = until === null ? `${allSent(state) ? 'Wave' : 'Send wave'} ${can || state.paused ? nextWave(state) : state.wave}` : `Wave ${nextWave(state)} ${sureOfNext(state) ? `in ${Math.ceil(until)} s` : 'next'}`;
  say(sendText, state.paused ? 'Paused' : comes);
  say(sendSub, state.paused ? (until === null ? 'Resume to go on' : comes) : !can ? `${left} left` : until === null ? (roomy ? 'It waits for your first machine' : 'Build first') : sendSay(bonus));
  flag(sendBtn, 'send--early', state.phase === 'wave' && ready);
  // It runs out with the pay, and never jumps either.
  const share = until === null || !canSend(state) ? 0 : state.sinceOut === null ? Math.min(1, until / (state.opens?.of ?? until)) : earlyShare(state);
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

/** The Ledger is opened: nothing should reach the sheds behind it. */
function openSheet(sheet: HTMLElement): void {
  if (!state.paused && state.phase !== 'over') {
    setPaused(true);
    heldBySheet = true;
  }
  sheet.hidden = false;
  seal();
  paint();
}

function closeSheet(sheet: HTMLElement): void {
  sheet.hidden = true;
  seal();
  if (heldBySheet) setPaused(false);
}

/** The player's own pause. With a sheet open it settles whether the yard waits after it too. */
function togglePause(): void {
  if (ledger.hidden) return setPaused(!state.paused);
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
  for (const node of [nextName, nextList]) soften(node, { opacity: 0, transform: 'translateX(12px)' });
  if (allSent(state)) {
    // A shift's yard has no wave after its last.
    say(nextName, 'No more waves here. This was the last.');
    nextList.replaceChildren();
    return;
  }
  const { n, name, groups } = preview(state);
  say(nextName, `${n}: ${name}`);
  flag(next, 'next--many', groups.length > 5);
  flag(next, 'next--most', groups.length > 7);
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
  const done = state.phase === 'over' && !state.leg;
  if (over.hidden !== done) return;
  over.hidden = !done;
  seal();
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
  el('#over-why').replaceChildren(...broke(state).map((line) => node('p', '', line)));
  el('#over-worker').hidden = !top;
  if (top) {
    el('#over-pic').replaceChildren(machinePicture(top.key, 72, top.spec, top.level));
    say(el('#over-name'), `${wordsOf(top).name}, level ${top.level}`);
    say(el('#over-work'), record(top));
  }
  say(el('#over-rest'), `${wrecked} ${wrecked === 1 ? 'wagon' : 'wagons'} wrecked in all.${early > 0 ? ` ${early} brass earned by sending early.` : ''}`);
  el('#again').focus();
}

/** The reach the board shows next to the present one. */
function nextRange(): number | null {
  const m = state.inspecting === null ? undefined : machineById(state, state.inspecting);
  if (!m) return null;
  const spec = eyed && eyed !== 'up' ? eyed : pick?.spec ?? null;
  const next = canEvolve(m) ? nextStats(m, spec, state.rules) : eyed === 'up' ? nextStats(m, null, state.rules) : null;
  // What it gains by standing in a full set, it keeps.
  return next ? next.range + reachOf(state, m) - statsOf(m, state.rules).range : null;
}

function paint(): void {
  paintHud();
  paintPalette();
  paintPanel();
  paintNews();
  paintSend();
  paintPause();
  paintNext();
  paintOver();
  settle();
  if (state.best > best) {
    // Another tab may have got further in the same yard.
    best = state.best = Math.max(state.best, bestOf(state.yard));
    writeStore(bestKey(state.yard), String(best));
  }
}

// ---- the printed margin

/** From this row down, a machine may be under the panel on a short phone. */
const LOW_ROW = 9;

const cards = new Map<MachineKey, { button: HTMLButtonElement; tag: HTMLElement; rank: HTMLElement }>();
const aimButtons = new Map<Aim, HTMLButtonElement>();

function buildPalette(): void {
  for (const key of MACHINE_ORDER) {
    const spec = MACHINES[key];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'card';
    button.dataset.key = key;
    button.style.setProperty('--edge', EDGE[key]);
    button.innerHTML = `<span class="card__label">${spec.name}<i class="card__rank" aria-hidden="true"></i></span><span class="card__tag"></span><span class="card__brief">${spec.brief}</span>`;
    button.prepend(machinePicture(key, 80));
    button.addEventListener('click', () => {
      // A card too small for its line says it below the board before it buys anything.
      const terse = getComputedStyle(button.querySelector('.card__brief') as HTMLElement).display === 'none';
      const spot = state.selected;
      choose(state, key, window.matchMedia('(pointer: coarse)').matches, terse);
      // Not paid for there: the reach still shows on that square, and arrows go on from it.
      if (state.placing) hover ??= spot;
      paint();
    });
    cards.set(key, { button, tag: button.querySelector('.card__tag') as HTMLElement, rank: button.querySelector('.card__rank') as HTMLElement });
    palette.append(button);
  }
}

function buildAims(): void {
  for (const aim of Object.keys(AIMS) as Aim[]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'aim';
    button.append(aimPicture(aim), AIMS[aim].label);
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
  const rows = (keys: WagonKey[]) => keys.map((key) => {
    const spec = WAGONS[key];
    const plate = spec.armor > 0 ? ` \u00b7 armour ${spec.armor}` : '';
    return { pic: wagonPicture(key, 56), name: spec.name, tag: `${spec.hp} hp${plate}`, role: spec.role };
  });
  const rare = new Set<WagonKey>(RARE);
  const wagons: Parameters<typeof ledgerRows>[0] = rows((Object.keys(WAGONS) as WagonKey[]).filter((key) => !rare.has(key)));
  wagons.splice(1, 0, { pic: wagonPicture('skate', 56, true), name: 'Brass skate', tag: `${WAGONS.skate.hp * 3} hp`, role: 'One comes with every fifth wave. It is three times as strong as a skate, and pays eight times as much brass.' });
  const old = oldBest > 0 ? [heading('Before the rework'), text(`Your best was ${oldBest} waves. The rules are new, so Best counts from the start again.`)] : [];
  const mine = document.createElement('div');
  mine.id = 'ledger-shift';
  el('#ledger-body').append(mine,
    heading('How the yard works'),
    text(`Every machine can be raised to level 2. At level 3 you choose one of two forms for it, and it keeps that form. Level ${MAX_LEVEL} is the top. Each extra machine of the same kind costs more than the one before.`),
    text('Wagons cannot pass each other, so fast ones get stuck behind slow ones. A second brake on the same rail does not slow a wagon further.'),
    text('Waves come by themselves. When the last wagon of a wave is on the rails, the countdown to the next wave starts. It runs faster when the rails are empty. If you send the wave before that, you get extra brass: the sooner, the more.'),
    heading('Machines you build'), ledgerRows(machines), heading('What rolls down the rails'), ledgerRows(wagons),
    heading('Rare wagons'),
    text(`You meet these from wave ${RARE_FROM} in Endless, and near the end of a shift. More of them come the longer you last.`),
    ledgerRows(rows(RARE)), heading('Late in Endless'), text(HEAVY_SAY), ...old,
  );
}

const TOUR: { text: string; target: string | null }[] = [
  { text: 'Runaway wagons roll down the rails to your sheds. Each one that gets there damages the sheds. At 0 you have lost.', target: '#hud-sheds' },
  { text: 'Tap a square beside the rails, then a machine. Hold a finger on the yard to see what every machine reaches.', target: '#palette' },
  { text: 'Brass is your money. You get it for wrecking wagons and clearing waves. Tap a machine to raise its level. At level 3 you choose what it becomes.', target: '#hud-brass' },
  { text: 'You can also tell most machines which wagon to aim at. Tap a machine to choose. Try the weakest wagon for a drag shoe, and the heaviest for a crane.', target: '.yard' },
  { text: 'Waves come by themselves, and this says when. The first one waits for your first machine. Tap to send a wave sooner: from the second on, that pays extra.', target: '#send' },
  { text: 'The depot is where a shift starts and where you find Endless. Your shift is saved as you play, so you can leave at any time.', target: '#yards-btn' },
];
// ---- the shift, and the pages between its yards

/** Is one of the full pages up? */
const pageUp = (): boolean => !depot.hidden || !between.hidden || !end.hidden || !frames.hidden;
let pausedBefore = false;
/** Counts down to the page that follows a yard; 0 when nothing is on its way. */
let turnTimer = 0;
/** When the board last came out from under a page, and how long it then settles: the
 *  second tap of a double tap that closed the page must do nothing. */
let opened = -Infinity;
const DOUBLE_TAP = 600;
/** Is the board still settling from a page that just closed? Send waits it out. */
const settling = (): boolean => performance.now() - opened < DOUBLE_TAP;
/** The last tap that counted, and how far from it, in px, its second tap may land. */
let tap = { x: 0, y: 0, at: -Infinity };
const TAP_REACH = 48;
/** When a page last came up with nobody asking for it, and for how long it then takes no taps. */
let landed = -Infinity;
const LANDED = 500;

/** Let go of the second tap of a double tap that closed a page, whatever button it
 *  lands on. A press anywhere else, or from the keyboard, is meant and goes through. */
function dropSecondTap(event: MouseEvent): void {
  // What is on its way out can be seen a moment longer, but not pressed.
  if ((event.target as Element).closest('[hidden], .is-away')) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  if (event.detail === 0) return; // a key, not a finger
  const now = performance.now();
  // A page that came up by itself was not what this tap was aimed at.
  if (now - landed < LANDED) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  if (settling() && now - tap.at < DOUBLE_TAP && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) <= TAP_REACH) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  tap = { x: event.clientX, y: event.clientY, at: now };
}

/** Only what lies on top can be reached, with a key as much as with a finger. */
function seal(): void {
  const top = pageUp() ? 'page' : !ledger.hidden ? ledger : !over.hidden ? over : null;
  document.querySelectorAll<HTMLElement>('.hud, .yard, .hint, .side, .tour, .over, .ledger').forEach((n) => {
    // The walkthrough lies over the end of a run, and must still close there.
    n.inert = top !== null && n !== top && !(top === over && n === tour);
  });
}

/** Put up one of the full pages, or none. What lies behind it cannot be reached. */
function turnTo(page: HTMLElement | null): void {
  window.clearTimeout(turnTimer);
  turnTimer = 0;
  if (page && !pageUp()) {
    pausedBefore = state.paused;
    setPaused(true);
  }
  for (const p of [depot, between, end, frames]) p.hidden = p !== page;
  seal();
  document.body.classList.toggle('is-paged', page !== null);
  if (page) page.scrollTop = 0;
  else {
    opened = performance.now();
    if (!pausedBefore) setPaused(false);
  }
}

function keepShift(): void {
  const going = shift && (shift.stage === 'yard' || shift.stage === 'choose') ? shift : null;
  writeStore(SHIFT_KEY, going ? writeShift(going) : '');
  // Between two yards there is none to go back to.
  if (going?.stage !== 'yard') writeStore(YARD_KEY, '');
}

/** The levers the yard on the board opened with. Any bought since count from the next yard. */
let openedWith: string[] = [];
/** How often the yard is written down while it is played, in ms. */
const KEEP_EVERY = 3000;
let kept = 0;

/** Write the yard of the shift down as it stands, so that closing the game loses nothing. */
function keepYard(): void {
  kept = performance.now();
  if (catchUp()) return;
  if (begun && !settled && shift?.stage === 'yard' && worthKeeping(state)) writeStore(YARD_KEY, writeYard(state, openedWith));
}

/** That yard as it was left, if there is one. */
const leftYard = (): Left | null => (shift ? readYard(note(YARD_KEY), shift) : null);

/** Take in what another tab has earned and opened. Before anything is added to it, so that nothing is lost. */
function takeIn(): void {
  if (elsewhere(CAREER_KEY)) career = noLess(readCareer(note(CAREER_KEY)), career);
  openYards = readOpen(writeOpen([...openYards, ...readOpen(readStore(ENDLESS_KEY, 'none'), false)]), false);
}

/** Two tabs have one shift between them, and the one that was played last has it. If that was
 *  another, this one lets go of what it had and carries on from there. True if it did. */
function catchUp(): boolean {
  takeIn();
  const playing = begun && state.leg !== null && !settled;
  if (!elsewhere(SHIFT_KEY) && !(playing && elsewhere(YARD_KEY))) return false;
  shift = readShift(note(SHIFT_KEY));
  note(YARD_KEY);
  if (shift && payOwed(career, shift)) {
    writeStore(CAREER_KEY, writeCareer(career));
    writeStore(SHIFT_KEY, writeShift(shift));
  }
  // A yard in Endless goes on: it is this tab's own.
  if (!state.leg && depot.hidden) return true;
  if (state.leg) {
    begun = false;
    settled = true;
    setPaused(true);
  }
  openDepot();
  el('#depot-moved').hidden = false;
  return true;
}

/** What a crew knows now, this yard included. */
const learnedNow = (key: MachineKey): number =>
  (shift?.learned[key] ?? 0) + (settled ? 0 : state.tally.learned[key]);

function startShift(): void {
  const given = new URLSearchParams(location.search).get('seed');
  shift = newShift(given ? `${given}|${career.shifts}` : Date.now().toString(36), career.shifts === 0, career.levers, gradeNow());
  writeStore(YARD_KEY, '');
  enterYard();
}

/** Hear the yard now on the board from its beginning. */
function listen(): void {
  mixer.clear();
  if (!wantsSound || !engine) return;
  watch = new Watch();
  engine.open();
}

/** What the board says as a yard of the shift opens. On a graded shift that is which
 *  one it is and what it asks, and later on what the sheds have left and what engines
 *  end the yard. The page before it has told the yard's idea. */
function opening({ grade, leg }: Shift): string {
  const { name, idea } = YARDS[state.yard];
  if (grade > 0 && leg === 0) return `${GRADES[grade].name}: ${shortOf(grade)}.`;
  return `${name}. ${state.rules.lamp > 0 ? 'Your first machine here carries the lamp.' : idea}`;
}

/** Open the yard the shift is at, where it was left if it has begun. */
function enterYard(): void {
  if (!shift) return;
  shiftLeg = shift.leg;
  settled = false;
  const left = leftYard();
  const run = state.run + 1;
  openedWith = left ? left.openedWith : [...shift.levers];
  if (left) Object.assign(state, left.state, { habits: state.habits, run, hint: `You are back at wave ${left.state.wave}. Press play when you are ready.` });
  else {
    Object.assign(state, openLeg(shift, { seen: state.seen, habits: state.habits, run }));
    state.hint = opening(shift);
  }
  // It waits as it was left, until the player says go.
  pausedBefore = left !== null;
  listen();
  keepShift();
  turnTo(null);
  paint();
  sendBtn.focus({ preventScroll: true });
  welcome();
}

/** When a yard of the shift is over, take it into the shift and turn the page, once
 *  the last wreck has had its moment. */
function settle(): void {
  if (!state.leg || !shift || settled || state.phase !== 'over' || catchUp()) return;
  settled = true;
  behind = { sheds: state.condition, full: state.rules.sheds };
  // Paid for as the yard closes and written down at once, so a reload can neither lose it nor pay twice.
  paid = { ...payYard(career, state), win: 0 };
  // Told once, here: a lever thrown on the page that follows had no part in this yard.
  did = report(state, career.newest ?? []);
  toldOf(career, (key) => ranWith(state, key));
  newYard = state.tally.held && !openYards.includes(state.yard) ? state.yard : null;
  if (newYard) {
    openYards = [...openYards, newYard];
    writeStore(ENDLESS_KEY, writeOpen(openYards));
  }
  closeLeg(shift, state);
  if (shift.stage === 'won') paid.win = payWin(career, shift.grade);
  if (shift.stage === 'choose') writeStore(CAREER_KEY, writeCareer(career));
  else endShift();
  keepShift();
  // Any page turned meanwhile stops this. An open Ledger is let finish: closing it turns the page.
  turnTimer = window.setTimeout(() => {
    turnTimer = 0;
    if (!ledger.hidden) return;
    showShift();
    landed = performance.now();
  }, 1200);
}

/** Write a finished shift into the career. */
function endShift(): void {
  if (!shift) return;
  furthestYet = shift.waves > career.furthest;
  // Read before this win is counted: a first win opens a grade by itself.
  const before = openedBy(career);
  career = { ...career, shifts: career.shifts + 1, wins: career.wins + Number(shift.stage === 'won'), furthest: Math.max(career.furthest, shift.waves) };
  const { grade } = shift;
  if (shift.stage === 'won') career.opened = Math.max(before, Math.min(grade + 1, TOP_GRADE));
  newGrade = openedBy(career) > before ? openedBy(career) : null;
  // What was opened is offered next; otherwise the same again.
  wished = newGrade === null ? grade : null;
  writeStore(CAREER_KEY, writeCareer(career));
}

/** The page the shift is on: tickets to choose from, or how it ended. */
function showShift(): void {
  if (!shift || !state.leg || !settled || !depot.hidden) return;
  if (shift.stage === 'choose') return showChoices();
  const { top } = state.tally;
  paintEnd({
    shift, lost: shift.stage === 'lost' ? lossOf(shift) : [], record: furthestYet, yard: newYard, opened: newGrade, next: gradeNow(),
    worker: top && top.work > 0 ? { name: `${wordsOf(top).name}, level ${top.level}`, text: record(top), pic: machinePicture(top.key, 72, top.spec, top.level) } : null,
  });
  paintPaid(el('#end-paid'), purseNow(), paid, did, (key) => openFrame(end, key));
  turnTo(end);
  el('#end-again').focus();
}

/** What broke through, and how worn the sheds were to begin with. */
function lossOf(going: Shift): string[] {
  const had = shedsAt(going, state.rules);
  const { sheds } = state.rules;
  return [...broke(state), ...(had < sheds ? [`You came in with ${had} of ${sheds} sheds.`] : [])];
}

function showChoices(): void {
  if (!shift) return;
  const going = shift;
  turnTo(between);
  paintPaid(el('#between-paid'), purseNow(), paid, did, (key) => openFrame(between, key));
  paintChoices(going, behind, newYard, {
    promote: (key) => {
      if (catchUp() || !promote(going, key)) return;
      chime('evolve');
      keepShift();
      showChoices();
    },
    take: (key) => {
      if (catchUp() || !take(going, key)) return;
      chime('upgrade');
      if (going.stage === 'yard') return enterYard();
      keepShift();
      showChoices();
      el('#between-ask').focus({ preventScroll: true });
    },
    reroll: () => {
      if (catchUp() || !reroll(going)) return;
      chime('clank');
      keepShift();
      showChoices();
    },
  });
}

/** One sound for something done on a page rather than in the yard. */
function chime(key: string): void {
  if (!wantsSound || !engine) return;
  engine.open();
  const play = mixer.ask(engine.now(), key, RECIPES[key].span, 'key');
  if (play) engine.play(key, play, 1);
}

// ---- the depot

function openDepot(): void {
  el('#depot-moved').hidden = true;
  const going = shift && (shift.stage === 'yard' || shift.stage === 'choose') ? shift : null;
  const busy = state.phase !== 'over' && (state.wave > 1 || state.phase === 'wave' || state.machines.length > 0);
  const page = (): void => paintDepot({
    shift: going, ...career, purse: purseNow(), opened: openedBy(career), grade: gradeNow(), busy: busy && begun && !state.leg,
    at: going?.stage !== 'yard' ? null : begun && state.leg && !settled ? (busy ? state.wave : null) : leftYard()?.state.wave ?? null,
    choose: (grade) => {
      wished = grade;
      page();
      el(`.grade input[value='${grade}']`).focus({ preventScroll: true });
    },
  });
  page();
  el('#yards-list').replaceChildren(...YARD_ORDER.map((key) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'plan';
    const here = begun && !state.leg && key === state.yard;
    if (!openYards.includes(key)) {
      button.disabled = true;
      button.innerHTML = `<span class="plan__name">${YARDS[key].name}</span><span class="plan__idea">Defend it in a shift to open it.</span>`;
      button.prepend(yardMap(key));
      return button;
    }
    button.innerHTML = `<span class="plan__name">${YARDS[key].name}</span><span class="plan__best">${here ? 'You are here \u00b7 ' : ''}Best ${key === state.yard && !state.leg ? state.best : bestOf(key)}</span><span class="plan__idea">${YARDS[key].idea}</span>`;
    if (here) button.setAttribute('aria-current', 'true');
    button.prepend(yardMap(key));
    button.addEventListener('click', () => goTo(key));
    return button;
  }));
  el('#depot-close').hidden = !begun;
  el('#depot-drop').textContent = 'Give it up';
  turnTo(depot);
  el('#depot-go').focus({ preventScroll: true });
}

function closeDepot(): void {
  if (depot.hidden || !begun) return;
  turnTo(null);
  // A yard of the shift that ended behind this page still has its page to show.
  if (state.leg && settled) showShift();
  // A finished single yard leaves its own page up; its button, not the covered one.
  else if (!over.hidden) el('#over-yards').focus({ preventScroll: true });
  else el('#yards-btn').focus();
}

/** Carry on with the shift there is, or start one. */
function goShift(): void {
  if (catchUp()) return;
  begun = true;
  if (!shift || (shift.stage !== 'yard' && shift.stage !== 'choose')) return startShift();
  if (shift.stage === 'choose') return showChoices();
  // Still standing in it: nothing to start again.
  if (state.leg && !settled) return closeDepot();
  enterYard();
}

const goingNow = (): Shift | null => (shift && (shift.stage === 'yard' || shift.stage === 'choose') ? shift : null);

/** The frame as it stands: always the player's own, also while a shift with other levers is on. */
const purseNow = (): Purse => ({ levers: career.levers, purse: purse(career), tallies: career.tallies, going: goingNow() });

/** The lever frame, from any of the pages, at one lever if that is what was tapped. */
function openFrame(from: HTMLElement, key?: string): void {
  frameFrom = from;
  const at = key ?? suggested(purseNow(), 1)[0]?.key;
  if (at) lookAt(at);
  paintLevers();
  turnTo(frames);
  el('#frame-close').focus({ preventScroll: true });
}

function paintLevers(): void {
  const save = (next: typeof career): void => {
    career = next;
    writeStore(CAREER_KEY, writeCareer(career));
    paintLevers();
  };
  paintLines(purseNow(), {
    add: (key) => {
      if (catchUp()) return;
      const going = goingNow();
      const next = throwNow(career, going, key);
      if (!next) return;
      if (going) keepShift();
      swing(key);
      save(next);
      chime('lever');
      el('#frame-lines [data-looking]').focus({ preventScroll: true });
    },
    back: (levers) => {
      if (catchUp()) return;
      chime('clank');
      save(keepOnly(career, levers));
      el('#frame-lines [data-looking]').focus({ preventScroll: true });
    },
  });
}

function closeFrame(): void {
  if (frames.hidden) return;
  if (frameFrom === end || frameFrom === between) {
    if (frameFrom === end) showShift();
    else showChoices();
    (frameFrom.querySelector('.paid__all') as HTMLElement).focus({ preventScroll: true });
  } else {
    openDepot();
    el('#depot-frame').focus({ preventScroll: true });
  }
}

/** The first tap asks, the second gives the shift up. */
function dropShift(): void {
  if (catchUp()) return;
  const button = el('#depot-drop');
  if (button.textContent === 'Give it up') {
    button.textContent = 'Really? Tap again';
    return;
  }
  if (!shift) return;
  shift.stage = 'lost';
  endShift();
  shift = null;
  keepShift();
  if (state.leg) {
    // The yard behind the depot went with it.
    begun = false;
    settled = true;
  }
  openDepot();
}

/** Play a yard in Endless. */
function goTo(key: YardKey): void {
  const same = begun && !state.leg && key === state.yard;
  keepYard();
  begun = true;
  if (!same) {
    best = bestOf(key);
    state.seed = seed;
    openYard(state, key, best);
    writeStore('switchyard.yard', key);
    state.hint = YARDS[key].idea;
    pausedBefore = false;
    listen();
  } else if (state.phase === 'over') nextRun(state);
  turnTo(null);
  paint();
  el('#yards-btn').focus({ preventScroll: true });
  welcome();
}

/** The walkthrough, the first time a yard is opened. */
function welcome(): void {
  if (readStore('switchyard.toured', '') === '' && tour.hidden) openTour();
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
  const mine = el('#ledger-shift');
  mine.hidden = !state.leg || !shift;
  if (state.leg && shift) {
    const now = Object.fromEntries(MACHINE_ORDER.map((k) => [k, learnedNow(k)])) as Record<MachineKey, number>;
    const h = (text: string): HTMLElement => Object.assign(document.createElement('h2'), { className: 'panel__h', textContent: text });
    mine.replaceChildren(...(shift.grade > 0 ? [h('This shift'), gradeList(shift.grade)] : []), h('Your crews'), crewList(shift, now), ...(shift.picks.length + shift.habits.length > 0 ? [h('What you carry'), kitList(shift)] : []),
      ...(shift.levers.length > 0 ? [h('Your levers'), leverList(shift.levers)] : []));
  }
  openSheet(ledger);
  el('#ledger-close').focus();
}

function closeLedger(): void {
  if (ledger.hidden) return;
  closeSheet(ledger);
  if (state.leg && settled && turnTimer === 0) showShift();
  else el('#ledger-btn').focus();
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
  document.addEventListener('click', dropSecondTap, true);
  tourNext.addEventListener('click', () => tourStep(tourAt + 1));
  el('#tour-skip').addEventListener('click', closeTour);
  el('#ledger-btn').addEventListener('click', openLedger);
  el('#ledger-close').addEventListener('click', closeLedger);
  ledger.addEventListener('click', (event) => { if (event.target === ledger) closeLedger(); });
  pauseBtn.addEventListener('click', togglePause);
  document.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || pageUp()) return;
    // Space presses a focused button, and scrolls an open sheet, so it only pauses from the board or nowhere.
    const space = event.key === ' ' && ledger.hidden && (event.target === canvas || event.target === document.body);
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
    if (!tour.hidden && ledger.hidden && !pageUp()) return closeTour();
    if (ledger.hidden && !pageUp()) letGo(state);
    closeLedger();
    if (!frames.hidden) closeFrame();
    else closeDepot();
  });
  el('#yards-btn').addEventListener('click', openDepot);
  el('#over-yards').addEventListener('click', openDepot);
  el('#depot-close').addEventListener('click', closeDepot);
  el('#depot-go').addEventListener('click', goShift);
  el('#depot-frame').addEventListener('click', () => openFrame(depot));
  swipeLines(el('#frame-lines'), () => getComputedStyle(el('#frame-chips')).display !== 'none');
  el('#frame-close').addEventListener('click', closeFrame);
  el('#depot-drop').addEventListener('click', dropShift);
  el('#end-depot').addEventListener('click', openDepot);
  el('#end-again').addEventListener('click', startShift);
  el('#inspect-back').addEventListener('click', () => {
    letGo(state);
    paint();
  });
  el('#again').addEventListener('click', () => {
    nextRun(state);
    opened = performance.now();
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
  // Enter held down since the page before would press Send over and over.
  sendBtn.addEventListener('keydown', (event) => { if (event.repeat) event.preventDefault(); });
  sendBtn.addEventListener('click', () => {
    if (settling()) return;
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
    } else if (event.key === 'Enter' && shown(state)) {
      const on = state.selected ?? hover;
      if (on) tapCell(state, on, wide, event.shiftKey);
    }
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

/** A wagon in the sheds shakes the whole board for a moment, and an engine breaking up
 *  a little less. The canvas itself
 *  moves, so nothing has to be painted again. */
function sway(): void {
  const hits = reduced ? [] : state.marks.filter((m) => (m.kind === 'leak' || (m.kind === 'wreck' && m.wagon === 'loco')) && m.age < 0.22).map((m) => (m.kind === 'leak' ? 1 : 0.5) * (1 - m.age / 0.22));
  const by = 4 * Math.max(0, ...hits);
  const to = by === 0 ? '' : `translate(${(Math.sin(state.elapsed * 48) * by).toFixed(1)}px, ${(Math.cos(state.elapsed * 41) * by).toFixed(1)}px)`;
  if (canvas.style.transform !== to) canvas.style.transform = to;
}

// ---- the last engine

/** Steps in one frame while only engines are left where nothing reaches them. The steps
 *  are the usual ones, so it all comes out as it would have; it only takes less waiting. */
const QUICK = 4;
/** How long nothing may be touched before time runs quicker, in ms. */
const CALM = 2500;
let touched = 0;
let aloneSince = 0;
let hurryTold = -1;

function hurry(now: number): boolean {
  if (state.paused || !engineAlone(state)) {
    aloneSince = now;
    return false;
  }
  if (hurryTold !== state.run) {
    hurryTold = state.run;
    const said = `Only the engine${state.wagons.length > 1 ? 's are' : ' is'} left, so time runs quicker. A tap slows it. Build ahead: cranes and caps still hurt it.`;
    sayNews(state, said);
    tell(said);
  }
  return now - Math.max(aloneSince, touched) > CALM;
}

for (const type of ['pointerdown', 'keydown']) window.addEventListener(type, () => { touched = performance.now(); }, true);

function frame(now: number, last = { t: now }): void {
  const dt = Math.min(0.05, (now - last.t) / 1000);
  last.t = now;
  // Nothing rolls while nobody can see it.
  if (document.hidden) return void requestAnimationFrame((t) => frame(t, last));
  let speed = fast ? 2 : 1;
  // The walkthrough can be read to its end before anything rolls.
  if (!tour.hidden && state.phase === 'rest' && state.sinceOut === null) speed = 0;
  if (hurry(now)) speed = QUICK;
  for (let i = 0; i < speed; i += 1) {
    step(state, dt);
    // Back to the usual pace the moment there is something to see.
    if (speed === QUICK && !engineAlone(state)) speed = i + 1;
  }
  if (wantsSound && !state.paused) hear(dt * speed);
  render(ctx, state, reduced, { ...board, hover, nextRange: nextRange() });
  sway();
  paint();
  if (now - kept > KEEP_EVERY) keepYard();
  requestAnimationFrame((t) => frame(t, last));
}

let board = fit();
new ResizeObserver(() => { board = fit(); }).observe(yard);
// A button reached with Tab stops above the foot of its page, not under it.
const feet = new ResizeObserver((all) => {
  for (const { target } of all) (target.closest('.page') as HTMLElement).style.scrollPaddingBottom = `${(target as HTMLElement).offsetHeight + 8}px`;
});
document.querySelectorAll('.page__foot').forEach((foot) => feet.observe(foot));
window.addEventListener('resize', () => { board = fit(); });
// The yard is quiet while the tab is away, and picks up where it left off.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    keepYard();
    mixer.clear();
    watch = null;
    engine?.hush();
    // The yard waits, and still waits when the player comes back. One where no clock runs yet has nothing to hold.
    if (state.phase === 'wave' || untilNext(state) !== null) {
      heldBySheet = false;
      if (pageUp()) pausedBefore = true;
      setPaused(true);
    }
  } else if (catchUp() || state.paused) return;
  else if (wantsSound && !engine) startSound();
  else if (wantsSound) { watch = new Watch(); engine?.open(); }
});
window.addEventListener('pagehide', keepYard);
// Said by the browser to every other tab as one of them writes.
window.addEventListener('storage', ({ key }) => {
  if (key === SHIFT_KEY || key === YARD_KEY || key === CAREER_KEY) catchUp();
});
window.addEventListener('pageshow', ({ persisted }) => { if (persisted) catchUp(); });

buildPalette();
buildAims();
buildLedger();
wire();
paint();
openDepot();
requestAnimationFrame((t) => frame(t));
