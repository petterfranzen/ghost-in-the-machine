// The pages between yards: the depot where a shift starts, the tickets and promotions
// you choose from, and the end of a shift. They show what shift.ts says and hand every
// choice back to main.ts; nothing here decides a rule.

import { MACHINES, MACHINE_ORDER } from './config.ts';
import { CREW_HABITS, RANKS, progress, rankOf } from './crews.ts';
import { EDGE, machinePicture, scenePicture, yardMap } from './pictures.ts';
import { LEGS, goesWith, promotions } from './shift.ts';
import { CLASS_NAMES, UPGRADES } from './upgrades.ts';
import { YARDS } from './yards.ts';
import type { Promotion, Shift } from './shift.ts';
import type { MachineKey } from './types.ts';

export const el = <T extends HTMLElement>(sel: string): T => document.querySelector(sel) as T;

/** A node with a class, some words, and children. */
export function node<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '', ...children: Node[]): HTMLElementTagNameMap[K] {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text) n.textContent = text;
  n.append(...children);
  return n;
}

const SVG = 'http://www.w3.org/2000/svg';
export function svg(tag: string, attrs: Record<string, string | number>, ...children: Node[]): SVGElement {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  n.append(...children);
  return n;
}

/** The plural a crew goes by. */
export const CREW: Record<MachineKey, string> = { shoe: 'Drag shoes', crane: 'Cranes', brake: 'Brakes', caps: 'Rail caps' };

// ---- the line: six stations on one track

/** How the shift stands, as a stretch of line with a station for each yard. */
export function lineMap(shift: Shift | null, lost = false): HTMLElement {
  const n = LEGS.length;
  const held = !shift ? 0 : shift.stage === 'won' ? n : shift.leg;
  const box = node('ol', 'line');
  const said = !shift ? `${n} yards` : shift.stage === 'won' ? `All ${n} yards held` : `${held} of ${n} yards held`;
  box.setAttribute('aria-label', said);
  for (let i = 0; i < n; i += 1) {
    const here = shift !== null && i === held;
    const stop = node('li', `line__stop${i < held ? ' is-held' : ''}${here ? (lost ? ' is-lost' : ' is-here') : ''}`);
    // The order is not told before a shift starts: it is dealt.
    const name = shift ? YARDS[shift.order[i]].name : '';
    stop.append(node('span', 'line__lamp', i < held ? '\u2713' : lost && here ? '\u00d7' : String(i + 1)), node('span', 'line__name', name));
    stop.setAttribute('aria-label', `Yard ${i + 1}${name ? `, ${name}` : ''}${i < held ? ', held' : here ? (lost ? ', lost' : ', next') : ''}`);
    if (here) stop.setAttribute('aria-current', 'step');
    box.append(stop);
  }
  return box;
}

// ---- tickets

interface Ticket {
  key: string;
  /** The strip along its head. */
  head: [string, string];
  tone: string;
  name: string;
  text: string;
  but?: string;
  with?: string;
}

const upgradeTicket = (shift: Shift, key: string): Ticket => {
  const u = UPGRADES[key];
  const goes = goesWith(shift, key).map((k) => UPGRADES[k].name);
  return {
    key, head: [CLASS_NAMES[u.class], u.kind ? MACHINES[u.kind].name : 'Whole yard'], tone: `class-${u.class}`, name: u.name, text: u.text, but: u.but,
    with: goes.length > 0 ? `Goes with ${goes.slice(0, 2).join(' and ')}` : undefined,
  };
};

const habitTicket = (p: Promotion, key: string): Ticket => {
  const h = CREW_HABITS[key];
  return { key, head: [RANKS[p.rank], MACHINES[p.kind].name], tone: `crew-${p.kind}`, name: h.name, text: h.text };
};

let picked: string | null = null;

