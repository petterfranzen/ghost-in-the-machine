import { BALES, HALL, PLACES, STARS } from './places.ts';
import type { PlaceId } from './places.ts';
import { across, closest, fresh, inHall, isLit, sceneOver, tile, walkFrom } from './rules.ts';
import type { State } from './rules.ts';

const KEY = 'long-dusk:save';
const SOUND = 'long-dusk:sound';

export interface Save {
  v: 1;
  state: State;
  /** Which tiles you have seen, one digit each. */
  seen: Record<PlaceId, string>;
  been: PlaceId[];
  met: string[];
  seconds: number;
  /** 2 since the mill was rebuilt; older saves don't have it. */
  maps?: 2;
}

const blank = (id: PlaceId): string => '0'.repeat(PLACES[id].rows.length * PLACES[id].rows[0]!.length);

export const newSave = (): Save => ({
  v: 1, state: fresh(), seen: { clearing: blank('clearing'), mill: blank('mill'), underroot: blank('underroot'), valley: blank('valley') },
  been: ['clearing'], met: [], seconds: 0, maps: 2,
});

const xy = (v: unknown): boolean => Array.isArray(v) && v.length === 2 && v.every(Number.isInteger);

/** Reads a save, or gives null if there is none that makes sense. */
export function read(text: string | null): Save | null {
  if (!text) return null;
  try {
    const got = JSON.parse(text) as Partial<Save>;
    const s = got.state;
    if (got.v !== 1 || !s || !(s.place in PLACES) || !xy(s.at) || !xy(s.copy)) return null;
    if (!Number.isInteger(s.lantern) || s.lantern < 0 || s.lantern > 4 || !Array.isArray(s.lit) || !Array.isArray(s.carvings)) return null;
    const base = newSave();
    let state: State = { ...base.state, ...s, flags: { ...s.flags } };
    // A save from before the valley has no Bales in it.
    const dry = (b: unknown): boolean => xy(b) && '.~'.includes(PLACES.valley.rows[(b as number[])[1]!]?.[(b as number[])[0]!] ?? '#');
    if (!Array.isArray(state.bales) || state.bales.length !== BALES.length || !state.bales.every(dry)) state.bales = BALES;
    // Nor are there any stars in an older one.
    state.stars = STARS.map((t) => t.place).filter((p) => Array.isArray(s.stars) && s.stars.includes(p));
    // The ledge stone used to keep its light for good, and that put a carving out
    // of reach. Whoever has walked on since the last scene gets the light back.
    if (isLit(state, 'Z') && (state.place !== 'clearing' || state.at[1] > 3 || state.flags.ladder)) state = sceneOver(state);
    // The mill is rebuilt. Until the choice, the lights from its stones and the ones below
    // go back in the lantern, and whoever was in there or below starts again at its door.
    if (got.maps !== 2 && state.place !== 'valley' && !state.flags.root && !state.flags.wheel) {
      const back = state.lit.filter((id) => id !== 'A');
      state = { ...state, lantern: state.lantern + back.length, lit: state.lit.filter((id) => id === 'A') };
      if (state.place !== 'clearing') { state.place = 'mill'; state.at = PLACES.clearing.ways.find((w) => w.to === 'mill')!.land; }
    }
    // If a map has changed since, stand on the nearest tile that still holds.
    if (tile(state, state.at[0], state.at[1]) !== 'walk') {
      const way = PLACES[state.place].ways[0]!;
      const door = PLACES[way.to].ways.find((w) => w.to === state.place)!;
      state.at = closest(walkFrom({ ...state, at: door.land }), state.at).at;
    }
    // Halfway out through a door: stand where the way in would have put you.
    const out = PLACES[state.place].ways.find((w) => w.at[0] === state.at[0] && w.at[1] === state.at[1]);
    if (out) state.at = PLACES[out.to].ways.find((w) => w.to === state.place)!.land;
    // The copycat's hall is rebuilt since the first version. Whoever is in there
    // without having caught it starts again at the door.
    delete (state as { dizzy?: number }).dizzy;
    if (!state.flags.copy) {
      const [x, y] = state.at;
      if (state.place === 'underroot' && y >= HALL.y0) {
        if (!inHall([x, y])) state.at = HALL.enter;
        if (!inHall([x, y]) || state.copy[0] < HALL.far || state.copy[0] > HALL.x1) state.copy = across(state.at);
      } else state.copy = HALL.light;
    }
    const seen = { ...base.seen };
    for (const id of Object.keys(seen) as PlaceId[]) if (got.seen?.[id]?.length === seen[id].length) seen[id] = got.seen[id];
    return {
      ...base, state, seen, been: Array.isArray(got.been) ? got.been : [state.place],
      // Nobody gets to the ledge without a hop, so an older save needn't be shown one.
      met: [...new Set([...(Array.isArray(got.met) ? got.met : []), ...(state.flags.seen ? ['hop'] : [])])], seconds: Number(got.seconds) || 0,
    };
  } catch { return null; }
}

// A browser can refuse storage altogether; the game still has to run.
export const load = (): Save | null => { try { return read(localStorage.getItem(KEY)); } catch { return null; } };
export const store = (s: Save): void => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* not kept */ } };
export const forget = (): void => { try { localStorage.removeItem(KEY); } catch { /* nothing to do */ } };
export const soundWanted = (): boolean => { try { return localStorage.getItem(SOUND) === 'on'; } catch { return false; } };
/** Whether the player has ever said yes or no to sound. */
export const soundChosen = (): boolean => { try { return localStorage.getItem(SOUND) !== null; } catch { return false; } };
export const keepSound = (on: boolean): void => { try { localStorage.setItem(SOUND, on ? 'on' : 'off'); } catch { /* not kept */ } };
