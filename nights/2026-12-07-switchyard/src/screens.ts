// The pages between yards: the depot where a shift starts, the tickets and promotions
// you choose from, and the end of a shift. They show what shift.ts says and hand every
// choice back to main.ts; nothing here decides a rule.

import { MACHINES, MACHINE_ORDER, SHED_CONDITION } from './config.ts';
import { CREW_HABITS, RANKS, progress, rankOf } from './crews.ts';
import { GRADES, TOP_GRADE, rulesOf } from './grades.ts';
import { leverList, purseSay } from './frame.ts';
import { EDGE, machinePicture, scenePicture, yardMap } from './pictures.ts';
import { ALL_WAVES, LEGS, TICKETS, engineWord, goesWith, promotions, shedsAt, turnWord } from './shift.ts';
import { CLASS_NAMES, UPGRADES } from './upgrades.ts';
import { YARDS } from './yards.ts';
import type { Purse } from './frame.ts';
import type { Promotion, Shift } from './shift.ts';
import type { MachineKey, YardKey } from './types.ts';

export const el = <T extends HTMLElement>(sel: string): T => document.querySelector(sel) as T;

/** A node with a class, some words, and children. */
export function node<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '', ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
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

// ---- the line: a station for each yard, on one track

/** How the shift stands, as a stretch of line with a station for each yard. */
export function lineMap(shift: Shift | null, lost = false): HTMLElement {
  const n = LEGS.length;
  const held = !shift ? 0 : shift.stage === 'won' ? n : shift.leg;
  const box = node('ol', 'line');
  const said = !shift ? `${n} yards` : shift.stage === 'won' ? `All ${n} yards defended` : `${held} of ${n} yards defended`;
  box.setAttribute('aria-label', said);
  for (let i = 0; i < n; i += 1) {
    const here = shift !== null && i === held;
    const stop = node('li', `line__stop${i < held ? ' is-held' : ''}${here ? (lost ? ' is-lost' : ' is-here') : ''}`);
    // The order is not told before a shift starts: it is dealt.
    const name = shift ? YARDS[shift.order[i]].name : '';
    stop.append(node('span', 'line__lamp', i < held ? '\u2713' : lost && here ? '\u00d7' : String(i + 1)), node('span', 'line__name', name));
    stop.setAttribute('aria-label', `Yard ${i + 1}${name ? `, ${name}` : ''}${i < held ? ', defended' : here ? (lost ? ', lost' : ', next') : ''}`);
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
  /** What they held when whole. */
  full: number;
}

/** Said where a yard was defended for the first time. */
const opensSay = (fresh: YardKey | null): string => (fresh ? ' It is now open in Endless.' : '');

export function paintChoices(shift: Shift, behind: Behind | null, fresh: YardKey | null, on: Choices): void {
  const [promotion] = promotions(shift);
  const hard = shift.grade > 0;
  const next = YARDS[shift.order[shift.leg]];
  const last = YARDS[shift.order[shift.leg - 1]];
  picked = null;
  el('#between-title').textContent = `Yard ${shift.leg} defended`;
  const mended = !behind || behind.sheds >= behind.full ? '' : hard ? ` They get back a third of what they lost, and start the next yard at ${shedsAt(shift)}.` : shedsAt(shift) >= SHED_CONDITION ? ' They are fully repaired for the next one.' : ` They are repaired to ${shedsAt(shift)} for the next one.`;
  el('#between-note').textContent = !behind ? '' : `${last.name}, with ${behind.sheds >= behind.full ? 'the sheds untouched' : `the sheds at ${behind.sheds} of ${behind.full}`}.${opensSay(fresh)}${mended}`;
  el('#between-line').replaceChildren(lineMap(shift));

  const more = promotions(shift).length;
  el('#between-ask').textContent = promotion ? `Your ${CREW[promotion.kind].toLowerCase()} crew are ${RANKS[promotion.rank].toLowerCase()} now` : `Choose ticket ${TICKETS - shift.more} of ${TICKETS} for the whole shift`;
  const aside = document.createElement('span');
  aside.className = 'between__idea';
  aside.textContent = promotion ? '' : ` ${next.idea}`;
  // What is new in the yard is said again in the yard itself, so a short screen may leave it out here.
  const turn = node('span', 'between__turn', promotion ? '' : turnWord(shift.leg));
  el('#between-step').replaceChildren(promotion ? `Choose what they are good at${more > 1 ? `. ${more - 1} more to come` : ''}` : `Next: ${next.name}.`, turn, promotion ? '' : `${engineWord(shift.leg, shift.order[shift.leg])}${hard ? ` Sheds start at ${shedsAt(shift)}.` : ''}`, aside);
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
    take.textContent = !picked ? (promotion ? 'Choose one of the two' : 'Choose a ticket') : promotion || shift.more > 0 ? `Take ${name}` : `Take it to ${next.name}`;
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
  // From the question, any arrow goes to the first ticket.
  el('#between-ask').onkeydown = (event) => {
    if (!event.key.startsWith('Arrow')) return;
    event.preventDefault();
    picked = tickets[0].dataset.key ?? null;
    paint();
    tickets[0].focus();
  };
  reroll.hidden = Boolean(promotion);
  reroll.disabled = shift.rerolls === 0;
  reroll.textContent = shift.rerolls === 0 ? 'No more swaps' : shift.rerolls > 1 ? `Swap tickets \u00b7 ${shift.rerolls}` : 'Swap tickets, once';
  reroll.onclick = on.reroll;
  take.onclick = go;
  paint();
  // The question, not a ticket: a frame round the first one looked like a choice already made.
  el('#between-ask').focus({ preventScroll: true });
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
export function crewList(shift: Shift, learned: Record<MachineKey, number> = shift.learned): DocumentFragment {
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
  const both = document.createDocumentFragment();
  both.append(list, node('p', 'crews__how', 'Each kind of machine has a crew, and the crew learns from the wagons it helps to wreck. It has four ranks: hands, fitters, foremen and masters. The small bars on a machine\'s card show the rank. When a crew becomes fitters or masters, you choose a skill for it. From foremen on, their first machine in each new yard starts at level 2.'));
  return both;
}

/** A grade, and every rule that is in force on it. */
function gradeSay(grade: number): Node[] {
  const rules = rulesOf(grade);
  if (rules.length === 0) return [node('p', '', '', node('b', '', GRADES[grade].name), '. No extra rules. The sheds are fully repaired before every yard.')];
  if (rules.length === 1) return [node('p', '', '', node('b', '', GRADES[grade].name), `. ${rules[0].rule}`)];
  return [node('p', '', '', node('b', '', GRADES[grade].name), ', which asks:'), node('ul', '', '', ...rules.map((g) => node('li', '', g.rule)))];
}

/** The same for the ledger. */
export function gradeList(grade: number): HTMLElement {
  return node('div', 'grades__say', '', ...gradeSay(grade));
}

export interface EndPage {
  /** The yard that has just opened in Endless, or null. */
  yard: YardKey | null;
  /** The grade this win opened, or null. */
  opened: number | null;
  /** The grade the button starts. */
  next: number;
  /** What broke through, in a sentence or two; nothing for a win. */
  lost: string[];
  shift: Shift;
  /** Waves cleared in the yard where it ended. */
  record: boolean;
  worker: { name: string; text: string; pic: HTMLCanvasElement } | null;
}

export function paintEnd({ shift, record, yard, worker, lost, opened, next }: EndPage): void {
  const won = shift.stage === 'won';
  const here = YARDS[shift.order[shift.leg]].name;
  el('#end').classList.toggle('is-won', won);
  el('#end-title').textContent = won ? 'You defended all the yards' : `Lost at ${here}`;
  const waves = `${shift.waves} ${shift.waves === 1 ? 'wave' : 'waves'} cleared`;
  const yards = won ? `All ${LEGS.length} yards defended` : `${shift.leg} of ${LEGS.length} yards defended`;
  const { name } = GRADES[shift.grade];
  el('#end-note').textContent = `${name}. ${yards}, ${waves}.${record ? ' Your furthest yet.' : ''}${yard ? ` ${YARDS[yard].name} is now open in Endless.` : ''}`;
  const why = el('#end-why');
  why.hidden = won;
  why.replaceChildren(...lost.map((line) => node('p', '', line)));
  el('#end-grade').replaceChildren(...(opened !== null ? [node('p', '', '', node('b', '', `You opened the ${GRADES[opened].name}.`), ` It adds one rule. ${GRADES[opened].rule}`)]
    : won && shift.grade === TOP_GRADE ? [node('p', '', '', node('b', '', `The ${name} is the hardest there is,`), ' and you won it.')]
      : shift.grade > 0 ? gradeSay(shift.grade) : []));
  el('#end-again').textContent = next > 0 || shift.grade > 0 ? `Start a ${GRADES[next].name}` : 'Start a new shift';
  el('#end-line').replaceChildren(lineMap(shift, !won));
  el('#end-crews').replaceChildren(crewList(shift));
  const kit = kitList(shift);
  el('#end-kit').replaceChildren(shift.picks.length + shift.habits.length > 0 ? kit : node('p', 'panel__p', 'No tickets yet. You get the first when you have defended a yard.'),
    ...(shift.levers.length > 0 ? [node('h3', 'panel__h', 'Your levers'), leverList(shift.levers)] : []));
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
  /** What there is for the lever frame. */
  purse: Purse;
  /** The hardest grade that is open, and the one chosen. */
  opened: number;
  grade: number;
  choose: (grade: number) => void;
  /** A single yard is being played: starting a shift ends it. */
  busy: boolean;
  /** The wave the yard of the shift was left at, or null if it has not begun. */
  at: number | null;
}

/** One grade to choose: a radio button with its name as the label. */
function gradeChoice(i: number, name: string, open: boolean, on: boolean, choose: (grade: number) => void): HTMLElement {
  const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'grade', value: String(i), checked: on, disabled: !open });
  input.addEventListener('change', () => choose(i));
  return node('label', 'grade', '', input, node('span', '', name, ...(open ? [] : [node('small', '', `Win a ${GRADES[i - 1].name}`)])));
}

