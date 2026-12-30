// The lever frame as a page: six lines, each a track that runs down through its levers.
// On a phone one line fills the page; where there is room all six stand side by side.
// And the few words about tallies that the pages between yards show. What may be thrown
// is settled in levers.ts and shift.ts; every throw is handed back to main.ts.
//
// Every lever is a picture first. What it does in words is told below, for the one
// that is looked at. Bought, can be bought and later differ in form, not only in colour:
// a tick, a filled tally with the price, and a hollow one or a padlock.

import { FRAME, LEVERS, LINES, PAYS, WHOLE, leversOf, met, nextNotch, notchesOf, putBack, spent } from './levers.ts';
import { platePicture } from './pictures.ts';
import { el, node, svg } from './screens.ts';
import { heldBack, joined } from './shift.ts';
import { UPGRADES } from './upgrades.ts';
import type { Gift } from './gave.ts';
import type { Lever, LineKey } from './levers.ts';
import type { Shift } from './shift.ts';

const plural = (n: number, one: string): string => `${n} ${n === 1 ? one : one.replace(/y$/, 'ie') + 's'}`;
const lineOf = (key: LineKey) => LINES.find((l) => l.key === key) as (typeof LINES)[number];

/** A lever of the frame: upright, or thrown over. */
export function leverPicture(thrown: boolean): SVGElement {
  return svg('svg', { viewBox: '0 0 24 24', width: 24, height: 24, 'aria-hidden': 'true', class: `handle${thrown ? ' is-thrown' : ''}` },
    svg('path', { class: 'handle__arm', d: 'M12 19V5' }), svg('circle', { class: 'handle__knob', cx: 12, cy: 5, r: 3 }), svg('path', { class: 'handle__foot', d: 'M5 20h14' }));
}

const wordsOn = (l: Lever): string => (l.but ? `${l.text} ${l.but}` : l.text);

/** The levers a shift is played with, each told as it is with the notches it has. */
export function leverList(keys: string[]): HTMLElement {
  return node('ul', 'levers', '', ...WHOLE.filter((l) => keys.includes(l.key)).map((l) => {
    const all = notchesOf(l.key);
    const on = all.filter((o) => keys.includes(o.key));
    return node('li', '', '', leverPicture(true), node('b', '', `${l.name}${all.length > 1 ? `, ${on.length} of ${all.length}` : ''}`), node('span', '', wordsOn(on[on.length - 1])));
  }));
}

const shape = (cls: string, ...d: string[]): SVGElement => svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: cls }, ...d.map((path) => svg('path', { d: path })));

type State = 'thrown' | 'free' | 'short' | 'locked';

/** A lever as a plate: its picture, its notches, its name, and a tally with the price. */
function plate(l: Lever, levers: string[], state: State, css: number): HTMLButtonElement {
  const all = notchesOf(l.key);
  const n = all.filter((o) => levers.includes(o.key)).length;
  const next = nextNotch(levers, l.key);
  const mark = n === all.length ? shape('lever__mark lever__mark--tick', 'M5 12.5l5 5L19.5 7')
    : state === 'locked' ? shape('lever__mark lever__mark--lock', 'M8 11V8a4 4 0 0 1 8 0v3', 'M6 11h12v8H6z')
      : node('span', `lever__mark lever__mark--${state === 'free' ? 'free' : 'short'}`, String(next.cost));
  const b = node('button', `lever is-${state}${n > 0 ? ' has-notch' : ''}${l.but ? ' lever--end' : ''}`, '',
    node('span', 'lever__art', '', platePicture(l.key, css)), ...(all.length > 1 ? [pips(n, all.length)] : []), mark, node('span', 'lever__name', l.name));
  b.type = 'button';
  b.dataset.key = l.key;
  const how = state === 'free' ? 'can be bought' : state === 'short' ? 'not enough tokens yet' : state === 'locked' ? 'locked' : 'bought';
  b.setAttribute('aria-label', `${l.name}, ${all.length > 1 && n > 0 ? `${n} of ${all.length} steps bought${n < all.length ? `, the next ${how}` : ''}` : how}${n < all.length ? `, costs ${next.cost}` : ''}`);
  return b;
}

