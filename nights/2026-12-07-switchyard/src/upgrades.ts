// What you may be offered between two yards. Each changes how something works for the
// rest of the shift, and most of them are worth more next to certain others: `pairs`
// names those, the page points them out, and the simulator's strong player looks for
// them. Where there is a price, `but` says it.

import { everyKind } from './rules.ts';
import type { Rules } from './rules.ts';
import type { MachineKey } from './types.ts';

/** Third class is common, first class is rare. */
export type Class = 1 | 2 | 3;

export interface Upgrade {
  key: string;
  name: string;
  class: Class;
  /** The kind of machine it is for, or null when it is for the whole yard. */
  kind: MachineKey | null;
  text: string;
  but?: string;
  pairs: string[];
  /** Never offered together with these. */
  not?: string[];
  /** Only offered to someone who has one of these. */
  needs?: string[];
  apply: (r: Rules) => void;
}

const LIST: Upgrade[] = [
  // ---- drag shoes
  {
    key: 'skip', name: 'Skipping shoe', class: 2, kind: 'shoe', pairs: ['hotbox', 'fourth', 'rust', 'shortline'],
    text: 'Every shoe skips on to one more wagon close by, with 60% of its strength.',
    apply: (r) => { r.skip = 0.6; },
  },
  {
    key: 'hotbox', name: 'Hot boxes', class: 2, kind: 'shoe', pairs: ['flashpoint', 'skip', 'shortline'],
    text: 'Shoes leave the axles hot: 50% of each blow again as heat, which plate does not stop.',
    apply: (r) => { r.heat += 0.5; },
  },
  {
    key: 'racks', name: 'Shared racks', class: 3, kind: 'shoe', pairs: ['bulk', 'bigcrew', 'trade'],
    text: 'A drag shoe throws 22% faster for each drag shoe standing next to it.',
    apply: (r) => { r.rack += 0.22; },
  },
  {
    key: 'shortline', name: 'Short throw', class: 3, kind: 'shoe', pairs: ['hotbox', 'skip', 'rust'],
    text: 'Drag shoes throw 50% faster.', but: 'Their reach is 0.3 squares shorter.',
    apply: (r) => { r.kind.shoe.rate += 0.5; r.kind.shoe.reach -= 0.3; },
  },
  {
    key: 'fourth', name: 'Fourth shoe', class: 2, kind: 'shoe', pairs: ['jam', 'skip', 'shortline'],
    text: 'Every fourth shoe jams the wheel and stops the wagon for a second. Three times a wagon.',
    apply: (r) => { r.chock = 1; },
  },
  {
    key: 'bulk', name: 'Shoes by the crate', class: 3, kind: 'shoe', pairs: ['racks', 'trade', 'bigcrew'],
    text: 'Drag shoes cost half to build, and reach 0.15 squares further.',
    apply: (r) => { r.kind.shoe.cost -= 0.5; r.kind.shoe.reach += 0.15; },
  },
  // ---- cranes
  {
    key: 'swing', name: 'Swing through', class: 2, kind: 'crane', pairs: ['jam', 'finish', 'secondhook'],
    text: 'A crane\u2019s load also hits the wagons beside the one under it, for half.',
    apply: (r) => { r.swing += 0.5; },
  },
  {
    key: 'deadweight', name: 'Dead weight', class: 3, kind: 'crane', pairs: ['finish', 'opening'],
    text: 'Cranes hit 55% harder.', but: 'They are 15% slower.',
    apply: (r) => { r.kind.crane.dmg += 0.55; r.kind.crane.rate -= 0.15; },
  },
  {
    key: 'dragback', name: 'Drag chain', class: 2, kind: 'crane', pairs: ['jam', 'secondhook', 'packed'],
    text: 'Every crane\u2019s blow drags the wagon 0.7 squares back up the line.',
    apply: (r) => { r.haulBack += 0.7; },
  },
  {
    key: 'finish', name: 'Breaker\u2019s hook', class: 1, kind: 'crane', pairs: ['swing', 'secondhook', 'hotbox'],
    text: 'A wagon left under 25% by a crane is wrecked outright, and pays half as much again. Not engines.',
    apply: (r) => { r.finish = 0.25; },
  },
  {
    key: 'longjib', name: 'Long jib', class: 3, kind: 'crane', pairs: ['secondhook', 'smallcrew'],
    text: 'Cranes reach 0.7 squares further.', but: 'They cost 15% more to build.',
    apply: (r) => { r.kind.crane.reach += 0.7; r.kind.crane.cost += 0.15; },
  },
  {
    key: 'secondhook', name: 'Second hook', class: 1, kind: 'crane', pairs: ['swing', 'finish', 'dragback'],
    text: 'Every crane strikes two wagons at once.', but: 'Cranes are 35% slower.',
    apply: (r) => { r.kind.crane.targets += 1; r.kind.crane.rate -= 0.35; },
  },
  // ---- brakes
  {
    key: 'grinding', name: 'Grinding blocks', class: 3, kind: 'brake', pairs: ['stacked', 'longbeams', 'drysand'],
    text: 'Brakes wear wagons down as they squeeze: 5 damage a second for each mark, more in later waves.',
    apply: (r) => { r.grind += 5; },
  },
  {
    key: 'squeal', name: 'Locked wheels', class: 2, kind: 'brake', pairs: ['longbeams', 'packed', 'drysand'],
    text: 'A wagon in the brakes takes 30% more damage from everything.',
    apply: (r) => { r.squeal += 0.3; },
  },
  {
    key: 'stacked', name: 'Double beams', class: 2, kind: 'brake', pairs: ['grinding', 'longbeams', 'squeal'],
    text: 'Brakes that cover the same rail add up, instead of only the hardest one counting. All squeeze a little harder.',
    apply: (r) => { r.stack = true; r.squeeze -= 0.05; },
  },
  {
    key: 'bell', name: 'Dead man\u2019s handle', class: 1, kind: 'brake', pairs: ['jam', 'squeal', 'stacked'],
    text: 'Every 4 seconds each brake stops one wagon dead for a second. Each wagon once a brake.',
    apply: (r) => { r.bell = 4; },
  },
  {
    key: 'longbeams', name: 'Long beams', class: 3, kind: 'brake', pairs: ['squeal', 'grinding', 'packed'],
    text: 'Brakes reach 0.6 squares further along the rails.', but: 'They cost 15% more to build.',
    apply: (r) => { r.kind.brake.reach += 0.6; r.kind.brake.cost += 0.15; },
  },
  {
    key: 'drysand', name: 'Dry sand', class: 3, kind: 'brake', pairs: ['squeal', 'flashpoint', 'grinding'],
    text: 'Brakes grip oily wheels, and an oil tank in the brakes catches fire.',
    apply: (r) => { r.grip = 1; r.oilFire = true; r.squeeze -= 0.04; },
  },
  // ---- caps
  {
    key: 'chain', name: 'Daisy chain', class: 1, kind: 'caps', pairs: ['shove', 'jam', 'loose', 'flashpoint'],
    text: 'A wagon wrecked by a bang goes off itself, for 40% of its full strength.',
    apply: (r) => { r.chain = 0.4; },
  },
  {
    key: 'echo', name: 'Second fuse', class: 2, kind: 'caps', pairs: ['loose', 'chain', 'packed'],
    text: 'Every bang goes off again half a second later, for 45%.',
    apply: (r) => { r.echo = 0.45; },
  },
  {
    key: 'shaped', name: 'Shaped charge', class: 3, kind: 'caps', pairs: ['packed', 'opening'], not: ['loose'],
    text: 'Bangs do 60% more damage.', but: 'They are 25% narrower.',
    apply: (r) => { r.kind.caps.dmg += 0.6; r.kind.caps.splash -= 0.25; },
  },
  {
    key: 'loose', name: 'Loose powder', class: 3, kind: 'caps', pairs: ['chain', 'echo', 'jam'], not: ['shaped'],
    text: 'Bangs are 45% wider.',
    apply: (r) => { r.kind.caps.splash += 0.45; },
  },
  {
    key: 'shove', name: 'Back blast', class: 2, kind: 'caps', pairs: ['chain', 'jam', 'packed'],
    text: 'A bang shoves every wagon in it 0.6 squares back up the line.',
    apply: (r) => { r.shove = 0.6; },
  },
  {
    key: 'flashpoint', name: 'Flash point', class: 1, kind: null, pairs: ['hotbox', 'drysand', 'chain'], needs: ['hotbox', 'drysand'],
    text: 'Any blow on a hot wagon sets its heat off as a bang, and that can set off the next.',
    apply: (r) => { r.flash = true; r.heat += 0.15; },
  },
  {
    key: 'packed', name: 'Ballast tamped', class: 2, kind: 'caps', pairs: ['squeal', 'longbeams', 'shaped'],
    text: 'Bangs do 70% more to a wagon in the brakes.',
    apply: (r) => { r.packed = 0.7; },
  },
  // ---- the whole yard
  {
    key: 'jam', name: 'Buffer to buffer', class: 2, kind: null, pairs: ['bell', 'fourth', 'shove', 'swing'],
    text: 'A wagon pressed against another takes 35% more damage.',
    apply: (r) => { r.jam += 0.35; },
  },
  {
    key: 'opening', name: 'Flying start', class: 3, kind: null, pairs: ['deadweight', 'shaped', 'echo'],
    text: 'The first blow on a wagon nothing has touched yet does 90% more.',
    apply: (r) => { r.opening += 0.9; },
  },
  {
    key: 'closing', name: 'Rotten planks', class: 3, kind: null, pairs: ['hotbox', 'finish', 'skip'],
    text: 'Wagons under half their strength take 25% more damage.',
    apply: (r) => { r.closing += 0.25; },
  },
  {
    key: 'rust', name: 'Rust', class: 3, kind: null, pairs: ['skip', 'shortline', 'echo'],
    text: 'Every blow takes 2 off a wagon\u2019s armour for good, and all do 6% more.',
    apply: (r) => { r.rust += 2; everyKind(r, (k) => { k.dmg += 0.06; }); },
  },
  {
    key: 'smallcrew', name: 'Small crew', class: 1, kind: null, pairs: ['longjib', 'deadweight', 'apprentice'], not: ['bigcrew', 'mixed'],
    text: 'While no more than 6 machines stand, every one hits 40% harder.',
    apply: (r) => { r.small = 0.4; r.smallMax = 6; },
  },
  {
    key: 'bigcrew', name: 'Big crew', class: 2, kind: null, pairs: ['racks', 'bulk', 'trade', 'elbow'], not: ['smallcrew'],
    text: 'Machines no longer get dearer the more you have of a kind.', but: 'All marks cost 10% more.',
    apply: (r) => { r.crowding = 0; r.markCost += 0.1; },
  },
  {
    key: 'elbow', name: 'Side by side', class: 3, kind: null, pairs: ['racks', 'bigcrew'],
    text: 'Every machine works 6% faster for each machine next to it, five at most. Brakes that only slow gain nothing.',
    apply: (r) => { r.elbow += 0.06; },
  },
  {
    key: 'mixed', name: 'All trades', class: 2, kind: null, pairs: ['elbow', 'squeal'], not: ['trade', 'smallcrew'],
    text: 'While all four kinds of machine stand, every one works 22% faster. Brakes that only slow gain nothing.',
    apply: (r) => { r.mixed = 0.22; },
  },
  {
    key: 'trade', name: 'One trade', class: 2, kind: null, pairs: ['bulk', 'racks', 'bigcrew'], not: ['mixed'],
    text: 'Your commonest kind hits 10% harder for each of them standing.', but: 'All other kinds hit 15% softer.',
    apply: (r) => { r.trade = 0.1; },
  },
  {
    key: 'apprentice', name: 'Ready made', class: 2, kind: null, pairs: ['smallcrew', 'advance'],
    text: 'Every machine is built at mark 2, and for less: a drag shoe costs 37 instead of 45.', but: 'You can no longer start with one at mark 1, for 25.',
    apply: (r) => { r.apprentice = true; },
  },
  {
    key: 'signalbox', name: 'New signal box', class: 2, kind: null, pairs: ['shortline', 'secondhook', 'longbeams'],
    text: 'Every machine reaches 0.25 squares further.',
    apply: (r) => { everyKind(r, (k) => { k.reach += 0.25; }); },
  },
  // ---- brass and sheds
  {
    key: 'dealer', name: 'Scrap dealer', class: 3, kind: null, pairs: ['advance', 'apprentice'],
    text: 'Scrapping pays back everything, and each cleared wave 8 brass more.',
    apply: (r) => { r.refund = 1; r.wavePay += 8; },
  },
  {
    key: 'overtime', name: 'Overtime', class: 3, kind: null, pairs: ['strongbox', 'fitters'],
    text: 'Sending a wave early pays twice as much, and the clock to each wave runs 15 seconds longer.',
    apply: (r) => { r.early += 1; r.earlySeconds += 15; },
  },
  {
    key: 'strongbox', name: 'Strongbox', class: 2, kind: null, pairs: ['overtime', 'dealer'],
    text: 'Each cleared wave pays 15% of the brass in your hand, 60 at most, and 6 besides.',
    apply: (r) => { r.interest = 0.15; r.interestMax = 60; r.wavePay += 6; },
  },
  {
    key: 'advance', name: 'Wages in advance', class: 3, kind: null, pairs: ['apprentice', 'dealer', 'fitters'],
    text: 'Start every yard with 90 more brass.', but: 'The sheds start 15 short.',
    apply: (r) => { r.brass += 90; r.sheds -= 15; },
  },
  {
    key: 'fitters', name: 'Shed fitters', class: 3, kind: null, pairs: ['advance', 'overtime'],
    text: 'The sheds get 8 back after every cleared wave.',
    apply: (r) => { r.mend += 8; },
  },
  {
    key: 'buffers', name: 'New buffer stops', class: 2, kind: null, pairs: ['advance', 'overtime'],
    text: 'The first two wagons to reach the sheds each wave are wrecked there and cost nothing. Not engines.',
    apply: (r) => { r.buffers += 2; },
  },
  {
    key: 'specials', name: 'Brass specials', class: 3, kind: null, pairs: ['strongbox', 'dealer'],
    text: 'A brass skate comes with every other wave, not every fifth.',
    apply: (r) => { r.goldenEvery = 2; },
  },
];

export const UPGRADES: Record<string, Upgrade> = Object.fromEntries(LIST.map((u) => [u.key, u]));
export const UPGRADE_ORDER: string[] = LIST.map((u) => u.key);
export const CLASS_NAMES: Record<Class, string> = { 3: 'Third class', 2: 'Second class', 1: 'First class' };
