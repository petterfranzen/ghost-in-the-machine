// The calendar: 3 years of Thaw, High summer and Gale, and the weather for
// every day of the run, drawn once from the seed so the almanac strip can
// show it days ahead and the same seed always brings the same sky.
import { mulberry32 } from './rng.ts';
import type { Rng } from './rng.ts';

export type Season = 'thaw' | 'summer' | 'gale';
export type Weather = 'fair' | 'sun' | 'rain' | 'frost' | 'drought' | 'gale';

export const SEASONS: Season[] = ['thaw', 'summer', 'gale'];
export const SEASON_DAYS: Record<Season, number> = { thaw: 5, summer: 6, gale: 3 };
export const YEARS = 3;
export const YEAR_DAYS = SEASON_DAYS.thaw + SEASON_DAYS.summer + SEASON_DAYS.gale;
export const RUN_DAYS = YEARS * YEAR_DAYS;
// The third Gale's arrival is the deadline: nothing earns Bloom in a Gale, so the
// run ends as it lands.
export const LAST_DAY = RUN_DAYS - SEASON_DAYS.gale - 1; // the last day you can play
export const FORECAST_DAYS = 4; // today and the three after

export const SEASON_NAME: Record<Season, string> = { thaw: 'Thaw', summer: 'High summer', gale: 'Gale' };
export const WEATHER_NAME: Record<Weather, string> = {
  fair: 'Fair', sun: 'Sun', rain: 'Rain', frost: 'Cold night', drought: 'Drought', gale: 'Gale',
};

export interface DayInfo {
  day: number; // 0-based day of the run
  year: number; // 1..3
  season: Season;
  dayOfSeason: number; // 0-based
  seasonLength: number;
}

function readDay(d: number): DayInfo {
  const year = Math.floor(d / YEAR_DAYS) + 1;
  let rest = d % YEAR_DAYS;
  for (const season of SEASONS) {
    if (rest < SEASON_DAYS[season]) return { day: d, year, season, dayOfSeason: rest, seasonLength: SEASON_DAYS[season] };
    rest -= SEASON_DAYS[season];
  }
  throw new Error('unreachable');
}
// The calendar never changes, so it is written out once.
const DAYS: readonly Readonly<DayInfo>[] = Array.from({ length: RUN_DAYS }, (_, d) => Object.freeze(readDay(d)));
export const dayInfo = (day: number): Readonly<DayInfo> => DAYS[Math.min(Math.max(day, 0), RUN_DAYS - 1)];

export const isSeasonStart = (day: number): boolean => day < RUN_DAYS && dayInfo(day).dayOfSeason === 0;
export const isYearStart = (day: number): boolean => day < RUN_DAYS && day % YEAR_DAYS === 0;

// The weather each season can bring, as weights.
export const WEATHER_TABLE: Record<Season, [Weather, number][]> = {
  thaw: [['fair', 4], ['rain', 3], ['sun', 1], ['frost', 2]],
  summer: [['sun', 3], ['fair', 3], ['rain', 1], ['drought', 2]],
  gale: [['gale', 1]],
};

function draw(table: [Weather, number][], rng: Rng): Weather {
  const total = table.reduce((s, [, w]) => s + w, 0);
  let r = rng() * total;
  for (const [weather, w] of table) {
    r -= w;
    if (r < 0) return weather;
  }
  return table[table.length - 1][0];
}

// The whole run's weather from its seed (its own stream, so card shuffles
// never change the sky).
export function makeWeather(seed: number): Weather[] {
  const rng = mulberry32(seed ^ 0x5eed5);
  return Array.from({ length: RUN_DAYS }, (_, d) => draw(WEATHER_TABLE[dayInfo(d).season], rng));
}

export function forecast(weather: Weather[], day: number): { day: number; weather: Weather; info: DayInfo }[] {
  const out = [];
  for (let d = day; d < Math.min(RUN_DAYS, day + FORECAST_DAYS); d += 1) out.push({ day: d, weather: weather[d], info: dayInfo(d) });
  return out;
}

// Days until the next Gale starts (0 while one blows).
export function daysToGale(day: number): number {
  let d = day;
  while (d < RUN_DAYS && dayInfo(d).season !== 'gale') d += 1;
  return d - day;
}
