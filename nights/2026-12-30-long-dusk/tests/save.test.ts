import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { forget, load, newSave, read, store } from '../src/save.ts';
import { BALES, HALL, PLACES, PLACE_ORDER } from '../src/places.ts';
import { across, inHall, tile, walkFrom } from '../src/rules.ts';
import { flood, plan } from '../src/plan.ts';
import { goal } from '../src/story.ts';

const shelf = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (k: string) => shelf.get(k) ?? null, setItem: (k: string, v: string) => void shelf.set(k, v), removeItem: (k: string) => void shelf.delete(k) },
});
beforeEach(() => shelf.clear());

test('a walk comes back the way it was left', () => {
  const s = newSave();
  s.state.lantern = 2;
  s.state.flags.shy = true;
  s.state.place = 'mill';
  s.state.at = [8, 12];
  s.state.carvings = [1];
  s.been = ['clearing', 'mill'];
  s.seconds = 90;
  store(s);
  assert.deepEqual(load(), s);
});

test('nothing saved, or something broken, starts a new walk', () => {
  assert.equal(load(), null);
  for (const bad of ['', '{', 'null', '[]', '{"v":1}', '{"v":1,"state":{"place":"moon"}}', '{"v":9}']) {
    shelf.set('long-dusk:save', bad);
    assert.equal(load(), null, bad);
  }
});

test('starting over clears the walk', () => {
  store(newSave());
  forget();
  assert.equal(load(), null);
});

test('there is always something to aim for', () => {
  const s = newSave();
  for (const f of ['shy', 'bait', 'orrel', 'weir', 'copy', 'barefoot', 'wheel', 'seen', 'ladder'] as const) {
    const g = goal(s.state, s.been);
    assert.ok(g.length >= 2 && g.length <= 3, 'a first step that only points, and one or two more');
    for (const line of g) assert.ok(line.length > 5 && line.length < 80, line);
    assert.equal(new Set(g).size, g.length);
    s.state.flags[f] = true;
  }
});

test('a walk saved by the first version, with a light stuck in the ledge stone, gets it back', () => {
  const old = (place: string, at: number[], ladder = false): string => JSON.stringify({
    v: 1, been: ['clearing', 'mill', 'underroot'], met: ['orrel'], seconds: 700,
    state: { place, at, copy: [15, 23], dizzy: 0, lantern: 2, lit: ['R', 'Z'], carvings: [5], flags: { shy: true, bait: true, orrel: true, weir: true, copy: true, barefoot: true, root: true, seen: true, ...(ladder ? { ladder } : {}) } },
  });
  for (const [text, lantern] of [[old('mill', [5, 12]), 3], [old('clearing', [12, 12], true), 3], [old('clearing', [12, 3], true), 3], [old('clearing', [9, 3]), 2]] as const) {
    shelf.set('long-dusk:save', text);
    const s = load()!.state;
    assert.equal(s.lantern, lantern, text);
    assert.equal(s.lit.includes('Z'), lantern === 2); // still on the ledge: the scene is played, and then it comes back
    assert.deepEqual(s.carvings, [5]);
  }
});

test('a walk saved in the old hall starts at its door, and a finished one stays finished', () => {
  for (const at of [[4, 21], [12, 24], [20, 23], [6, 25]]) for (const copy of [[15, 23], [18, 26], [6, 22]]) {
    shelf.set('long-dusk:save', JSON.stringify({ v: 1, been: ['clearing', 'mill', 'underroot'], met: [], seconds: 300, state: { place: 'underroot', at, copy, dizzy: 5, lantern: 0, lit: ['A', 'F', 'H'], carvings: [], flags: { shy: true, bait: true, orrel: true, weir: true } } }));
    const s = load()!.state;
    assert.ok(inHall(s.at) || s.at[1] < HALL.y0, `${at}`);
    if (inHall(s.at)) assert.ok(s.copy[0] >= HALL.far && s.copy[0] <= HALL.x1);
    if (at[0]! > 8 && inHall(s.at)) assert.deepEqual(s.copy, across(s.at));
    assert.equal('dizzy' in s, false);
  }
});

test('coming back to a doorway puts you just inside it', () => {
  const save = newSave();
  for (const id of PLACE_ORDER) for (const way of PLACES[id].ways) {
    const back = read(JSON.stringify({ ...save, state: { ...save.state, place: id, at: way.at, flags: { shy: true, bait: true, orrel: true, weir: true, copy: true, barefoot: true, root: true, seen: true, ladder: true } } }))!;
    assert.equal(back.state.place, id);
    assert.ok(!PLACES[id].ways.some((w) => w.at.join() === back.state.at.join()), `${id} ${way.at}`);
    assert.equal(tile(back.state, back.state.at[0], back.state.at[1]), 'walk');
  }
});

