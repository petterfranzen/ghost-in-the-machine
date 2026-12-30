// The yards. Each is only data: the rules, the simulator, the drawing and the
// saved scores all read it from here, so a new yard is a new entry.

import type { Cell, Yard, YardKey } from './types.ts';

const at = (col: number, row: number): Cell => ({ col, row });
/** The same way down, seen in a mirror. */
const mirror = (route: Cell[]): Cell[] => route.map((c) => at(6 - c.col, c.row));
/** The same way down, turned half round. */
const turned = (route: Cell[]): Cell[] => route.map((c) => at(6 - c.col, 10 - c.row));

const BRANCH = [at(3, -1), at(3, 1), at(0, 1), at(0, 3), at(2, 3), at(2, 5), at(0, 5), at(0, 7), at(3, 7), at(3, 10)];
const CORNER = [at(0, -1), at(0, 10), at(4, 10), at(4, 7), at(2, 7), at(2, 5), at(3, 5)];

export const YARDS: Record<YardKey, Yard> = {
  hairpin: {
    key: 'hairpin', name: 'Hairpin', idea: 'The track folds back beside itself. A machine between the two stretches reaches both.',
    // Lanes sit two rows apart so a strip of ballast lies between each pair.
    routes: [[at(0, -1), at(0, 0), at(6, 0), at(6, 2), at(0, 2), at(0, 4), at(6, 4), at(6, 6), at(0, 6), at(0, 8), at(3, 8), at(3, 10)]],
    sheds: at(3, 10), hills: [], hp: 0.94,
  },
  flyover: {
    key: 'flyover', name: 'Flyover', idea: 'The track crosses over itself. The four squares at the bridge see every wagon twice.',
    routes: [[at(3, -1), at(3, 6), at(6, 6), at(6, 2), at(0, 2), at(0, 8), at(3, 8), at(3, 10)]],
    sheds: at(3, 10), hills: [], hp: 1.03,
  },
  tunnel: {
    key: 'tunnel', name: 'The hill', idea: 'Nothing can hit a wagon inside the hill, so build on both sides of it.',
    routes: [[at(6, -1), at(6, 1), at(0, 1), at(0, 4), at(6, 4), at(6, 7), at(0, 7), at(0, 9), at(3, 9), at(3, 10)]],
    sheds: at(3, 10), hills: [[at(2, 0), at(4, 7)]], hp: 0.58,
  },
  points: {
    key: 'points', name: 'The points', idea: 'The track splits in two, and each group of wagons takes the other side from the last. Machines in the middle reach both.',
    routes: [BRANCH, mirror(BRANCH)],
    sheds: at(3, 10), hills: [], hp: 0.58,
  },
  corners: {
    key: 'corners', name: 'Two ways in', idea: 'Wagons come from two opposite corners, and the sheds are in the middle. Defend both sides.',
    routes: [CORNER, turned(CORNER)],
    sheds: at(3, 5), hills: [], hp: 0.5,
  },
  roads: {
    key: 'roads', name: 'Four roads', idea: 'Four long tracks side by side. A machine between two of them can reach a wagon for a long time.',
    routes: [[at(0, -1), at(0, 9), at(2, 9), at(2, 1), at(4, 1), at(4, 9), at(6, 9), at(6, 0)]],
    sheds: at(6, 0), hills: [], hp: 0.96,
  },
};

export const YARD_ORDER: YardKey[] = ['hairpin', 'flyover', 'tunnel', 'points', 'corners', 'roads'];