const pips = (n: number, of: number): HTMLElement => node('span', 'pips', '', ...Array.from({ length: of }, (_, i) => node('i', i < n ? 'is-on' : '')));

// ---- what a yard paid

export interface Purse {
  /** The levers that stand, and every tally there is to hold them up with. */
  levers: string[];
  purse: number;
  /** Tallies earned in yards so far. */
  tallies: number;
  /** The shift under way, which levers can be added to but not taken from. */
  going: Shift | null;
}

export interface Paid {
  held: number;
  lost: number;
  win: number;
}

/** What someone with no lever yet is offered: three that anyone understands after one yard. */
const FIRST = ['tools', 'spares', 'sandbags'];

const inHand = ({ levers, purse }: Purse): number => purse - spent(levers);

/** Lines already begun first, the office after those begun as far. */
const byLine = (levers: string[]): LineKey[] => {
  const begun = (key: LineKey): number => levers.filter((k) => LEVERS[k].line === key).length + (key === 'office' ? -0.5 : 0);
  return [...LINES].sort((a, b) => begun(b.key) - begun(a.key)).map((l) => l.key);
};

/** Levers that could be thrown now: one from a line, the lines already begun first. */
export function suggested({ levers, purse, going }: Purse, most = 3): Lever[] {
  if (levers.length === 0) return FIRST.map((k) => LEVERS[k]).filter((l) => !heldBack(going, levers, l.key, purse)).slice(0, most);
  return byLine(levers).flatMap((line) => leversOf(line).filter((l) => !levers.includes(l.key) && !heldBack(going, levers, l.key, purse)).sort((a, b) => b.cost - a.cost).slice(0, 1)).slice(0, most);
}

/** The lever that only a tally or two keeps back: the nearest one, in the lines already begun first. */
export function saveFor(page: Purse): Lever | null {
  const { levers, purse, going } = page;
  if (purse === 0) return null;
  const short = byLine(levers).flatMap((line) => leversOf(line)).filter((l) => !levers.includes(l.key) && heldBack(going, levers, l.key, purse) && !heldBack(going, levers, l.key, Infinity));
  return short.sort((a, b) => a.cost - b.cost)[0] ?? null;
}

/** Tallies as they are kept: a row of discs, and hollow ones for what is still to earn. */
const discs = (n: number, more = 0): HTMLElement => {
  const row = node('span', 'discs', '', ...Array.from({ length: Math.min(n, 12) + more }, (_, i) => node('i', i < Math.min(n, 12) ? 'is-on' : '')));
  row.setAttribute('aria-hidden', 'true');
  return row;
};

/** What the levers did in the yard: the first line, and the rest behind a tap, for the tickets need the room. */
function toldOf(did: Gift[]): HTMLElement[] {
  const say = (g: Gift, more = ''): HTMLElement => node('span', `paid__gift${g.idle ? ' is-idle' : ''}`, '', node('b', '', g.name), ` ${g.told}`, ...(more ? [' ', node('span', 'paid__more', more)] : []));
  if (did.length === 1) return [node('p', 'paid__did', '', say(did[0]))];
  const rest = node('p', 'paid__did paid__rest', '', ...did.slice(1).map((g) => say(g)));
  rest.id = 'paid-rest';
  rest.hidden = true;
  const b = node('button', 'paid__did paid__tell', '', say(did[0], `${did.length - 1} more`));
  b.type = 'button';
  b.setAttribute('aria-expanded', 'false');
  b.addEventListener('click', () => {
    rest.hidden = !rest.hidden;
    b.setAttribute('aria-expanded', String(!rest.hidden));
    (b.querySelector('.paid__more') as HTMLElement).textContent = rest.hidden ? `${did.length - 1} more` : 'Less';
  });
  return [b, rest];
}

