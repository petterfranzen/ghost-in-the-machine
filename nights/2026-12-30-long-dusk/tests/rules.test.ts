import assert from 'node:assert/strict';
import test from 'node:test';
import { HALL, PLACES, PLACE_ORDER, MOTHS, POND, STARS, VALLEY_STEPS } from '../src/places.ts';
import { across, blockedBy, closest, copyStep, fresh, ground, inHall, key, lamplit, mothsAt, pathTo, ringsMet, same, sceneOver, shadow, starHere, steps, through, tile, useCup, walkFrom } from '../src/rules.ts';
import type { XY } from '../src/places.ts';
import { glimmer, next } from '../src/lead.ts';
import { goal, lightsOut, talk } from '../src/story.ts';
import { flood, moves, nameOf } from '../src/plan.ts';
import type { State } from '../src/rules.ts';
import { hallTap, hallTaps, solve } from '../tools/solve.ts';

const r = solve();
const late = (gift: 'wheel' | 'root'): State => ({
  ...fresh(), lantern: 3, lit: [gift === 'wheel' ? 'W' : 'R'],
  flags: { shy: true, bait: true, weir: true, copy: true, orrel: true, barefoot: true, [gift]: true },
});

test('every map is a rectangle and everything on it stands where it should', () => {
  for (const p of Object.values(PLACES)) {
    for (const row of p.rows) assert.equal(row.length, p.rows[0]!.length, `${p.id}: ${row}`);
    for (const v of p.ways) {
      assert.match(p.rows[v.at[1]]![v.at[0]]!, /\d/);
      assert.equal(tile({ ...fresh(), place: v.to, lantern: 1, flags: { orrel: true } }, ...v.land), 'walk');
    }
  }
});

test('there is no way to get stuck for good', () => assert.deepEqual(r.stuck, []));

test('the slice can be finished with either choice, and not without one', () => {
  assert.ok(r.best.wheel && r.best.root);
  assert.equal(r.best.neither, undefined);
});

test('barefoot is learned in the third place, before the choice', () => {
  assert.ok(r.first.barefoot! > r.first.orrel!);
  assert.ok(r.first.wheel! > r.first.barefoot! && r.first.root! > r.first.barefoot!);
});

test('every carving can still be reached from everywhere, after the last scene too', () => {
  assert.deepEqual(r.lost.slice(0, 5), []);
});

test('the ledge stone gives its light back once the scene is over', () => {
  const s: State = { ...late('root'), at: [9, 3] };
  const lit = useCup(s, 'Z')!;
  assert.equal(lit.lantern, 2);
  const done = sceneOver(lit);
  assert.equal(done.lantern, 3);
  assert.deepEqual(done.lit, ['R']);
  assert.ok(done.flags.seen);
  assert.equal(sceneOver(done), done);
});

test('the game can say what is in the way', () => {
  const s: State = { ...fresh(), place: 'underroot', at: [16, 14] };
  assert.equal(blockedBy({ ...s, lantern: 1 }, [9, 14]), 'moths');
  assert.equal(blockedBy({ ...s, at: [19, 1] }, [18, 14]), 'dark');
  const m: State = { ...fresh(), place: 'mill', lantern: 1, at: [7, 29] };
  assert.equal(blockedBy(m, [7, 25]), 'moths');
  assert.equal(blockedBy({ ...m, at: [7, 20] }, [7, 28]), 'moths');
});

test('an empty lantern at the door of Underroot sends you for a light, and says where they are', () => {
  const s: State = { ...fresh(), place: 'underroot', at: [19, 1], lit: ['A', 'C', 'F'], flags: { shy: true, bait: true, orrel: true, weir: true } };
  const g = goal(s, ['clearing', 'mill', 'underroot']);
  assert.match(g[0]!, /Fetch a light/);
  assert.match(g[2]!, /bridge .*at the mill/);
  assert.match(goal({ ...s, at: [16, 14], lantern: 1 }, ['underroot'])[0]!, /Moths again/);
});