test('coming back keeps the tile you stood on', () => {
  const save = newSave();
  const w = walkFrom(save.state);
  for (const k of w.cost.keys()) {
    const at: [number, number] = [k % 64, Math.floor(k / 64)];
    if (PLACES.clearing.ways.some((v) => v.at.join() === at.join())) continue;
    assert.deepEqual(read(JSON.stringify({ ...save, state: { ...save.state, at } }))!.state.at, at);
  }
});

test('a walk from before the valley gets its Bales, and keeps everything else', () => {
  const flags = { shy: true, bait: true, orrel: true, weir: true, copy: true, barefoot: true, root: true, seen: true, ladder: true };
  const old = { v: 1, been: ['clearing', 'mill', 'underroot'], met: ['tansy'], seconds: 900, state: { place: 'clearing', at: [18, 6], copy: [15, 23], lantern: 3, lit: ['R'], carvings: [0, 1, 2, 3, 4, 5], flags } };
  const s = read(JSON.stringify(old))!;
  assert.deepEqual([s.state.at, s.state.lantern, s.state.carvings.length, s.state.bales], [[18, 6], 3, 6, BALES]);
  assert.equal(s.seen.valley.length, PLACES.valley.rows.length * PLACES.valley.rows[0]!.length);
  assert.ok(!s.been.includes('valley'));
});

test('Bales in odd places go back to where they began, and good ones stay put', () => {
  const at = (bales: unknown): unknown => { const s = newSave(); return read(JSON.stringify({ ...s, state: { ...s.state, bales } }))!.state.bales; };
  for (const odd of [null, 3, [], [[1, 1]], [[12, 33], [12, 25], [0, 0]], [[12, 33], [12, 25], [99, 99]]]) assert.deepEqual(at(odd), BALES);
  assert.deepEqual(at([[19, 33], [16, 22], [13, 11]]), [[19, 33], [16, 22], [13, 11]]);
});

test('a walk from before the stars has none, and only real ones are kept', () => {
  const s = newSave() as { state: { stars?: unknown } };
  delete s.state.stars;
  assert.deepEqual(read(JSON.stringify(s))!.state.stars, []);
  s.state.stars = ['mill', 'moon', 'mill', 3];
  assert.deepEqual(read(JSON.stringify(s))!.state.stars, ['mill']);
  s.state.stars = 'mill!';
  assert.deepEqual(read(JSON.stringify(s))!.state.stars, []);
});

test('wherever you stood at the mill before it was rebuilt, with your lights wherever they were, you can go on', () => {
  const shy = { shy: true, bait: true, orrel: true };
  const stages: [Record<string, boolean>, number][] = [[shy, 2], [{ ...shy, weir: true }, 3], [{ ...shy, weir: true, copy: true }, 4], [{ ...shy, weir: true, copy: true, barefoot: true }, 4]];
  const sets = (of: string[]): string[][] => of.reduce<string[][]>((all, id) => [...all, ...all.map((l) => [...l, id])], [[]]);
  for (const [flags, n] of stages) for (const lit of sets(['C', 'E', 'F'])) for (const place of ['clearing', 'mill', 'underroot'] as const) {
    const all = ['A', ...lit];
    if (all.length > n) continue;
    const { rows, ways } = PLACES[place];
    const rooms = new Set<number>();
    for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[0]!.length; x++) {
      if (place !== 'mill' && (rooms.size || !ways.some((w) => w.to === 'mill' && w.at[0] === x && w.at[1] === y))) continue;
      const s = newSave();
      delete s.maps;
      s.state = { ...s.state, place, at: [x, y], lantern: n - all.length, lit: all, flags };
      const t = read(JSON.stringify(s))!.state;
      assert.equal(tile(t, t.at[0], t.at[1]), 'walk', `${x},${y} ${lit}`);
      assert.equal(t.lantern + t.lit.length, n, 'no light goes missing');
      const id = Math.min(...flood(t));
      if (rooms.has(id)) continue;
      rooms.add(id);
      assert.ok(plan(t, (u) => !!u.flags.wheel || !!u.flags.root)?.length, `no way on from ${place} ${x},${y} with ${lit} and ${Object.keys(flags)}`);
    }
  }
  const now = newSave();
  now.state = { ...now.state, place: 'mill', at: [7, 20], lantern: 1, lit: ['A', 'F'], flags: { ...shy, weir: true } };
  assert.deepEqual(read(JSON.stringify(now))!.state.at, [7, 20], 'only once');
});
