// The yards. Each is only data: the rules, the simulator, the drawing and the
// saved scores all read it from here, so a new yard is a new entry.

import type { Yard, YardKey } from './types.ts';

const at = (col: number, row: number): { col: number; row: number } => ({ col, row });

export const YARDS: Record<YardKey, Yard> = {
  hairpin: {
    key: 'hairpin', name: 'Hairpin yard', idea: 'One line, folded back on itself: a machine between two runs covers both.',
    // Lanes sit two rows apart so a strip of ballast lies between each pair.
    routes: [[at(0, -1), at(0, 0), at(6, 0), at(6, 2), at(0, 2), at(0, 4), at(6, 4), at(6, 6), at(0, 6), at(0, 8), at(3, 8), at(3, 10)]],
    sheds: at(3, 10), tunnels: [], closed: [],
  },
};

export const YARD_ORDER: YardKey[] = ['hairpin'];
