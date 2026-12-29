// How hard a shift is asked to be. The day turn is the shift as it always was; winning
// one opens the next, and each adds one rule to all those before it. Nothing is ever
// taken away again: the highest opened is offered, and every easier one can be chosen.

import type { Rules } from './rules.ts';

export interface Grade {
  name: string;
  /** The one rule it adds, in full and in a few words. Empty for the day turn. */
  rule: string;
  short: string;
  apply?: (r: Rules) => void;
}

/** How much of what the sheds lost comes back between two yards, from the late turn on. */
export const MENDED = 1 / 3;

export const GRADES: Grade[] = [
  { name: 'Day turn', rule: '', short: '' },
  {
    name: 'Late turn',
    rule: 'The menders go home early: between two yards the sheds get back only a third of what they lost.',
    short: 'sheds only a third mended between yards',
  },
  {
    name: 'Night turn',
    rule: 'Your first machine in a yard carries the lamp. More than two squares from it, machines work a fifth slower.',
    short: 'one lamp a yard, slow work out of its light',
    apply: (r) => { r.lamp = 0.2; },
  },
  {
    name: 'Frost turn',
    rule: 'The pay office is shut: a cleared wave pays only what your tickets add. Wrecks and sending early still pay.',
    short: 'the yard pays nothing for a cleared wave',
    apply: (r) => { r.unpaid = true; },
  },
];

export const TOP_GRADE = GRADES.length - 1;

/** The grade a number from a save or a click stands for. */
export const asGrade = (v: unknown): number => (typeof v === 'number' && Number.isInteger(v) && v > 0 ? Math.min(v, TOP_GRADE) : 0);

/** Every rule in force, the newest last. */
export const rulesOf = (grade: number): Grade[] => GRADES.slice(1, grade + 1);

/** The same in one line: "sheds only a third mended between yards; one lamp a yard, slow work out of its light". */
export const shortOf = (grade: number): string => rulesOf(grade).map((g) => g.short).join('; ');
