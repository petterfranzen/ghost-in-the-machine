// The lever frame as a page: six lines, each a track that runs down through its levers.
// On a phone one line fills the page; where there is room all six stand side by side.
// And the few words about tallies that the pages between yards show. What may be thrown
// is settled in levers.ts and shift.ts; every throw is handed back to main.ts.

import { FRAME, LEVERS, LEVER_ORDER, LINES, PAYS, leversOf, putBack, spent } from './levers.ts';
import { el, node, svg } from './screens.ts';
import { heldBack } from './shift.ts';
import { UPGRADES } from './upgrades.ts';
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

/** The levers a shift is played with. Notches of one lever are told once. */
export function leverList(keys: string[]): HTMLElement {
  const one = keys.filter((k) => (LEVERS[k].notch ?? 1) === 1);
  return node('ul', 'levers', '', ...one.map((k) => {
    const n = group(LEVERS[k]).filter((l) => keys.includes(l.key)).length;
    return node('li', '', '', leverPicture(true), node('b', '', `${LEVERS[k].name}${LEVERS[k].notch ? `, ${plural(n, 'notch').replace('notchs', 'notches')}` : ''}`), node('span', '', wordsOn(LEVERS[k])));
  }));
}

/** Every notch of a lever, or the lever alone. */
const group = (l: Lever): Lever[] => (l.notch ? leversOf(l.line).filter((o) => o.name === l.name) : [l]);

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

/** Levers that could be thrown now: one from a line, the lines already begun first. */
export function suggested({ levers, purse, going }: Purse, most = 3): Lever[] {
  if (levers.length === 0) return FIRST.map((k) => LEVERS[k]).filter((l) => !heldBack(going, levers, l.key, purse)).slice(0, most);
  const begun = (key: LineKey): number => levers.filter((k) => LEVERS[k].line === key).length + (key === 'office' ? -0.5 : 0);
  const lines = [...LINES].sort((a, b) => begun(b.key) - begun(a.key));
  return lines.flatMap((line) => leversOf(line.key).filter((l) => !levers.includes(l.key) && !heldBack(going, levers, l.key, purse)).sort((a, b) => b.cost - a.cost).slice(0, 1)).slice(0, most);
}

/** The block about tallies on the page after a yard, and on the last page of a shift. */
export function paintPaid(box: HTMLElement, page: Purse, paid: Paid | null, open: (key?: string) => void): void {
  const { levers, purse, tallies } = page;
  const free = purse - spent(levers);
  const got = paid ? paid.held + paid.lost + paid.win : 0;
  const parts = paid ? [paid.held && `${paid.held} for holding the yard`, paid.lost && `${paid.lost} for the waves you cleared`, paid.win && `${paid.win} for your first win on this turn`].filter(Boolean) : [];
  const full = tallies >= FRAME.yards;
  const list = suggested(page);
  const why = got > 0 ? `${parts.join(', ')}.` : paid ? full ? 'Yards have paid all the tallies they can.' : `Clear ${PAYS.lostAfter} waves in a yard and it pays a tally, held or not.` : '';
  box.classList.toggle('paid--first', levers.length === 0);
  const say = levers.length === 0 && free > 0 ? 'Tallies buy levers. A lever changes how your yards work, and you keep it for every shift after this one.'
    : list.length > 0 ? `You have ${free} to spend on levers.` : free > 0 ? `You have ${free}, and the next lever costs more.` : purse > 0 ? 'All your tallies are spent.' : '';
  const head = node('div', 'paid__head', '',
    node('b', 'paid__sum', got > 0 ? `+${plural(got, 'tally')}` : plural(free, 'tally')),
    node('p', 'paid__why', [why && why[0].toUpperCase() + why.slice(1), say].filter(Boolean).join(' ')));
  const all = node('button', `act paid__all${list.length > 0 ? ' has-free' : ''}`, 'All levers');
  all.type = 'button';
  all.addEventListener('click', () => open());
  head.append(all);
  const row = node('div', 'paid__list', '', ...list.map((l) => {
    const b = node('button', 'paid__one', '', leverPicture(false), node('span', '', '', node('b', '', l.name), node('i', '', plural(l.cost, 'tally')), node('small', '', l.text)));
    b.type = 'button';
    b.dataset.key = l.key;
    b.addEventListener('click', () => open(l.key));
    return b;
  }));
  row.hidden = list.length === 0;
  box.replaceChildren(head, row);
}