/** The block about tallies on the page after a yard, and on the last page of a shift. */
export function paintPaid(box: HTMLElement, page: Purse, paid: Paid | null, gifts: Gift[], open: (key?: string) => void): void {
  const { levers, purse, tallies } = page;
  const free = inHand(page);
  const got = paid ? paid.held + paid.lost + paid.win : 0;
  const parts = paid ? [paid.held && `${paid.held} for defending the yard`, paid.lost && `${paid.lost} for the waves you cleared`, paid.win && `${paid.win} for your first win at this difficulty`].filter(Boolean) : [];
  const full = tallies >= FRAME.yards;
  const short = levers.length === 0 ? null : saveFor(page);
  const list = suggested(page, short ? 2 : 3);
  const why = got > 0 ? `${parts.join(', ')}.` : paid ? full ? 'You have earned all the tokens there are.' : `Clear ${PAYS.lostAfter} waves in a yard and it pays a token, even if you lose.` : '';
  const say = levers.length === 0 && free > 0 ? 'Tokens buy levers. A lever helps you in every shift from then on.' : free > 0 ? '' : purse > 0 ? 'All your tokens are spent.' : '';
  const all = node('button', `act paid__all${list.length > 0 ? ' has-free' : ''}`, 'All levers');
  all.type = 'button';
  all.addEventListener('click', () => open());
  // Only as the yard ends: after a reload there is no yard left to tell of.
  const did = paid ? gifts : [];
  const words = [(got > 0 || did.length === 0) && why && why[0].toUpperCase() + why.slice(1), say].filter(Boolean).join(' ');
  const head = node('div', 'paid__head', '',
    node('p', 'paid__got', '', node('b', 'paid__sum', got > 0 ? `+${plural(got, 'token')}` : `${plural(free, 'token')} to spend`), ...(free > 0 ? [node('span', 'paid__have', '', discs(free), ...(got > 0 ? [`${free} to spend`] : []))] : [])),
    all, ...(words ? [node('p', 'paid__why', words)] : []));
  const one = (l: Lever, state: State): HTMLElement => {
    const b = plate(LEVERS[l.base], levers, state, 124);
    if (state === 'short') b.append(node('span', 'lever__short', '', discs(free, l.cost - free), `${l.cost - free} more`));
    b.addEventListener('click', () => open(l.key));
    return b;
  };
  if (did.length > 0) head.append(...toldOf(did));
  else if (paid && levers.length > 0) head.append(node('p', 'paid__did', 'Your levers did nothing in this yard.'));
  const row = node('div', 'paid__list', '', ...list.map((l) => one(l, 'free')), ...(short ? [one(short, 'short')] : []));
  row.hidden = row.childElementCount === 0;
  box.replaceChildren(head, row);
}

/** The few words on the button in the depot. */
export const purseSay = ({ levers, purse, going }: Purse): { text: string; free: boolean } => {
  const free = purse - spent(levers);
  const can = suggested({ levers, purse, tallies: 0, going }).length > 0;
  return { free: can, text: can ? `${plural(free, 'token')} to spend` : levers.length > 0 ? `${WHOLE.filter((l) => levers.includes(l.key)).length} bought` : 'Grows after every yard you defend' };
};

// ---- the page

let looking = 'whistle';
let line: LineKey = 'express';

/** Which lever the page opens on. */
export function lookAt(key: string): void {
  looking = LEVERS[key].base;
  line = LEVERS[key].line;
}

function noteFor(page: Purse): string {
  const { levers, purse, tallies, going } = page;
  if (purse === 0) return 'Defend a yard to earn your first tokens.';
  const free = inHand(page);
  const pay = tallies >= FRAME.yards ? going ? 'Yards pay no more.' : 'Yards pay no more, but you can swap levers.' : `Every yard you defend pays ${PAYS.held}.`;
  return `${free > 0 ? `${free} to spend.` : levers.length > 0 ? 'All spent.' : ''} ${pay}`.trim();
}

