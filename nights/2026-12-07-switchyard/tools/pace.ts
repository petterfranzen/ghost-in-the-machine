// How long the yards of a shift take, without levers, and how much of them is quiet: the share
// of the time with empty rails, and with nothing in any machine's reach, in waves 1 to 4, 5 to 8
// and the rest. Only yards that were held. LEG_HP works here as in shifts.ts.
//   node tools/pace.ts [shifts] [turn, 0 to 3]

import { LEGS, closeLeg, newShift, openLeg, promote, promotions, take } from '../src/shift.ts';
import { inReach } from '../src/update.ts';
import { playOut } from './players.ts';
import { PLAYERS } from './shifts.ts';

process.env.LEG_HP?.split(',').forEach((hp, i) => { LEGS[i].hp = Number(hp); });
const runs = Number(process.argv[2] ?? 40);
const grade = Number(process.argv[3] ?? 0);
const sum = (v: number[]): number => v.reduce((a, b) => a + b, 0);
const mean = (v: number[]): number => Math.round(sum(v) / Math.max(1, v.length));
const PARTS = ['1 to 4', '5 to 8', '9 on'];
const share = (part: number[], all: number[]): string => `${Math.round((100 * sum(part)) / Math.max(1, sum(all)))}%`;

console.log(`| Player | ${LEGS.map((_, i) => `Yard ${i + 1}`).join(' | ')} | A yard | ${PARTS.map((p) => `Waves ${p}: seconds, rails empty, nothing in reach`).join(' | ')} |`);
console.log(`| --- |${' --- |'.repeat(LEGS.length + 1 + PARTS.length)}`);
for (const [name, player] of Object.entries(PLAYERS)) {
  const yards: number[][] = LEGS.map(() => []);
  const parts = PARTS.map(() => ({ all: [] as number[], bare: [] as number[], still: [] as number[] }));
  for (let n = 0; n < runs; n += 1) {
    const shift = newShift(`shift-${n}`, false, [], grade);
    while (shift.stage === 'yard') {
      const state = openLeg(shift);
      const { leg } = shift;
      const mine = PARTS.map(() => ({ all: 0, bare: 0, still: 0 }));
      let was = 0;
      const clock = playOut(state, player.plays, Infinity, (now) => {
        const dt = now - was;
        was = now;
        if (state.phase === 'over') return;
        // At rest `wave` is already the next one.
        const wave = state.phase === 'rest' ? state.wave - 1 : state.wave;
        const part = mine[Math.min(PARTS.length - 1, Math.floor((Math.max(1, wave) - 1) / 4))];
        part.all += dt;
        if (state.wagons.length === 0) part.bare += dt;
        if (state.machines.every((m) => inReach(state, m).length === 0)) part.still += dt;
      });
      if (state.tally.held) {
        yards[leg].push(clock);
        mine.forEach((m, i) => { parts[i].all.push(m.all); parts[i].bare.push(m.bare); parts[i].still.push(m.still); });
      }
      closeLeg(shift, state);
      while ((shift.stage as string) === 'choose') {
        for (let open = promotions(shift); open.length > 0; open = promotions(shift)) promote(shift, open[0].options[0].key);
        take(shift, shift.offer[0]);
      }
    }
  }
  console.log(`| ${name} | ${[...yards, yards.flat()].map((v) => (v.length > 0 ? mean(v) : '–')).join(' | ')} | ${parts.map((p) => `${mean(p.all)} s, ${share(p.bare, p.all)}, ${share(p.still, p.all)}`).join(' | ')} |`);
}