/** The few words on the button in the depot. */
export const purseSay = ({ levers, purse, going }: Purse): { text: string; free: boolean } => {
  const free = purse - spent(levers);
  const can = suggested({ levers, purse, tallies: 0, going }).length > 0;
  return { free: can, text: can ? `${plural(free, 'tally')} to spend` : levers.length > 0 ? `${levers.length} thrown` : 'Grows after every yard you hold' };
};

// ---- the page

let looking = 'whistle';
let line: LineKey = 'express';

/** Which lever the page opens on. */
export function lookAt(key: string): void {
  looking = key;
  line = LEVERS[key].line;
}

function noteFor({ levers, purse, tallies, going }: Purse): string {
  const free = purse - spent(levers);
  if (purse === 0) return 'Hold a yard to earn your first tallies. Tallies buy levers, and a lever changes how your yards work for every shift after.';
  const pay = tallies >= FRAME.yards ? ' The frame is full: yards have paid all the tallies they can. You can still move levers between shifts.' : ` Every yard held pays ${PAYS.held}. So does a lost one, once you have cleared ${PAYS.lostAfter} of its waves.`;
  return `${free > 0 ? `${plural(free, 'tally')} to spend.` : 'All your tallies are spent.'}${pay}${going && levers.length > 0 ? ' Between shifts you can put levers back and spend their tallies again.' : ''}`;
}

