// How hard a shift is asked to be. The day shift is the shift as it always was; winning
// one opens the next, and each adds one rule to all those before it. Nothing is ever
// taken away again: the highest opened is offered, and every easier one can be chosen.

import type { Rules } from './rules.ts';

export interface Grade {
  name: string;
  /** The one rule it adds, in full and in a few words. Empty for the day shift. */
  rule: string;
  short: string;
  apply?: (r: Rules) => void;
}

/** How much of what the sheds lost comes back between two yards, from the late shift on. */
export const MENDED = 1 / 3;

export const GRADES: Grade[] = [
  { name: 'Day shift', rule: '', short: '' },
  {
    name: 'Late shift',
    rule: 'Between two yards the sheds get back only a third of the strength they lost.',
    short: 'sheds get only a third back between yards',
  },
  {
    name: 'Night shift',
    rule: 'Your first machine in a yard carries the lamp. Machines more than two squares from it work 20% slower.',
    short: 'machines far from the lamp are slower',
    apply: (r) => { r.lamp = 0.2; },
  },
  {
    name: 'Frost shift',
    rule: 'A cleared wave pays no brass, except what your tickets add. Wrecked wagons and sending early still pay.',
    short: 'no brass for a cleared wave',
    apply: (r) => { r.unpaid = true; },
  },
];

export const TOP_GRADE = GRADES.length - 1;

/** The grade a number from a save or a click stands for. */
export const asGrade = (v: unknown): number => (typeof v === 'number' && Number.isInteger(v) && v > 0 ? Math.min(v, TOP_GRADE) : 0);

/** Every rule in force, the newest last. */
export const rulesOf = (grade: number): Grade[] => GRADES.slice(1, grade + 1);

/** The same in one line: "sheds get only a third back between yards; machines far from the lamp are slower". */
export const shortOf = (grade: number): string => rulesOf(grade).map((g) => g.short).join('; ');
