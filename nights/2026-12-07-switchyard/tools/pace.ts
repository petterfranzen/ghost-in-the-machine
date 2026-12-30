// How long the yards of a shift take, without levers, and how much of waves 1 to 4 is quiet: the
// seconds with empty rails, and those with nothing in any machine's reach. Only yards that were held.
//   node tools/pace.ts [shifts] [turn, 0 to 3]

import { closeLeg, newShift, openLeg, promote, promotions, take } from '../src/shift.ts';
import { inReach } from '../src/update.ts';
import { playOut } from './players.ts';
import { PLAYERS } from './shifts.ts';

const runs = Number(process.argv[2] ?? 40);
const grade = Number(process.argv[3] ?? 0);
const mean = (v: number[]): number => Math.round(v.reduce((a, b) => a + b, 0) / Math.max(1, v.length));

console.log('| Player | Yard 1 | 2 | 3 | 4 | 5 | 6 | A yard | Waves 1 to 4 | Rails empty | Nothing in reach |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const [name, player] of Object.entries(PLAYERS)) {
  const yards: number[][] = [[], [], [], [], [], []];
  const [four, empty, quiet]: number[][] = [[], [], []];
  for (let n = 0; n < runs; n += 1) {
    const shift = newShift(`shift-${n}`, false, [], grade);
    while (shift.stage === 'yard') {
      const state = openLeg(shift);
      const { leg } = shift;
      let [was, all, bare, still] = [0, 0, 0, 0];
      const clock = playOut(state, player.plays, Infinity, (now) => {
        const dt = now - was;
        was = now;
        // At rest `wave` is already the next one.
        if (state.phase === 'over' || state.wave > (state.phase === 'rest' ? 5 : 4)) return;
        all += dt;
        if (state.wagons.length === 0) bare += dt;
        if (state.machines.every((m) => inReach(state, m).length === 0)) still += dt;
      });
      if (state.tally.held) {
        yards[leg].push(clock);
        four.push(all);
        empty.push(bare);
        quiet.push(still);
      }
      closeLeg(shift, state);
      if ((shift.stage as string) !== 'choose') continue;
      for (let open = promotions(shift); open.length > 0; open = promotions(shift)) promote(shift, open[0].options[0].key);
      take(shift, shift.offer[0]);
    }
  }
  console.log(`| ${name} | ${[...yards, yards.flat(), four, empty, quiet].map(mean).join(' | ')} |`);
}