const hall = (at: XY, copy: XY = across(at)): State => ({ ...fresh(), place: 'underroot', at, copy });
const tiles: XY[] = [];
for (let y = HALL.y0; y <= HALL.y1; y++) for (let x = HALL.x0; x < HALL.pool; x++) tiles.push([x, y]);
const doors: XY[] = [5, 6, 7].map((x) => [x, HALL.y0]);

test('the copycat does the same thing the other way round, and leaves when you do', () => {
  const a = copyStep(hall([6, 21]), [7, 21]);
  assert.deepEqual(a, { s: { ...hall([7, 21]), copy: [12, 21] }, bump: false });
  assert.deepEqual(copyStep(a.s, [7, 22]).s.copy, [12, 22]);
  assert.deepEqual(copyStep(hall([6, 21], [15, 21]), [6, 20]).s.copy, HALL.light);
  assert.deepEqual(copyStep(hall([6, 20], [15, 25]), [6, 21]).s.copy, across([6, 21]));
});

test('the pillar holds the copycat back, and nothing else puts the two of you out of step', () => {
  const b = copyStep(hall([6, 22]), [6, 23]);
  assert.equal(b.bump, true);
  assert.deepEqual(b.s.copy, [13, 22]);
  assert.notDeepEqual(across(HALL.rings.you), HALL.rings.it, 'in step, only one of you can be on a ring');
  const stepped = (from: State, seen = new Set<string>()): boolean => {
    const k = from.at.join();
    if (seen.has(k)) return true;
    seen.add(k);
    return steps(from, from.at).filter((n) => inHall(n.at)).every((n) => {
      const c = copyStep(from, n.at);
      return c.bump || (same(c.s.copy, across(n.at)) && !ringsMet(c.s) && stepped(c.s, seen));
    });
  };
  for (const d of doors) assert.ok(stepped(hall(d)));
});

test('the rings are never met by one tap or two, from any way in', () => {
  for (const d of doors) {
    for (const a of tiles) {
      const one = hallTap(hall(d), a);
      assert.ok(!ringsMet(one), `${d} -> ${a}`);
      for (const b of tiles) assert.ok(!ringsMet(hallTap(one, b)), `${d} -> ${a} -> ${b}`);
    }
    assert.equal(hallTaps(hall(d), d)?.length, 3);
  }
});

test('tapping about at random does not meet the rings', () => {
  let seed = 7;
  const rand = (n: number): number => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
  let met = 0;
  for (let run = 0; run < 400; run++) {
    let s = hall(doors[run % 3]!);
    for (let i = 0; i < 20 && !ringsMet(s); i++) s = hallTap(s, tiles[rand(tiles.length)]!);
    if (ringsMet(s)) met++;
  }
  assert.ok(met <= 12, `${met} of 400 in twenty taps`);
});

test('the trail only ever leads to what can be done now, and following it finishes the walk', () => {
  assert.ok(r.asked > 1000);
  assert.deepEqual(r.misled, []);
});

test('with three lights the trail goes to the top stone before the carving behind it', () => {
  const end = late('root');
  const s: State = { ...end, flags: { ...end.flags, seen: true, end: true, ladder: true }, carvings: [0, 1, 2, 4, 5, 6, 7], place: 'underroot', at: [19, 4] };
  assert.equal(s.lantern, 3);
  assert.deepEqual(next(s), [16, 7]);
  assert.match(goal(s, PLACE_ORDER)[2]!, /First put a light in the top stone\./);
  assert.deepEqual(next({ ...s, lantern: 2, lit: ['H'] }), [9, 6]);
  assert.equal(next({ ...s, carvings: [0, 1, 2, 3, 4, 5, 6, 7] }), null);
});

test('the glimmer closes in on a carving, but never points at it', () => {
  assert.equal(glimmer(0), 10);
  assert.ok(glimmer(40) < glimmer(10));
  assert.equal(glimmer(1000), 3);
});

