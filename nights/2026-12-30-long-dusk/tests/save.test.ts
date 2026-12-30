import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { forget, load, newSave, store } from '../src/save.ts';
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
    assert.ok(g.now.length > 5 && g.now.length < 62, g.now);
    assert.ok(g.hint.length > 10);
    s.state.flags[f] = true;
  }
});
