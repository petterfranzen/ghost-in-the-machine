// What a player reads is plain, modern English. Names may be as odd as they like; a
// sentence that explains something may not.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { AIMS, EVOLUTIONS, MACHINES, WAGONS } from '../src/config.ts';
import { CREW_HABITS } from '../src/crews.ts';
import { GRADES } from '../src/grades.ts';
import { LEVERS, LINES } from '../src/levers.ts';
import { UPGRADES } from '../src/upgrades.ts';
import { YARDS } from '../src/yards.ts';

const ODD = /\b(dearer|tall(y|ies)|notch(es)?|sprags?|ballast|jibs?|inclines?|softer|bangs?|blows?|slings?|mends?|mended|menders|dealt|plated?|marks? \d|ledger|thrown|half as much again|a (fifth|tenth) (slower|faster)|shrugs?|unhurried|hump yard|strikes?|stands?|scrap(s|ped)?|(day|late|night|frost) turn|hold(ing)? (a|the|every) yards?|yards? (is |you )?held|(still|are|were) whole)\b/i;

const said = (): [string, string][] => [
  ...[...Object.values(UPGRADES), ...Object.values(LEVERS)].flatMap((u): [string, string][] => [[u.key, u.text], [u.key, u.but ?? '']]),
  ...Object.values(CREW_HABITS).map((h): [string, string] => [h.key, h.text]),
  ...LINES.map((l): [string, string] => [l.key, l.idea]),
  ...GRADES.flatMap((g): [string, string][] => [[g.name, g.rule], [g.name, g.short]]),
  ...[...Object.values(MACHINES), ...Object.values(EVOLUTIONS), ...Object.values(WAGONS)].flatMap((m): [string, string][] => [[m.key, m.brief], [m.key, m.role]]),
  ...Object.values(WAGONS).map((w): [string, string] => [w.key, w.answer]),
  ...Object.values(AIMS).map((a): [string, string] => [a.label, a.says]),
  ...Object.values(YARDS).map((y): [string, string] => [y.name, y.idea]),
  ['index.html', readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/<[^>]*?aria-label="([^"]*)"[^>]*>/g, ' $1 ').replace(/<[^>]*>/g, ' ')],
];

test('no word that stops a reader in a sentence that explains', () => {
  for (const [where, text] of said()) {
    const odd = ODD.exec(text.replace(/stand still|stand side by side/g, ''));
    assert.equal(odd?.[0], undefined, `${where}: ${text.slice(0, 200)}`);
  }
});

test('a ticket or a lever says what it does in two sentences, and what it costs in two more', () => {
  const sentences = (s: string): number => (s.match(/[.!?](?= [A-Z]|$)/g) ?? []).length;
  for (const u of [...Object.values(UPGRADES), ...Object.values(LEVERS)]) {
    // The third is the reminder that a brake with no damage of its own has nothing to gain.
    const text = u.text.replace(/ Brakes that only slow (wagons )?gain nothing\./, '');
    assert.ok(sentences(text) <= 2 && sentences(u.but ?? '') <= 2, `${u.key}: ${u.text} ${u.but ?? ''}`);
  }
});