test('nobody talks for longer than two short lines', () => {
  const s = fresh();
  for (const f of ['', 'orrel', 'weir', 'copy', 'barefoot', 'wheel', 'seen'] as const) {
    if (f) s.flags[f] = true;
    for (const who of ['orrel', 'mirren', 'tansy'] as const) for (const met of [false, true]) {
      const lines = talk(who, s, met);
      assert.ok(lines.length <= 2 && lines.every((l) => l.length <= 32), lines.join(' / '));
    }
  }
  assert.deepEqual(talk('orrel', fresh(), false), []);
});

test('the hint says where the lights you put down are', () => {
  assert.equal(lightsOut({ ...fresh(), place: 'underroot', lit: ['H', 'A'] }), 'You left lights in the brook stone in the clearing and the top stone here.');
  assert.equal(lightsOut({ ...fresh(), lit: ['F'] }), 'You left one in the reed stone at the mill.');
  assert.equal(lightsOut(late('root')), '');
});

test('the hint says nothing about the hall before you stand in it', () => {
  const been = ['clearing', 'mill', 'underroot'];
  const s: State = { ...fresh(), lit: ['A', 'F', 'H'], flags: { shy: true, bait: true, orrel: true, weir: true } };
  const hall = /mirror|ring|pillar/;
  assert.match(goal({ ...s, place: 'underroot', at: [6, 22] }, been).join(' '), hall);
  assert.match(goal({ ...s, place: 'underroot', at: [19, 1] }, been)[0]!, /moths have left the doorway/);
  assert.match(goal({ ...s, place: 'underroot', at: [6, 17] }, been)[0]!, /by the big root/);
  assert.match(goal({ ...s, place: 'mill', at: [7, 29] }, been)[0]!, /Go back down/);
  assert.match(goal({ ...s, place: 'mill', at: [7, 29], lit: ['A', 'C', 'F'] }, been)[0]!, /dark/);
  assert.match(goal({ ...s, place: 'mill', at: [5, 12], lit: ['A', 'C', 'H'] }, been)[0]!, /Moths/);
  assert.match(goal({ ...s, place: 'mill', at: [5, 12], lit: ['A', 'E', 'H'] }, been)[0]!, /on the ford/);
  assert.match(goal({ ...s, place: 'mill', at: [15, 18], lit: ['A', 'F', 'H'] }, been)[0]!, /in the reeds/);
  for (const place of ['clearing', 'mill', 'underroot'] as const) for (const lantern of [0, 1]) {
    const at = PLACES[place].ways[0]!.at;
    assert.doesNotMatch(goal({ ...s, place, at, lantern }, been).join(' '), hall, place);
  }
});

test('a stone gives back what you put in it, but a gift stays given', () => {
  const s: State = { ...fresh(), lantern: 1 };
  assert.deepEqual(useCup(useCup(s, 'A')!, 'A'), s);
  assert.equal(useCup(s, 'W'), null, 'not before you know what it costs');
  assert.equal(useCup(late('wheel'), 'W'), null);
  assert.equal(useCup(late('wheel'), 'R'), null, 'only one of them');
});

test('giving a light away brings the others home', () => {
  const s: State = { ...late('root'), lantern: 1, lit: ['A', 'F', 'H'], flags: { barefoot: true } };
  const t = useCup(s, 'R')!;
  assert.equal(t.lantern, 3);
  assert.deepEqual(t.lit, ['R']);
});

test('moths go to the nearest lit stone, and leave when the wheel turns', () => {
  const s: State = { ...fresh(), place: 'mill' };
  assert.deepEqual(mothsAt(s), MOTHS.mill!.home);
  assert.deepEqual(mothsAt({ ...s, lit: ['F'] }), [16, 24]);
  assert.deepEqual(mothsAt({ ...s, lit: ['E'] }), [11, 21]);
  assert.deepEqual(mothsAt({ ...s, lit: ['E', 'F'] }), [16, 24]);
  assert.equal(mothsAt(late('wheel')), null);
});

