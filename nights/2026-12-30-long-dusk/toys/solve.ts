// node toys/solve.ts: both rooms can be finished, and neither can be spoiled.
import * as C from './cast.ts';
import * as S from './sweep.ts';
type XY = C.XY;
function search<T>(start: T, next: (s: T) => [string, T][], done: (s: T) => boolean, id: (s: T) => string) {
  const from = new Map<string, [string, string] | null>([[id(start), null]]); const all: T[] = [start]; const back = new Map<string, string[]>();
  let won = ''; const wins: string[] = [];
  for (const s of all) { const k = id(s); if (done(s)) { won ||= k; wins.push(k); continue; }
    for (const [name, n] of next(s)) { const q = id(n); (back.get(q) ?? back.set(q, []).get(q)!).push(k); if (!from.has(q)) { from.set(q, [k, name]); all.push(n); } } }
  const ok = new Set(wins); const todo = [...wins]; for (const k of todo) for (const p of back.get(k) ?? []) if (!ok.has(p)) { ok.add(p); todo.push(p); }
  const path: string[] = []; for (let k = won; k && from.get(k); k = from.get(k)![0]) path.unshift(from.get(k)![1]);
  return { states: all.length, dead: all.filter((s) => !ok.has(id(s))).length, path, all };
}
const N = ['north', 'east', 'south', 'west'];
export function cast(one = false) {
  return search<C.Cast>(C.castStart(), (s) => {
    const out: [string, C.Cast][] = [];
    C.DIRS.forEach((d, i) => {
      const p: XY = [s.at[0] + d[0], s.at[1] + d[1]];
      if (C.canStand(s, ...p)) { const got = !one && !s.picked && C.tile(...p) === 'L'; out.push([`${p}`, { ...s, at: p, picked: s.picked || got, have: s.have + (got ? 1 : 0) }]); }
      if (s.have) { const f = C.flight(s, d); if (f.stays) out.push([`THROW ${N[i]}`, { ...s, have: s.have - 1, lit: [...s.lit, { at: f.to, from: s.at }] }]); }
    });
    for (const l of s.lit) if (C.canCall(s, l)) out.push([`CALL ${l.at}`, { ...s, have: s.have + 1, lit: s.lit.filter((o) => o !== l) }]);
    return out;
  }, (s) => C.tile(...s.at) === 'X', (s) => `${s.at}|${s.have}|${s.picked}|${s.lit.map((l) => `${l.at}<${l.from}`).sort()}`);
}
interface W { p: XY; b: XY[]; on: number }
/** A patient player: every Bale has got where it is going before the next step. */
export function sweep() {
  const settle = (w: W): W => {
    const sh = S.shadeFrom(w.p); if (!sh || !sh.tiles.length) return { ...w, on: -1 };
    const tip = sh.tiles.at(-1)!;
    let on = w.on; if (on < 0) on = w.b.findIndex((b) => sh.tiles.some((t) => C.same(t, b)));
    if (on < 0) return { ...w, on };
    const to = S.way(w.b[on]!, tip, (x, y) => C.same(w.p, [x, y]) || w.b.some((b, i) => i !== on && C.same(b, [x, y]))).at(-1) ?? w.b[on]!;
    return { p: w.p, b: w.b.map((b, i) => (i === on ? to : b)), on: S.water(...to) ? -1 : on };
  };
  const home = S.all('b');
  return search<W>({ p: S.all('@')[0]!, b: home, on: -1 }, (w) => {
    const out: [string, W][] = [];
    for (const d of C.DIRS) { const p: XY = [w.p[0] + d[0], w.p[1] + d[1]]; const there = w.b.some((b) => C.same(b, p)); if (S.land(...p) ? !there : S.water(...p) && there) out.push([`${p}`, settle({ ...w, p })]); }
    // Left alone in the open it goes home after a while.
    if (!S.shadeFrom(w.p)) w.b.forEach((b, i) => { if (!C.same(b, home[i]!) && S.side(w.p[1]) === S.side(home[i]![1]) && !w.b.some((o) => C.same(o, home[i]!)) && !C.same(w.p, home[i]!)) out.push(['WAIT', { ...w, b: w.b.map((o, j) => (j === i ? home[i]! : o)) }]); });
    return out;
  }, (w) => S.at(...w.p) === 'X', (w) => `${w.p}|${w.b.join('/')}|${w.on}`);
}
if (process.argv[1]?.endsWith('solve.ts')) {
  for (const [name, r] of [['one light only', cast(true)], ['throw', cast()], ['sweep', sweep()]] as const) console.log(name, r.states, 'states', r.dead, 'dead', r.path.length, 'steps\n ', r.path.join(' '));
}