/** The sign each line goes by. */
const SIGN: Record<LineKey, string[]> = {
  office: ['M4 20V10l8-6 8 6v10z', 'M9 20v-6h6v6'],
  express: ['M3 8h11v8H3z', 'M16 7l5 5-5 5'],
  skeleton: ['M7 7h10v10H7z'],
  gang: ['M3 3h8v8H3z', 'M13 3h8v8h-8z', 'M8 13h8v8H8z'],
  signals: ['M8 2h8v11H8z', 'M12 13v9', 'M11 7h2'],
  couplings: ['M2 8h7v8H2z', 'M15 8h7v8h-7z', 'M9 12h6'],
};

/** Where the plates of a row stand, in hundredths of the line's width. */
const across = (row: Lever[], l: Lever): number => (row.length > 1 ? (row.indexOf(l) === 0 ? 25 : 75) : 50);

/** One stretch of track: sleepers only, then rails, then a train's brass line down the middle. */
function stretch(d: string, how: 'bed' | 'laid' | 'run', fresh: boolean): SVGElement {
  const g = svg('g', { class: `track track--${how}${fresh ? ' is-fresh' : ''}` });
  for (const part of how === 'bed' ? ['sleepers'] : how === 'laid' ? ['sleepers', 'rails', 'between'] : ['sleepers', 'rails', 'between', 'brass']) {
    g.append(svg('path', { d, class: `track__${part}`, 'vector-effect': 'non-scaling-stroke', pathLength: 100 }));
  }
  return g;
}