function ticket(t: Ticket, choose: (key: string) => void, take: () => void): HTMLButtonElement {
  const button = node('button', `ticket ticket--${t.tone}`);
  button.type = 'button';
  button.dataset.key = t.key;
  button.setAttribute('role', 'radio');
  const card = node('span', 'ticket__card');
  const head = node('span', 'ticket__head', '', node('span', '', t.head[0]), node('span', '', t.head[1]));
  const words = node('span', 'ticket__words', '', node('b', 'ticket__name', t.name), node('span', 'ticket__text', t.text));
  if (t.but) words.append(node('span', 'ticket__but', t.but));
  if (t.with) words.append(node('span', 'ticket__with', t.with));
  card.append(head, scenePicture(t.key), words);
  button.append(card);
  button.addEventListener('click', () => choose(t.key));
  button.addEventListener('dblclick', take);
  return button;
}

export interface Choices {
  promote: (key: string) => void;
  take: (key: string) => void;
  reroll: () => void;
}

/** What the choosing page says about the yard behind you. */
export interface Behind {
  sheds: number;
  clean: boolean;
}

export function paintChoices(shift: Shift, behind: Behind | null, on: Choices): void {
  const [promotion] = promotions(shift);
  const next = YARDS[shift.order[shift.leg]];
  const last = YARDS[shift.order[shift.leg - 1]];
  picked = null;
  el('#between-title').textContent = `Yard ${shift.leg} is held`;
  el('#between-note').textContent = !behind ? '' : behind.clean ? `${last.name}, and clean: ${behind.sheds} of the sheds left.` : `${last.name}, with ${behind.sheds} of the sheds left. They are whole again in the next one.`;
  el('#between-line').replaceChildren(lineMap(shift));

  const more = promotions(shift).length;
  el('#between-ask').textContent = promotion ? `Your ${CREW[promotion.kind].toLowerCase()} crew are ${RANKS[promotion.rank].toLowerCase()} now` : 'Take one ticket for the rest of the shift';
  el('#between-step').textContent = promotion ? `Choose what they are known for${more > 1 ? `. ${more - 1} more to come` : ''}` : `Next: ${next.name}. ${next.idea}`;
  const list = promotion ? promotion.options.map((h) => habitTicket(promotion, h.key)) : shift.offer.map((k) => upgradeTicket(shift, k));
  const take = el<HTMLButtonElement>('#between-take');
  const reroll = el<HTMLButtonElement>('#between-reroll');
  const go = (): void => {
    if (!picked) return;
    if (promotion) on.promote(picked);
    else on.take(picked);
  };
  const paint = (): void => {
    for (const b of tickets) {
      const sel = b.dataset.key === picked;
      b.setAttribute('aria-checked', String(sel));
      b.tabIndex = sel || (!picked && b === tickets[0]) ? 0 : -1;
    }
    take.disabled = !picked;
    const name = picked ? (promotion ? CREW_HABITS[picked].name : UPGRADES[picked].name) : '';
    take.textContent = !picked ? (promotion ? 'Choose one of the two' : 'Choose a ticket') : promotion ? `Take ${name}` : `Take it to ${next.name}`;
  };
  const tickets = list.map((t) => ticket(t, (key) => { picked = key; paint(); }, go));
  const row = el('#between-tickets');
  row.replaceChildren(...tickets);
  row.classList.toggle('tickets--two', list.length === 2);
  row.setAttribute('aria-labelledby', 'between-ask');
  row.onkeydown = (event) => {
    const at = tickets.indexOf(document.activeElement as HTMLButtonElement);
    const by = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[event.key];
    if (by && at >= 0) {
      event.preventDefault();
      const to = tickets[(at + by + tickets.length) % tickets.length];
      picked = to.dataset.key ?? null;
      paint();
      to.focus();
    } else if (event.key === 'Enter' && at >= 0 && picked === tickets[at].dataset.key) {
      // Enter on the one already picked takes it.
      event.preventDefault();
      go();
    }
  };
  reroll.hidden = Boolean(promotion);
  reroll.disabled = shift.rerolls === 0;
  reroll.textContent = shift.rerolls === 0 ? 'No more deals' : shift.rerolls > 1 ? `Deal again \u00b7 ${shift.rerolls}` : 'Deal again';
  reroll.onclick = on.reroll;
  take.onclick = go;
  paint();
  tickets[0].focus({ preventScroll: true });
}

// ---- the kit and the crews, for the ledger and the end of a shift

