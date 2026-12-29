// Whole runs to every kind of ending, drawn every evening as the page would
// draw them, and closed and reopened on the way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LAST_DAY } from '../src/calendar.ts';
import { PAGES } from '../src/cards.ts';
import { clearHedge, endDay, FROST_MAX, newRun } from '../src/garden.ts';
import type { Run } from '../src/garden.ts';
import { cardTipById, GOOD_TIP } from '../src/glossary.ts';
import { HOUSE_IDS } from '../src/houses.ts';
import { INTRO_STEPS } from '../src/intro.ts';
import type { StorageLike } from '../src/intro.ts';
import { plateSize, renderShell } from '../src/render.ts';
import type { View } from '../src/render.ts';
import { loadRun, saveRun } from '../src/save.ts';
import { playDay } from '../tools/simulate.ts';
import type { Style } from '../tools/simulate.ts';

const shelf = (): StorageLike => {
  let text: string | null = null;
  return { getItem: () => text, setItem: (_, v) => { text = v; } };
};

// Draw the run at both sizes, with nothing undefined in the words.
function draw(run: Run, over: Partial<View> = {}): string {
  let html = '';
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    html = renderShell({ screen: run.phase, run, sheet: null, toast: null, coach: null, picked: null, selected: null, deckOpen: false, pulse: [], finePointer: true, wide: w > 900, plate: plateSize(w, h), ...over });
    for (const odd of ['undefined', 'NaN', '[object', 'null']) { const at = html.indexOf(odd); assert.ok(at < 0, `day ${run.day + 1}: ${html.slice(at - 60, at + 30)}`); }
  }
  return html;
}

// Close the page and open it again.
function reopen(run: Run): Run {
  const store = shelf();
  saveRun(store, run);
  const back = loadRun(store);
  assert.ok(back, `the run saved on day ${run.day + 1} opens again`);
  return back;
}

test('whole runs in every glasshouse reach every kind of ending, each day drawn, the last ones saved and reopened', () => {
  const ends = { won: 0, frost: 0, time: 0 };
  const styles: Style[] = ['sensible', 'never-clear', 'always-clear', 'careless'];
  for (const house of HOUSE_IDS) for (const style of styles) for (let seed = 300; seed < 312; seed += 1) {
    let run = newRun(seed, house);
    while (run.phase === 'play') {
      if (run.day >= LAST_DAY - 1 || run.day % 9 === seed % 9) { draw(run); run = reopen(run); }
      playDay(run, style);
      draw(run);
      if (run.phase !== 'play') break;
      const day = run.day;
      if (run.day >= LAST_DAY - 1) run = reopen(run);
      endDay(run);
      assert.ok(run.day <= LAST_DAY && (run.phase !== 'play' || run.day === day + 1));
    }
    const end = run.phase === 'won' ? 'won' : run.frost >= FROST_MAX ? 'frost' : 'time';
    ends[end] += 1;
    if (end === 'time') assert.equal(run.day, LAST_DAY);
    const page = draw(run);
    assert.ok(page.includes('data-restart') && page.includes(end === 'won' ? 'The village is in flower' : end === 'time' ? 'The third Gale came' : 'Frost has reached the glass'), end);
  }
  for (const [end, n] of Object.entries(ends)) assert.ok(n >= 5, `only ${n} runs ended by ${end}`);
});

test('the last evening ends in one of three ways, straight on or after a reload', () => {
  for (const again of [false, true]) for (const [bloom, frost, end, says] of [[119, 5, 'lost', 'The third Gale came'], [119, 29, 'lost', 'Frost has reached the glass'], [40, 0, 'lost', 'The third Gale came']] as const) {
    let run = newRun(25);
    Object.assign(run, { day: LAST_DAY, bloom, frost });
    assert.match(draw(run), /The last day: 120 Bloom before you end it/);
    if (again) run = reopen(run);
    endDay(run);
    assert.equal(run.phase, end);
    assert.ok(draw(run).includes(says));
    assert.ok(draw(run).includes(`${120 - bloom}\u00a0short`));
  }
});

test('the words follow the rules a run has: the Mill wheel, the ruin with its hedge cut twice, every dialog', () => {
  assert.match(cardTipById('dry', {}, ['millwheel']).body, /up to 5/);
  assert.match(cardTipById('dry').body, /up to 3/);
  assert.match(GOOD_TIP('herbs', 5).body, /up to 5/);
  const run = newRun(8, 'ruin');
  run.pages = Object.keys(PAGES);
  for (let i = 0; i < 3; i += 1) { run.clearedYear = 0; clearHedge(run); }
  const step = { step: INTRO_STEPS[0], at: 0 };
  for (const over of [{}, { deckOpen: true }, { planOpen: true }, { rulesOpen: true }, { coach: step }, { sheet: { title: 'A', body: 'B' } }]) {
    const html = draw(run, over);
    assert.equal(/<div class="table[^>]* inert/.test(html), Object.keys(over).length > 0, 'the page under a dialog is out of reach');
  }
  assert.ok(!draw(run).includes('data-hedge'), 'no hedge left to clear');
});