test('the moths in the doorway of Underroot follow the same rule', () => {
  const s: State = { ...fresh(), place: 'underroot', lantern: 1 };
  assert.equal(tile(s, 13, 14), 'moths');
  assert.equal(tile({ ...s, lit: ['A', 'F'] }, 13, 14), 'moths', 'stones somewhere else are too far away');
  assert.equal(tile({ ...s, lit: ['I'] }, 13, 14), 'walk');
  assert.equal(mothsAt(late('root')), null);
});

test('the lit ford at the mill can be crossed from both sides, and the yard is cut in two until the wheel turns', () => {
  const s: State = { ...fresh(), place: 'mill', at: [5, 12], lantern: 1, lit: ['C'] };
  assert.ok(closest(walkFrom(s), [16, 13]).off < 1);
  assert.ok(closest(walkFrom(s), [7, 20]).off > 1, 'no way round over the yard');
  const t: State = { ...s, at: [15, 21], lit: ['E', 'F'] };
  assert.ok(closest(walkFrom(t), [7, 29]).off < 1, 'over the lower ford and down the lane');
  const w: State = { ...late('wheel'), place: 'mill', at: [5, 12] };
  for (const at of [[7, 20], [16, 13], [15, 21], [7, 29]] as const) assert.ok(closest(walkFrom(w), at).off < 1, String(at));
});

test('barefoot crosses gaps as wide as the lights you carry, and no wider', () => {
  const s: State = { ...fresh(), at: [12, 19], flags: { barefoot: true } };
  assert.ok(!steps({ ...s, lantern: 2 }, s.at).some((t) => t.over.length));
  assert.ok(steps({ ...s, lantern: 3 }, s.at).some((t) => t.over.length === 3));
  assert.ok(!steps({ ...s, lantern: 3, flags: {} }, s.at).some((t) => t.over.length));
});

test('without a light you do not walk into the dark', () => {
  const s: State = { ...fresh(), place: 'underroot' };
  assert.equal(lamplit(s, 22, 13), false);
  assert.equal(tile(s, 22, 13), 'dark');
  assert.equal(tile({ ...s, lantern: 1 }, 22, 13), 'walk');
});

test('the way out is the same in both directions', () => {
  for (const id of PLACE_ORDER) for (const v of PLACES[id].ways) assert.ok(PLACES[v.to].ways.some((b) => b.to === id));
  assert.equal(ground({ ...fresh(), flags: { orrel: true } }, 22, 15), 'open');
});

// ---------------------------------------------------------------- the valley

const inValley = (at: XY, more: Partial<State> = {}): State => ({ ...late('root'), flags: { ...late('root').flags, seen: true }, place: 'valley', at, ...more });
const use = (s: State, id: string): State => { const t = useCup(s, id); assert.ok(t, id); return t; };

test('every stone in the valley has a tall stone next to it, and its shadow runs over open ground or water', () => {
  for (const c of PLACES.valley.cups) {
    const lane = shadow(c.id);
    assert.ok(lane.length >= 3, c.id);
    const [dx, dy] = [Math.sign(lane[0]![0] - c.at[0]), Math.sign(lane[0]![1] - c.at[1])];
    assert.ok([1, 2].some((n) => PLACES.valley.rows[c.at[1] + dy * n]![c.at[0] + dx * n] === 'i'), c.id);
    for (const [x, y] of lane) assert.match(PLACES.valley.rows[y]![x]!, /[.~]/, `${c.id} ${x},${y}`);
  }
  // Nowhere else does a stone throw one.
  for (const id of ['A', 'C', 'F', 'H', 'Z']) assert.deepEqual(shadow(id), []);
});

test('a Bale walks to the end of the shadow and stays when the light is taken back', () => {
  const s = inValley([6, 34]);
  assert.equal(blockedBy(s, [12, 28]), 'bale');
  const lit = use(s, 'K');
  assert.deepEqual([lit.lantern, lit.bales[0]], [2, [19, 33]]);
  const back = use(lit, 'K');
  assert.deepEqual([back.lantern, back.bales[0]], [3, [19, 33]]);
  assert.deepEqual(s.bales[0], [12, 33], 'the state before it is left alone');
  assert.ok(pathTo(walkFrom(back), [12, 28]).length > 0);
});

