// What a year holds. Each opens with two village occasions and you take one on:
// what to set aside before the Gale, what the year is like, and what it earns.
import { isRaw, PAGES } from './cards.ts';
import type { Rng } from './rng.ts';
import { shuffle } from './rng.ts';
import type { Wants } from './orders.ts';

export interface Occasion {
  id: string;
  name: string;
  wants: [Wants, Wants, Wants]; // year 1, 2, 3
}

export const OCCASIONS: Record<string, Occasion> = {
  supper: { id: 'supper', name: 'Harvest supper', wants: [{ grain: 3, flour: 2 }, { grain: 4, flour: 4 }, { grain: 6, flour: 6 }] },
  wedding: { id: 'wedding', name: 'Village wedding', wants: [{ blooms: 4, pressed: 2 }, { blooms: 5, pressed: 4 }, { blooms: 6, pressed: 6 }] },
  infirmary: { id: 'infirmary', name: 'The sickroom', wants: [{ herbs: 4, dried: 2 }, { herbs: 5, dried: 4 }, { herbs: 6, dried: 6 }] },
  oven: { id: 'oven', name: 'The new oven', wants: [{ flour: 5 }, { flour: 7 }, { flour: 10 }] },
  tea: { id: 'tea', name: 'Tea for the mill', wants: [{ dried: 5 }, { dried: 7 }, { dried: 10 }] },
  album: { id: 'album', name: 'The school album', wants: [{ pressed: 5 }, { pressed: 7 }, { pressed: 10 }] },
  fair: { id: 'fair', name: 'The seed fair', wants: [{ grain: 3, herbs: 3, blooms: 3 }, { grain: 4, herbs: 4, blooms: 4 }, { grain: 5, herbs: 5, blooms: 5 }] },
  dance: { id: 'dance', name: 'The barn dance', wants: [{ grain: 4, blooms: 4 }, { grain: 6, blooms: 6 }, { grain: 8, blooms: 8 }] },
};

// What the year is like: one rule, for that year only.
export interface YearRule { id: string; name: string; text: string }
export const YEAR_RULES: Record<string, YearRule> = {
  mud: { id: 'mud', name: 'Muddy lanes', text: 'Every delivery takes a play, not only the first of the day.' },
  tired: { id: 'tired', name: 'Tired soil', text: 'A crop sown where the same crop last grew gives 1 less of each good.' },
  lowsun: { id: 'lowsun', name: 'Low sun', text: 'Sunny days grow crops 1 less.' },
  fussy: { id: 'fussy', name: 'Short purses', text: 'Each regular takes only one of their two orders a season.' },
  hard: { id: 'hard', name: 'Hard weather', text: 'Each cold night and each day of drought adds 2 more Frost.' },
  sharp: { id: 'sharp', name: 'A sharp Gale', text: 'The Gale adds 3 more Frost when it arrives.' },
  close: { id: 'close', name: 'Close air', text: 'High summer raises Blight by 1 instead of easing it.' },
};

export interface OccasionOffer {
  id: string;
  wants: Wants;
  rule: string; // a YEAR_RULES id
  prize: string | null; // an almanac page; the last year earns more Bloom instead
  bloom: number;
}

// What it pays: as much as the regulars would for the same goods, and in the
// last year half as much again, because no page is left to earn.
export function occasionBloom(wants: Wants, year: number): number {
  const worth = Object.entries(wants).reduce((s, [g, n]) => s + (n ?? 0) * (isRaw(g as never) ? 1 : 2), 0);
  return year === 3 ? Math.round(worth * 1.5) : worth;
}

// Two occasions the run has not had, each with its own year and its own prize.
// The third Gale ends the run, so a sharp one would mean nothing in year 3.
export function offerOccasions(year: number, had: string[], pages: string[], rules: string[], rng: Rng): OccasionOffer[] {
  const ids = shuffle(Object.keys(OCCASIONS).filter((o) => !had.includes(o)), rng);
  const years = shuffle(Object.keys(YEAR_RULES).filter((r) => !rules.includes(r) && !(year === 3 && r === 'sharp')), rng);
  const prizes = shuffle(Object.keys(PAGES).filter((p) => !pages.includes(p)), rng);
  return [0, 1].map((i) => {
    const wants = { ...OCCASIONS[ids[i]].wants[year - 1] };
    return { id: ids[i], wants, rule: years[i], prize: year < 3 ? prizes[i] : null, bloom: occasionBloom(wants, year) };
  });
}