/** The track of one line, laid in the gaps between its rows. */
function tracks(shown: Lever[], levers: string[], fresh: string | null): HTMLElement[] {
  const rows = [...new Set(shown.map((l) => l.at))].map((at) => shown.filter((l) => l.at === at));
  const box = (from: number, to: number, ...of: SVGElement[]): HTMLElement => {
    const pic = svg('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, ...of);
    const cell = node('span', 'frame__track', '', pic);
    cell.style.gridRow = `${from} / ${to}`;
    return cell;
  };
  const how = (from: Lever, to: Lever): 'bed' | 'laid' | 'run' => (!levers.includes(from.key) ? 'bed' : levers.includes(to.key) ? 'run' : 'laid');
  const order = ['bed', 'laid', 'run'];
  return shown.flatMap((to) => (to.needs ?? []).map((k) => LEVERS[k]).filter((from) => from.at < to.at).map((from) => ({ from, to, on: how(from, to) })))
    .sort((a, b) => order.indexOf(a.on) - order.indexOf(b.on))
    .flatMap(({ from, to, on }) => {
      const [x0, x1] = [across(rows[from.at], from), across(rows[to.at], to)];
      const last = 2 * to.at + 1;
      const isNew = from.key === fresh || to.key === fresh;
      const bend = (a: number, b: number): string => `M${a} 0C${a} 55 ${b} 45 ${b} 100`;
      // Past a row it runs straight down between the two plates there.
      if (to.at - from.at === 1) return [box(last - 1, last, stretch(bend(x0, x1), on, isNew))];
      // From the side it has to come in under its own row; the last bend is drawn from below that row only.
      if (x0 !== 50) return [];
      return [box(2 * from.at + 2, last - 1, stretch('M50 0V100', on, isNew)), box(last - 1, last, stretch(bend(50, x1), on, isNew))];
    });
}

let fresh: string | null = null;

/** `change` gets the lever that was thrown, or the whole list after something was put back. */
export function paintLines(page: Purse, change: { add: (key: string) => void; back: (levers: string[]) => void }): void {
  const { levers, purse, going } = page;
  el('#frame-note').textContent = noteFor(page);
  el('#frame-how').hidden = levers.length > 0 || purse > 0;
  const lockOf = (l: Lever): string | null => heldBack(going, levers, l.key, purse);
  const facing = (l: Lever): Lever => nextNotch(levers, l.key);
  const stateOf = (l: Lever): State => {
    const next = facing(l);
    return levers.includes(next.key) ? 'thrown' : !lockOf(next) ? 'free' : met(next, levers) && !heldBack(going, levers, next.key, Infinity) ? 'short' : 'locked';
  };
  const cells: HTMLButtonElement[] = [];
  const chips: HTMLButtonElement[] = [];
  const sections: HTMLElement[] = [];
  const add = (): void => {
    const l = facing(LEVERS[looking]);
    if (!levers.includes(l.key) && !lockOf(l)) change.add(l.key);
  };

  const paintWords = (): void => {
    const l = facing(LEVERS[looking]);
    const all = notchesOf(l.key);
    const on = levers.includes(l.key);
    const lock = on ? null : lockOf(l);
    const top = [...all].reverse().find((o) => levers.includes(o.key));
    for (const c of cells) {
      const here = c.dataset.key === l.base;
      c.toggleAttribute('data-looking', here);
      c.tabIndex = here ? 0 : -1;
    }
    for (const c of chips) c.setAttribute('aria-pressed', String(c.dataset.line === line));
    for (const s of sections) s.classList.toggle('is-open', s.dataset.line === line);
    const words = el('#frame-words');
    const sum = node('span', 'frame__sum', '', ...(top && top !== l ? [node('s', '', top.sum), shape('frame__to', 'M3 12h16', 'M13 6l6 6-6 6')] : []), l.sum);
    words.replaceChildren(node('span', 'frame__name', '', node('b', '', l.name), ...(all.length > 1 ? [pips(all.filter((o) => levers.includes(o.key)).length, all.length)] : []), sum),
      node('span', 'frame__text', '', ...(top && top !== l ? [node('i', '', 'Next step: ')] : []), l.text));
    if (l.but) words.append(node('span', 'frame__but', '', node('i', '', 'But'), ` ${l.but}`));
    if (l.bars) words.append(node('span', 'frame__lock', `While you have it, these tickets cannot come up: ${l.bars.map((k) => UPGRADES[k].name).join(', ')}.`));
    if (l.base === 'daylabour' && going?.picks.includes('bigcrew')) words.append(node('span', 'frame__lock', `Your ticket ${UPGRADES.bigcrew.name} already keeps the price the same in this shift.`));
    if (lock) words.append(node('span', 'frame__lock', lock));
    else if (!on && going) words.append(node('span', 'frame__lock', joined(going, [...levers, l.key]).includes(l.key) ? 'It works from the next yard.' : 'This shift has other levers, so it works from the next shift.'));
    const back = el<HTMLButtonElement>('#frame-back');
    back.hidden = !top || going !== null;
    if (top) {
      const after = putBack(levers, top.key);
      const along = [...new Set(levers.filter((k) => k !== top.key && !after.includes(k)).map((k) => LEVERS[k].name))];
      if (!back.hidden && along.length > 0) words.append(node('span', 'frame__lock', `A refund takes ${along.length > 1 ? `${along.slice(0, -1).join(', ')} and ` : ''}${along[along.length - 1]} with it.`));
      back.textContent = 'Refund';
      back.setAttribute('aria-label', all.length > 1 ? 'Refund one step' : 'Refund this lever');
      back.onclick = () => change.back(after);
    }
    const button = el<HTMLButtonElement>('#frame-throw');
    button.textContent = on ? 'Bought' : `Buy \u00b7 ${plural(l.cost, 'token')}`;
    button.disabled = on || lock !== null;
    button.onclick = add;
  };
  const look = (key: string): void => {
    lookAt(LEVERS[key].base);
    paintWords();
    // The words may have grown over the lever they are about.
    cells.find((c) => c.dataset.key === looking)?.scrollIntoView({ block: 'nearest' });
  };

  el('#frame-chips').replaceChildren(...LINES.map((l) => {
    const whole = WHOLE.filter((o) => o.line === l.key);
    const n = whole.filter((o) => levers.includes(o.key)).length;
    const can = whole.some((o) => stateOf(o) === 'free');
    const chip = node('button', `chip${can ? ' has-free' : ''}`, '', shape('chip__sign', ...SIGN[l.key]), pips(n, whole.length));
    chip.type = 'button';
    chip.dataset.line = l.key;
    chip.setAttribute('aria-label', `${l.name}, ${n} of ${whole.length} bought${can ? ', something to buy' : ''}`);
    // It opens on something to throw, if the line has it.
    chip.addEventListener('click', () => look((whole.find((o) => stateOf(o) === 'free') ?? whole[0]).key));
    chips.push(chip);
    return chip;
  }));

  el('#frame-lines').replaceChildren(...LINES.map((of) => {
    const shown = WHOLE.filter((l) => l.line === of.key);
    const grid = node('div', 'frame__grid', '', ...tracks(shown, levers, fresh && nextNotch(levers, fresh).notch <= 2 ? fresh : null), ...shown.map((l) => {
      const cell = plate(l, levers, stateOf(l), 168);
      const row = shown.filter((o) => o.at === l.at);
      if (row.length > 1) cell.classList.add('lever--half', row[0] === l ? 'lever--left' : 'lever--right');
      if (l.key === fresh) cell.classList.add('is-swung');
      cell.style.gridRow = String(2 * l.at + 1);
      // A tap only reads it. The button below throws it.
      cell.addEventListener('click', () => look(l.key));
      cells.push(cell);
      return cell;
    }));
    const box = node('section', `frame__line frame__line--${of.key}`, '', node('h3', 'frame__h', of.name), node('p', 'frame__idea', of.idea), grid);
    box.dataset.line = of.key;
    sections.push(box);
    return box;
  }));
  fresh = null;
  el('#frame-lines').onkeydown = (event) => {
    const by = ({ ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] } as Record<string, [number, number]>)[event.key];
    if (!by) return;
    event.preventDefault();
    const to = step(looking, by[0], by[1]);
    look(to);
    cells.find((c) => c.dataset.key === to)?.focus();
  };
  const clear = el<HTMLButtonElement>('#frame-clear');
  clear.hidden = going !== null || levers.length === 0;
  clear.onclick = () => change.back([]);
  paintWords();
}

