// The glasshouses: where a run is played. Each stands somewhere else, has one
// rule of its own and its own starting tin, and each is harder than the last.
export type HouseId = 'walled' | 'sea' | 'north' | 'ruin';

export interface House {
  id: HouseId;
  name: string;
  line: string; // where it stands
  rule: string; // its one rule, in words
  deck: string[];
  first: string; // the crop standing ripe on day 1
  needs: number; // how many different houses must be won before it opens
  planters: number;
  frostStart: number;
}

const TOOLS = ['mill', 'dry', 'press', 'water', 'compost'];

export const HOUSES: Record<HouseId, House> = {
  walled: {
    id: 'walled', name: 'Walled garden', line: 'South wall, good soil, kind neighbours.', rule: 'No special rule. Start here.',
    deck: ['wheat', 'wheat', 'chamomile', 'chamomile', 'sweetpea', 'sweetpea', ...TOOLS], first: 'chamomile', needs: 0, planters: 4, frostStart: 0,
  },
  sea: {
    id: 'sea', name: 'Sea wall', line: 'Salt on the panes and a wind off the water.', rule: 'Salt air: fresh goods spoil at the end of the Thaw too, not only when a Gale comes.',
    deck: ['sweetpea', 'sweetpea', 'lavender', 'chamomile', 'chamomile', 'poppy', ...TOOLS], first: 'sweetpea', needs: 0, planters: 4, frostStart: 0,
  },
  north: {
    id: 'north', name: 'North slope', line: 'Long shadows. The sun comes late and goes early.', rule: 'Long nights: Frost rises 3 a day all year, not 2.',
    deck: ['rye', 'rye', 'sage', 'sage', 'marigold', 'sweetpea', ...TOOLS], first: 'rye', needs: 1, planters: 4, frostStart: 0,
  },
  ruin: {
    id: 'ruin', name: 'Old ruin', line: 'Ivy through the roof and one bench fallen in.', rule: 'Three planters, not four, and Blight never falls below 1.',
    deck: ['wheat', 'poppy', 'sage', 'chamomile', 'lavender', 'marigold', ...TOOLS], first: 'chamomile', needs: 2, planters: 3, frostStart: 0,
  },
};
export const HOUSE_IDS = Object.keys(HOUSES) as HouseId[];