test('a wet Bale is a step and a dry one is in the way', () => {
  const s = inValley([12, 28]);
  assert.equal(tile(s, 12, 33), 'bale');
  assert.equal(tile(s, 12, 25), 'walk');
  assert.equal(tile(s, 12, 24), 'gap');
});

test('no water in the valley can be crossed with fewer than all three lights, and none of the ponds without moving a Bale', () => {
  const past = (s: State, y: number): boolean => [...walkFrom(s).cost.keys()].some((k) => Math.floor(k / 64) <= y);
  assert.ok(!past(inValley([12, 34], { bales: [[19, 33], [12, 25], [10, 13]], lantern: 2 }), 28));
  assert.ok(!past(inValley([12, 28]), 18));
  assert.ok(!past(inValley([12, 17]), 4));
  // One push is never enough either.
  for (const id of ['S', 'P', 'Q']) assert.ok(!past(use(use(inValley([12, 28]), id), id), 17), id);
  for (const id of ['V', 'D', 'J', 'N', 'G', 'B']) assert.ok(!past(use(use(inValley([12, 17]), id), id), 4), id);
});

test('all lights come along into the valley and out of it, but not the one you gave', () => {
  const way = PLACES.clearing.ways.find((v) => v.to === 'valley')!;
  const s: State = { ...late('root'), lantern: 1, lit: ['R', 'A', 'H'], at: [6, 2] };
  const there = through(s, way);
  assert.deepEqual([there.place, there.lantern, there.lit], ['valley', 3, ['R']]);
  const home = through({ ...there, lantern: 2, lit: ['R', 'K'] }, PLACES.valley.ways[0]!);
  assert.deepEqual([home.place, home.lantern, home.lit], ['clearing', 3, ['R']]);
  const mill = through(s, PLACES.clearing.ways.find((v) => v.to === 'mill')!);
  assert.deepEqual([mill.lantern, mill.lit], [1, s.lit], 'elsewhere they stay where they are');
});

test('the way over the edge is there once you have looked out', () => {
  assert.notEqual(tile({ ...late('root'), at: [6, 2] }, 6, 1), 'walk');
  assert.equal(tile({ ...late('root'), flags: { ...late('root').flags, seen: true }, at: [6, 2] }, 6, 1), 'walk');
});

test('the top of the valley can be reached with either choice', () => {
  assert.ok(r.valley > 1000);
  assert.ok(r.first.end! > r.first.seen!);
});

test('what you gave a light to is a step in the big pond, the same one for both, and it spares you the last walk back', () => {
  const bales: XY[] = [[19, 33], [16, 22], [10, 7]];
  const at = (gift: 'wheel' | 'root' | null, lantern: number): State => {
    const { root: _r, wheel: _w, ...rest } = late('root').flags;
    return inValley([18, 8], { bales, lantern, lit: lantern === 2 ? ['B'] : [], flags: { ...rest, seen: true, ...(gift ? { [gift]: true } : {}) } });
  };
  const top: XY = [10, 4];
  for (const gift of ['wheel', 'root'] as const) {
    assert.equal(ground(at(gift, 3), 10, 9), gift === 'wheel' ? 'stone' : 'root');
    for (const lantern of [2, 3]) {
      const way = pathTo(walkFrom(at(gift, lantern)), top);
      assert.ok(way.some((q) => same(q.at, [10, 9])), `${gift}, ${lantern} lights: over the step`);
    }
  }
  assert.deepEqual(pathTo(walkFrom(at('wheel', 3)), top), pathTo(walkFrom(at('root', 3)), top));
  // Without either, the last light has to come along.
  assert.equal(pathTo(walkFrom(at(null, 2)), top).length, 0);
  assert.ok(pathTo(walkFrom(at(null, 3)), top).length > 0);
});