/** `change` gets the lever that was thrown, or the whole list after something was put back. */
export function paintLines(page: Purse, change: { add: (key: string) => void; back: (levers: string[]) => void }): void {
  const { levers, purse, going } = page;
  el('#frame-note').textContent = noteFor(page);
  const how = el('#frame-how');
  how.hidden = levers.length > 0;
  const lockOf = (l: Lever): string | null => heldBack(going, levers, l.key, purse);
  /** The notch that would be next, or the last one when all are thrown. */
  const facing = (l: Lever): Lever => group(l).find((o) => !levers.includes(o.key)) ?? group(l)[group(l).length - 1];
  const cells: HTMLButtonElement[] = [];
  const chips: HTMLButtonElement[] = [];
  const sections: HTMLElement[] = [];
  const add = (): void => {
    const l = facing(LEVERS[looking]);
    if (!levers.includes(l.key) && !lockOf(l)) change.add(l.key);
  };

  const paintWords = (): void => {
    const l = facing(LEVERS[looking]);
    const all = group(l);
    const on = levers.includes(l.key);
    const lock = on ? null : lockOf(l);
    const top = [...all].reverse().find((o) => levers.includes(o.key));
    for (const c of cells) {
      const here = c.dataset.key === all[0].key;
      c.toggleAttribute('data-looking', here);
      c.tabIndex = here ? 0 : -1;
    }
    for (const c of chips) c.setAttribute('aria-pressed', String(c.dataset.line === line));
    for (const s of sections) s.classList.toggle('is-open', s.dataset.line === line);
    const words = el('#frame-words');
    words.replaceChildren(node('b', '', l.name), node('span', 'frame__text', l.text));
    if (l.but) words.append(node('span', 'frame__but', l.but));
    if (l.bars) words.append(node('span', 'frame__lock', `Not dealt beside it: ${l.bars.map((k) => UPGRADES[k].name).join(', ')}.`));
    if (lock) words.append(node('span', 'frame__lock', lock));
    else if (!on && going) words.append(node('span', 'frame__lock', 'It works from the next yard. Once this shift is over you can put it back.'));
    const back = el<HTMLButtonElement>('#frame-back');
    back.hidden = !top || going !== null;
    if (top) {
      const after = putBack(levers, top.key);
      const along = levers.filter((k) => k !== top.key && !after.includes(k)).map((k) => LEVERS[k].name);
      if (!back.hidden && along.length > 0) words.append(node('span', 'frame__lock', `Put back, it takes ${along.join(' and ')} with it.`));
      back.textContent = all.length > 1 ? 'Put a notch back' : 'Put it back';
      back.onclick = () => change.back(after);
    }
    const button = el<HTMLButtonElement>('#frame-throw');
    button.textContent = on ? 'Thrown' : `Throw ${all.length > 1 ? 'a notch' : 'it'} \u00b7 ${plural(l.cost, 'tally')}`;
    button.disabled = on || lock !== null;
    button.onclick = add;
  };
  const look = (key: string): void => { lookAt(key); paintWords(); };

  el('#frame-chips').replaceChildren(...LINES.map((l) => {
    const n = levers.filter((k) => LEVERS[k].line === l.key).length;
    const can = leversOf(l.key).some((o) => !levers.includes(o.key) && !lockOf(o));
    const chip = node('button', `chip${can ? ' has-free' : ''}`, l.short, ...(n > 0 ? [node('b', '', String(n))] : []));
    chip.type = 'button';
    chip.dataset.line = l.key;
    chip.setAttribute('aria-label', `${l.name}, ${n} thrown${can ? ', something to throw' : ''}`);
    chip.addEventListener('click', () => look(leversOf(l.key)[0].key));
    chips.push(chip);
    return chip;
  }));

  el('#frame-lines').replaceChildren(...LINES.map((of) => {
    const grid = node('div', 'frame__grid');
    const shown = leversOf(of.key).filter((l) => (l.notch ?? 1) === 1);
    grid.append(...shown.map((l) => {
      const all = group(l);
      const n = all.filter((o) => levers.includes(o.key)).length;
      const next = facing(l);
      const lock = levers.includes(next.key) ? null : lockOf(next);
      const beside = shown.filter((o) => o.at === l.at).length > 1;
      // The track runs on from the row above only where that row is what the lever needs.
      const fed = l.needs?.some((k) => LEVERS[k].at === l.at - 1);
      const state = n > 0 ? 'is-thrown' : lock ? 'is-locked' : 'is-free';
      const cell = node('button', `lever ${state}${beside ? ' lever--half' : ''}${fed ? ' is-fed' : ''}${l.but ? ' lever--end' : ''}`, '',
        leverPicture(n > 0),
        node('span', 'lever__name', l.name, ...(all.length > 1 ? [node('i', 'lever__notches', '', ...all.map((_, i) => node('i', i < n ? 'is-on' : '')))] : [])),
        node('span', 'lever__cost', n === all.length ? '' : String(next.cost)),
        node('span', 'lever__text', '', l.text, ...(l.but ? [node('em', '', ` ${l.but}`)] : [])));
      cell.type = 'button';
      cell.dataset.key = l.key;
      cell.style.gridRow = String(l.at + 1);
      cell.setAttribute('aria-label', `${l.name}, ${all.length > 1 ? `${n} of ${all.length} notches thrown` : n > 0 ? 'thrown' : lock ? 'locked' : 'can be thrown'}${n < all.length ? `, costs ${next.cost}` : ''}`);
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
  const here = group(LEVERS[from])[0];
  const row = (key: LineKey, at: number): Lever[] => leversOf(key).filter((l) => l.at === at && (l.notch ?? 1) === 1);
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

/** A lever that was thrown just now swings over. */
export function swing(key: string): void {
  const first = LEVER_ORDER.find((k) => LEVERS[k].name === LEVERS[key].name && LEVERS[k].line === LEVERS[key].line);
  el(`#frame-lines [data-key='${first}']`)?.classList.add('is-swung');
}