/** Every ticket and habit of a shift, each with what it does. */
export function kitList(shift: Shift): HTMLElement {
  const list = node('ul', 'kit');
  for (const key of [...shift.picks, ...shift.habits]) {
    const u = UPGRADES[key] ?? CREW_HABITS[key];
    if (!u) continue;
    const item = node('li', 'kit__item', '', scenePicture(key, 96));
    item.append(node('b', '', u.name), node('span', '', 'but' in u && u.but ? `${u.text} ${u.but}` : u.text));
    list.append(item);
  }
  return list;
}

/** Each crew, its rank, and how far it is to the next. */
export function crewList(shift: Shift, learned: Record<MachineKey, number> = shift.learned): HTMLElement {
  const list = node('ul', 'crews');
  for (const kind of MACHINE_ORDER) {
    const rank = rankOf(learned[kind]);
    const bar = node('span', 'crews__bar');
    const fill = node('span', 'crews__fill');
    fill.style.transform = `scaleX(${progress(learned[kind]).toFixed(3)})`;
    fill.style.background = EDGE[kind];
    bar.append(fill);
    const item = node('li', 'crews__one', '', machinePicture(kind, 44), node('b', '', CREW[kind]), node('span', 'crews__rank', RANKS[rank]), bar);
    list.append(item);
  }
  return list;
}

export interface EndPage {
  shift: Shift;
  /** Waves cleared in the yard where it ended. */
  record: boolean;
  worker: { name: string; text: string; pic: HTMLCanvasElement } | null;
}

export function paintEnd({ shift, record, worker }: EndPage): void {
  const won = shift.stage === 'won';
  const here = YARDS[shift.order[shift.leg]].name;
  el('#end').classList.toggle('is-won', won);
  el('#end-title').textContent = won ? 'The whole line is held' : `The sheds are full at ${here}`;
  const waves = `${shift.waves} ${shift.waves === 1 ? 'wave' : 'waves'} cleared`;
  const yards = won ? `All ${LEGS.length} yards held` : `${shift.leg} of ${LEGS.length} yards held`;
  el('#end-note').textContent = `${yards}, ${waves}.${record ? ' Your furthest yet.' : ''}`;
  el('#end-line').replaceChildren(lineMap(shift, !won));
  el('#end-crews').replaceChildren(crewList(shift));
  const kit = kitList(shift);
  el('#end-kit').replaceChildren(shift.picks.length + shift.habits.length > 0 ? kit : node('p', 'panel__p', 'No tickets yet. The first comes when a yard is held.'));
  const work = el('#end-worker');
  work.hidden = el('#end-worker-h').hidden = !worker;
  if (worker) work.replaceChildren(worker.pic, node('b', '', worker.name), node('span', '', worker.text));
}

// ---- the depot

export interface DepotPage {
  shift: Shift | null;
  shifts: number;
  wins: number;
  furthest: number;
  /** A single yard is being played: starting a shift ends it. */
  busy: boolean;
}

export function paintDepot({ shift, shifts, wins, furthest, busy }: DepotPage): void {
  const yard = shift ? shift.order[shift.leg] : 'hairpin';
  const hero = yardMap(yard, true, 1.3);
  hero.className = 'depot__view';
  el('#depot-view').replaceChildren(hero);
  el('#depot-line').replaceChildren(lineMap(shift));
  el('#depot-go').textContent = shift ? `Carry on in yard ${shift.leg + 1}` : shifts > 0 ? 'Start a new shift' : 'Start your first shift';
  el('#depot-say').textContent = shift
    ? `Next is ${YARDS[yard].name}. ${shift.stage === 'choose' ? 'A ticket is waiting for you first.' : 'The yard starts from its first wave.'}`
    : `Hold ${LEGS.length} yards in a row, five waves in each. Take a ticket after every yard, and your crews learn as they work.`;
  el('#depot-drop').hidden = !shift;
  const best = shifts === 0 ? '' : `${shifts} ${shifts === 1 ? 'shift' : 'shifts'}, ${wins} won. Furthest: ${furthest} of ${LEGS.length * 5} waves.`;
  el('#depot-best').textContent = best;
  el('#depot-note').textContent = busy ? 'Going to another yard ends the one you are in.' : 'As many waves as you can, with nothing carried over. Each yard keeps its own best.';
}