export function paintDepot({ shift, shifts, wins, furthest, purse, busy, opened, grade, choose, at }: DepotPage): void {
  const yard = shift ? shift.order[shift.leg] : 'hairpin';
  const hero = yardMap(yard, true, 1.3);
  hero.className = 'depot__view';
  el('#depot-view').replaceChildren(hero);
  el('#depot-line').replaceChildren(lineMap(shift));
  el('#depot-go').textContent = shift ? `Carry on in yard ${shift.leg + 1}` : opened > 0 ? `Start a ${GRADES[grade].name}` : shifts > 0 ? 'Start a new shift' : 'Start your first shift';
  el('#depot-say').textContent = shift && at !== null
    ? `You are in ${YARDS[yard].name}, at wave ${at} of ${LEGS[shift.leg].waves}. The yard is saved as you left it.`
    : shift ? `Next is ${YARDS[yard].name}. ${shift.stage === 'choose' ? 'You have tickets to choose first.' : ''}`.trim()
    : `Defend ${LEGS.length} yards in a row, ${LEGS[0].waves} waves in each. After every yard you choose ${TICKETS} tickets that help you, and your crews get better as they work.`;
  const picker = el('#depot-grades');
  picker.hidden = Boolean(shift) || opened === 0;
  picker.querySelectorAll('label').forEach((n) => n.remove());
  if (!picker.hidden) picker.append(...GRADES.map(({ name }, i) => gradeChoice(i, name, i <= opened, i === grade, choose)));
  el('#depot-rules').replaceChildren(...(opened > 0 || (shift && shift.grade > 0) ? gradeSay(shift ? shift.grade : grade) : []));
  el('#depot-drop').hidden = !shift;
  const { text, free } = purseSay(purse);
  el('#depot-levers').textContent = text;
  el('#depot-frame').classList.toggle('has-free', free);
  const best = shifts === 0 ? '' : `${shifts} ${shifts === 1 ? 'shift' : 'shifts'}, ${wins} won. Furthest: ${furthest} of ${ALL_WAVES} waves.${opened === 0 ? ` Win one to open the ${GRADES[1].name}, which is harder.` : ''}`;
  el('#depot-best').textContent = best;
  el('#depot-note').textContent = busy ? 'Going to another yard ends the one you are in.' : 'One yard, and the waves go on until you lose the sheds. No tickets or levers. Each yard keeps its own best.';
}