test('each crossing in the valley has three hints, and none of them names more than one stone', () => {
  for (const [at, bales] of [[[12, 36], undefined], [[12, 28], [[19, 33], [12, 25], [10, 13]]], [[12, 17], [[19, 33], [16, 22], [10, 13]]]] as [XY, XY[] | undefined][]) {
    const s = inValley(at, bales ? { bales } : {});
    const said = goal(s, PLACE_ORDER);
    assert.equal(said.length, 3);
    for (const line of said) assert.ok((line.match(/ stone/g) ?? []).length <= 2, line);
    assert.ok(next(s));
  }
});

test('every hint in the valley fits the bank you stand on, what is done and where the lights are', () => {
  const first = inValley([12, 36]);
  const seen = new Map([[nameOf(first, flood(first)), first]]);
  for (const s of seen.values()) for (const m of moves(s)) {
    const id = nameOf(m.to, flood(m.to));
    if (m.to.place === 'valley' && m.kind !== 'carving' && m.id !== 'other' && !seen.has(id)) seen.set(id, m.to);
  }
  assert.ok(seen.size > 400);
  const about = [/gap/, /Bale.*pond|Bale lies at the left|Bale\u2019s back/, /way up/, /top/];
  for (const s of seen.values()) {
    const part = s.at[1] > 31 ? 0 : s.at[1] > 17 ? 1 : s.at[1] > 4 ? 2 : 3;
    const said = goal(s, PLACE_ORDER);
    const all = said.join(' ');
    const where = `${s.at} [${s.lit}] ${s.bales.join(' ')}: ${all}`;
    assert.ok(said.length >= 2 && said.length <= 3, where);
    assert.match(said[0]!, about[part]!, where);
    // Never told to fetch a light that isn't out, to look for one shadow more when the way is open, or that you can hop when you can't.
    const out = s.lit.filter((id) => id !== 'R');
    if (/come out|take one out|empty/.test(all)) assert.ok(out.length > 0, where);
    if (/hop that far now|you can hop to|hop on from/.test(all)) assert.ok(flood(s).has(key(VALLEY_STEPS[part]!)), where);
    if (part < 3 && /[Ww]hich shadow|One more shadow|can hold a light/.test(said[2] ?? '')) assert.ok(s.lantern > 0 && !flood(s).has(key(VALLEY_STEPS[part]!)), where);
  }
});

test('a light in any stone does not send the hint back to a crossing that is behind you', () => {
  const bales: XY[] = [[19, 33], [16, 22], [10, 13]];
  for (const [at, ids] of [[[12, 28], ['S', 'P', 'Q']], [[12, 17], ['V', 'D', 'J', 'N', 'G', 'B']]] as [XY, string[]][]) for (const id of ids) {
    const said = goal(inValley(at, { bales, lantern: 2, lit: ['R', id] }), PLACE_ORDER).join(' ');
    assert.doesNotMatch(said, /gap|brook/, id);
  }
});

test('no star can ever get out of reach, whatever you have done', () => assert.deepEqual(r.dimmed, []));

test('a star only stays for somebody without a light, and once', () => {
  for (const { place, at } of STARS) {
    const s: State = { ...fresh(), place, at };
    assert.equal(starHere(s), place);
    assert.equal(starHere({ ...s, lantern: 1 }), null);
    assert.equal(starHere({ ...s, stars: [place] }), null);
    assert.equal(starHere({ ...s, at: [at[0], at[1] - 1] }), null);
    assert.match(PLACES[place].rows[at[1]]![at[0]]!, /\./, 'a puddle lies on ground you can walk on');
  }
  for (const [x, y] of POND) assert.equal(PLACES.clearing.rows[y]![x], '~');
  assert.equal(POND.length, STARS.length);
});

test('the valley star asks for your last light: nobody walks there without one', () => {
  const star = STARS.find((t) => t.place === 'valley')!.at;
  for (const lit of [['V', 'D', 'G'], ['D', 'J', 'B']]) assert.ok(!flood(inValley([12, 17], { lantern: 0, lit: ['R', ...lit] })).has(key(star)));
  assert.ok(flood(inValley([8, 12], { lantern: 1, lit: ['R', 'V', 'D'] })).has(key(star)));
});