/** The next lever that way: along a fork and on to the next line, or down the line. */
function step(from: string, dx: number, dy: number): string {
  const here = LEVERS[LEVERS[from].base];
  const row = (key: LineKey, at: number): Lever[] => WHOLE.filter((l) => l.line === key && l.at === at);
  if (dy !== 0) return row(here.line, here.at + dy)[0]?.key ?? here.key;
  const mates = row(here.line, here.at);
  const mate = mates[mates.indexOf(here) + dx];
  if (mate) return mate.key;
  const next = LINES[(LINES.indexOf(lineOf(here.line)) + dx + LINES.length) % LINES.length].key;
  const depth = Math.max(...leversOf(next).map((l) => l.at));
  const there = row(next, Math.min(here.at, depth));
  return there[dx > 0 ? 0 : there.length - 1].key;
}

/** A swipe across the page goes to the next line, on a phone. */
export function swipeLines(box: HTMLElement, narrow: () => boolean): void {
  let from: Touch | null = null;
  box.addEventListener('touchstart', (e) => { from = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
  box.addEventListener('touchend', (e) => {
    const to = e.changedTouches[0];
    if (!from || !narrow()) return;
    const [dx, dy] = [to.clientX - from.clientX, to.clientY - from.clientY];
    if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
    const at = LINES.indexOf(lineOf(line)) + (dx < 0 ? 1 : -1);
    const next = LINES[at];
    if (next) el(`#frame-chips [data-line='${next.key}']`).click();
  }, { passive: true });
}

/** The next painting shows this lever thrown just now: it lands, and its track is laid. */
export function swing(key: string): void {
  fresh = LEVERS[key].base;
}
