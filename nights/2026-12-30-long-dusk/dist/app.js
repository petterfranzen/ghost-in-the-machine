"use strict";
(() => {
  // src/places.ts
  var LAMP_REACH = 6.5;
  var MOTH_SIGHT = 12;
  var clearing = {
    id: "clearing",
    name: "Stillmoss Clearing",
    dark: false,
    rows: [
      "########################",
      "###^^^6^^^^^^^^^^^^^^###",
      "###^.....Z..........^###",
      "###^................^###",
      "###^^^==^^^^^^^^^^l^^###",
      "###......^^^^^^^^^l^^###",
      "###~~~~~~~~~^^.......###",
      "###~~~~w~~~~^o.......###",
      "###~~~~~~~~~~^.......###",
      "###~q~~~~~~~~^.......###",
      "###~q~~~~~~~~o.......###",
      "###..................###",
      "###...........o......###",
      "##~~~~~...XXX........###",
      "##....~...XOX........###",
      "#1....~..............gg2",
      "##....~..............###",
      "##~~~~~..........o...###",
      "###..................###",
      "####.....oo..........###",
      "~~~~~~~~~~~~aa~~~~~~~~~~",
      "~~~~~~~~~~~~aa~~~~~~~~~~",
      "~~~~~~~~~~~~aa~~~~~~~~~~",
      "###..................###",
      "###............A.....###",
      "###..................###",
      "###~~~~~~~...........###",
      "###~~~~~~~...........###",
      "###~~..~~~....o......###",
      "###~~~~~~~...........###",
      "###~~~~~~~..........####",
      "####................####",
      "#######....:....########",
      "##########::############"
    ],
    shifts: {
      a: { cup: "A", off: "water", on: "moss" },
      g: { flag: "orrel", off: "gate", on: "open" },
      l: { flag: "ladder", off: "cliff", on: "ladder" },
      w: { flag: "wheel", off: "water", on: "stone" },
      q: { flag: "root", off: "water", on: "root" }
    },
    cups: [
      { id: "A", at: [15, 24], name: "brook stone" },
      { id: "O", at: [11, 14], name: "Orrel" },
      { id: "Z", at: [9, 2], name: "ledge stone" }
    ],
    ways: [
      { at: [1, 15], to: "underroot", land: [1, 14], name: "The hollow tree" },
      { at: [23, 15], to: "mill", land: [1, 11], name: "The mill path" },
      { at: [6, 1], to: "valley", land: [12, 37], name: "Over the edge" }
    ],
    people: [{ id: "orrel", at: [11, 14] }],
    carvings: [{ id: 0, at: [5, 28] }, { id: 5, at: [14, 2] }],
    glows: []
  };
  var mill = {
    id: "mill",
    name: "Trundle Mill",
    dark: false,
    rows: [
      "##########~~~~############",
      "#########~~~~~~~##########",
      "######~~~~~~~~~~~#########",
      "#####~~~~~....~~......####",
      "#####~~~~~....dd......####",
      "#####~~~~~....~~......####",
      "###HHHHHH~~~~~~~......####",
      "###HHHHHH~~~~~~.......####",
      "###HHHHHHW~~~~~.......####",
      "###.......~~~.........####",
      "###.......~~~.........####",
      "0:........=C=.........####",
      "###.......~~~.........####",
      "###.......~~~.......o.####",
      "###..o....~~~.........####",
      "###.......~~~.........####",
      "###.......ccc.........####",
      "###.......ccc.........####",
      "###.......~~~.........####",
      "###.......~~~...oo....####",
      "###.......~~~.........####",
      "####......~~~~........####",
      "#####......~~~~.......####",
      "#####.......~~~.......####",
      "#####..E....~~~..F....####",
      "#####.......~~~.......####",
      "####ooo.oooo~~~~~~~~~~####",
      "####ooo.oooo~~~~~~~~~~####",
      "######o.o###~~~~....~~####",
      "#######.####~~~~~~~~~~####",
      "#######3##################"
    ],
    shifts: {
      c: { cup: "C", off: "water", on: "bed" },
      d: { cup: "C", off: "bed", on: "water" }
    },
    cups: [
      { id: "C", at: [11, 11], name: "river stone" },
      { id: "E", at: [7, 24], name: "path stone" },
      { id: "F", at: [17, 24], name: "far bank stone" },
      { id: "W", at: [9, 8], gift: "wheel", name: "mill wheel" }
    ],
    ways: [
      { at: [0, 11], to: "clearing", land: [22, 15], name: "The clearing" },
      { at: [7, 30], to: "underroot", land: [19, 1], name: "Down to Underroot" }
    ],
    people: [{ id: "mirren", at: [6, 10] }],
    carvings: [{ id: 1, at: [21, 4] }, { id: 2, at: [18, 28] }],
    glows: []
  };
  var underroot = {
    id: "underroot",
    name: "Underroot",
    dark: true,
    rows: [
      "###################4######",
      "###################.######",
      "################.......###",
      "################.m.....###",
      "###############........###",
      "###########____........###",
      "#########..hhhh........###",
      "###########____.H......###",
      "###############........###",
      "################......####",
      "#################...######",
      "###############......#####",
      "####........##.........###",
      "###.......m..#.........###",
      "5._..........n....I....###",
      "###..........#.........###",
      "####......####.........###",
      "####......__...........###",
      "#####...####....________##",
      "#####...####....___..___##",
      "#####...##########______##",
      "####.....~~.....##########",
      "####.....~~.....##########",
      "####.....~~..o..##########",
      "####.....~~.....##########",
      "####.....~~.....##########",
      "####.....~~.....##########",
      "##########################"
    ],
    shifts: {
      h: { cup: "H", off: "hollow", on: "moss" }
    },
    cups: [
      { id: "H", at: [16, 7], name: "top stone" },
      { id: "I", at: [18, 14], name: "passage stone" },
      { id: "R", at: [5, 13], gift: "root", name: "Tansy\u2019s root" }
    ],
    ways: [
      { at: [19, 0], to: "mill", land: [7, 29], name: "Up to the mill" },
      { at: [0, 14], to: "clearing", land: [2, 15], name: "Up the hollow tree" }
    ],
    people: [{ id: "tansy", at: [7, 14] }],
    carvings: [{ id: 3, at: [9, 6] }, { id: 4, at: [20, 19] }],
    glows: [
      { at: [18, 3], r: 6 },
      { at: [10, 13], r: 5 },
      { at: [5, 14], r: 6 },
      { at: [6, 18], r: 5 },
      { at: [6, 23], r: 8 },
      { at: [13, 23], r: 8 }
    ]
  };
  var valley = {
    id: "valley",
    name: "The Long Valley",
    dark: false,
    rows: [
      "^^^^^^^^^^^^^^^^^^^^^^^^^^",
      "######^^........^^########",
      "######............########",
      "######............########",
      "#####^^^^^.^^^^^^^^^^#####",
      "#####^^~~~~~~~~~^^^^^#####",
      "#####^^^~~~~~~~~o~...#####",
      "#####^^^~o~~.~~~~iB..#####",
      "#####^^^~~~~~~~~~....#####",
      "#####^^^qqw~~~~~~....#####",
      "#####^^^~~~~~o~~~....#####",
      "#####^^^~N.i~~~~~iG..#####",
      "#####...~...~~~~~....#####",
      "#####.Vi~~~~~~o~~....#####",
      "#####...~~~~~~~~~....#####",
      "#####........i..i....#####",
      "#####........D..J....#####",
      "#####^^^^^^^.........#####",
      "#####^^^.^^^^^^^.^^^^#####",
      "#####^^^~~~~~~~~~^^^^#####",
      "#####^^^~~~~~~~~~^^^^#####",
      "#####...~~~~o~~~~....#####",
      "#####.Pi~~~~~~~~~iQ..#####",
      "#####...~~~~~~~~~....#####",
      "#####...~~~~~~~~~....#####",
      "#####...~~~~~~~~~....#####",
      "#####.......i........#####",
      "#####.......S........#####",
      "######..............######",
      "######~~~~~~~~~~~~~~######",
      "######~~~~~~~~~~~~~~######",
      "######~~~~~~~~~~~~~~######",
      "#####^^^^^^^.^^^^^^^^#####",
      "#####.Ki............######",
      "#####..............#######",
      "#####..............#######",
      "######............########",
      "#########......###########",
      "############7#############"
    ],
    shifts: {
      // What you gave a light to has reached this far. The wheel has drawn the water
      // down to a flat stone, and the root comes out of the cliff to the same place.
      w: { by: { wheel: "stone", root: "root" }, off: "water", on: "water" },
      q: { flag: "root", off: "water", on: "root" }
    },
    cups: [
      { id: "K", at: [6, 33], name: "gate stone" },
      { id: "S", at: [12, 27], name: "pond stone" },
      { id: "P", at: [6, 22], name: "left pond stone" },
      { id: "Q", at: [18, 22], name: "right pond stone" },
      { id: "V", at: [6, 13], name: "left bank stone" },
      { id: "D", at: [13, 16], name: "near bank stone" },
      { id: "J", at: [16, 16], name: "corner stone" },
      { id: "N", at: [9, 11], name: "middle stone" },
      { id: "G", at: [18, 11], name: "right bank stone" },
      { id: "B", at: [18, 7], name: "far bank stone" }
    ],
    ways: [{ at: [12, 38], to: "clearing", land: [6, 2], name: "Back to the ledge" }],
    people: [{ id: "other", at: [12, 2] }],
    carvings: [{ id: 6, at: [8, 18] }, { id: 7, at: [12, 7] }],
    glows: []
  };
  var PLACES = { clearing, mill, underroot, valley };
  var PLACE_ORDER = ["clearing", "mill", "underroot", "valley"];
  var STARS = [
    { place: "underroot", at: [12, 14] },
    // right behind the snail, who asks the same of you
    { place: "mill", at: [7, 28] },
    // below the moths
    { place: "valley", at: [10, 12] }
    // where you only get with a light to leave behind
  ];
  var POND = [[8, 27], [7, 29], [9, 29]];
  var START = { place: "clearing", at: [11, 32] };
  var SNAIL = [13, 14];
  var MOTH_HOME = [7, 27];
  var MOTH_PERCH = { E: [7, 26], F: [18, 23] };
  var HALL = {
    x0: 4,
    x1: 15,
    y0: 21,
    y1: 26,
    pool: 9,
    far: 11,
    mirror: 19,
    enter: [6, 21],
    light: [13, 21],
    rings: { you: [6, 25], it: [11, 25] }
  };
  var BALES = [[12, 33], [12, 25], [10, 13]];
  var NEAR_STONE = 2;
  var VALLEY_STEPS = [[12, 28], [16, 17], [10, 3]];
  var VALLEY_BANKS = [31, 17, 4];

  // src/pixels.ts
  var rgb = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return [n >> 16, n >> 8 & 255, n & 255];
  };
  function sheet(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g2 = c.getContext("2d");
    g2.imageSmoothingEnabled = false;
    return { c, g: g2 };
  }
  function hash(x, y, k = 0) {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(k + 1, 1274126177);
    h = Math.imul(h ^ h >>> 13, 1274126177);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function noise(x, y, size, k) {
    const u = x / size;
    const v = y / size;
    const i = Math.floor(u);
    const j = Math.floor(v);
    const s2 = (t) => t * t * (3 - 2 * t);
    const a = s2(u - i);
    const b = s2(v - j);
    const top = hash(i, j, k) * (1 - a) + hash(i + 1, j, k) * a;
    const low = hash(i, j + 1, k) * (1 - a) + hash(i + 1, j + 1, k) * a;
    return top * (1 - b) + low * b;
  }
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  var dither = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
  function lump(g2, cx, cy, rx, ry, ramp, seed = 0, rough = 0.12) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const u = (x + 0.5 - cx) / rx;
        const v = (y + 0.5 - cy) / ry;
        const d = u * u + v * v + (noise(x, y, 4, seed) - 0.5) * rough * 2;
        if (d > 1) continue;
        const lit = 0.5 - u * 0.32 - v * 0.5 + (noise(x, y, 3, seed + 9) - 0.5) * 0.35 + (dither(x, y) - 0.5) * 0.12;
        g2.fillStyle = ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor(lit * ramp.length)))];
        g2.fillRect(x, y, 1, 1);
      }
    }
  }
  function sprite(rows, colours) {
    const { c, g: g2 } = sheet(Math.max(...rows.map((r) => r.length)), rows.length);
    rows.forEach((r, y) => [...r].forEach((ch, x) => {
      if (!colours[ch]) return;
      g2.fillStyle = colours[ch];
      g2.fillRect(x, y, 1, 1);
    }));
    return c;
  }
  var glows = /* @__PURE__ */ new Map();
  function glow(r, colour, strength, bands = 7) {
    const id = `${r},${colour},${strength},${bands}`;
    let c = glows.get(id);
    if (c) return c;
    const made = sheet(r * 2, r * 2);
    c = made.c;
    const img = made.g.createImageData(r * 2, r * 2);
    for (let y = 0; y < r * 2; y++) {
      for (let x = 0; x < r * 2; x++) {
        const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r;
        if (d >= 1) continue;
        const a = (1 - d) ** 1.6 * bands;
        const step2 = Math.min(bands, Math.floor(a + dither(x, y) * 0.8)) / bands;
        img.data.set([colour[0], colour[1], colour[2], step2 * strength * 255], (y * r * 2 + x) * 4);
      }
    }
    made.g.putImageData(img, 0, 0);
    glows.set(id, c);
    return c;
  }
  function line(g2, x0, y0, x1, y1, w = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) g2.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w);
  }

  // src/rules.ts
  var fresh = () => ({
    place: START.place,
    at: START.at,
    lantern: 0,
    lit: [],
    flags: {},
    copy: HALL.light,
    bales: BALES,
    carvings: [],
    stars: []
  });
  var same = (a, b) => a[0] === b[0] && a[1] === b[1];
  var far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  var isLit = (s2, cup2) => s2.lit.includes(cup2);
  var cupsHere = (s2) => PLACES[s2.place].cups;
  var findCup = (id) => {
    for (const p of Object.values(PLACES)) for (const c of p.cups) if (c.id === id) return c;
    throw new Error(`no stone ${id}`);
  };
  function ground(s2, x, y) {
    const p = PLACES[s2.place];
    const ch = p.rows[y]?.[x] ?? "#";
    if (ch === "6" && !s2.flags.seen) return "^";
    const shift = p.shifts[ch];
    if (!shift) return ch;
    for (const f in shift.by) if (s2.flags[f]) return shift.by[f];
    let on2 = shift.cup ? isLit(s2, shift.cup) : !!s2.flags[shift.flag];
    if (s2.place === "mill" && s2.flags.wheel) on2 = ch === "c";
    return on2 ? shift.on : shift.off;
  }
  var GAPS = /* @__PURE__ */ new Set(["~", "_", "water", "hollow"]);
  var FLOOR = /* @__PURE__ */ new Set([".", ":", "=", "n", "moss", "bed", "stone", "root", "ladder", "open"]);
  function mothsAt(s2) {
    if (s2.flags.wheel) return null;
    let best = MOTH_HOME;
    let near = Infinity;
    for (const c of PLACES.mill.cups) {
      const d = far(c.at, MOTH_HOME);
      if (isLit(s2, c.id) && d <= MOTH_SIGHT && d < near && MOTH_PERCH[c.id]) {
        near = d;
        best = MOTH_PERCH[c.id];
      }
    }
    return best;
  }
  function lamplit(s2, x, y) {
    const p = PLACES[s2.place];
    if (!p.dark || s2.flags.root) return true;
    if (p.glows.some((g2) => far(g2.at, [x, y]) <= g2.r)) return true;
    return p.cups.some((c) => isLit(s2, c.id) && far(c.at, [x, y]) <= LAMP_REACH);
  }
  function tile(s2, x, y) {
    const g2 = ground(s2, x, y);
    if (s2.place === "valley" && s2.bales.some((b) => b[0] === x && b[1] === y)) return GAPS.has(g2) ? "walk" : "bale";
    if (GAPS.has(g2)) return "gap";
    const p = PLACES[s2.place];
    const at = [x, y];
    if (!FLOOR.has(g2) && !/\d/.test(g2)) return "solid";
    if (p.cups.some((c) => same(c.at, at)) || p.people.some((n) => same(n.at, at))) return "solid";
    if (s2.place === "mill") {
      const m = mothsAt(s2);
      if (m && same(m, at)) return "moths";
    }
    if (s2.place === "underroot" && s2.lantern > 0 && same(SNAIL, at)) return "snail";
    if (s2.lantern === 0 && !lamplit(s2, x, y)) return "dark";
    return "walk";
  }
  function steps(s2, from, stride = s2.flags.barefoot ? s2.lantern : 0, through2, square = false, read2 = (x, y) => tile(s2, x, y)) {
    const out2 = [];
    const [x, y] = from;
    const ok = (dx, dy) => {
      const k = read2(x + dx, y + dy);
      return k === "walk" || k === through2;
    };
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      if (ok(dx, dy)) {
        out2.push({ at: [x + dx, y + dy], over: [] });
        continue;
      }
      const over2 = [];
      let k = 1;
      while (k <= stride && read2(x + dx * k, y + dy * k) === "gap") {
        over2.push([x + dx * k, y + dy * k]);
        k++;
      }
      if (over2.length && ok(dx * k, dy * k)) out2.push({ at: [x + dx * k, y + dy * k], over: over2 });
    }
    if (square) return out2;
    for (const [dx, dy] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) {
      if (ok(dx, dy) && ok(dx, 0) && ok(0, dy)) out2.push({ at: [x + dx, y + dy], over: [] });
    }
    return out2;
  }
  var key = (at) => at[1] * 64 + at[0];
  function walkFrom(s2, stride, through2) {
    const cost = /* @__PURE__ */ new Map([[key(s2.at), 0]]);
    const from = /* @__PURE__ */ new Map();
    const open = [{ at: s2.at, c: 0 }];
    while (open.length) {
      let b = 0;
      for (let i = 1; i < open.length; i++) if (open[i].c < open[b].c) b = i;
      const { at, c } = open.splice(b, 1)[0];
      if (c > cost.get(key(at))) continue;
      for (const st of steps(s2, at, stride, through2)) {
        const straight = st.at[0] === at[0] || st.at[1] === at[1];
        const nc = c + (st.over.length ? st.over.length * 1.2 + 4 : straight ? 1 : 1.42);
        if (nc < (cost.get(key(st.at)) ?? Infinity)) {
          cost.set(key(st.at), nc);
          from.set(key(st.at), { prev: key(at), step: st });
          open.push({ at: st.at, c: nc });
        }
      }
    }
    return { cost, from };
  }
  function pathTo(w, goal2) {
    const out2 = [];
    let k = key(goal2);
    for (; ; ) {
      const f = w.from.get(k);
      if (!f) return out2.reverse();
      out2.push(f.step);
      k = f.prev;
    }
  }
  function closest(w, goal2) {
    let best = [0, 0];
    let off = Infinity;
    let cheap = Infinity;
    for (const [k, c] of w.cost) {
      const at = [k % 64, Math.floor(k / 64)];
      const d = far(at, goal2);
      if (d < off - 1e-6 || d < off + 1e-6 && c < cheap) {
        best = at;
        off = d;
        cheap = c;
      }
    }
    return { at: best, off };
  }
  function widthAt(s2, at) {
    let best = null;
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      let n = 1;
      let land = true;
      for (const d of [1, -1]) {
        let k = 1;
        while (tile(s2, at[0] + dx * d * k, at[1] + dy * d * k) === "gap") {
          k++;
          n++;
        }
        if (tile(s2, at[0] + dx * d * k, at[1] + dy * d * k) !== "walk") land = false;
      }
      if (land && (best === null || n < best)) best = n;
    }
    return best;
  }
  function strideFor(s2, goal2) {
    for (let n = 1; n <= 6; n++) if (closest(walkFrom(s2, n), goal2).off <= 1.01) return n;
    return null;
  }
  function blockedBy(s2, goal2) {
    for (const k of ["dark", "snail", "moths", "bale"]) if (closest(walkFrom(s2, void 0, k), goal2).off <= 1.01) return k;
    return null;
  }
  var beside = (a, b) => far(a, b) <= 1.01;
  function useCup(s2, id) {
    const c = findCup(id);
    if (isLit(s2, id)) {
      if (c.gift || id === "Z") return null;
      return { ...s2, lantern: s2.lantern + 1, lit: s2.lit.filter((k) => k !== id) };
    }
    if (s2.lantern === 0) return null;
    if (id === "O") return s2.flags.orrel ? null : { ...s2, flags: { ...s2.flags, orrel: true } };
    if (c.gift) {
      if (!canGive(s2)) return null;
      return { ...s2, lantern: s2.lantern - 1 + s2.lit.length, lit: [id], flags: { ...s2.flags, [c.gift]: true } };
    }
    const flags = id === "Z" ? { ...s2.flags, seen: true } : s2.flags;
    const to = { ...s2, lantern: s2.lantern - 1, lit: [...s2.lit, id], flags };
    return s2.place === "valley" ? { ...to, bales: follow(to, id) } : to;
  }
  var starHere = (s2) => s2.lantern === 0 && !s2.stars.includes(s2.place) && STARS.some((t) => t.place === s2.place && same(t.at, s2.at)) ? s2.place : null;
  function shadow(id) {
    const cup2 = PLACES.valley.cups.find((c) => c.id === id);
    if (!cup2) return [];
    const [x, y] = cup2.at;
    const open = (a, b) => ".~".includes(PLACES.valley.rows[b]?.[a] ?? "#");
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let k = 1;
      while (k < NEAR_STONE && open(x + dx * k, y + dy * k)) k++;
      if (PLACES.valley.rows[y + dy * k]?.[x + dx * k] !== "i") continue;
      const out2 = [];
      while (open(x + dx * (k + 1), y + dy * (k + 1))) {
        k++;
        out2.push([x + dx * k, y + dy * k]);
      }
      return out2;
    }
    return [];
  }
  function follow(s2, id) {
    const lane = shadow(id);
    const end = lane[lane.length - 1];
    return end ? s2.bales.map((b) => lane.some((t) => same(t, b)) ? end : b) : s2.bales;
  }
  function through(s2, way) {
    const to = { ...s2, place: way.to, at: way.land };
    if (s2.place !== "valley" && way.to !== "valley") return to;
    const stay = s2.lit.filter((id) => findCup(id).gift);
    return { ...to, lantern: s2.lantern + s2.lit.length - stay.length, lit: stay };
  }
  var sceneOver = (s2) => isLit(s2, "Z") ? { ...s2, lantern: s2.lantern + 1, lit: s2.lit.filter((k) => k !== "Z") } : s2;
  var canGive = (s2) => !!s2.flags.barefoot && !s2.flags.wheel && !s2.flags.root;
  var WEIR = [11, 4];
  var BAITED = [16, 24];
  var catchLight = (s2, id) => ({ ...s2, lantern: s2.lantern + 1, flags: { ...s2.flags, [id]: true } });
  var inHall = (at) => at[1] >= HALL.y0 && at[1] <= HALL.y1 && at[0] >= HALL.x0 && at[0] < HALL.pool;
  var across = (at) => [HALL.mirror - at[0], at[1]];
  function copyStep(s2, to) {
    if (!inHall(to)) return { s: { ...s2, at: to, copy: HALL.light }, bump: false };
    if (!inHall(s2.at)) return { s: { ...s2, at: to, copy: across(to) }, bump: false };
    let [x, y] = s2.copy;
    let bump = false;
    const free = (a, b) => a >= HALL.far && a <= HALL.x1 && b >= HALL.y0 && b <= HALL.y1 && ground(s2, a, b) !== "o";
    const dx = Math.sign(to[0] - s2.at[0]);
    const dy = Math.sign(to[1] - s2.at[1]);
    if (dx) {
      if (free(x - dx, y)) x -= dx;
      else bump = true;
    }
    if (dy) {
      if (free(x, y + dy)) y += dy;
      else bump = true;
    }
    return { s: { ...s2, at: to, copy: [x, y] }, bump };
  }
  var ringsMet = (s2) => same(s2.at, HALL.rings.you) && same(s2.copy, HALL.rings.it);

  // src/valley-art.ts
  var HAIR = ["#2b2542", "#40375c", "#5b4f78", "#7d7096", "#a598b3", "#cdc0cc"];
  var FACE = "#ecd0b0";
  var kept = /* @__PURE__ */ new Map();
  var drawn = (id, w, h, f) => {
    let c = kept.get(id);
    if (!c) {
      const made = sheet(w, h);
      f(made.g);
      c = made.c;
      kept.set(id, c);
    }
    return c;
  };
  function coat(g2, cx, cy, rx, ry, seed) {
    lump(g2, cx, cy, rx, ry, HAIR, seed, 0.1);
    for (let i = 0; i < 54; i++) {
      const u = (hash(i, seed, 1) * 2 - 1) * 0.94;
      const v = hash(i, seed, 2) * 1.5 - 0.72;
      if (u * u + v * v > 0.86) continue;
      const x = Math.round(cx + u * rx);
      const y = Math.round(cy + v * ry);
      const lit = 0.55 - u * 0.3 - v * 0.5;
      g2.fillStyle = HAIR[Math.max(0, Math.min(5, Math.round(lit * 5) + (i % 2 ? 1 : -1)))];
      for (let k = 0; k < 4; k++) g2.fillRect(x + Math.round(u * k * 0.7), y + k, 1, 1);
    }
    for (let x = Math.ceil(cx - rx * 0.9); x < cx + rx * 0.9; x++) {
      const u = (x - cx) / rx;
      const y = Math.floor(cy + Math.sqrt(Math.max(0, 1 - u * u)) * ry);
      g2.fillStyle = HAIR[(x + seed) % 3 ? 0 : 1];
      g2.fillRect(x, y - 1, 1, 1 + Math.floor(hash(x, seed, 7) * 3.5));
    }
  }
  function face(g2, x, y, shut) {
    g2.fillStyle = HAIR[1];
    g2.fillRect(x - 5, y - 4, 10, 8);
    g2.fillRect(x - 4, y + 4, 8, 1);
    g2.fillStyle = "#c99c86";
    g2.fillRect(x - 4, y - 3, 8, 6);
    g2.fillRect(x - 3, y + 3, 6, 1);
    g2.fillStyle = FACE;
    g2.fillRect(x - 3, y - 3, 6, 6);
    g2.fillRect(x - 4, y - 2, 8, 3);
    g2.fillStyle = "#2b2542";
    if (shut) {
      g2.fillRect(x - 3, y, 2, 1);
      g2.fillRect(x + 1, y, 2, 1);
    } else {
      g2.fillRect(x - 3, y - 1, 1, 2);
      g2.fillRect(x + 2, y - 1, 1, 2);
    }
    g2.fillStyle = "#b5716f";
    g2.fillRect(x - 1, y + 1, 2, 1);
    g2.fillStyle = HAIR[4];
    for (const [dx, n] of [[-5, 5], [-4, 3], [-2, 2], [0, 1], [2, 2], [4, 4]]) g2.fillRect(x + dx, y - 5, 1, n);
    g2.fillStyle = HAIR[3];
    for (const [dx, n] of [[-3, 2], [1, 2], [3, 2]]) g2.fillRect(x + dx, y - 5, 1, n);
  }
  function bale(g2, b) {
    const { x, y, walking, wet, seed } = b;
    const side = b.dir === "left" ? -1 : 1;
    const step2 = walking ? Math.sin(b.t * 13) : 0;
    const breath = walking ? Math.round(Math.abs(step2)) : Math.sin(b.t * 1.3 + seed) > 0.3 ? 1 : 0;
    if (wet && !walking) {
      const c2 = drawn(`wet${seed}`, 36, 26, (k) => {
        lump(k, 18, 13, 16, 10.5, HAIR, seed + 3, 0.08);
        for (let i = 0; i < 26; i++) {
          const a = hash(i, seed, 3) * 6.283;
          const r = Math.sqrt(hash(i, seed, 4)) * 0.8;
          k.fillStyle = HAIR[i % 3 ? 4 : 5];
          k.fillRect(Math.round(18 + Math.cos(a) * r * 13), Math.round(10 + Math.sin(a) * r * 6), 3, 1);
        }
        k.clearRect(0, 22, 36, 4);
        k.fillStyle = "#8f78a4";
        k.fillRect(5, 21, 26, 1);
      });
      g2.drawImage(c2, x - 18, y - 17);
      face(g2, x + side * 13, y - 1, Math.sin(b.t * 0.9 + seed) < 0.5);
      g2.fillStyle = "rgba(214,178,204,0.55)";
      const w = 17 + (Math.sin(b.t * 1.6 + seed) > 0 ? 1 : 0);
      g2.fillRect(x - w, y + 4, 9, 1);
      g2.fillRect(x + w - 9, y + 5, 9, 1);
      g2.fillRect(x - 6, y + 6, 12, 1);
      return;
    }
    const up = wet ? 8 : 0;
    g2.fillStyle = "rgba(24,16,40,0.45)";
    if (!wet) {
      g2.fillRect(x - 14, y - 2, 28, 4);
      g2.fillRect(x - 11, y - 3, 22, 6);
    }
    const c = drawn(`dry${seed}`, 36, 32, (k) => coat(k, 18, 14, 15.5, 12.5, seed));
    if (walking) {
      if (!wet) for (const [i, lx] of [[0, -10], [1, -4], [2, 4], [3, 10]]) {
        const lift = (i % 2 ? step2 : -step2) > 0.2 ? 2 : 0;
        g2.fillStyle = HAIR[0];
        g2.fillRect(x + lx - 1, y - 9, 3, 9 - lift);
        g2.fillStyle = FACE;
        g2.fillRect(x + lx - 1, y - 1 - lift, 3, 1);
      }
      g2.drawImage(c, x - 18, y - 32 + up - breath);
      if (b.dir !== "up") face(g2, b.dir === "down" ? x : x + side * 12, y - 16 + up - breath, false);
      if (wet) {
        g2.fillStyle = "rgba(214,178,204,0.7)";
        g2.fillRect(x - 17, y + 4, 34, 1);
        g2.fillRect(x - 21 - Math.round(step2 * 2), y + 6, 9, 1);
        g2.fillRect(x + 13 + Math.round(step2 * 2), y + 6, 9, 1);
      }
      return;
    }
    g2.drawImage(c, 0, 0, 36, 32, x - 18, y - 25 + breath, 36, 29 - breath);
    face(g2, x + side * 9, y - 5, Math.sin(b.t * 0.9 + seed) < 0.6);
  }
  function standing(g2, x, y, seed) {
    const s2 = seed % 4;
    const c = drawn(`standing${s2}`, 24, 50, (k) => {
      const lean = [3, -3, 2, -2][s2];
      k.fillStyle = "rgba(24,16,40,0.45)";
      k.fillRect(4, 45, 16, 4);
      k.fillRect(6, 44, 12, 6);
      for (let i = 0; i < 36; i++) {
        const h = i / 36;
        const half = 2.2 + Math.sin(h * 2.2 + 0.5) * 3 + (noise(i, s2, 5, 3) - 0.5) * 1.6;
        const mid = 12 + lean * (1 - h);
        for (let a = Math.round(mid - half); a <= Math.round(mid + half); a++) {
          const u = (a - mid) / half;
          const v = 0.62 - u * 0.42 + (noise(a, i, 4, s2) - 0.5) * 0.4 + (dither(a, i) - 0.5) * 0.15;
          k.fillStyle = ["#2e2740", "#443b56", "#61566f", "#867991", "#b3a2ab"][Math.max(0, Math.min(4, Math.floor(v * 5)))];
          k.fillRect(a, 11 + i, 1, 1);
        }
      }
      k.fillStyle = "#2e2740";
      for (let i = 0; i < 3; i++) k.fillRect(10 + Math.round(lean * 0.6), 20 + i * 4, 4, 1);
      for (let i = 0; i < 9; i++) {
        k.fillStyle = i % 2 ? "#c79a5e" : "#8d6650";
        k.fillRect(5 + i * 2 - i % 2, 44 - i * 5 % 4, 1, 5);
      }
    });
    g2.drawImage(c, x - 12, y - 47);
  }
  function shade(g2, x0, y0, x1, y1, strength) {
    const flat = y0 === y1;
    const n = Math.abs(flat ? x1 - x0 : y1 - y0);
    const dir = Math.sign(flat ? x1 - x0 : y1 - y0);
    for (let i = 0; i < n; i++) {
      const half = 6 + Math.min(2, i / 30) - (n - i < 5 ? 5 - (n - i) : 0);
      g2.fillStyle = `rgba(26,16,62,${(0.7 * strength).toFixed(2)})`;
      const a = Math.round((flat ? x0 : y0) + dir * i);
      if (flat) g2.fillRect(a, y0 - half, 1, half * 2);
      else g2.fillRect(x0 - half, a, half * 2, 1);
      g2.fillStyle = `rgba(26,16,62,${(0.35 * strength).toFixed(2)})`;
      if ((a >> 1) % 2) continue;
      if (flat) {
        g2.fillRect(a, y0 - half - 1, 1, 1);
        g2.fillRect(a, y0 + half, 1, 1);
      } else {
        g2.fillRect(x0 - half - 1, a, 1, 1);
        g2.fillRect(x0 + half, a, 1, 1);
      }
    }
  }
  function sitting(g2, x, y, look3, other, lantern) {
    const key2 = look3 === "left" || look3 === "right" ? "side" : look3;
    const rows = [...WALK[key2].slice(0, 11), ".cccccccccd.", "ccccccccccdd", ".dddddddddd."];
    const id = `sit-${key2}-${other}`;
    let c = kept.get(id);
    if (!c) {
      c = sprite(rows, other ? OTHER : CLOAK);
      kept.set(id, c);
    }
    g2.fillStyle = "rgba(24,16,40,0.45)";
    g2.fillRect(x - 7, y - 2, 14, 4);
    g2.save();
    g2.translate(x, y - 14);
    if (look3 === "left") g2.scale(-1, 1);
    g2.drawImage(c, -6, 0);
    g2.restore();
    if (lantern === "none") return;
    const lx = x + (other ? -11 : 7);
    g2.fillStyle = "#3a3328";
    g2.fillRect(lx, y - 7, 5, 6);
    g2.fillRect(lx + 1, y - 9, 3, 1);
    g2.fillStyle = lantern === "open" ? "#ffe9a8" : "#6b5a45";
    g2.fillRect(lx + 1, y - 5, 3, 3);
  }
  function littleOne(g2, x, y, seed, out2, t) {
    const h = Math.round(9 * out2);
    if (h < 2) return;
    const c = drawn(`little${seed % 3}`, 12, 12, (k) => {
      lump(k, 6, 7, 5, 4.8, ["#2a2036", "#3c2d48", "#533f5c", "#75597a"], seed, 0.1);
      k.fillStyle = "#533f5c";
      if (seed % 3 === 0) {
        k.fillRect(2, 1, 2, 3);
        k.fillRect(8, 1, 2, 3);
      } else if (seed % 3 === 1) {
        k.fillRect(5, 0, 1, 3);
        k.fillRect(4, 0, 1, 1);
      } else {
        k.fillRect(1, 3, 2, 2);
        k.fillRect(9, 3, 2, 2);
      }
    });
    const hop = out2 >= 1 && Math.sin(t * 2.2 + seed * 1.9) > 0.86 ? 1 : 0;
    g2.drawImage(c, 0, 0, 12, h + 3, x - 6, y - h - hop, 12, h + 3);
    if (t % 4.1 > 3.95 - seed % 3 * 0.05) return;
    g2.fillStyle = "#ffe9c0";
    const e = y - h + 5 - hop;
    g2.fillRect(x - 3, e, 2, 2);
    g2.fillRect(x + 1, e, 2, 2);
    g2.fillStyle = "#1a1226";
    g2.fillRect(x - 2, e, 1, 1);
    g2.fillRect(x + 2, e, 1, 1);
  }
  function plume(g2, x, y, seed, warm) {
    const blades = warm + (hash(seed, 9) - 0.5) * 0.7 > 0.5 ? ["#6d4a4c", "#a37352", "#d9a765", "#f2d08c"] : ["#4a3350", "#6f4f62", "#9a7272", "#c9a08a"];
    for (let i = 0; i < 5; i++) {
      const h = 15 + Math.floor(hash(seed, i, 1) * 15);
      const bend = (hash(seed, i, 2) - 0.45) * 9;
      const bx = x - 7 + i * 3 + Math.floor(hash(seed, i, 3) * 3);
      for (let k = 0; k < h; k++) {
        const q = k / h;
        g2.fillStyle = blades[q > 0.68 ? 2 : q > 0.3 ? 1 : 0];
        g2.fillRect(Math.round(bx + bend * q * q), y - k, 1, 1);
      }
      for (let k = 0; k < 7; k++) {
        const q = 1 - k / (h * 1.4);
        const w = k === 0 ? 1 : k < 5 ? 3 : 2;
        g2.fillStyle = blades[k < 3 ? 3 : 2];
        g2.fillRect(Math.round(bx + bend * q * q) - (w >> 1), y - h + k, w, 1);
      }
    }
  }
  function horizon(g2, w, h, t, still2) {
    const sky = ["#2a1c44", "#43264f", "#6a3356", "#9a4657", "#c96455", "#e98d58", "#f8bb6c", "#ffdf98"];
    const hz = Math.floor(h * 0.6);
    for (let y = 0; y < hz; y++) {
      const v = (y / hz) ** 0.85 * (sky.length - 1);
      for (let i = 0; i < 4; i++) {
        g2.fillStyle = sky[Math.min(sky.length - 1, Math.floor(v + dither(i, y)))];
        for (let x = i; x < w; x += 4) g2.fillRect(x, y, 1, 1);
      }
    }
    g2.fillStyle = sky[sky.length - 1];
    g2.fillRect(0, hz, w, 10);
    const sx = Math.floor(w * 0.5);
    const r = Math.min(Math.floor(w * 0.27), Math.floor(h * 0.2));
    const sy = hz - Math.floor(r * 0.35);
    g2.globalCompositeOperation = "lighter";
    g2.drawImage(glow(Math.floor(r * 2.4), [255, 190, 110], 0.5, 9), sx - Math.floor(r * 2.4), sy - Math.floor(r * 2.4));
    g2.globalCompositeOperation = "source-over";
    for (let y = -r; y <= r; y++) {
      const half = Math.round(Math.sqrt(r * r - y * y));
      g2.fillStyle = y < -r * 0.3 ? "#fff3c9" : y < r * 0.2 ? "#ffe6a2" : "#ffd07c";
      g2.fillRect(sx - half, sy + y, half * 2, 1);
    }
    const sway2 = still2 ? 0 : Math.sin(t * 0.8) * 1.5;
    const rope = (at, n) => {
      for (let i = 0; i <= n; i++) {
        const [x, y] = at(i / n);
        g2.fillStyle = i % 5 < 3 ? "#7a4636" : "#4b2738";
        g2.fillRect(Math.round(x), Math.round(y), 2, 3);
      }
    };
    for (const d of [-0.12, 0.1]) rope((k) => {
      const u = k * 2 - 1;
      const y = d + (1 - u * u) * 0.2;
      return [sx + u * r * Math.sqrt(1 - d * d), sy + y * r];
    }, r * 3);
    const far2 = ["#6b3652", "#4f2a4a", "#38203f"];
    far2.forEach((c, i) => {
      const y0 = hz + i * Math.floor((h - hz) * 0.17);
      g2.fillStyle = c;
      for (let x = 0; x < w; x++) {
        const y = Math.floor(y0 - noise(x + i * 211, 0, 52 - i * 9, i + 30) * (16 - i * 2) * (i ? 1 : Math.min(1, Math.abs(x - sx) / (r * 1.4)))) + 6;
        g2.fillRect(x, y, 1, h - y);
      }
      if (i === 0) for (const side of [-1, 1]) {
        const end = [sx + side * Math.floor(w * 0.44), hz + 5];
        const from = [sx + side * r * 0.98, sy + 1];
        rope((k) => [from[0] + (end[0] - from[0]) * k, from[1] + (end[1] - from[1]) * k + Math.sin(k * Math.PI) * (5 + sway2)], Math.floor(w * 0.3));
        for (let n = 0; n < 5; n++) {
          const px = end[0] - side * n * 5;
          const py = end[1] + 1 - Math.floor(n * 0.5);
          g2.fillStyle = "#2c1836";
          g2.fillRect(px - 1, py - 5, 3, 6);
          g2.fillRect(px, py - 7, 2, 2);
          g2.fillRect(side > 0 ? px - 4 : px + 2, py - 4, 3, 1);
        }
      }
    });
    const top = h - Math.floor(h * 0.17);
    for (let x = 0; x < w; x++) {
      const e = Math.floor(top + ((x - w / 2) / w) ** 2 * 46 - noise(x, 3, 20, 9) * 3);
      g2.fillStyle = "#1d1128";
      g2.fillRect(x, e, 1, h - e);
      if (hash(x, 2) > 0.55) {
        g2.fillStyle = hash(x, 5) > 0.7 ? "#e39a62" : "#4a2a42";
        g2.fillRect(x, e - 2 - Math.floor(hash(x, 3) * 5), 1, 5);
      }
    }
    g2.save();
    g2.translate(sx, top);
    g2.scale(2, 2);
    sitting(g2, 9, 1, "up", false, "none");
    sitting(g2, -9, 1, "up", true, "none");
    g2.fillStyle = "rgba(255,190,110,0.9)";
    for (const px of [-9, 9]) g2.fillRect(px - 2, -14, 4, 1);
    [[-24, 0], [-32, 3], [24, 0], [33, 2], [0, 2]].forEach(([x, y], i) => {
      const c = kept.get(`little${i % 3}`);
      if (!c) littleOne(g2, 0, -99, i, 1, 0);
      const hop = !still2 && Math.sin(t * 2.2 + i * 1.9) > 0.86 ? 1 : 0;
      g2.drawImage(kept.get(`little${i % 3}`), x - 6, y - 9 - hop);
    });
    g2.restore();
  }

  // src/art.ts
  var T = 16;
  var WARM = [255, 214, 150];
  var PALE = [150, 200, 235];
  var LOOK = {
    clearing: {
      floor: ["#22352b", "#2b4235", "#324b3a", "#39553f", "#456b4c"],
      path: ["#3a382f", "#4a4436", "#575040", "#645b48"],
      water: ["#1a2238", "#212c46", "#2b3a58", "#4a5b7c"],
      leaf: ["#141c1c", "#1a2622", "#20312a", "#2a4033", "#36523d"],
      deep: "#10171a",
      rock: ["#2a2b38", "#373946", "#474a56", "#5d616b"],
      flowers: ["#d9c9a8", "#c9b9d8"],
      bank: ["#2b2723", "#3d382d"]
    },
    mill: {
      floor: ["#24383a", "#2c4544", "#34514b", "#3f5e52", "#50735c"],
      path: ["#453a30", "#57493a", "#695845", "#7a6951"],
      water: ["#12303a", "#174049", "#1f5560", "#4d8f92"],
      leaf: ["#122022", "#172b2c", "#1e3a38", "#294d45", "#386353"],
      deep: "#0e191c",
      rock: ["#2c3438", "#3a4448", "#4c575a", "#657173"],
      flowers: ["#e8b67c", "#d9c9a8"],
      bank: ["#2d2a26", "#443b30"]
    },
    underroot: {
      floor: ["#35281f", "#443326", "#4f3c2c", "#5c4733", "#6d563c"],
      path: ["#4a3a2a", "#5a4733", "#69543c", "#786147"],
      water: ["#17162c", "#1c1c36", "#232441", "#3c3d63"],
      leaf: ["#1a1216", "#241a1b", "#302321", "#3e2d27", "#50392e"],
      deep: "#150f13",
      rock: ["#2f2a30", "#403941", "#524a51", "#6b6166"],
      flowers: ["#8fb8d6", "#b9d8e6"],
      bank: ["#3b2925", "#a08260"]
    },
    valley: {
      floor: ["#4b3349", "#68474f", "#875f55", "#a87b5c", "#cba06b"],
      path: ["#584050", "#6f5258", "#896860", "#a5836b"],
      water: ["#241d49", "#2e2659", "#3b316b", "#9a76a2"],
      leaf: ["#22162e", "#2e1e3a", "#3f2a47", "#573a55", "#7a5563"],
      deep: "#1d1328",
      rock: ["#33274a", "#493a5c", "#64516e", "#87707f"],
      flowers: ["#ffd992", "#f2a58f"],
      bank: ["#3a2740", "#573b4c"]
    }
  };
  var STONE = ["#2f353b", "#373d43", "#4b5158", "#5b6269", "#6a7178", "#828a90"];
  var MOSS = ["#2f4f38", "#3f6045", "#527a52", "#6d9660", "#8fb271"];
  var [TREE, CLIFF, FLOOR2, PATH, PLANK, WATER, HOLLOW, GROWN, BED, ROOT] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  var MAT = {
    "#": TREE,
    "^": CLIFF,
    cliff: CLIFF,
    ladder: CLIFF,
    ":": PATH,
    "=": PLANK,
    "~": WATER,
    water: WATER,
    stone: WATER,
    _: HOLLOW,
    hollow: HOLLOW,
    moss: GROWN,
    bed: BED,
    root: ROOT
  };
  function paint(s2) {
    const p = PLACES[s2.place];
    const look3 = LOOK[s2.place];
    const W = p.rows[0].length;
    const H = p.rows.length;
    const w = W * T;
    const h = H * T;
    const tiles = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) tiles.push(MAT[ground(s2, x, y)] ?? FLOOR2);
    const at = (tx, ty) => tiles[Math.max(0, Math.min(H - 1, ty)) * W + Math.max(0, Math.min(W - 1, tx))];
    const mat = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const exact = at(x >> 4, y >> 4);
        let m2 = exact;
        if (exact !== PLANK) {
          const jx = Math.round((noise(x, y, 7, 1) - 0.5) * 9);
          const jy = Math.round((noise(x, y, 7, 2) - 0.5) * 9);
          m2 = at(x + jx >> 4, y + jy >> 4);
          if (m2 === PLANK) m2 = exact;
        }
        mat[y * w + x] = m2;
      }
    }
    const m = (x, y) => mat[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
    const wet = (k) => k === WATER || k === HOLLOW;
    const wall = (k) => k === TREE || k === CLIFF;
    const ramp = (cols, v) => cols[Math.max(0, Math.min(cols.length - 1, Math.floor(v * cols.length)))];
    const C = {
      floor: look3.floor.map(rgb),
      path: look3.path.map(rgb),
      water: look3.water.map(rgb),
      leaf: look3.leaf.map(rgb),
      rock: look3.rock.map(rgb),
      bank: look3.bank.map(rgb),
      moss: MOSS.map(rgb),
      deep: rgb(look3.deep),
      wood: ["#3b2f27", "#54432f", "#6b563b", "#80694a"].map(rgb),
      root: ["#3a2a22", "#523a2b", "#6b4d37", "#86654a"].map(rgb),
      bed: ["#2d3a3c", "#3c4a49", "#4d5b56", "#667067"].map(rgb)
    };
    const { c: base2, g: g2 } = sheet(w, h);
    const img = g2.createImageData(w, h);
    const under = s2.place === "underroot";
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const k = mat[y * w + x];
        const d = (dither(x, y) - 0.5) * 0.1;
        const n = noise(x, y, 19, 3) * 0.62 + noise(x, y, 6, 4) * 0.38 + d;
        let c;
        if (wet(k)) {
          let up = 0;
          while (up < 9 && wet(m(x, y - up - 1)) && y - up > 0) up++;
          const deepWall = k === HOLLOW ? 7 : 3;
          if (up < 1) c = C.bank[1];
          else if (up < deepWall) c = C.bank[0];
          else if (up === deepWall && k === WATER) c = C.water[2];
          else if (!wet(m(x, y + 1)) || !wet(m(x + 1, y)) || !wet(m(x - 1, y))) c = C.water[k === WATER ? 2 : 3];
          else c = ramp(C.water.slice(0, 3), 0.1 + n * 0.75);
        } else if (k === CLIFF) {
          const open = !wall(m(x, y - 1));
          const rows = noise(x, y * 2.2, 9, 5) * 0.6 + noise(x * 2, y, 5, 6) * 0.4 + d;
          c = open || !wall(m(x, y - 2)) ? C.floor[4] : !wall(m(x, y - 4)) && hash(x >> 1, 7) > 0.4 ? C.floor[3] : ramp(C.rock, rows);
          if (!wall(m(x, y + 2))) c = C.rock[0];
        } else if (k === TREE) {
          if (under) {
            const lip = !wall(m(x, y + 1)) || !wall(m(x - 1, y)) || !wall(m(x + 1, y));
            const face2 = !wall(m(x, y + 9)) && !lip;
            c = lip ? C.leaf[4] : face2 ? ramp(C.leaf.slice(1, 4), n * 0.7 + noise(x * 2, y, 5, 8) * 0.3) : ramp(C.leaf.slice(0, 2), n);
          } else c = C.deep;
        } else if (k === PLANK) {
          const across2 = s2.place === "clearing" ? y % 5 === 0 : x % 5 === 0;
          c = across2 ? C.wood[0] : ramp(C.wood.slice(1), n);
        } else {
          const cols = k === PATH ? C.path : k === GROWN ? C.moss : k === BED ? C.bed : k === ROOT ? C.root : C.floor;
          let v = n;
          if (k === GROWN) v = n * 0.7 + hash(x >> 1, y >> 1) * 0.3;
          if (k === ROOT) v = 0.5 + Math.sin(x * 0.9 + noise(x, y, 11, 6) * 6) * 0.4;
          if (k === BED) v = Math.min(noise(x, y, 5, 11), noise(x, y, 5, 12)) * 1.5;
          if (wall(m(x, y - 3))) v -= 0.22;
          else if (wall(m(x, y - 6))) v -= 0.1;
          if (wet(m(x, y + 1)) || wet(m(x, y + 2))) v += 0.25;
          c = ramp(cols, v);
        }
        if (s2.place === "valley") {
          const f = Math.max(0, 1 - y / h) ** 1.4 * (wet(k) ? 0.16 : 0.3);
          c = [c[0] + (255 - c[0]) * f, c[1] + (170 - c[1]) * f, c[2] + (96 - c[2]) * f];
        }
        img.data.set([c[0], c[1], c[2], 255], (y * w + x) * 4);
      }
    }
    g2.putImageData(img, 0, 0);
    const { c: over2, g: top } = sheet(w, h);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const k = at(x, y);
        const px = x * T;
        const py = y * T;
        const r = hash(x, y, 20);
        if (k === FLOOR2 && p.rows[y][x] === ".") {
          const plants = Math.floor(r * 3.4);
          for (let i = 0; i < plants; i++) {
            const fx = px + 2 + Math.floor(hash(x, y, 21 + i) * 12);
            const fy = py + 4 + Math.floor(hash(x, y, 31 + i) * 11);
            g2.fillStyle = look3.floor[hash(x, y, 41 + i) > 0.5 ? 4 : 3];
            if (under) {
              g2.fillRect(fx, fy, 2, 1);
              continue;
            }
            g2.fillRect(fx, fy - 2, 1, 2);
            g2.fillRect(fx + 2, fy - 3, 1, 3);
            g2.fillRect(fx + 4, fy - 1, 1, 1);
            if (hash(x, y, 51 + i) > 0.86) {
              g2.fillStyle = look3.flowers[i % 2];
              g2.fillRect(fx + 2, fy - 4, 1, 1);
              g2.fillRect(fx + 1, fy - 3, 1, 1);
            }
          }
        }
        if (k === GROWN) {
          for (let i = 0; i < 4; i++) {
            g2.fillStyle = MOSS[3 + (i & 1)];
            g2.fillRect(px + Math.floor(hash(x, y, 60 + i) * 14), py + Math.floor(hash(x, y, 70 + i) * 14), 2, 1);
          }
        }
        if (k === WATER && r > 0.86 && at(x, y - 1) === WATER && s2.place === "clearing") {
          lump(g2, px + 8, py + 9, 4, 2.5, MOSS.slice(0, 3), x);
        }
      }
    }
    if (!under) {
      for (let y = -1; y <= H; y++) {
        for (let x = -1; x <= W; x++) {
          if (at(x, y) !== TREE) continue;
          const edge = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => at(x + a, y + b) !== TREE);
          if (s2.place === "valley") {
            for (let i = 0; i < (edge ? 2 : 1); i++) {
              const gx = x * T + 8 + i * 6 - 3 + Math.round(hash(x, y, 80 + i) * 4);
              const gy = y * T + 9 + i * 5;
              plume(g2, gx, gy, x * 57 + y * 7 + i, 1 - y / H);
              if (!wall(at(x, y - 1)) || !wall(at(x, y - 2))) plume(top, gx, gy, x * 57 + y * 7 + i, 1 - y / H);
            }
            continue;
          }
          const cx = x * T + 8 + Math.round((hash(x, y, 80) - 0.5) * 5);
          const cy = y * T + (at(x, y + 1) === TREE ? 8 : 3) + Math.round((hash(x, y, 81) - 0.5) * 4);
          const r = edge ? 10 + hash(x, y, 82) * 2.5 : 9;
          const cols = edge ? look3.leaf : look3.leaf.slice(0, 3);
          if (at(x, y + 1) !== TREE) {
            g2.fillStyle = look3.bank[0];
            g2.fillRect(cx - 2, cy + 6, 4, 9);
            g2.fillStyle = look3.bank[1];
            g2.fillRect(cx - 2, cy + 6, 1, 8);
          }
          const openTop = !wall(at(x, y - 1));
          lump(g2, cx, cy, r, r * 0.88, cols, x * 31 + y, 0.22);
          if (openTop) lump(top, cx, cy, r, r * 0.88, cols, x * 31 + y, 0.22);
        }
      }
    } else {
      for (let i = 0; i < 26; i++) {
        const x0 = hash(i, 1, 90) * w;
        const y0 = hash(i, 2, 90) * h;
        g2.fillStyle = hash(i, 3, 90) > 0.5 ? "#3e2d27" : "#2f2220";
        let x = x0;
        for (let j = 0; j < 60; j++) {
          x += Math.sin(j / 9 + i) * 0.9;
          if (m(Math.round(x), Math.round(y0 + j)) === TREE) g2.fillRect(Math.round(x), Math.round(y0 + j), 2, 1);
        }
      }
    }
    return { base: base2, over: over2 };
  }
  var SKIN = "#eddcb2";
  var OTHER = { h: "#3b4a6b", H: "#50638c", f: "#cfd6ea", e: "#2b2a2e", c: "#6f86b4", C: "#8ea4cf", d: "#546795" };
  var CLOAK = { h: "#4c5c44", H: "#5f7054", f: SKIN, e: "#2b2a2e", c: "#86996b", C: "#9bae7d", d: "#66774f" };
  var WALK = {
    down: ["....hhhh....", "...hHHhhh...", "..hHHhhhhh..", "..hhffffhh..", "..hfeffefh..", "..hffffffh..", "...hffffh...", "..cchhhhcc..", ".cccCccccdc.", ".ccCccccccd.", ".ccCccccdcd.", ".cccccccdcd.", ".cdccccccdd.", "..dccccdcd..", "..dddddddd.."],
    up: ["....hhhh....", "...hHHhhh...", "..hHHhhhhh..", "..hHhhhhhh..", "..hhhhhhhh..", "..hhhhhhhh..", "...hhhhhh...", "..cchhhhcc..", ".cccCccccdc.", ".ccCccccccd.", ".ccCccccdcd.", ".cccccccdcd.", ".cdccccccdd.", "..dccccdcd..", "..dddddddd.."],
    side: ["....hhhh....", "...hHHhhh...", "..hHHhhhhh..", "..hHhhffff..", "..hhhhffef..", "..hhhhffff..", "...hhhhff...", "...cchhhc...", "..cccCcccc..", "..ccCccccd..", "..cccccccd..", ".cccccccdd..", ".cdccccccd..", "..dcccccdd..", "..dddddddd.."]
  };
  var art = /* @__PURE__ */ new Map();
  var once = (id, make) => {
    let c = art.get(id);
    if (!c) {
      c = make();
      art.set(id, c);
    }
    return c;
  };
  var drawn2 = (id, w, h, f) => once(id, () => {
    const { c, g: g2 } = sheet(w, h);
    f(g2);
    return c;
  });
  function walker(g2, x, y, face2, phase, moving, lift, bare, other = false) {
    const key2 = face2 === "left" || face2 === "right" ? "side" : face2;
    const body = once(`walk-${key2}${other ? "-other" : ""}`, () => sprite(WALK[key2], other ? OTHER : CLOAK));
    const step2 = moving ? Math.sin(phase * Math.PI * 2) : 0;
    const bob = moving ? Math.round(Math.abs(step2)) : 0;
    g2.fillStyle = "rgba(8,10,16,0.35)";
    g2.fillRect(x - 5, y - 1, 10, 2);
    g2.fillRect(x - 4, y - 2, 8, 4);
    const top = y - 17 - lift - bob;
    for (const [i, sx] of [[1, -3], [-1, 1]]) {
      const up = step2 * i > 0.3 ? 1 : 0;
      const dx = key2 === "side" ? Math.round(step2 * i * 1.5) : 0;
      g2.fillStyle = bare ? SKIN : "#2b3628";
      g2.fillRect(x + sx + dx, y - 3 - up - lift, 2, 3);
    }
    g2.save();
    g2.translate(x, top);
    if (face2 === "left") g2.scale(-1, 1);
    const edge = once(`edge-${key2}`, () => sprite(WALK[key2], Object.fromEntries(Object.keys(CLOAK).map((k) => [k, "#14161c"]))));
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]) g2.drawImage(edge, -6 + dx, dy);
    g2.drawImage(body, -6, 0);
    if (key2 !== "up") {
      g2.fillStyle = "#3a3328";
      g2.fillRect(4, 8, 3, 1);
      g2.fillRect(4, 9, 1, 1);
      g2.fillRect(6, 9, 1, 1);
      g2.fillRect(3, 10, 5, 5);
    }
    g2.restore();
  }
  var handAt = (face2) => face2 === "left" ? -6 : 5;
  var MIRREN = [".....bbw......", "....wwwwb.....", "yyyywewwbb....", "..yywwww.b....", ".....www......", "......ww......", "......www.....", ".......ww.....", "......www.....", ".....www......", ".....wwggg....", "....aaagggg...", "....aaaaggggg.", "....aAaaaggggg", "....aaaaagggGg", "....aAaaaggGGg", "....aaaaagGGG.", ".....aaaagGG..", "......aaGG....", ".......o.o....", ".......o.o....", ".......o.o....", ".......o.o....", "......oo.oo..."];
  var TANSY = [".......rr...", ".....rrrrp..", "....rRRr....", "...rRRrrrr..", "..mmmmmmmm..", "..memmmmem..", "..mmmppmmm..", "..mmmppmmm..", "..smmmmmms..", ".pssSssssSp.", "..ssSsssSs..", "..ssssssss..", "...pp..pp..."];
  function person(g2, id, x, y, t, awake) {
    if (id === "orrel") {
      orrel(g2, x, y, t, awake);
      return;
    }
    const tall = id === "mirren";
    const c = once(id, () => tall ? sprite(MIRREN, { b: "#3a4657", w: "#d6dbdc", y: "#d9a35b", e: "#1e2128", a: "#e2d3b4", A: "#c4b390", g: "#76889a", G: "#566678", o: "#b98a56" }) : sprite(TANSY, { r: "#8d5a63", R: "#a8707a", p: "#d79f92", m: "#5a4b52", e: "#16131a", s: "#8a86a6", S: "#a5a1bd" }));
    const bob = Math.sin(t * (tall ? 1.3 : 1.9)) > 0.5 ? 1 : 0;
    g2.fillStyle = "rgba(8,10,16,0.35)";
    g2.fillRect(x - 5, y - 1, 11, 2);
    g2.drawImage(c, x - (c.width >> 1), y - c.height + bob, c.width, c.height - bob);
  }
  function orrel(g2, x, y, t, awake) {
    const c = drawn2("orrel", 54, 46, (k) => {
      k.fillStyle = "rgba(8,10,16,0.35)";
      k.fillRect(3, 40, 48, 4);
      lump(k, 27, 24, 24, 20, STONE, 5, 0.08);
      lump(k, 18, 7, 13, 5, MOSS.slice(0, 4), 3, 0.3);
      lump(k, 34, 5, 11, 4, MOSS.slice(0, 4), 4, 0.3);
      lump(k, 46, 38, 7, 5, MOSS.slice(0, 3), 6, 0.3);
      lump(k, 7, 39, 7, 4, MOSS.slice(0, 3), 7, 0.3);
      k.fillStyle = "#2f353b";
      k.fillRect(24, 13, 6, 5);
      k.fillRect(25, 12, 4, 7);
      k.fillStyle = "#23282d";
      k.fillRect(25, 25, 4, 5);
      k.fillRect(24, 29, 6, 2);
      k.fillRect(21, 34, 12, 1);
      k.fillRect(20, 33, 1, 1);
      k.fillRect(33, 33, 1, 1);
    });
    const by = y - 43;
    g2.drawImage(c, x - 27, by);
    g2.fillStyle = "#23282d";
    const blink = !awake || t % 5.3 > 5.1;
    for (const ex of [-14, 8]) {
      if (blink) {
        g2.fillRect(x + ex, by + 25, 7, 1);
        g2.fillRect(x + ex + 1, by + 26, 5, 1);
      } else {
        g2.fillRect(x + ex, by + 23, 7, 4);
        g2.fillStyle = "#f1dfae";
        g2.fillRect(x + ex + 2, by + 23, 3, 3);
        g2.fillStyle = "#23282d";
        g2.fillRect(x + ex, by + 22, 7, 1);
      }
    }
  }
  function cup(g2, x, y, seed, lit) {
    const c = drawn2(`cup${seed % 3}`, 20, 24, (k) => {
      k.fillStyle = "rgba(8,10,16,0.35)";
      k.fillRect(2, 20, 16, 3);
      lump(k, 10, 12, 7.5, 10, STONE, seed, 0.1);
      lump(k, 5, 20, 5, 3, MOSS.slice(0, 4), seed + 1, 0.3);
      lump(k, 15, 21, 4, 2, MOSS.slice(0, 4), seed + 2, 0.3);
      k.fillStyle = "#262b30";
      k.fillRect(8, 6, 4, 6);
      k.fillRect(7, 7, 6, 4);
      k.fillRect(9, 13, 2, 5);
      k.fillStyle = "#868e94";
      k.fillRect(8, 12, 4, 1);
    });
    g2.drawImage(c, x - 10, y - 22);
    if (lit) {
      g2.fillStyle = "#ffd996";
      g2.fillRect(x - 3, y - 15, 6, 4);
      g2.fillRect(x - 2, y - 16, 4, 6);
      g2.fillRect(x - 1, y - 9, 2, 5);
      g2.fillStyle = "#fff6dc";
      g2.fillRect(x - 1, y - 15, 2, 4);
    }
  }
  function boulder(g2, x, y, seed) {
    const c = drawn2(`rock${seed % 5}`, 22, 20, (k) => {
      k.fillStyle = "rgba(8,10,16,0.3)";
      k.fillRect(2, 16, 18, 3);
      lump(k, 11, 10, 9, 8, STONE.slice(0, 5), seed % 5, 0.2);
      lump(k, 8 + seed % 3 * 2, 4, 6, 3, MOSS.slice(0, 3), seed % 5, 0.3);
    });
    g2.drawImage(c, x - 11, y - 18);
  }
  function mushrooms(g2, x, y, seed) {
    for (let i = 0; i < 3; i++) {
      const mx = x - 6 + i * 5;
      const my = y - 2 - (seed + i * 7) % 3 * 2;
      const h = 4 + (seed + i * 5) % 4;
      g2.fillStyle = "#b9c7cf";
      g2.fillRect(mx, my - h, 2, h);
      g2.fillStyle = "#7fb3d4";
      g2.fillRect(mx - 2, my - h - 2, 6, 2);
      g2.fillStyle = "#b9e2f2";
      g2.fillRect(mx - 1, my - h - 3, 4, 1);
    }
  }
  function slab(g2, x, y, found, t) {
    const c = drawn2("slab", 14, 18, (k) => {
      k.fillStyle = "rgba(8,10,16,0.3)";
      k.fillRect(1, 15, 12, 3);
      k.fillStyle = "#5b6269";
      k.fillRect(1, 3, 12, 13);
      k.fillRect(2, 1, 10, 2);
      k.fillStyle = "#737b82";
      k.fillRect(2, 2, 8, 1);
      k.fillRect(1, 3, 1, 11);
      k.fillStyle = "#373d43";
      k.fillRect(12, 4, 1, 12);
      k.fillRect(5, 4, 3, 3);
      k.fillRect(4, 7, 5, 6);
      k.fillRect(9, 8, 2, 3);
    });
    g2.drawImage(c, x - 7, y - 17);
    if (!found && t % 2.6 < 0.5) {
      g2.fillStyle = "#efb562";
      const k = Math.floor(t % 2.6 * 6);
      for (let i = 0; i < 5; i++) g2.fillRect(x + 4 - i, y - 15 + k * 2 + i, 2, 1);
    }
  }
  function snail(g2, x, y, shy2) {
    const c = drawn2("snail", 34, 30, (k) => {
      k.fillStyle = "#8d7a6b";
      k.fillRect(3, 23, 28, 5);
      k.fillRect(1, 25, 32, 3);
      k.fillStyle = "#a8947f";
      k.fillRect(4, 22, 24, 1);
      k.fillRect(26, 14, 6, 12);
      lump(k, 15, 13, 12, 12, ["#3f2c33", "#5a3d43", "#7a5450", "#99705f", "#b98f73"], 4, 0.05);
      k.fillStyle = "#4a333a";
      for (let a = 0; a < 15; a += 0.12) k.fillRect(Math.round(15 + Math.cos(a) * (10 - a * 0.62)), Math.round(13 + Math.sin(a) * (10 - a * 0.62)), 1, 1);
    });
    g2.drawImage(c, x - 17, y - 27);
    g2.fillStyle = "#a8947f";
    const up = shy2 ? 2 : 7;
    g2.fillRect(x + 10, y - 13 - up, 1, up);
    g2.fillRect(x + 14, y - 13 - up, 1, up);
    g2.fillStyle = "#16131a";
    g2.fillRect(x + 10, y - 14 - up, 1, 1);
    g2.fillRect(x + 14, y - 14 - up, 1, 1);
  }
  function moths(g2, x, y, t, still2) {
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4;
      const r = 3 + i % 7 * 1.7;
      const w = still2 ? 0 : Math.sin(t * (0.7 + i % 3 * 0.2) + i) * 3;
      const mx = Math.round(x + Math.cos(a) * r * 1.4 + w);
      const my = Math.round(y - 8 + Math.sin(a) * r + w * 0.6);
      const open = still2 || Math.sin(t * 6 + i * 1.7) > 0;
      g2.fillStyle = i % 4 ? "#cfc3b0" : "#e8ddc6";
      if (open) {
        g2.fillRect(mx - 2, my, 2, 2);
        g2.fillRect(mx + 1, my, 2, 2);
      } else {
        g2.fillRect(mx - 1, my - 1, 1, 3);
        g2.fillRect(mx + 1, my - 1, 1, 3);
      }
      g2.fillStyle = "#6b6058";
      g2.fillRect(mx, my, 1, 2);
    }
  }
  function millHouse(g2, x, y, panes2) {
    const c = drawn2(`mill${panes2}`, 108, 92, (k) => {
      k.fillStyle = "#5f5348";
      k.fillRect(6, 44, 96, 46);
      for (let i = 0; i < 90; i++) {
        k.fillStyle = hash(i, 1) > 0.5 ? "#6d6054" : "#52473e";
        k.fillRect(6 + Math.floor(hash(i, 2) * 90), 46 + Math.floor(hash(i, 3) * 40), 5, 2);
      }
      k.fillStyle = "#3b2f27";
      for (const bx of [6, 38, 70, 99]) k.fillRect(bx, 44, 3, 46);
      k.fillRect(6, 64, 96, 2);
      for (let r = 0; r < 40; r++) {
        const inset = Math.floor((40 - r) * 0.42);
        for (let bx = inset; bx < 108 - inset; bx++) {
          const row = Math.floor(r / 5);
          const tile2 = (bx + row % 2 * 4) % 8 === 0;
          k.fillStyle = r % 5 === 4 || tile2 ? "#2c2a38" : hash(Math.floor((bx + row % 2 * 4) / 8), row, 7) > 0.6 ? "#4b4659" : "#3d394b";
          k.fillRect(bx, 6 + r, 1, 1);
        }
      }
      k.fillStyle = "#52473e";
      k.fillRect(78, 0, 10, 16);
      k.fillStyle = "#6d6054";
      k.fillRect(77, 0, 12, 3);
      k.fillStyle = "#2b2320";
      k.fillRect(49, 66, 14, 24);
      k.fillStyle = "#6b4a35";
      k.fillRect(51, 68, 10, 22);
      k.fillStyle = "#d9a35b";
      k.fillRect(58, 79, 2, 2);
      for (const [wx, warm] of [[18, panes2 > 1], [80, panes2 > 0]]) {
        k.fillStyle = "#2b2320";
        k.fillRect(wx, 50, 14, 12);
        k.fillStyle = warm ? "#ffd996" : "#22263a";
        k.fillRect(wx + 1, 51, 12, 10);
        if (!warm) {
          k.fillStyle = "#39405a";
          k.fillRect(wx + 2, 52, 3, 1);
          k.fillRect(wx + 8, 57, 3, 1);
        }
        k.fillStyle = "#2b2320";
        k.fillRect(wx + 6, 50, 1, 12);
        k.fillRect(wx, 55, 14, 1);
      }
    });
    g2.drawImage(c, x - 6, y - 90);
  }
  function wheel(g2, x, y, turn2, lit) {
    const R = 17;
    g2.fillStyle = "#33291f";
    for (let i = 0; i < 8; i++) {
      const a = turn2 + i * Math.PI / 4;
      line(g2, x, y, x + Math.cos(a) * R, y + Math.sin(a) * R, 2);
    }
    g2.fillStyle = "#6b563b";
    for (let a = 0; a < 6.283; a += 0.05) g2.fillRect(Math.round(x + Math.cos(a) * R), Math.round(y + Math.sin(a) * R), 2, 2);
    g2.fillStyle = "#80694a";
    for (let i = 0; i < 8; i++) {
      const a = turn2 + i * Math.PI / 4 + 0.39;
      g2.fillRect(Math.round(x + Math.cos(a) * (R + 1)) - 2, Math.round(y + Math.sin(a) * (R + 1)) - 2, 5, 5);
    }
    g2.fillStyle = lit ? "#fff6dc" : "#262b30";
    g2.fillRect(x - 3, y - 3, 7, 7);
    if (!lit) {
      g2.fillStyle = "#80694a";
      g2.fillRect(x - 4, y - 4, 9, 1);
      g2.fillRect(x - 4, y + 4, 9, 1);
      g2.fillRect(x - 4, y - 4, 1, 9);
      g2.fillRect(x + 4, y - 4, 1, 9);
    }
  }
  function lampRoot(g2, x, y, lit) {
    const c = drawn2("lamproot", 40, 44, (k) => {
      const cols = ["#33241e", "#4a3529", "#644936", "#7f6046", "#9a7a59"];
      for (let i = 0; i < 9; i++) lump(k, 20 + Math.sin(i * 0.8) * 3, 6 + i * 4, 6 + i * 0.7, 5, cols, i, 0.1);
      lump(k, 6, 39, 7, 4, cols, 3);
      lump(k, 34, 39, 7, 4, cols, 4);
      k.fillStyle = "#1b1314";
      k.fillRect(17, 19, 8, 11);
      k.fillRect(16, 21, 10, 7);
    });
    g2.drawImage(c, x - 20, y - 42);
    if (lit) {
      g2.fillStyle = "#ffd996";
      g2.fillRect(x - 3, y - 22, 8, 9);
      g2.fillStyle = "#fff6dc";
      g2.fillRect(x - 1, y - 20, 4, 6);
    }
  }
  function ladder(g2, x, top, bottom, down2) {
    g2.fillStyle = "#9a8258";
    if (!down2) {
      g2.fillRect(x - 5, top - 4, 10, 6);
      g2.fillStyle = "#6b563b";
      g2.fillRect(x - 5, top - 2, 10, 1);
      g2.fillRect(x - 5, top + 1, 10, 1);
      return;
    }
    g2.fillRect(x - 5, top - 3, 1, bottom - top + 3);
    g2.fillRect(x + 4, top - 3, 1, bottom - top + 3);
    g2.fillStyle = "#c2a874";
    for (let y = top; y < bottom; y += 5) g2.fillRect(x - 5, y, 10, 2);
  }
  function brambles(g2, x, y) {
    const c = drawn2("bramble", 36, 28, (k) => {
      for (let i = 0; i < 7; i++) {
        k.fillStyle = i % 2 ? "#3b2b33" : "#513a42";
        for (let a = 0; a < 6.283; a += 0.06) k.fillRect(Math.round(18 + Math.cos(a) * (6 + i * 1.5) + Math.sin(i * 3) * 4), Math.round(15 + Math.sin(a + i) * (4 + i)), 2, 1);
      }
      for (let i = 0; i < 16; i++) {
        k.fillStyle = i % 3 ? "#39553f" : "#b9798a";
        k.fillRect(Math.floor(hash(i, 5) * 32), Math.floor(hash(i, 6) * 24), 2, 2);
      }
    });
    g2.drawImage(c, x - 18, y - 26);
  }
  function doorway(g2, x, y) {
    g2.fillStyle = "#6b4d37";
    g2.fillRect(x - 3, y - 34, 7, 4);
    g2.fillRect(x - 3, y - 31, 2, 8);
    g2.fillRect(x + 2, y - 31, 2, 8);
    g2.fillStyle = "#86654a";
    g2.fillRect(x - 3, y - 34, 7, 1);
  }
  function smallDoor(g2, x, y, up, t, drowsy = false) {
    g2.fillStyle = "#86654a";
    g2.fillRect(x - 5, y - 11, 10, 11);
    g2.fillRect(x - 4, y - 13, 8, 2);
    g2.fillStyle = "#4f3530";
    g2.fillRect(x - 3, y - 10, 6, 10);
    g2.fillRect(x - 2, y - 11, 4, 1);
    if (!up) {
      g2.fillStyle = "#ffd996";
      g2.fillRect(x - 1, y - 8, 2, 2);
      return;
    }
    g2.fillStyle = "#2b2024";
    g2.fillRect(x - 3, y - 8, 6, 4);
    if (drowsy) {
      g2.fillStyle = "#e8dcb8";
      g2.fillRect(x - 3, y - 6, 2, 1);
      g2.fillRect(x + 1, y - 6, 2, 1);
      return;
    }
    if (t % 4.7 > 4.5) return;
    const look3 = t % 9 > 6 ? 1 : 0;
    g2.fillStyle = "#e8dcb8";
    g2.fillRect(x - 2 + look3, y - 7, 1, 2);
    g2.fillRect(x + 1 + look3, y - 7, 1, 2);
  }
  function flatStone(g2, x, y) {
    lump(g2, x, y - 7, 8, 6, STONE.slice(1), 8, 0.1);
  }
  function puddle(g2, x, y) {
    for (let j = -5; j <= 5; j++) {
      const w = Math.round(7.5 * Math.sqrt(1 - (j / 5.6) ** 2)) + (hash(x, y + j, 3) > 0.6 ? 1 : 0);
      g2.fillStyle = j < -3 ? "#1b1a2c" : j > 3 ? "#4b4a68" : "#2b2a45";
      g2.fillRect(x - w, y + j, w * 2, 1);
    }
  }
  function star(g2, x, y, see, big = false) {
    g2.globalAlpha = see;
    if (big) {
      g2.globalCompositeOperation = "lighter";
      g2.drawImage(glow(13, STAR, 0.45), x - 13, y - 13);
      g2.globalCompositeOperation = "source-over";
      g2.fillStyle = "#a9c4ee";
      g2.fillRect(x - 3, y, 7, 1);
      g2.fillRect(x, y - 3, 1, 7);
      g2.fillStyle = "#d5e4ff";
      g2.fillRect(x - 1, y - 1, 3, 3);
    }
    g2.fillStyle = "#f4f8ff";
    g2.fillRect(x, y, 1, 1);
    if (!big) {
      g2.globalAlpha = see * 0.45;
      g2.fillStyle = "#a9c4ee";
      g2.fillRect(x - 1, y, 3, 1);
      g2.fillRect(x, y - 1, 1, 3);
    }
    g2.globalAlpha = 1;
  }
  var STAR = [150, 190, 255];
  function spark(g2, x, y, r = 14) {
    g2.globalCompositeOperation = "lighter";
    g2.drawImage(glow(r, WARM, 0.5), x - r, y - r);
    g2.globalCompositeOperation = "source-over";
    g2.fillStyle = "#ffd996";
    g2.fillRect(x - 2, y - 1, 4, 2);
    g2.fillRect(x - 1, y - 2, 2, 4);
    g2.fillStyle = "#fff6dc";
    g2.fillRect(x - 1, y - 1, 2, 2);
  }
  function ring(g2, x, y, lit, strength, t) {
    if (lit) {
      g2.globalAlpha = strength;
      g2.drawImage(glow(20, WARM, 0.55), x - 20, y - 23);
      g2.globalAlpha = 1;
    }
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * 6.283;
      const mx = Math.round(x + Math.cos(a) * 11);
      const my = Math.round(y - 3 + Math.sin(a) * 6);
      const up = lit && Math.sin(t * 5 + i) > 0.4 ? 1 : 0;
      g2.fillStyle = "#b9c7cf";
      g2.fillRect(mx, my - 2, 1, 3);
      g2.fillStyle = lit ? "#ffd996" : "#7fb3d4";
      g2.fillRect(mx - 1, my - 3 - up, 3, 2);
      g2.fillStyle = lit ? "#fff6dc" : "#b9e2f2";
      g2.fillRect(mx, my - 3 - up, 1, 1);
    }
  }
  function shoes(g2, x, y) {
    for (const dx of [-4, 1]) {
      g2.fillStyle = "#2b3628";
      g2.fillRect(x + dx, y - 4, 3, 4);
      g2.fillStyle = "#46573f";
      g2.fillRect(x + dx, y - 4, 3, 1);
    }
  }
  function snore(g2, x, y, t) {
    for (let i = 0; i < 3; i++) {
      const k = (t / 4 + i / 3) % 1;
      const n = 3 + Math.floor(k * 3);
      const zx = x + Math.round(k * 12 + Math.sin(k * 7) * 2);
      const zy = y - Math.round(k * 20);
      g2.globalAlpha = Math.min(1, k * 6, (1 - k) * 2) * 0.85;
      g2.fillStyle = "#e6dff0";
      g2.fillRect(zx, zy, n, 1);
      g2.fillRect(zx, zy + n - 1, n, 1);
      for (let j = 1; j < n - 1; j++) g2.fillRect(zx + n - 1 - j, zy + j, 1, 1);
      g2.globalAlpha = 1;
    }
  }
  var flame = (g2, x, y, lit) => {
    if (lit) {
      g2.fillStyle = "#c9762f";
      g2.fillRect(x - 3, y - 2, 6, 5);
      g2.fillRect(x - 2, y - 4, 4, 8);
      g2.fillStyle = "#ffe9a8";
      g2.fillRect(x - 1, y - 2, 2, 4);
      return;
    }
    g2.fillStyle = "#7d7488";
    g2.fillRect(x - 2, y - 4, 4, 1);
    g2.fillRect(x - 2, y + 3, 4, 1);
    g2.fillRect(x - 3, y - 3, 1, 6);
    g2.fillRect(x + 2, y - 3, 1, 6);
  };
  var lamp = (g2, x, y, lit) => {
    g2.fillStyle = "#3a3328";
    g2.fillRect(x - 3, y - 7, 6, 1);
    g2.fillRect(x - 4, y - 6, 1, 2);
    g2.fillRect(x + 3, y - 6, 1, 2);
    g2.fillRect(x - 5, y - 4, 10, 10);
    g2.fillStyle = lit ? "#ffd996" : "#8d8598";
    g2.fillRect(x - 3, y - 2, 6, 6);
    if (lit) {
      g2.fillStyle = "#fff6dc";
      g2.fillRect(x - 1, y - 1, 2, 4);
    }
  };
  function small(g2, what, x, m, lit) {
    g2.save();
    g2.translate(x, what === "wheel" ? m : m + 9);
    g2.scale(0.45, 0.45);
    if (what === "wheel") wheel(g2, 0, 0, 0.2, lit);
    else lampRoot(g2, 0, 0, lit);
    g2.restore();
  }
  function either(g2, here2) {
    const { width: w, height: h } = g2.canvas;
    g2.imageSmoothingEnabled = false;
    g2.fillStyle = "#2a2340";
    g2.fillRect(0, 0, w, h);
    for (const [what, x] of [["wheel", 13], ["root", w - 13]]) {
      if (what === here2) {
        g2.fillStyle = "#463a63";
        g2.fillRect(x - 12, 3, 24, h - 6);
      }
      g2.save();
      g2.globalAlpha = what === here2 ? 1 : 0.6;
      g2.translate(x, what === "wheel" ? h / 2 : h / 2 + 13);
      g2.scale(0.58, 0.58);
      if (what === "wheel") wheel(g2, 0, 0, 0.2, false);
      else lampRoot(g2, 0, 0, false);
      g2.restore();
    }
    flame(g2, w / 2, h / 2, true);
  }
  function thoughts(g2, x, y, what, need, have, t) {
    const w = what === "wide" ? 12 + need * 11 : what === "snail" || what === "moths" || what === "bale" ? 46 : 28;
    const h = 22;
    const top = y - h - 4 + (t > 0 && t < 0.12 ? 2 : 0);
    const l = x - (w >> 1);
    g2.fillStyle = "#17142a";
    g2.fillRect(l + 1, top - 1, w - 2, h + 2);
    g2.fillRect(l - 1, top + 1, w + 2, h - 2);
    g2.fillRect(x - 3, top + h, 6, 3);
    g2.fillRect(x - 2, top + h + 3, 4, 2);
    g2.fillStyle = "#efe4cb";
    g2.fillRect(l + 1, top, w - 2, h);
    g2.fillRect(l, top + 1, w, h - 2);
    g2.fillRect(x - 2, top + h, 4, 2);
    g2.fillRect(x - 1, top + h + 2, 2, 1);
    const m = top + 11;
    const cross = (cx) => {
      g2.fillStyle = "#a63d3d";
      for (let i = -6; i <= 6; i++) g2.fillRect(cx + i - 1, m + i, 3, 1);
    };
    if (what === "wide") {
      for (let i = 0; i < need; i++) flame(g2, l + 12 + i * 11, m, i < have);
      return;
    }
    if (what === "empty") {
      lamp(g2, x, m, false);
      return;
    }
    if (what === "later") {
      g2.fillStyle = "#4b4659";
      for (const dx of [-7, -1, 5]) g2.fillRect(x + dx, m, 3, 3);
      return;
    }
    if (what === "wheel" || what === "root") {
      small(g2, what, x, m, true);
      return;
    }
    if (what === "water") {
      for (let r = 0; r < 3; r++) for (let i = 0; i < 18; i++) {
        g2.fillStyle = r === 1 ? "#3f6f8f" : "#5f93b0";
        g2.fillRect(x - 9 + i, m - 5 + r * 4 + Math.round(Math.sin(i * 0.9 + r * 2)), 1, 2);
      }
      return;
    }
    if (what === "stone") {
      g2.fillStyle = "#4b5158";
      g2.fillRect(x - 7, m - 6, 14, 14);
      g2.fillRect(x - 5, m - 8, 10, 2);
      g2.fillStyle = "#6a7178";
      g2.fillRect(x - 5, m - 7, 8, 1);
      g2.fillRect(x - 7, m - 5, 1, 10);
      flame(g2, x, m, true);
      return;
    }
    if (what === "bale") {
      g2.save();
      g2.translate(x - 9, m + 8);
      g2.scale(0.6, 0.6);
      bale(g2, { x: 0, y: 0, dir: "right", walking: false, wet: false, t: 0, seed: 1 });
      g2.restore();
      flame(g2, x + 15, m, true);
      cross(x + 15);
      return;
    }
    if (what === "snail") {
      g2.save();
      g2.translate(x - 11, m + 8);
      g2.scale(0.5, 0.5);
      snail(g2, 0, 0, false);
      g2.restore();
      lamp(g2, x + 12, m, true);
      cross(x + 12);
      return;
    }
    g2.fillStyle = "#4b5158";
    g2.fillRect(x + 6, m - 6, 13, 14);
    g2.fillRect(x + 8, m - 8, 9, 2);
    flame(g2, x + 12, m, true);
    for (const [i, dx, dy] of [[0, -16, -4], [1, -10, 2], [2, -4, -2], [3, -15, 5]]) {
      const up = Math.sin(t * 16 + i) > 0 ? 1 : 0;
      g2.fillStyle = "#6d6078";
      g2.fillRect(x + dx - 2, m + dy - up, 2, 2);
      g2.fillRect(x + dx + 1, m + dy - up, 2, 2);
      g2.fillStyle = "#2f2838";
      g2.fillRect(x + dx, m + dy, 1, 2);
    }
  }
  function valley2(g2, w, h, t, look3) {
    const sky = ["#171a2e", "#1f1d37", "#2a2340", "#38294a", "#463450", "#5a4058", "#74505c"];
    const hz = Math.floor(h * 0.52);
    for (let y2 = 0; y2 < hz; y2++) {
      const v = y2 / hz * (sky.length - 1);
      for (let i = 0; i < 4; i++) {
        g2.fillStyle = sky[Math.min(sky.length - 1, Math.floor(v + ((y2 * 3 + i) % 4 + 0.5) / 4 * 0.6))];
        for (let x2 = i; x2 < w; x2 += 4) g2.fillRect(x2, y2, 1, 1);
      }
    }
    for (let i = 0; i < 26; i++) {
      g2.fillStyle = i % 3 ? "#8d86a6" : "#d9c9a8";
      g2.fillRect(Math.floor(hash(i, 1) * w), Math.floor(hash(i, 2) * hz * 0.7), 1, 1);
    }
    const ridges = ["#3b2f49", "#2c2a40", "#222a36", "#1b2a2c", "#152220"];
    ridges.forEach((c, i) => {
      const y0 = hz - 26 + i * Math.floor((h - hz) / 5.4);
      g2.fillStyle = c;
      for (let x2 = 0; x2 < w; x2++) {
        const y2 = Math.floor(y0 + noise(x2 + i * 300, 0, 46 - i * 5, i) * 30 - (i > 1 ? noise(x2, i, 4, 7) * 5 : 0));
        g2.fillRect(x2, y2, 1, h - y2);
      }
      if (i === 0 || i === 4) return;
      for (let k = 0; k < 7; k++) {
        const x2 = Math.floor((k + hash(k, i, 4) * 0.7) / 7 * w);
        const y2 = Math.floor(y0 + noise(x2 + i * 300, 0, 46 - i * 5, i) * 30) + 6 + Math.floor(hash(k, i, 5) * 12);
        const r = 2 + i;
        g2.fillStyle = "#3b4149";
        g2.fillRect(x2 - r, y2 - r * 2, r * 2, r * 2 + 1);
        g2.fillRect(x2 - r + 1, y2 - r * 2 - 1, r * 2 - 2, 1);
        g2.fillStyle = "#565d66";
        g2.fillRect(x2 - r, y2 - r * 2, 1, r * 2);
        g2.fillStyle = "#20242b";
        g2.fillRect(x2 - 1, y2 - r - 1, 2, 2);
      }
    });
    const x = Math.floor(w * 0.6);
    const y = hz + Math.floor((h - hz) * 0.3);
    g2.fillStyle = "#2b3a33";
    g2.fillRect(x - 24, y, 48, 3);
    g2.fillRect(x - 19, y - 1, 38, 1);
    if (look3 < 1) {
      cup(g2, x + 12, y + 1, 1, false);
      return;
    }
    cup(g2, x + 12, y + 1, 1, look3 < 2);
    if (look3 < 2) {
      g2.globalCompositeOperation = "lighter";
      g2.drawImage(glow(20, WARM, 0.5), x - 8, y - 32);
      g2.globalCompositeOperation = "source-over";
    }
    walker(g2, x - 4, y + 1, look3 < 3 ? "right" : "down", 0, false, 0, true, true);
    g2.globalCompositeOperation = "lighter";
    g2.drawImage(glow(34, WARM, 0.6), x + 1 - 34, y - 6 - 34);
    g2.globalCompositeOperation = "source-over";
    const n = look3 < 2 ? 5 : 6;
    for (let i = 0; i < n; i++) {
      const a = t * 0.8 + i * 6.283 / n;
      g2.fillStyle = "#fff6dc";
      g2.fillRect(Math.round(x + 1 + Math.cos(a) * 9), Math.round(y - 7 + Math.sin(a) * 5), 2, 2);
    }
    if (look3 >= 3) {
      g2.fillStyle = SKIN;
      g2.fillRect(x - 11, y - 14, 2, 2);
      g2.fillStyle = "#6f86b4";
      g2.fillRect(x - 10, y - 12, 2, 4);
    }
    const ex = Math.floor(w * 0.34);
    g2.fillStyle = "#0d1416";
    for (let i = 0; i < w; i++) {
      const e = h - 30 - Math.floor(noise(i, 0, 24, 9) * 7);
      g2.fillRect(i, e, 1, h - e);
    }
    g2.save();
    g2.translate(ex, h - 32);
    g2.scale(2, 2);
    walker(g2, 0, 0, "up", 0, false, 0, true);
    if (look3 >= 3.4) {
      const up = Math.sin(t * 7) > 0 ? 1 : 0;
      g2.fillStyle = "#86996b";
      g2.fillRect(5, -13, 2, 6);
      g2.fillStyle = SKIN;
      g2.fillRect(5 + up, -16, 2, 3);
    }
    g2.restore();
  }
  function carving(g2, id) {
    const { width: w, height: h } = g2.canvas;
    g2.fillStyle = "#4b5158";
    g2.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (noise(x, y, 5, id) > 0.62) {
        g2.fillStyle = "#545b62";
        g2.fillRect(x, y, 1, 1);
      }
    }
    const cut = (x, y, a, b) => {
      g2.fillStyle = "#737b82";
      g2.fillRect(x + 1, y + 1, a, b);
      g2.fillStyle = "#23282d";
      g2.fillRect(x, y, a, b);
    };
    const hood = (x, y, full, dir = 1) => {
      cut(x + 2, y, 4, 1);
      cut(x + 1, y + 1, 6, 5);
      cut(x, y + 6, 8, 9);
      cut(x + 1, y + 15, 2, 2);
      cut(x + 5, y + 15, 2, 2);
      g2.fillStyle = "#5b6269";
      g2.fillRect(x + 3, y + 3, 2, 2);
      const lx = dir > 0 ? x + 10 : x - 6;
      cut(dir > 0 ? x + 8 : x - 2, y + 8, 3, 1);
      cut(lx, y + 9, 5, 6);
      g2.fillStyle = full ? "#e6cf98" : "#5b6269";
      g2.fillRect(lx + 1, y + 10, 3, 4);
    };
    const stone = (x, y, r, lit) => {
      for (let i = -r; i <= r; i++) cut(x + i, y - Math.round(Math.sqrt(r * r - i * i) * 1.2), 1, Math.round(Math.sqrt(r * r - i * i) * 1.2) + 1);
      g2.fillStyle = lit ? "#e6cf98" : "#5b6269";
      g2.fillRect(x - 1, y - r, 3, 3);
    };
    const by = h - 8;
    if (id === 0) {
      stone(46, by, 8, false);
      hood(18, by - 17, true);
      g2.fillStyle = "#e6cf98";
      g2.fillRect(37, by - 12, 2, 2);
    }
    if (id === 1) {
      hood(12, by - 17, false);
      for (let i = 0; i < 4; i++) cut(34, by - 16 + i * 5, 26, 2);
      g2.fillStyle = "#e6cf98";
      g2.fillRect(45, by - 9, 3, 3);
    }
    if (id === 2) {
      stone(32, by - 4, 9, true);
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (i / 8);
        const x = 32 + Math.cos(a) * 26;
        const y = by - 1 + Math.sin(a) * 3;
        cut(Math.round(x) - 1, Math.round(y) - 7, 3, 7);
        cut(Math.round(x) - 1, Math.round(y) - 10, 3, 2);
      }
    }
    if (id === 3) {
      hood(14, by - 17, false);
      cut(34, by - 6, 24, 2);
      cut(34, by - 10, 2, 10);
      cut(56, by - 6, 2, 6);
      cut(38, by - 10, 5, 4);
      cut(44, by - 8, 11, 2);
    }
    if (id === 4) {
      cut(4, by - 8, 56, 1);
      for (let i = -10; i <= 10; i++) {
        const r = Math.round(Math.sqrt(100 - i * i));
        g2.fillStyle = "#c9b27f";
        g2.fillRect(32 + i, by - 8 - r, 1, r);
      }
      cut(20, by - 13, 24, 1);
      for (let i = 0; i < 6; i++) {
        cut(44 + i * 3, by - 14 - i, 3, 1);
        cut(18 - i * 3, by - 14 - i, 3, 1);
      }
      for (const x of [4, 8, 53, 57]) cut(x, by - 22, 2, 5);
    }
    if (id === 5) {
      hood(12, by - 17, true);
      hood(44, by - 17, false, -1);
      g2.fillStyle = "#868e94";
      g2.fillRect(38, by - 9, 5, 7);
    }
    if (id === 6) {
      g2.fillStyle = "#2f343a";
      g2.fillRect(16, by - 5, 44, 5);
      for (let i = 0; i < 22; i++) cut(11 + (i > 11 ? 0 : 1), by - 22 + i, i > 5 ? 4 : 3, 1);
      stone(4, by, 4, true);
      for (let i = -10; i <= 10; i++) {
        const r = Math.round(Math.sqrt(100 - i * i));
        cut(44 + i, by - 6 - r, 1, r + 2);
      }
      for (const x of [37, 42, 47, 52]) cut(x, by - 4, 1, 4);
      g2.fillStyle = "#868e94";
      g2.fillRect(51, by - 11, 4, 4);
      g2.fillStyle = "#23282d";
      g2.fillRect(52, by - 10, 1, 1);
      g2.fillRect(54, by - 10, 1, 1);
    }
    if (id === 7) {
      cut(29, by - 17, 6, 1);
      cut(28, by - 16, 8, 6);
      cut(26, by - 10, 12, 9);
      g2.fillStyle = "#5b6269";
      g2.fillRect(30, by - 14, 4, 2);
      g2.fillRect(30, by - 5, 4, 4);
      g2.fillStyle = "#23282d";
      g2.fillRect(31, by - 4, 2, 2);
      for (const [x, y] of [[8, 0], [17, 2], [46, 2], [56, 0], [12, -9], [51, -9]]) {
        cut(x - 3, by - 5 + y, 7, 5);
        cut(x - 2, by - 6 + y, 5, 1);
        g2.fillStyle = "#e6cf98";
        g2.fillRect(x - 1, by - 4 + y, 1, 1);
        g2.fillRect(x + 1, by - 4 + y, 1, 1);
      }
    }
  }

  // src/plan.ts
  var floods = /* @__PURE__ */ new Map();
  function flood(s2) {
    const id = `${s2.place}|${s2.at}|${s2.lantern}|${[...s2.lit].sort().join("")}|${Object.keys(s2.flags).sort().join()}|${s2.place === "valley" ? s2.bales.join(" ") : ""}`;
    const known2 = floods.get(id);
    if (known2) return known2;
    const room = spread(s2);
    if (floods.size > 5e4) floods.clear();
    floods.set(id, room);
    return room;
  }
  function spread(s2) {
    const seen = /* @__PURE__ */ new Set([key(s2.at)]);
    const open = [s2.at];
    const known2 = /* @__PURE__ */ new Map();
    const read2 = (x, y) => {
      const k = key([x, y]);
      return known2.get(k) ?? known2.set(k, tile(s2, x, y)).get(k);
    };
    while (open.length) for (const { at } of steps(s2, open.pop(), void 0, void 0, true, read2)) if (!seen.has(key(at))) {
      seen.add(key(at));
      open.push(at);
    }
    return seen;
  }
  var nameOf = (s2, room) => [s2.place, Math.min(...room), s2.lantern, [...s2.lit].sort().join(""), Object.keys(s2.flags).sort().join(","), [...s2.carvings].sort().join(""), s2.bales.join(" ")].join("|");
  var AROUND = [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0]];
  function moves(s2, room = flood(s2)) {
    const out2 = [];
    const add = (kind, id, name, what, f, every = false) => {
      for (const [dx, dy] of AROUND) {
        const from = [what[0] + dx, what[1] + dy];
        if (!room.has(key(from))) continue;
        const to = f({ ...s2, at: from });
        if (to) out2.push({ name, what, from, kind, id, to });
        if (!every) return;
      }
    };
    for (const c of cupsHere(s2)) {
      const verb = isLit(s2, c.id) ? "take" : c.gift ? "give" : "light";
      add("cup", c.id, `${verb} ${c.name}`, c.at, (t) => {
        const to = useCup(t, c.id);
        return to && sceneOver(to);
      }, true);
    }
    for (const v of PLACES[s2.place].ways) {
      if (room.has(key(v.at))) out2.push({ name: `go: ${v.name}`, what: v.at, from: v.at, kind: "way", id: v.to, to: through(s2, v) });
    }
    const flag = (k) => (t) => ({ ...t, flags: { ...t.flags, [k]: true } });
    if (s2.place === "clearing") {
      if (!s2.flags.shy) add("light", "shy", "catch the shy light", [11, 27], (t) => catchLight(t, "shy"));
      if (!s2.flags.bait && isLit(s2, "A")) add("light", "bait", "take the baited light", BAITED, (t) => catchLight(t, "bait"));
      if (!s2.flags.ladder) add("ladder", "ladder", "kick down the ladder", [18, 3], flag("ladder"));
    }
    if (s2.place === "mill" && !s2.flags.weir) add("light", "weir", "take the weir light", WEIR, (t) => catchLight(t, "weir"));
    if (s2.place === "underroot") {
      if (!s2.flags.copy && room.has(key(HALL.enter))) {
        out2.push({ name: "catch the copycat", what: HALL.rings.you, from: HALL.rings.you, kind: "light", id: "copy", to: catchLight({ ...s2, at: HALL.rings.you, copy: HALL.light }, "copy") });
      }
      if (s2.flags.copy && !s2.flags.barefoot) add("person", "tansy", "talk to Tansy", [7, 14], flag("barefoot"));
    }
    if (s2.place === "valley" && !s2.flags.end) add("person", "other", "sit down by the other Lantern", [12, 2], flag("end"));
    for (const c of PLACES[s2.place].carvings) {
      if (!s2.carvings.includes(c.id)) add("carving", String(c.id), `carving ${c.id}`, c.at, (t) => ({ ...t, carvings: [...t.carvings, c.id] }));
    }
    return out2;
  }
  function plan(s2, done, carvings = false) {
    const room = flood(s2);
    const seen = /* @__PURE__ */ new Set([nameOf(s2, room)]);
    const far2 = (m) => Math.hypot(m.what[0] - s2.at[0], m.what[1] - s2.at[1]);
    const allowed = (t, r) => moves(t, r).filter((m) => carvings || m.kind !== "carving");
    let front = allowed(s2, room).sort((a, b) => far2(a) - far2(b)).map((m) => [m]);
    while (front.length) {
      const hit = front.find((w) => done(w[w.length - 1].to));
      if (hit) return hit;
      const next2 = [];
      for (const way of front) {
        const t = way[way.length - 1].to;
        const r = flood(t);
        const id = nameOf(t, r);
        if (seen.has(id)) continue;
        seen.add(id);
        for (const m of allowed(t, r)) next2.push([...way, m]);
      }
      front = next2;
    }
    return [];
  }

  // src/lead.ts
  var STORY = ["shy", "bait", "orrel", "weir", "copy", "barefoot", "wheel", "seen", "end", "ladder"];
  var known = /* @__PURE__ */ new Map();
  function valley3(s2) {
    if (s2.place !== "valley") return plan(s2, (t) => t.place === "valley");
    const over2 = (t, at) => !!t.flags.end || t.place === "valley" && flood(t).has(key(at));
    const next2 = VALLEY_STEPS.find((at) => !over2(s2, at));
    return plan(s2, (t) => next2 ? over2(t, next2) : !!t.flags.end);
  }
  function step(s2) {
    const flag = STORY.find((f) => !(f === "wheel" ? s2.flags.wheel || s2.flags.root : s2.flags[f]));
    if (!flag && s2.carvings.length === 8) return null;
    const id = nameOf(s2, flood(s2));
    if (known.has(id)) return known.get(id);
    const way = flag === "end" ? valley3(s2) : flag ? plan(s2, (t) => !!t.flags[flag]) : plan(s2, (t) => t.carvings.length > s2.carvings.length, true);
    known.set(id, way[0] ?? null);
    for (let i = 1; i < way.length; i++) known.set(nameOf(way[i - 1].to, flood(way[i - 1].to)), way[i]);
    return way[0] ?? null;
  }
  function next(s2, shy2) {
    const m = step(s2);
    if (!m) return null;
    if (m.id === "shy") return shy2 ?? m.what;
    if (m.kind !== "cup") return m.what;
    const stand = closest(walkFrom(s2), m.what).at;
    if (same(stand, m.from)) return m.what;
    const after = (at) => {
      const t = { ...m.to, at };
      return nameOf(t, flood(t));
    };
    return after(stand) === after(m.from) ? m.what : m.from;
  }
  var glimmer = (seconds) => Math.max(3, 10 - seconds * 0.08);

  // src/map.ts
  var Q = 3;
  var TALL = {
    size: [162, 282],
    rope: [97, 2],
    at: { valley: [2, 22, 26 * Q], clearing: [5, 177, 24 * Q], mill: [82, 63, 26 * Q], underroot: [82, 194, 26 * Q] }
  };
  var WIDE = {
    size: [326, 146],
    rope: [99, 116],
    at: { valley: [2, 26, 26 * Q], underroot: [84, 26, 26 * Q], clearing: [167, 26, 24 * Q], mill: [246, 26, 26 * Q] }
  };
  var INK = {
    clearing: { land: "#4f7354", wet: "#34456a" },
    mill: { land: "#55806c", wet: "#256672" },
    underroot: { land: "#7a5f43", wet: "#2b2228" },
    valley: { land: "#a87b5c", wet: "#4a3d7c" }
  };
  function drawMap(g2, save2, { size, at, rope }) {
    g2.clearRect(0, 0, ...size);
    const dashed = (x, y, w, h) => {
      g2.fillStyle = "#6f688c";
      for (let i = 0; i < w; i += 6) {
        g2.fillRect(x + i, y, 3, 1);
        g2.fillRect(x + i, y + h - 1, 3, 1);
      }
      for (let i = 0; i < h; i += 6) {
        g2.fillRect(x, y + i, 1, 3);
        g2.fillRect(x + w - 1, y + i, 1, 3);
      }
    };
    for (const id of PLACE_ORDER) {
      const p = PLACES[id];
      const [ox, oy, w] = at[id];
      if (!save2.been.includes(id)) {
        dashed(ox + 12, oy + 14, w - 24, 50);
        continue;
      }
      const s2 = { ...save2.state, place: id };
      p.rows.forEach((row, y) => [...row].forEach((ch, x) => {
        if (save2.seen[id][y * row.length + x] !== "1") return;
        const k = ground(s2, x, y);
        if (k === "#") return;
        g2.fillStyle = k === "~" || k === "water" || k === "_" || k === "hollow" ? INK[id].wet : k === "^" || k === "cliff" || k === "ladder" ? "#5d616b" : ch === "H" ? "#3d394b" : ch === "o" ? "#5b6269" : k === "gate" ? "#513a42" : k === "moss" ? "#8fb271" : INK[id].land;
        g2.fillRect(ox + x * Q, oy + y * Q, Q, Q);
      }));
      const dot = (x, y, c, r = 1) => {
        if (save2.seen[id][y * p.rows[0].length + x] !== "1") return;
        g2.fillStyle = "#17142a";
        g2.fillRect(ox + x * Q - r - 1, oy + y * Q - r - 1, Q + 2 * r + 2, Q + 2 * r + 2);
        g2.fillStyle = c;
        g2.fillRect(ox + x * Q - r, oy + y * Q - r, Q + 2 * r, Q + 2 * r);
      };
      for (const c of p.carvings) if (save2.state.carvings.includes(c.id)) dot(...c.at, "#c9b9d8", 0);
      for (const v of p.ways) dot(...v.at, "#d9c9a8", 0);
      for (const c of p.cups) if (c.id !== "O") dot(...c.at, isLit(s2, c.id) || c.id === "Z" && s2.flags.seen ? "#ffd996" : "#8a929a");
      if (save2.state.place === id) {
        const [x, y] = save2.state.at;
        g2.fillStyle = "#17142a";
        g2.fillRect(ox + x * Q - 3, oy + y * Q - 4, 9, 11);
        g2.fillStyle = "#4c5c44";
        g2.fillRect(ox + x * Q, oy + y * Q - 3, 3, 3);
        g2.fillStyle = "#eddcb2";
        g2.fillRect(ox + x * Q + 1, oy + y * Q - 1, 1, 1);
        g2.fillStyle = "#b5cc94";
        g2.fillRect(ox + x * Q - 1, oy + y * Q, 5, 5);
      }
    }
    if (save2.state.flags.end) {
      dashed(...rope, 48, 24);
      const [x, y] = [rope[0] + 24, rope[1] + 19];
      for (let i = 0; i <= 9; i++) {
        const half = Math.round(Math.sqrt(81 - i * i));
        g2.fillStyle = "#ffd996";
        g2.fillRect(x - half, y - i, half * 2, 1);
      }
      g2.fillStyle = "#7a4636";
      g2.fillRect(x - 14, y - 2, 28, 1);
      g2.fillRect(x - 9, y - 4, 18, 1);
    }
  }

  // src/save.ts
  var KEY = "long-dusk:save";
  var SOUND = "long-dusk:sound";
  var blank = (id) => "0".repeat(PLACES[id].rows.length * PLACES[id].rows[0].length);
  var newSave = () => ({
    v: 1,
    state: fresh(),
    seen: { clearing: blank("clearing"), mill: blank("mill"), underroot: blank("underroot"), valley: blank("valley") },
    been: ["clearing"],
    met: [],
    seconds: 0
  });
  var xy = (v) => Array.isArray(v) && v.length === 2 && v.every(Number.isInteger);
  function read(text) {
    if (!text) return null;
    try {
      const got2 = JSON.parse(text);
      const s2 = got2.state;
      if (got2.v !== 1 || !s2 || !(s2.place in PLACES) || !xy(s2.at) || !xy(s2.copy)) return null;
      if (!Number.isInteger(s2.lantern) || s2.lantern < 0 || s2.lantern > 4 || !Array.isArray(s2.lit) || !Array.isArray(s2.carvings)) return null;
      const base2 = newSave();
      let state = { ...base2.state, ...s2, flags: { ...s2.flags } };
      const dry = (b) => xy(b) && ".~".includes(PLACES.valley.rows[b[1]]?.[b[0]] ?? "#");
      if (!Array.isArray(state.bales) || state.bales.length !== BALES.length || !state.bales.every(dry)) state.bales = BALES;
      state.stars = STARS.map((t) => t.place).filter((p) => Array.isArray(s2.stars) && s2.stars.includes(p));
      if (isLit(state, "Z") && (state.place !== "clearing" || state.at[1] > 3 || state.flags.ladder)) state = sceneOver(state);
      if (tile(state, state.at[0], state.at[1]) !== "walk") {
        const way = PLACES[state.place].ways[0];
        const door = PLACES[way.to].ways.find((w) => w.to === state.place);
        state.at = closest(walkFrom({ ...state, at: door.land }), state.at).at;
      }
      const out2 = PLACES[state.place].ways.find((w) => w.at[0] === state.at[0] && w.at[1] === state.at[1]);
      if (out2) state.at = PLACES[out2.to].ways.find((w) => w.to === state.place).land;
      delete state.dizzy;
      if (!state.flags.copy) {
        const [x, y] = state.at;
        if (state.place === "underroot" && y >= HALL.y0) {
          if (!inHall([x, y])) state.at = HALL.enter;
          if (!inHall([x, y]) || state.copy[0] < HALL.far || state.copy[0] > HALL.x1) state.copy = across(state.at);
        } else state.copy = HALL.light;
      }
      const seen = { ...base2.seen };
      for (const id of Object.keys(seen)) if (got2.seen?.[id]?.length === seen[id].length) seen[id] = got2.seen[id];
      return {
        ...base2,
        state,
        seen,
        been: Array.isArray(got2.been) ? got2.been : [state.place],
        // Nobody gets to the ledge without a hop, so an older save needn't be shown one.
        met: [.../* @__PURE__ */ new Set([...Array.isArray(got2.met) ? got2.met : [], ...state.flags.seen ? ["hop"] : []])],
        seconds: Number(got2.seconds) || 0
      };
    } catch {
      return null;
    }
  }
  var load = () => {
    try {
      return read(localStorage.getItem(KEY));
    } catch {
      return null;
    }
  };
  var store = (s2) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(s2));
    } catch {
    }
  };
  var forget = () => {
    try {
      localStorage.removeItem(KEY);
    } catch {
    }
  };
  var soundWanted = () => {
    try {
      return localStorage.getItem(SOUND) === "on";
    } catch {
      return false;
    }
  };
  var soundChosen = () => {
    try {
      return localStorage.getItem(SOUND) !== null;
    } catch {
      return false;
    }
  };
  var keepSound = (on2) => {
    try {
      localStorage.setItem(SOUND, on2 ? "on" : "off");
    } catch {
    }
  };

  // src/sound.ts
  var ac = null;
  var out = null;
  var drone = [];
  var held = 0;
  var air = "walk";
  var here = "clearing";
  var on = false;
  var SCALE = [220, 246.9, 277.2, 329.6, 370, 440, 493.9, 554.4, 659.3];
  var HUM = {
    clearing: [110, 165.4, 220, 277.2, 329.6, 440],
    mill: [123.5, 185.6, 246.9, 293.7, 370, 493.9],
    underroot: [82.4, 123.9, 164.8, 207.7, 246.9, 329.6],
    valley: [92.5, 138.9, 220, 277.2, 370, 554.4]
  };
  function sound(want2, place) {
    on = want2;
    if (!on) {
      if (ac && out) out.gain.setTargetAtTime(0, ac.currentTime, 0.1);
      return;
    }
    if (!ac) {
      ac = new AudioContext();
      out = ac.createGain();
      out.gain.value = 0;
      out.connect(ac.destination);
      const low = ac.createBiquadFilter();
      low.type = "lowpass";
      low.frequency.value = 480;
      low.connect(out);
      drone = [0, 1, 2, 3, 4, 5].map((i) => {
        const o = ac.createOscillator();
        const g2 = ac.createGain();
        o.type = i < 2 ? "triangle" : "sine";
        g2.gain.value = i < 2 ? 0.035 : 0;
        o.connect(g2).connect(low);
        o.start();
        return { o, g: g2 };
      });
    }
    void ac.resume();
    out.gain.setTargetAtTime(1, ac.currentTime, 0.3);
    hum(place);
    mix();
  }
  function hum(place) {
    here = place;
    if (!ac) return;
    drone.forEach((d, i) => d.o.frequency.setTargetAtTime(HUM[place][i], ac.currentTime, 0.6));
  }
  function mix() {
    if (!ac) return;
    drone.forEach((d, i) => {
      const low = i < 2;
      const v = air === "hush" ? low ? 0.012 : 0 : air === "wide" ? 0.03 : low ? 0.035 : i - 2 < held ? 0.022 : 0;
      d.g.gain.setTargetAtTime(v, ac.currentTime, air === "hush" ? 0.25 : 0.9);
    });
  }
  function layers(n) {
    held = n;
    mix();
  }
  function mood(to) {
    air = to;
    hum(here);
    mix();
  }
  var rest = (hidden) => {
    if (ac) void (hidden ? ac.suspend() : on ? ac.resume() : void 0);
  };
  function note(f, when = 0, len = 0.5, vol = 0.06) {
    if (!on || !ac || !out) return;
    const t = ac.currentTime + when;
    const o = ac.createOscillator();
    const g2 = ac.createGain();
    o.frequency.value = f;
    g2.gain.setValueAtTime(0, t);
    g2.gain.linearRampToValueAtTime(vol, t + 0.02);
    g2.gain.exponentialRampToValueAtTime(1e-4, t + len);
    o.connect(g2).connect(out);
    o.start(t);
    o.stop(t + len + 0.05);
  }
  var run = (ix, gap, len, vol = 0.055) => ix.forEach((i, k) => note(SCALE[i], k * gap, len, vol));
  var LIGHTS = [2, 5, 7, 8];
  var blip = {
    tap: () => note(SCALE[4], 0, 0.18, 0.02),
    step: (n) => note(SCALE[n % 5] / 2, 0, 0.09, 0.012),
    hop: (n) => note(SCALE[(n + 3) % 9], 0, 0.3, 0.035),
    // Every light has its own note, so four of them make the chord.
    place: (n = 1) => run([LIGHTS[(n - 1) % 4] - 2, LIGHTS[(n - 1) % 4]].map((i) => Math.max(0, i)), 0.09, 1.6),
    take: () => run([5, 2, 0], 0.07, 0.7, 0.045),
    caught: (n = 1) => run(LIGHTS.slice(0, Math.max(1, n)), 0.1, 1.5),
    bump: () => {
      note(98, 0, 0.16, 0.05);
      note(147, 0.03, 0.1, 0.02);
    },
    talk: (who) => note(who === "orrel" ? 110 : who === "tansy" ? 554.4 : who === "other" ? 370 : 293.7, 0, 0.14, 0.03),
    carving: (n = 1) => run([4, 3, ...LIGHTS.slice(0, Math.max(0, n - 2))], 0.14, 1),
    /** One of the small ones, out of the grass. */
    little: (n) => note(740 * [1, 1.125, 1.25, 1.5, 1.25, 1.667, 2][n % 7], 0, 0.12, 0.018),
    /** A Bale getting up, step by step, and settling down again. */
    bale: () => {
      note(92.5, 0, 0.5, 0.05);
      note(110, 0.35, 0.3, 0.03);
      note(82.4, 0.8, 0.9, 0.045);
    },
    /** A star that stays: high, and a long time going. */
    star: (n) => [1, 1.5, 2].slice(0, n).forEach((k, i) => note(880 * k, i * 0.32, 2.6, 0.02)),
    no: () => note(165, 0, 0.22, 0.03),
    great: () => run([0, 2, 3, 5, 7, 8], 0.14, 2.2)
  };

  // src/story.ts
  var IN = { clearing: "in the clearing", mill: "at the mill", underroot: "in Underroot", valley: "in the valley" };
  var and = (list) => list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}` : list[0] ?? "";
  function lightsOut(s2) {
    const out2 = [];
    let many = false;
    for (const id of PLACE_ORDER) {
      const names = PLACES[id].cups.filter((c) => s2.lit.includes(c.id) && !c.gift && c.id !== "Z").map((c) => c.name);
      if (!names.length) continue;
      many || (many = names.length > 1);
      const short = names.length > 1 && names.every((n) => n.endsWith(" stone"));
      out2.push(`the ${and(short ? names.map((n) => n.slice(0, -6)) : names)}${short ? " stones" : ""} ${id === s2.place ? "here" : IN[id]}`);
    }
    if (!out2.length) return "";
    return `You left ${many || out2.length > 1 ? "lights" : "one"} in ${and(out2)}.`;
  }
  function carvingsLeft(s2) {
    const out2 = PLACE_ORDER.map((id) => [PLACES[id].carvings.filter((c) => !s2.carvings.includes(c.id)).length, IN[id]]).filter(([n]) => n > 0);
    return `Still to find: ${out2.map(([n, where]) => `${n === 1 ? "one" : "two"} ${where}`).join(", ")}.`;
  }
  function firstStep(s2) {
    const m = step(s2);
    if (!m) return "";
    if (m.kind === "cup") return isLit(s2, m.id) ? `First take the light from the ${findCup(m.id).name}.` : `First put a light in the ${findCup(m.id).name}.`;
    if (m.kind === "way") return `Next, look ${IN[m.id]}.`;
    return "You can walk to the one here.";
  }
  function goal(s2, been) {
    const f = s2.flags;
    if (!f.shy) return ["The light by the pond is shy.", "It runs from anyone who moves.", "Walk close, then stand still and wait."];
    if (!f.bait && !s2.lit.includes("A")) return ["The stone by the brook has a hole for a light.", "Tap the stone to put your light in it."];
    if (!f.bait) return ["Somebody came to look.", "Tap the light beside the stone."];
    if (!f.orrel) return ["The biggest stone is asleep.", "A light would wake it.", "You have two lights. The moss over the brook needs one of them."];
    if (!f.weir) {
      if (!been.includes("mill")) return ["The thorns have opened.", "Take the path to the right of the big stone."];
      return ["The stone in the river moves the water.", "Lit, you can cross below it. Dark, you can cross above it.", "You can reach it from both sides."];
    }
    if (!f.copy) {
      const moths2 = ["Moths love a lit stone.", "They fill the path down. Give them somewhere else to be.", "There is a stone on the far bank."];
      if (!been.includes("underroot")) return isLit(s2, "F") ? ["The moths have left the path.", "Follow it down."] : moths2;
      const toHall = (at) => closest(walkFrom({ ...s2, place: "underroot", at }), HALL.enter).off <= 1.01;
      if (s2.place === "underroot" && s2.lantern === 0 && !toHall(s2.at)) {
        return ["Too dark. Fetch a light.", "A stone gives back what you put in.", lightsOut(s2)].filter(Boolean);
      }
      if (s2.lantern > 0) return ["The snail won\u2019t move for a light.", "It means the lights you carry, too.", "A stone can look after them for a while."];
      if (s2.place !== "underroot") {
        if (!isLit(s2, "F")) return moths2;
        if (!PLACES.underroot.ways.some((w) => toHall(PLACES[w.to].ways.find((v) => v.to === "underroot").land))) return ["Underroot is dark. Bring a light.", "There is a stone down there to put it in.", lightsOut(s2)].filter(Boolean);
        return ["Go back down to Underroot.", "The snail lets you past when you carry no light."];
      }
      if (!inHall(s2.at)) return s2.at[0] >= SNAIL[0] ? ["The snail is out of the way.", "Go on, down and to the left."] : ["There is a way down, by the big root.", "Go and see who lives there."];
      return ["It is your mirror image. There are two rings.", "When you go left, it goes right.", "The pillar can hold it back while you walk on."];
    }
    if (!f.barefoot) return ["Go and tell Tansy.", "Tansy sits by the big root, on the left in Underroot."];
    if (!f.wheel && !f.root) {
      return [
        "Only one can have a light: the wheel, or the root.",
        "Mirren\u2019s wheel is at the mill. Tansy\u2019s root is in Underroot.",
        s2.lantern < 1 && s2.lit.length ? `Your lantern is empty. ${lightsOut(s2)}` : "Take a light to the one you choose."
      ];
    }
    if (!f.seen) {
      if (s2.lantern < 3 && s2.lit.length > 1) return ["The ledge above the clearing. Bring three lights.", `You carry ${["none", "one", "two"][s2.lantern]}.`, lightsOut(s2)].filter(Boolean);
      return ["There is a stone on the ledge, above the clearing.", f.wheel ? "A flat stone shows in the pond now, below the cliff." : "The root has grown into the pond, below the cliff.", "You can hop from there."];
    }
    if (!f.end) return valleyHints(s2, been);
    if (!f.ladder) return ["The ledge has a rope ladder.", "It is rolled up at the right end of the ledge."];
    if (s2.carvings.length < 8) return [`Carvings: ${s2.carvings.length} of 8. Stand still, and see where the moths go.`, carvingsLeft(s2), firstStep(s2)].filter(Boolean);
    return ["You found them all.", "The way on is still being written."];
  }
  function valleyHints(s2, been) {
    if (s2.place !== "valley") {
      return been.includes("valley") ? ["Go back to the valley.", "The way down starts on the ledge above the clearing."] : ["Somebody is out there. Go after them.", "There is a way down behind the ledge, at the left end."];
    }
    const part = s2.at[1] > VALLEY_BANKS[0] ? 0 : s2.at[1] > VALLEY_BANKS[1] ? 1 : s2.at[1] > VALLEY_BANKS[2] ? 2 : 3;
    if (part === 3) return ["They are waiting at the top.", "Go and sit with them."];
    const far2 = key(VALLEY_STEPS[part]);
    const kept2 = s2.lit.filter((id) => findCup(id).gift);
    const open = flood({ ...s2, lantern: s2.lantern + s2.lit.length - kept2.length, lit: kept2 }).has(far2);
    if (open) {
      const first = ["The gap is free, and the brook is three wide.", "You can land on a Bale\u2019s back.", "The Bale lies below the way up. Its back is dry."][part];
      if (!flood(s2).has(far2)) return [first, "Your lights can come out of the stones again.", lightsOut(s2)].filter(Boolean);
      return [first, ["You can hop that far now.", "From there you can hop to the far side.", "Land on it, and hop on from there."][part]];
    }
    const lies = s2.bales[part];
    const last2 = (stone2, line3) => isLit(s2, stone2) ? "A Bale sets off when a light goes in. You can take one out and put it back." : s2.lantern === 0 ? `Your lantern is empty. ${lightsOut(s2)}` : line3;
    if (part === 0) return ["Somebody big sleeps in the gap.", "Bales don\u2019t like light. They walk where it is dark.", last2("K", "A lit stone gives the tall stone beside it a long shadow.")];
    if (part === 1) {
      if (same(lies, BALES[1])) return ["There is a Bale in the pond. Its back is dry.", "It lies too near this side to help you over.", last2("S", "Which shadow would fall on it?")];
      if (lies[0] < BALES[1][0]) return ["The Bale lies at the left now. The way over is at the right.", "It goes to the far end of a shadow.", last2("P", "Which shadow would send it back?")];
      return ["The Bale has come up the pond.", "The two stones there throw shadows sideways.", last2("P", "Look where each shadow ends, and what you could hop to from there.")];
    }
    const [stone, line2] = lies[0] >= 16 ? lies[1] < 9 ? ["B", "One more shadow, across the top."] : ["J", "Which shadow goes up the right side?"] : lies[1] < 13 ? ["N", "The middle stone, out in the pond, can hold a light too."] : lies[0] > 10 ? ["D", "Which shadow goes up the middle?"] : ["V", "Which shadow would fall on it where it lies now?"];
    return ["The way up is at the top left. The Bale could be your last step there.", "It goes to the end of a shadow, and the next shadow has to find it there.", last2(stone, line2)];
  }
  function talk(who, s2, met) {
    const f = s2.flags;
    if (who === "orrel") {
      if (!f.orrel) return [];
      if (f.seen) return ["You saw them too."];
      if (f.wheel) return ["It squeaks. Good."];
      if (f.root) return ["So that is quiet."];
      if (f.barefoot) return ["No shoes. Good."];
      return ["Mm. Slowly."];
    }
    if (who === "other") return f.end ? ["Rest first.", "Then the rope."] : [];
    if (who === "mirren") {
      if (f.wheel) return met ? ["Here. Still warm."] : ["Listen to it!"];
      if (f.root) return ["Bread can wait."];
      if (f.barefoot) return ["My wheel is cold."];
      if (f.weir) return ["There are more below."];
      return ["No morning, no bread."];
    }
    if (f.root) return ["Shh\u2026"];
    if (f.wheel) return ["Shh. It hums them to sleep."];
    if (f.barefoot) return ["They miss their night-light."];
    if (f.copy) return ["Shoes off. The moss likes it.", "They miss their night-light."];
    return met ? ["It does what I do!"] : ["Shh. They can\u2019t sleep."];
  }
  var ORREL_WAKES = ["Is it morning?", "No? Then keep it, little one."];
  var TOGETHER = ["You came.", "Oh. Hello."];
  var GIFT = {
    ask: "Only one of them can have a light. This one?",
    yes: "Give",
    no: "Not yet",
    wheel: { who: "mirren", text: "Oh!" },
    root: { who: "tansy", text: "Goodnight." }
  };
  var FIRST = "Tap where you want to go.";
  var CARVINGS = [
    "A hooded figure with a lantern, taking a light out of a stone.",
    "Somebody in a hood, tucking a light in behind a small dam.",
    "A ring of people round one big stone, holding on to each other.",
    "Somebody in a hood sits by a small bed. The lantern is shut.",
    "The sun, halfway down, with a rope round it and many hands on the rope.",
    "Two hooded figures, facing each other. One lantern is full and one is empty.",
    "A lit stone throws a long shadow, and somebody big and shaggy walks in it.",
    "Somebody in a hood shuts their lantern. Small ones with bright eyes sit all around."
  ];
  var TOP = [
    "You sit side by side in the grass, and the small ones sit with you.",
    "Far off, the sun lies on the edge of the world. A rope goes round it, and tiny people hold both ends."
  ];
  var VALLEY = [
    "From the ledge you can see over the trees. All the stones out there are dark.",
    "All but one. Somebody in a hood stands beside it, with a lantern.",
    "They take the light out of the stone.",
    "Then they look up at you, and lift a hand. You wave back."
  ];
  var TOLD = {
    asleep: "A very old stone, fast asleep, with a hole for a light in its forehead.",
    empty: "It has a hole for a light. Your lantern is empty.",
    dark: "It is too dark there with an empty lantern.",
    snail: "The snail in the doorway does not move for anyone who carries a light.",
    moths: "Moths fill the path. They like lit stones better.",
    mothsGone: "The moths have flown to the lit stone.",
    water: "Too wide to step over.",
    tooWide: "Too wide, even with all your lights. A light in a stone might help.",
    keeps: "It does not take a light now.",
    either: "A picture: one light, between the mill wheel and Tansy\u2019s root. Whichever you give it to will keep it.",
    gaveWheel: "You gave your light to the mill wheel.",
    gaveRoot: "You gave your light to Tansy\u2019s root.",
    bale: "Something big and shaggy lies in the way, eyes shut. It does not walk where it is light.",
    baleWalks: "The tall stone throws a long shadow. Something big and shaggy gets up, walks to the end of it, and lies down.",
    shadow: "The tall stone beside it throws a long shadow.",
    ahead: "Somebody in a hood hurries on ahead, with a lantern full of light. The big shaggy one in the grass shuffles away from it, into the gap.",
    other: "The other one with a lantern sits alone at the top. All around, small eyes keep away from the light.",
    other2: "They sit beside you. Their lantern is shut, and the small ones stay close.",
    edge: "Behind the ledge, at the left end, a way leads down the other side.",
    together: "You sit down. They shut their lantern. It gets dark and soft, and the small ones come out of the grass.",
    all: "You have found all eight. Eight small lights circle your lantern.",
    over: "It hovers over the water.",
    bump: "It walked into the pillar and stayed behind.",
    ring: "You stand on your ring.",
    rings: "You both stand on a ring. Its light comes over to you.",
    taken: "Someone like you takes a light out of the stone, and runs.",
    barefoot: "Your shoes are off. Moss grows under your feet: you can cross gaps as wide as the lights you carry.",
    wheel: "The wheel turns, and the windows of the mill light up. Its hum goes down through the roots, and behind the small doors they fall asleep.",
    root: "The root glows, and behind the small doors they fall asleep.",
    ladder: "A rope ladder, rolled up at the top.",
    ladderDown: "The rope ladder is down.",
    brambles: "Thorns block the path.",
    open: "The thorns open.",
    star: "A star comes up in the water, shines round your feet, and stays.",
    waterLights: "The water here is still, and full of small lights.",
    waterDark: "The water here is still and dark.",
    puddleDark: "A puddle, just big enough to stand in. It is dark.",
    puddleLight: (dx, dy) => {
      const steps3 = [[Math.abs(dx), dx < 0 ? "left" : "right"], [Math.abs(dy), dy < 0 ? "up" : "down"]].filter(([n]) => n).map(([n, to]) => `${n} ${to}`);
      return `A puddle, just big enough to stand in, with one small light in it${steps3.length ? `: ${steps3.join(", ")}` : ""}.`;
    },
    puddleStar: "The star is still in its puddle.",
    joined: "Three stars shine in the pond. Thin lines of light join them, and small lights come up all around."
  };
  var carry = (n) => `You carry ${["no lights", "one light", "two lights", "three lights", "four lights"][n]}.`;
  var wide = (need, have) => `That gap takes ${need} lights. You carry ${have}.`;

  // src/main.ts
  var $ = (id) => document.getElementById(id);
  var stage = $("stage");
  var g = stage.getContext("2d");
  var calm = matchMedia("(prefers-reduced-motion: reduce)");
  var PACE = 5.4;
  var SHY_START = [11, 28];
  var OVER_BROOK = [9, 21];
  var save = load() ?? newSave();
  var s = save.state;
  var mode = "title";
  var VW = 195;
  var VH = 422;
  var scale = 2;
  var cam = { x: 0, y: 0 };
  var dark = sheet(1, 1);
  function resize() {
    const w = innerWidth;
    const h = innerHeight;
    scale = Math.max(2, Math.floor(Math.min(w / 190, h / 250)));
    VW = Math.ceil(w / scale);
    VH = Math.ceil(h / scale);
    stage.width = VW;
    stage.height = VH;
    stage.style.width = `${VW * scale}px`;
    stage.style.height = `${VH * scale}px`;
    g.imageSmoothingEnabled = false;
    dark = sheet(VW, VH);
    aim(1);
  }
  var base;
  var over;
  var before = null;
  function repaint(from) {
    const old = base;
    ({ base, over } = paint(scene && !scene.taken ? { ...s, lit: [...s.lit, "H"] } : s));
    before = from && old && !calm.matches ? { base: old, x: from[0] * T + 8, y: from[1] * T + 8, r: 0 } : null;
  }
  var cover = 0;
  function covered(el) {
    cover = el ? el.getBoundingClientRect().top : 0;
  }
  function aim(k) {
    const p = PLACES[s.place];
    const w = p.rows[0].length * T;
    const h = p.rows.length * T;
    const fit = (at, view2, size, a, b) => size + a + b <= view2 ? (size - view2) / 2 : Math.max(-a, Math.min(size + b - view2, at - view2 / 2));
    const [ex, ey] = scene ? SCENE.eye : ahead ? aheadEye() : rest2 ? [12.5, 2] : look2 ? look2.at : hallOn() && inHall(s.at) ? HALL_EYE : [me.x, me.y];
    const tall = s.place === "valley" ? -2.5 * T : 0;
    const tx = fit(ex * T + 8, VW, w, tall, tall);
    let ty = fit(ey * T + 4, VH, h, Math.ceil(104 / scale), Math.ceil(68 / scale));
    if (cover) ty = Math.max(ty, me.y * T + 26 - cover / scale);
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
  }
  var HALL_EYE = [9.5, 23];
  var hallOn = () => s.place === "underroot" && !s.flags.copy;
  var look2 = null;
  function glance(at, left = 1.7) {
    look2 = { at, left };
  }
  var me = {
    x: s.at[0],
    y: s.at[1],
    face: "down",
    phase: 0,
    lift: 0,
    from: s.at,
    step: null,
    t: 0,
    len: 1,
    path: [],
    first: true,
    last: true
  };
  var still = 0;
  var want = null;
  var pads = [];
  var ripples = [];
  var bursts = [];
  var flies = [];
  var bits = [];
  var thought = null;
  var late = {};
  var givenAt = -99;
  var bumped = -9;
  var gone = null;
  var empty = s.lantern ? 0 : 1;
  var sway = 0;
  var swayV = 0;
  var looked = 0;
  var time = 0;
  var turn = 0;
  var quiet = 0;
  var shy = { x: SHY_START[0], y: SHY_START[1] };
  var bait = { x: OVER_BROOK[0], y: OVER_BROOK[1] };
  var copy = { x: s.copy[0], y: s.copy[1] };
  var slug = { x: SNAIL[0], y: SNAIL[1] };
  var swarm = { x: 0, y: 0 };
  function stop() {
    me.path = [];
    want = null;
    follow2 = null;
  }
  function walkTo(at) {
    const w = walkFrom(s);
    const c = closest(w, at);
    me.path = pathTo(w, c.at);
    return c.off;
  }
  function goFor(t) {
    want = t;
    const w = walkFrom(s);
    if (t.kind === "cup" || t.kind === "person") {
      let best = null;
      let cheap = Infinity;
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const a = [t.at[0] + dx, t.at[1] + dy];
        const c = (w.cost.get(key(a)) ?? Infinity) + (dy < 0 ? 2.5 : 0);
        if (c < cheap) {
          best = a;
          cheap = c;
        }
      }
      me.path = pathTo(w, best ?? closest(w, t.at).at);
    } else me.path = pathTo(w, closest(w, t.at).at);
    if (!me.path.length && !me.step) arrive();
  }
  function beginStep() {
    const next2 = me.path.shift();
    if (!next2) return;
    if (herding().some((h) => [next2.at, ...next2.over, s.at].some((q) => Math.hypot(q[0] - h.x, q[1] - h.y) < 1.7 || same(q, h.to)))) {
      me.path.unshift(next2);
      return;
    }
    const kind = tile(s, next2.at[0], next2.at[1]);
    if (kind !== "walk") {
      me.path = [];
      return;
    }
    me.first = still > 0.05;
    me.last = !me.path.length && !follow2 && !down.size;
    me.from = s.at;
    me.step = next2;
    me.t = 0;
    const dx = next2.at[0] - s.at[0];
    const dy = next2.at[1] - s.at[1];
    me.len = next2.over.length ? 0.24 + next2.over.length * 0.13 : Math.hypot(dx, dy) / PACE * (me.first || me.last ? 1.25 : 1);
    me.face = Math.abs(dx) >= Math.abs(dy) && dx ? dx > 0 ? "right" : "left" : dy > 0 ? "down" : "up";
    if (hallOn()) {
      const c = copyStep(s, next2.at);
      s = c.s;
      if (c.bump) {
        bumped = time + me.len * 0.6;
        puff(s.copy, 5, "spark", 0.6);
        blip.bump();
        told(TOLD.bump);
      }
    }
    s.at = next2.at;
    still = 0;
  }
  var steps2 = 0;
  function landed() {
    const st = me.step;
    me.step = null;
    me.lift = 0;
    steps2++;
    if (st.over.length && !save.met.includes("hop")) save.met.push("hop");
    if (st.over.length) blip.hop(st.over.length);
    else if (steps2 % 2) blip.step(steps2 >> 1);
    look();
    if (s.flags.barefoot && !st.over.length && !calm.matches) puff([s.at[0], s.at[1] + 0.35], 2, "moss", 0.25);
    if (!me.path.length && !follow2 && !down.size && meet()) return;
    if (s.place === "clearing" && s.at[1] === 33) {
      stop();
      return;
    }
    if (s.place === "mill" && !s.flags.weir && beside(s.at, WEIR)) {
      got("weir", WEIR);
      return;
    }
    const way = PLACES[s.place].ways.find((v) => same(v.at, s.at));
    if (way) {
      travel(way);
      return;
    }
    if (time - keptAt > 1 || !me.path.length && !follow2) keep();
    if (!me.path.length && !follow2) {
      const said = $("told").textContent;
      arrive();
      if ($("told").textContent === said) stillWater();
    }
  }
  var waterSaid = /* @__PURE__ */ new Map();
  function stillWater(reach2 = 3) {
    const say2 = (what, text) => {
      if (waterSaid.get(what) === text) return false;
      waterSaid.set(what, text);
      told(text);
      return true;
    };
    const near = (x, y) => Math.abs(x - s.at[0]) + Math.abs(y - s.at[1]) <= reach2;
    const star2 = STARS.find((q) => q.place === s.place && near(...q.at));
    if (star2) {
      const here2 = s.stars.includes(s.place);
      if (say2(`${s.place} puddle`, here2 ? TOLD.puddleStar : s.lantern ? TOLD.puddleDark : TOLD.puddleLight(star2.at[0] - s.at[0], star2.at[1] - s.at[1]))) return;
    }
    const rows = PLACES[s.place].rows;
    if (!rows.some((row, y) => [...row].some((_, x) => near(x, y) && isStill(x, y)))) return;
    say2(`${s.place} water`, !s.lantern || s.place === "clearing" && s.stars.length === STARS.length ? TOLD.waterLights : TOLD.waterDark);
  }
  var isStill = (x, y) => s.place !== "mill" && ground(s, x, y) === "~" && !(s.place === "clearing" && y >= 20 && y <= 22);
  var joined = 0;
  function join(dt) {
    if (s.place !== "clearing" || s.stars.length < STARS.length) {
      joined = 0;
      return;
    }
    if (!joined) {
      if (mode !== "play" || Math.hypot(me.x - POND[0][0], me.y - POND[0][1]) > 6) return;
      blip.star(3);
      told(TOLD.joined);
    }
    joined = calm.matches ? 1 : Math.min(1, joined + dt / 4);
  }
  function starStays() {
    const p = starHere(s);
    if (!p) return;
    s = { ...s, stars: [...s.stars, p] };
    risen = time;
    told(TOLD.star);
    blip.star(s.stars.length);
    keep();
  }
  var risen = -99;
  function meet() {
    if (!hallOn() || !ringsMet(s)) return false;
    gone = { x: s.copy[0], y: s.copy[1], t: 0 };
    got("copy", [s.copy[0], s.copy[1] - 0.5]);
    return true;
  }
  function arrive() {
    if (want?.kind === "cup" && herding().length) return;
    const t = want;
    want = null;
    if (!t) return;
    const near = beside(s.at, t.at);
    if (t.kind !== "ground" && Math.abs(t.at[0] - me.x) + Math.abs(t.at[1] - me.y) > 0) {
      const dx = t.at[0] - me.x;
      const dy = t.at[1] - me.y;
      me.face = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? "right" : "left" : dy > 0 ? "down" : "up";
    }
    if (t.kind === "moths") {
      think("moths", TOLD.moths);
      return;
    }
    if (t.kind === "bale") {
      think("bale", TOLD.bale);
      return;
    }
    if (t.kind === "snail") {
      think("snail", TOLD.snail);
      return;
    }
    if (t.kind === "brambles") {
      told(TOLD.brambles);
      blip.no();
      puff([t.at[0], t.at[1]], 8, "spark", 0.6);
      glance([11, 13]);
      return;
    }
    if (t.kind === "light") {
      if (t.id === "bait" && !isLit(s, "A")) think("stone", TOLD.over);
      else if (t.id === "weir" && !near) think("water", TOLD.water);
      return;
    }
    if (t.kind === "ladder") {
      if (s.at[1] > 3 || !near) {
        think("later", TOLD.ladder);
        return;
      }
      s.flags.ladder = true;
      told(TOLD.ladderDown);
      blip.place();
      changed([18, 3]);
      glance([18, 5], 1.2);
      return;
    }
    if (!near) {
      why(t.at);
      return;
    }
    if (t.kind === "cup") useStone(t.id);
    if (t.kind === "person") chat(t.id);
    if (t.kind === "carving") readCarving(t.id);
  }
  var owned = () => s.lantern + s.lit.filter((k) => !findCup(k).gift && k !== "Z").length;
  function why(at) {
    if (s.flags.barefoot && tile(s, at[0], at[1]) === "gap") {
      const n = widthAt(s, at);
      if (n && n <= owned()) {
        reach(at);
        think("wide", wide(n, s.lantern), n, s.lantern);
      } else think("water", TOLD.water);
      return;
    }
    const by = blockedBy(s, at);
    if (by === "moths") {
      think("moths", TOLD.moths);
      return;
    }
    if (by === "bale") {
      think("bale", TOLD.bale);
      return;
    }
    if (by === "snail") {
      think("snail", TOLD.snail);
      return;
    }
    if (by === "dark" || s.lantern === 0 && !lamplit(s, at[0], at[1])) {
      think("empty", TOLD.dark);
      return;
    }
    if (s.flags.barefoot) {
      const need = strideFor(s, at);
      if (need !== null && need > owned()) {
        think("stone", TOLD.tooWide);
        return;
      }
      if (need !== null && need > s.lantern) {
        reach(at);
        think("wide", wide(need, s.lantern), need, s.lantern);
        return;
      }
    }
    const k = ground(s, at[0], at[1]);
    if (k === "~" || k === "water" || k === "_" || k === "hollow" || strideFor(s, at) !== null) think("water", TOLD.water);
  }
  var shown = 0;
  var nextDemo = 0;
  var demo = null;
  var DEMO = 2.6;
  function showHop(dt) {
    if (!s.flags.barefoot || save.met.includes("hop")) {
      demo = null;
      return;
    }
    if (demo && (demo.t += dt) < DEMO) return;
    demo = null;
    if (me.step || me.path.length || still < 0.5 || time < nextDemo) return;
    nextDemo = time + 0.5;
    const w = walkFrom(s, 0);
    let best = 5.5;
    for (const [k, c] of w.cost) {
      const from = [k % 64, Math.floor(k / 64)];
      if (c >= best) continue;
      const hop = steps(s, from).find((st) => st.over.length && !w.cost.has(st.at[1] * 64 + st.at[0]));
      if (hop) {
        best = c;
        demo = { from, to: hop.at, over: hop.over, t: 0 };
      }
    }
    if (demo && !shown++ && best > 2.5) glance([(demo.from[0] + demo.to[0]) / 2, demo.from[1]], 2.2);
  }
  function reach(at) {
    const dx = at[0] - s.at[0];
    const dy = at[1] - s.at[1];
    const way = Math.abs(dx) > Math.abs(dy) ? [[Math.sign(dx), 0], [0, Math.sign(dy)]] : [[0, Math.sign(dy)], [Math.sign(dx), 0]];
    for (const [ax, ay] of way) {
      if (!ax && !ay || tile(s, s.at[0] + ax, s.at[1] + ay) !== "gap") continue;
      for (let i = 1; i <= s.lantern && tile(s, s.at[0] + ax * i, s.at[1] + ay * i) === "gap"; i++) pads.push({ x: s.at[0] + ax * i, y: s.at[1] + ay * i, t: -0.12 * i });
      return;
    }
  }
  function travel(way) {
    const { to, land } = way;
    const veil = $("veil");
    veil.classList.add("is-on");
    stop();
    const held2 = mode;
    mode = "panel";
    setTimeout(() => {
      s = through(s, way);
      s.copy = HALL.light;
      put(land);
      quiet = 0;
      if (!save.been.includes(to)) save.been.push(to);
      repaint();
      look();
      aim(1);
      hum(to);
      keep();
      hud();
      $("place").textContent = PLACES[to].name;
      veil.classList.remove("is-on");
      mode = held2;
      told(PLACES[to].name);
      openScene();
    }, calm.matches ? 0 : 260);
  }
  function put(at) {
    s.at = at;
    me.x = at[0];
    me.y = at[1];
    me.step = null;
    me.path = [];
    still = 0;
    look2 = null;
    thought = null;
    flies = [];
    bits = [];
    gone = null;
    herd = [];
    fading = [];
    looked = 0;
    silence();
    const m = mothsAt(s);
    if (m) [swarm.x, swarm.y] = m;
    [slug.x, slug.y] = snailHome();
    [copy.x, copy.y] = s.copy;
    if (isLit(s, "A")) [bait.x, bait.y] = BAITED;
    else [bait.x, bait.y] = OVER_BROOK;
  }
  var snailHome = () => s.lantern > 0 ? SNAIL : [11.4, 12.6];
  function changed(from, wait = 0) {
    quiet = 0;
    save.state = s;
    repaint(from);
    if (before) before.r = -260 * wait;
    keep();
    hud();
  }
  var keptAt = 0;
  function keep() {
    if (away) return;
    keptAt = time;
    save.state = s;
    store(save);
  }
  function fly(a, b, home, then, len = 0.42, wait = 0) {
    if (calm.matches) {
      then?.();
      return;
    }
    flies.push({ a, b, t: -wait / len, len, high: 1 + Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.22, home, then });
  }
  function puff(at, n, kind, wide2 = 1) {
    if (calm.matches) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283;
      const v = kind === "spark" ? 0.8 + Math.random() * 1.6 : 0.1;
      bits.push({ x: at[0] + Math.cos(a) * 0.2 * wide2, y: at[1] + Math.sin(a) * 0.15 * wide2, vx: Math.cos(a) * v * wide2, vy: Math.sin(a) * v * 0.7 * wide2 - (kind === "spark" ? 0.5 : 0), t: 0, life: kind === "moss" ? 1.6 : 0.7 + Math.random() * 0.5, kind });
    }
  }
  function bloom(at) {
    bursts.push({ x: at[0], y: at[1], t: 0 });
    puff(at, 14, "spark");
  }
  function got(id, from) {
    s = catchLight(s, id);
    me.path = [];
    want = null;
    follow2 = null;
    changed();
    told(carry(s.lantern));
    if (id === "copy") {
      blip.great();
      told(`${TOLD.rings} ${carry(s.lantern)}`);
      bursts.push({ x: from[0], y: from[1], t: 0 });
    }
    fly(from, [me.x, me.y - 0.4], true, () => {
      bloom([me.x, me.y - 0.5]);
      blip.caught(s.lantern);
    }, id === "copy" ? 1.1 : 0.4);
  }
  var usedAt = -1;
  function useStone(id) {
    const c = findCup(id);
    if (c.gift) {
      if (isLit(s, id)) {
        bloom([c.at[0], c.at[1] - 0.7]);
        blip.caught(1);
        return;
      }
      if (s.flags.wheel) {
        think("wheel", TOLD.gaveWheel);
        return;
      }
      if (s.flags.root) {
        think("root", TOLD.gaveRoot);
        return;
      }
      if (!canGive(s)) {
        think("later", TOLD.keeps);
        return;
      }
      if (!s.lantern) {
        think("empty", TOLD.empty);
        blip.no();
        return;
      }
      ask(c.gift, () => give(id));
      return;
    }
    if (time - usedAt < 0.4) return;
    usedAt = time;
    const lit = isLit(s, id);
    const next2 = useCup(s, id);
    const swarmed = mothsAt(s);
    if (!next2) {
      if (!lit) {
        think("empty", TOLD.empty);
        blip.no();
      }
      return;
    }
    const was = s.bales;
    s = next2;
    const bowl = [c.at[0], c.at[1] - 0.5];
    const hand = [me.x, me.y - 0.3];
    if (lit) {
      blip.take();
      puff(bowl, 5, "spark", 0.6);
      fly(bowl, hand, true, void 0, 0.32);
    } else {
      late[id] = calm.matches ? 0 : time + 0.42;
      fly(hand, bowl, false, () => {
        bloom(bowl);
        blip.place(s.lit.length);
      });
      if (calm.matches) {
        bloom(bowl);
        blip.place(s.lit.length);
      }
    }
    changed(c.at, lit ? 0 : 0.42);
    told(carry(s.lantern));
    if (s.place === "valley") cast(id, was, lit);
    if (s.place === "mill") {
      const to = mothsAt(s);
      if (to && swarmed && !same(to, swarmed)) {
        glance([(to[0] + swarmed[0]) / 2, to[1]], 2.2);
        told(TOLD.mothsGone);
      }
    }
    if (id === "Z") {
      setTimeout(() => openView("ledge"), calm.matches ? 0 : 1700);
      mode = "panel";
    }
  }
  function give(id) {
    const c = findCup(id);
    const gift = GIFT[c.gift];
    const away2 = s.lit.length;
    const at = c.gift === "wheel" ? [9.3, 8] : [c.at[0], c.at[1] - 0.7];
    s = useCup(s, id);
    me.face = at[1] < me.y ? "up" : at[0] < me.x ? "left" : "right";
    late[id] = calm.matches ? 0 : time + 1.1;
    givenAt = calm.matches ? -99 : time + 1.1;
    const landed2 = () => {
      bloom(at);
      blip.great();
    };
    fly([me.x, me.y - 0.3], at, false, landed2, 1.1);
    if (calm.matches) landed2();
    changed(c.at, 1.1);
    glance([(at[0] + me.x) / 2 - (c.gift === "wheel" ? 1.5 : -1), at[1] - 1], 4.2);
    for (let i = 0; i < away2; i++) fly([me.x + (i % 2 ? 9 : -8), me.y - 7 - i], [me.x, me.y - 0.4], true, () => {
      puff([me.x, me.y - 0.4], 6, "spark");
      blip.caught(i + 1);
    }, 1.3, 2.6 + i * 0.5);
    told(`${TOLD[c.gift]} ${carry(s.lantern)}`);
    const where = s.place;
    setTimeout(() => {
      if (s.place === where) say(gift.who, [gift.text]);
    }, calm.matches ? 0 : 2300);
    setTimeout(() => {
      if (s.place === where) lakeAnswers(c.gift);
    }, calm.matches ? 2600 : 5600);
  }
  var away = false;
  function lakeAnswers(gift) {
    if (mode !== "play" || me.step || me.path.length) {
      setTimeout(() => {
        if (s.place !== "clearing") lakeAnswers(gift);
      }, 600);
      return;
    }
    const real = s;
    const stood = [me.x, me.y];
    const veil = $("veil");
    const cut = calm.matches ? 0 : 260;
    const after = (ms, then) => {
      setTimeout(then, ms);
    };
    mode = "panel";
    stop();
    veil.classList.add("is-on");
    after(cut, () => {
      away = true;
      silence();
      thought = null;
      flies = [];
      s = { ...real, place: "clearing", flags: { ...real.flags, [gift]: false } };
      [me.x, me.y] = [-60, -60];
      look2 = { at: LAKE, left: 99 };
      $("place").textContent = PLACES.clearing.name;
      repaint();
      aim(1);
      veil.classList.remove("is-on");
    });
    after(cut + 900, () => {
      s = { ...s, flags: real.flags };
      repaint(LAKE_FROM[gift]);
      puff(LAKE_FROM[gift], 16, "moss", 5);
      blip.great();
    });
    after(cut + 3300, () => veil.classList.add("is-on"));
    after(cut * 2 + 3300, () => {
      s = real;
      away = false;
      $("place").textContent = PLACES[s.place].name;
      put(s.at);
      [me.x, me.y] = stood;
      repaint();
      aim(1);
      veil.classList.remove("is-on");
      mode = "play";
    });
  }
  var LAKE = [7, 7];
  var LAKE_FROM = { wheel: [7, 7], root: [4, 9.5] };
  var GROW = 4.6;
  var herd = [];
  var fading = [];
  var herding = () => herd.filter((h) => !h.done);
  function grown(id) {
    const all = shadow(id).length;
    return calm.matches ? all : Math.max(0, Math.min(all, (time - (late[id] ?? -99)) * GROW));
  }
  function cast(id, was, lit) {
    const lane = shadow(id);
    if (!lane.length) return;
    if (lit) {
      if (!calm.matches) fading.push({ id, t: 0, far: lane.length });
      return;
    }
    told(TOLD.shadow);
    const end = lane[lane.length - 1];
    let walks = false;
    s.bales.forEach((to, i) => {
      const from = was[i];
      if (same(from, to)) return;
      walks = true;
      if (calm.matches) return;
      const dir = to[0] > from[0] ? "right" : to[0] < from[0] ? "left" : to[1] > from[1] ? "down" : "up";
      herd = [...herd.filter((h) => h.i !== i), { i, id, from, to, x: from[0], y: from[1], dir, done: false }];
      setTimeout(() => {
        if (s.place === "valley") blip.bale();
      }, 420 + lane.findIndex((q) => same(q, from)) / GROW * 1e3);
    });
    if (walks) told(TOLD.baleWalks);
    glance([(me.x + end[0]) / 2, (me.y + end[1]) / 2], 0.42 + lane.length / GROW + 0.9);
  }
  function walkBales(dt) {
    for (const f of fading) f.t += dt / 0.45;
    fading = fading.filter((f) => f.t < 1);
    for (const h of herding()) {
      const first = shadow(h.id)[0];
      const tip = grown(h.id) - 1;
      const own = Math.abs(h.from[0] - first[0]) + Math.abs(h.from[1] - first[1]);
      const all = Math.abs(h.to[0] - first[0]) + Math.abs(h.to[1] - first[1]);
      const k = Math.max(0, Math.min(1, (tip - own) / (all - own)));
      h.x = h.from[0] + (h.to[0] - h.from[0]) * k;
      h.y = h.from[1] + (h.to[1] - h.from[1]) * k;
      if (k >= 1) {
        h.done = true;
        puff([h.to[0], h.to[1] + 0.3], 6, "moss", 3);
      }
    }
  }
  function perch() {
    if (s.place !== "valley") return 0;
    const d = Math.min(9, ...s.bales.filter((b) => PLACES.valley.rows[b[1]][b[0]] === "~").map((b) => Math.hypot(b[0] - me.x, b[1] - me.y)));
    return Math.round(7 * Math.max(0, 1 - d));
  }
  var AHEAD = [[0, [12, 34]], [0.9, [12, 34]], [1.5, [12, 32]], [2.1, [12, 28]], [2.9, [14, 28]], [3.5, [17, 26]], [4.4, [18, 23]]];
  var SHUFFLE = [[0, [15, 34]], [0.5, [15, 34]], [1.4, [16, 34]], [2.6, [16, 34]], [4.4, [12, 33]]];
  var AHEAD_END = 5.4;
  var ahead = null;
  function along(path, t) {
    const i = Math.max(0, path.filter((q) => q[0] <= t).length - 1);
    const [t0, a] = path[i];
    const [t1, b] = path[i + 1] ?? [t0 + 1, a];
    const k = Math.min(1, (t - t0) / (t1 - t0));
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, dx: Math.sign(b[0] - a[0]), dy: Math.sign(b[1] - a[1]) };
  }
  var aheadEye = () => {
    const q = along(AHEAD, Math.min(2.2, ahead.t));
    return [12.5, Math.max(30.5, q.y)];
  };
  function closeAhead() {
    if (!ahead) return;
    ahead = null;
    mode = "play";
    save.met.push("ahead");
    keep();
    told(TOLD.ahead);
  }
  var SEAT = [13, 2];
  var REST = { sit: 0.7, shut: 2.9, out: 3.5, hello: 5.6, end: 9 };
  var SMALL = [
    { hide: [6.4, 2.2], by: [10.2, 2.7] },
    { hide: [17, 2.3], by: [14.9, 2.6] },
    { hide: [7.4, 3], by: [11.1, 3.3] },
    { hide: [16.4, 3], by: [14, 3.4] },
    { hide: [7.6, 1.2], by: [10, 1.4] },
    { hide: [15.8, 1.2], by: [15.2, 1.5] },
    { hide: [9.2, 3.1], by: [12.5, 3.6] }
  ];
  var rest2 = null;
  var restSaid = 0;
  var seated = () => s.place === "valley" && !!s.flags.end && same(s.at, SEAT) && !me.step && !me.path.length;
  function sitDown() {
    s.flags.end = true;
    rest2 = { t: 0, from: [me.x, me.y] };
    restSaid = 0;
    mode = "scene";
    stop();
    s.at = SEAT;
    me.step = null;
    silence();
    mood("hush");
    changed();
    told(TOLD.together);
  }
  function playRest(dt) {
    const q = rest2;
    const was = q.t;
    q.t += dt;
    const k = Math.min(1, q.t / REST.sit);
    me.x = q.from[0] + (SEAT[0] - q.from[0]) * k;
    me.y = q.from[1] + (SEAT[1] - q.from[1]) * k;
    me.phase = (me.phase + dt * 2.6) % 1;
    me.face = k < 1 ? SEAT[0] > q.from[0] ? "right" : "left" : "left";
    if (!restSaid && q.t > 0.9) {
      restSaid = 1;
      say("other", TOGETHER.slice(0, 1));
    }
    if (was < REST.shut && q.t >= REST.shut) blip.take();
    SMALL.forEach((_, i) => {
      const at = REST.out + i * 0.3;
      if (was < at && q.t >= at) blip.little(i);
    });
    if (restSaid < 2 && q.t > REST.hello) {
      restSaid = 2;
      say("other", TOGETHER.slice(1));
    }
    if (q.t >= REST.end) lookOut();
  }
  function lookOut() {
    if (!rest2) return;
    rest2 = null;
    mode = "panel";
    [me.x, me.y] = SEAT;
    $("veil").classList.add("is-on");
    setTimeout(() => {
      $("veil").classList.remove("is-on");
      openView("top");
    }, calm.matches ? 0 : 420);
  }
  function smallOnes() {
    return SMALL.map(({ hide, by }, i) => {
      if (!s.flags.end) return { x: hide[0], y: hide[1], out: Math.hypot(hide[0] - me.x, hide[1] - me.y) < 3 ? 0.25 : 0.6 };
      const k = !rest2 ? 1 : calm.matches ? rest2.t > REST.out ? 1 : 0 : Math.max(0, Math.min(1, (rest2.t - REST.out - i * 0.3) / 1.6));
      return { x: hide[0] + (by[0] - hide[0]) * k, y: hide[1] + (by[1] - hide[1]) * k - Math.abs(Math.sin(k * Math.PI * 4)) * 0.2, out: 0.6 + Math.min(0.4, k * 2) };
    });
  }
  var shutNow = () => !!s.flags.end && !(rest2 && rest2.t < REST.shut);
  function chat(id) {
    if (id === "other" && !s.flags.end) {
      sitDown();
      return;
    }
    if (id === "orrel" && !s.flags.orrel) {
      if (!s.lantern) {
        think("empty", TOLD.asleep);
        blip.no();
        return;
      }
      s = useCup(s, "O");
      late["O"] = calm.matches ? 0 : time + 0.5;
      const brow = [11, 12.4];
      fly([me.x, me.y - 0.3], brow, true, () => {
        bloom(brow);
        blip.great();
        fly(brow, [me.x, me.y - 0.4], true, () => blip.caught(1), 0.6, 1.4);
      }, 0.5);
      if (calm.matches) {
        bloom(brow);
        blip.great();
      }
      changed();
      say(id, ORREL_WAKES, 0.9);
      setTimeout(() => {
        if (s.place === "clearing") {
          glance([19, 15], 2);
          told(TOLD.open);
          repaint([20, 15]);
          blip.place(2);
        }
      }, calm.matches ? 0 : 5200);
      return;
    }
    const lines = talk(id, s, save.met.includes(id));
    if (!save.met.includes(id)) save.met.push(id);
    if (id === "tansy" && s.flags.copy && !s.flags.barefoot) {
      s.flags.barefoot = true;
      bloom([me.x, me.y]);
      puff([me.x, me.y + 0.3], 12, "moss", 4);
      blip.great();
      changed();
      told(TOLD.barefoot);
    } else keep();
    say(id, lines);
  }
  var justFound = false;
  function readCarving(id) {
    const first = !s.carvings.includes(id);
    justFound = first;
    if (first) {
      s.carvings = [...s.carvings, id];
      looked = 0;
      changed();
    }
    blip.carving(s.carvings.length);
    openTalk("pic");
    const c = $("talk-pic");
    carving(c.getContext("2d"), id);
    c.setAttribute("aria-label", CARVINGS[id]);
    $("talk-count").replaceChildren(...pips(8, s.carvings.length));
    $("talk-count").setAttribute("aria-label", `Carvings found: ${s.carvings.length} of 8`);
    $("talk-close").focus({ preventScroll: true });
  }
  function look() {
    const p = PLACES[s.place];
    const W = p.rows[0].length;
    const seen = [...save.seen[s.place]];
    const r = p.dark ? 6 : 8;
    for (let y = Math.max(0, s.at[1] - r); y <= Math.min(p.rows.length - 1, s.at[1] + r); y++) {
      for (let x = Math.max(0, s.at[0] - r); x <= Math.min(W - 1, s.at[0] + r); x++) {
        if (Math.hypot(x - s.at[0], y - s.at[1]) <= r + 0.3) seen[y * W + x] = "1";
      }
    }
    save.seen[s.place] = seen.join("");
  }
  function update(dt) {
    time += dt;
    if (s.flags.wheel) turn += dt * 0.7;
    for (const list of [pads, ripples, bursts]) for (const p of list) p.t += dt;
    pads = pads.filter((p) => p.t < 1.4);
    ripples = ripples.filter((p) => p.t < 0.6);
    bursts = bursts.filter((p) => p.t < 1.1);
    for (const b of bits) {
      b.t += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    bits = bits.filter((b) => b.t < b.life);
    for (const f of flies) f.t += dt / f.len;
    const there = flies.filter((f) => f.t >= 1);
    flies = flies.filter((f) => f.t < 1);
    for (const f of there) f.then?.();
    empty = calm.matches ? s.lantern ? 0 : 1 : Math.max(0, Math.min(1, empty + (s.lantern ? -dt * 1.6 : dt * 0.8)));
    join(dt);
    if (thought && (thought.t += dt) > 3) thought = null;
    if (gone && (gone.t += dt) > 1.4) gone = null;
    if (look2 && (look2.left -= dt) <= 0) look2 = null;
    speech(dt);
    if (before) {
      before.r += dt * 260;
      if (before.r > 520) before = null;
    }
    if (scene) playScene(dt);
    if (ahead && (ahead.t += dt) >= AHEAD_END) closeAhead();
    if (rest2) playRest(dt);
    if (s.place === "valley") walkBales(dt);
    if (mode === "valley") playValley(dt);
    if (mode === "play") {
      save.seconds += dt;
      quiet += dt;
      drift(dt);
      showHop(dt);
      still += dt;
      if (!me.step && follow2) lead();
      if (!me.step && me.path.length) beginStep();
      if (!me.step && !me.path.length && want && !follow2) arrive();
      if (!me.step) starStays();
      if (me.step) {
        me.t += dt / me.len;
        me.phase = (me.phase + dt * 2.6) % 1;
        const k = Math.min(1, me.t);
        const soft = me.step.over.length || me.first === me.last ? k : me.first ? k * (0.75 + 0.25 * k) : 1 - (1 - k) * (0.75 + 0.25 * (1 - k));
        me.x = me.from[0] + (s.at[0] - me.from[0]) * soft;
        me.y = me.from[1] + (s.at[1] - me.from[1]) * soft;
        const gap = me.step.over;
        if (gap.length) {
          me.lift = Math.round(Math.sin(k * Math.PI) * (3 + gap.length * 2));
          const n = Math.min(gap.length - 1, Math.floor(k * gap.length));
          for (let i = 0; i <= n; i++) if (!pads.some((p) => p.x === gap[i][0] && p.y === gap[i][1])) pads.push({ x: gap[i][0], y: gap[i][1], t: 0 });
        }
        if (me.t >= 1) landed();
      }
      lights(dt);
    }
    const pull = me.step ? (s.at[0] - me.from[0]) * -2.4 + Math.sin(me.phase * 6.283) * 1.2 : 0;
    swayV += ((pull - sway) * 90 - swayV * 7) * dt;
    sway = calm.matches ? 0 : Math.max(-4, Math.min(4, sway + swayV * dt));
    const ease = (o, to, v) => {
      const d = Math.hypot(to[0] - o.x, to[1] - o.y);
      const k = d <= v * dt ? 1 : v * dt / d;
      o.x += (to[0] - o.x) * k;
      o.y += (to[1] - o.y) * k;
    };
    ease(copy, s.copy, PACE);
    ease(slug, snailHome(), 2.4);
    const m = mothsAt(s);
    if (m) ease(swarm, m, 7);
    ease(bait, isLit(s, "A") ? BAITED : OVER_BROOK, 5);
    aim(calm.matches ? 1 : 1 - Math.exp(-dt * 7));
  }
  function lights(dt) {
    if (s.place !== "clearing") return;
    if (!s.flags.shy) {
      const dx = shy.x - me.x;
      const dy = shy.y - me.y;
      const d = Math.hypot(dx, dy) || 0.01;
      const free = (x, y) => y >= 22.6 && y < 31.4 && tile(s, Math.round(x), Math.round(y)) === "walk";
      const go = (vx, vy) => {
        if (free(shy.x + vx * dt, shy.y)) shy.x += vx * dt;
        if (free(shy.x, shy.y + vy * dt)) shy.y += vy * dt;
      };
      if (still < 0.25 && d < 4) go(dx / d * PACE * 0.86, dy / d * PACE * 0.86);
      else if (still > 0.9 && d < 8) go(-dx / d * 1.7, -dy / d * 1.7);
      if (d < 1.05) got("shy", [shy.x, shy.y - 0.2]);
    } else if (!s.flags.bait && isLit(s, "A") && Math.hypot(bait.x - BAITED[0], bait.y - BAITED[1]) < 0.2 && beside(s.at, BAITED) && !me.step) got("bait", [bait.x, bait.y - 0.2]);
  }
  var drifted = 0;
  var heading = null;
  var hunting = () => !!s.flags.ladder && !!s.flags.end && s.carvings.length < 8;
  function drift(dt) {
    const here2 = PLACES[s.place].carvings.some((c) => !s.carvings.includes(c.id));
    if (s.flags.seen && here2) looked += dt;
    if (me.step || still < (hunting() ? 2.5 : 9) || !hunting() && quiet < 25) {
      heading = null;
      return;
    }
    if (!heading) heading = next(s, [shy.x, shy.y]);
    if (!heading) return;
    drifted -= dt;
    const dx = heading[0] - me.x;
    const dy = heading[1] - me.y;
    const d = Math.hypot(dx, dy);
    if (d < 1.6 || drifted > 0 || calm.matches) return;
    drifted = hunting() ? 0.5 : 0.3;
    const side = (Math.random() - 0.5) * 0.7;
    bits.push({ x: me.x + dx / d * 0.7 + side, y: me.y + dy / d * 0.7 - 0.2 + side * 0.4, vx: dx / d * 1.5, vy: dy / d * 1.5, t: 0, life: 2.6, kind: hunting() ? "moth" : "spark" });
  }
  var SCENE = { eye: [18, 5], by: [17, 7], stone: [16, 7], take: 1.5, look: 2.3, run: 3, end: 4.6, off: [[17, 7], [17, 8], [18, 9], [18, 13]] };
  var scene = null;
  function openScene() {
    if (s.place === "valley" && !save.met.includes("ahead") && same(s.bales[0], BALES[0]) && s.at[1] > 34) {
      ahead = { t: 0 };
      mode = "scene";
      return true;
    }
    if (s.place !== "underroot" || s.flags.copy || isLit(s, "H") || save.met.includes("stone") || s.at[1] > 2) return false;
    scene = { t: 0, taken: false };
    mode = "scene";
    repaint();
    return true;
  }
  function playScene(dt) {
    const q = scene;
    q.t += dt;
    if (!q.taken && q.t >= SCENE.take) {
      q.taken = true;
      blip.take();
      bursts.push({ x: SCENE.stone[0], y: SCENE.stone[1] - 0.4, t: 0 });
      repaint(SCENE.stone);
    }
    if (q.t >= SCENE.end) closeScene();
  }
  function closeScene() {
    closeAhead();
    if (rest2 && rest2.t > 1.2) lookOut();
    if (!scene) return;
    const cut = !scene.taken;
    scene = null;
    mode = "play";
    if (cut) repaint(SCENE.stone);
    save.met.push("stone");
    keep();
    told(TOLD.taken);
  }
  function sceneCopy() {
    const { t } = scene;
    const face2 = t < SCENE.look ? "left" : t < SCENE.run ? "up" : "down";
    if (t < SCENE.run || calm.matches) return { x: SCENE.by[0], y: SCENE.by[1], face: t < SCENE.look ? "left" : "up", walking: false, see: calm.matches && t > SCENE.end - 0.6 ? 0 : 1 };
    const k = (t - SCENE.run) / (SCENE.end - SCENE.run);
    const at = k * (SCENE.off.length - 1);
    const i = Math.min(SCENE.off.length - 2, Math.floor(at));
    const [a, b] = [SCENE.off[i], SCENE.off[i + 1]];
    return { x: a[0] + (b[0] - a[0]) * (at - i), y: a[1] + (b[1] - a[1]) * (at - i), face: face2, walking: true, see: Math.min(1, (1 - k) * 3) };
  }
  var glowing = (id) => isLit(s, id) && !(late[id] > time) || id === "H" && !!scene && !scene.taken;
  function render() {
    if (mode === "valley" || !$("panel-end").hidden) {
      if (view === "top") horizon(g, VW, VH, calm.matches ? 0 : time, calm.matches);
      else valley2(g, VW, VH, time - valleyAt, vista);
      return;
    }
    const cx = Math.round(cam.x);
    const cy = Math.round(cam.y);
    const p = PLACES[s.place];
    g.fillStyle = s.place === "underroot" ? "#150f13" : s.place === "valley" ? "#1d1328" : "#10171a";
    g.fillRect(0, 0, VW, VH);
    g.drawImage(base, -cx, -cy);
    if (before) {
      g.save();
      g.beginPath();
      g.rect(0, 0, VW, VH);
      g.arc(before.x - cx, before.y - cy, Math.max(0, before.r), 0, 7, true);
      g.clip("evenodd");
      g.drawImage(before.base, -cx, -cy);
      g.restore();
    }
    g.save();
    g.translate(-cx, -cy);
    const x0 = Math.floor(cx / T) - 2;
    const y0 = Math.floor(cy / T) - 1;
    const x1 = Math.ceil((cx + VW) / T) + 2;
    const y1 = Math.ceil((cy + VH) / T) + 5;
    const things = [];
    const mid = (x) => Math.round(x * T) + 8;
    const foot = (y) => Math.round(y * T) + 14;
    for (let y = Math.max(0, y0); y < Math.min(p.rows.length, y1); y++) {
      for (let x = Math.max(0, x0); x < Math.min(p.rows[0].length, x1); x++) {
        const ch = p.rows[y][x];
        const k = ground(s, x, y);
        if ((k === "~" || k === "water") && !calm.matches) glint(x, y);
        if (k === "stone") flatStone(g, mid(x), y * T + 16);
        if (ch === "o") things.push({ y: foot(y), draw: () => boulder(g, mid(x), foot(y) + 1, x * 7 + y) });
        if (ch === "i") things.push({ y: foot(y), draw: () => {
          const near = Math.max(Math.abs(me.x - x) - 0.3, Math.abs(me.y - y + 1.1) - 0.7);
          g.globalAlpha = Math.max(0.35, Math.min(1, 0.35 + near * 1.6));
          standing(g, mid(x), foot(y) + 1, x + y);
          g.globalAlpha = 1;
        } });
        if (ch === "m") things.push({ y: foot(y), draw: () => mushrooms(g, mid(x), foot(y), x + y) });
        if (ch === "n") things.push({ y: foot(y) + 1, draw: () => doorway(g, mid(x), foot(y) + 4) });
      }
    }
    if (s.place === "valley") {
      for (const c of p.cups) if (isLit(s, c.id)) shadeOf(c.id, grown(c.id), 1);
      for (const f of fading) shadeOf(f.id, f.far, 1 - f.t);
    }
    starlight(x0, y0, x1, y1, mid);
    for (const q of pads) {
      if (q.t < 0) continue;
      const r = q.t < 0.15 ? 4 : q.t > 1.1 ? 3 : 7;
      g.fillStyle = "#3f6045";
      g.fillRect(mid(q.x) - r, q.y * T + 8 - (r >> 1), r * 2, r + 2);
      g.fillStyle = "#8fb271";
      g.fillRect(mid(q.x) - r + 1, q.y * T + 8 - (r >> 1), r * 2 - 2, Math.max(2, r - 2));
    }
    if (demo) demo.over.forEach(([x, y], i) => {
      const t = calm.matches ? 1 : demo.t - 0.3 - i * 0.18;
      const r = t < 0 ? 0 : t < 0.15 ? 4 : demo.t > DEMO - 0.4 && !calm.matches ? 3 : 7;
      if (!r) return;
      g.fillStyle = "#3f6045";
      g.fillRect(mid(x) - r, y * T + 8 - (r >> 1), r * 2, r + 2);
      g.fillStyle = "#8fb271";
      g.fillRect(mid(x) - r + 1, y * T + 8 - (r >> 1), r * 2 - 2, Math.max(2, r - 2));
    });
    if (s.place === "underroot") {
      const on2 = hallOn();
      for (const [at, who] of [[HALL.rings.you, me], [HALL.rings.it, copy]]) {
        ring(g, mid(at[0]), foot(at[1]) - 1, !on2 || Math.hypot(who.x - at[0], who.y - at[1]) < 0.3, on2 ? 1 : 0.5, calm.matches ? 0 : time);
      }
    }
    if (s.flags.barefoot && s.place === "underroot") shoes(g, mid(7) + 11, foot(14) + 1);
    const hx = mid(me.x) + handAt(me.face) + Math.round(sway * 0.6);
    const hy = foot(me.y) - 9 - me.lift - perch();
    const lampR = 26 + s.lantern * 14;
    const hushed = s.place === "valley" && shutNow() && (!!rest2 || seated()) ? rest2 && !calm.matches ? Math.min(1, (rest2.t - REST.shut) / 0.8) : 1 : 0;
    const shine = (lamp2, stone) => {
      g.globalCompositeOperation = "lighter";
      if (s.lantern && !hushed) g.drawImage(glow(lampR, WARM, lamp2), hx - lampR, hy - lampR);
      for (const c of p.cups) if (glowing(c.id)) g.drawImage(glow(58, WARM, stone), mid(c.at[0]) - 58, c.at[1] * T - 56);
      g.globalCompositeOperation = "source-over";
    };
    shine(0.24, 0.32);
    for (const c of p.cups) {
      if (c.id === "O") continue;
      const lit = glowing(c.id);
      if (c.gift === "wheel") things.push({ y: foot(9), draw: () => wheel(g, mid(9.3), 8 * T + 6, turn, lit) });
      else if (c.gift === "root") things.push({ y: foot(c.at[1]), draw: () => lampRoot(g, mid(c.at[0]), foot(c.at[1]) + 2, lit) });
      else things.push({ y: foot(c.at[1]), draw: () => cup(g, mid(c.at[0]), foot(c.at[1]) + 2, c.id.charCodeAt(0), lit) });
    }
    if (s.place === "valley") valleyThings(things, mid, foot);
    for (const n of p.people) if (n.id !== "other") things.push({ y: foot(n.at[1]), draw: () => person(g, n.id, mid(n.at[0]), foot(n.at[1]) + (n.id === "orrel" ? 2 : 0), time, !!s.flags.orrel && !(late["O"] > time)) });
    for (const c of p.carvings) things.push({ y: foot(c.at[1]) - 2, draw: () => slab(g, mid(c.at[0]), foot(c.at[1]) - 1, s.carvings.includes(c.id), time + c.id) });
    if (s.place === "clearing") {
      if (!s.flags.orrel) for (const y of [15.4]) things.push({ y: foot(y), draw: () => {
        brambles(g, mid(20.6), foot(y));
        brambles(g, mid(21.8), foot(y) - 2);
      } });
      things.push({ y: 6 * T, draw: () => ladder(g, mid(18), 4 * T, 6 * T, !!s.flags.ladder) });
    }
    if (s.place === "mill") {
      things.push({ y: 9 * T, draw: () => millHouse(g, 3 * T, 9 * T, panes()) });
      if (mothsAt(s)) things.push({ y: foot(swarm.y) + 1, draw: () => moths(g, mid(swarm.x), foot(swarm.y), time, calm.matches) });
      if (panes() > 1 && !calm.matches) {
        for (let i = 0; i < 6; i++) {
          const k = (time * 0.12 + i / 6) % 1;
          things.push({ y: 9 * T + 1, draw: () => {
            g.fillStyle = `rgba(222,214,214,${(0.4 * (1 - k)).toFixed(2)})`;
            const r = 2 + Math.floor(k * 5);
            g.fillRect(3 * T + 76 + Math.round(Math.sin(k * 5 + i) * 5), 9 * T - 92 - Math.round(k * 46), r, r);
          } });
        }
      }
    }
    if (s.place === "underroot") {
      things.push({ y: foot(slug.y) - 4, draw: () => snail(g, mid(slug.x), foot(slug.y) + 3, s.lantern > 0) });
      if (s.flags.wheel) for (let i = 0; i < 3; i++) {
        const k = calm.matches ? (i + 1) / 4 : (time * 0.28 + i / 3) % 1;
        things.push({ y: foot(13) + 1, draw: () => {
          g.globalAlpha = 0.5 * (1 - k);
          g.fillStyle = "#9fd0e6";
          const r = 8 + k * 40;
          for (let a = 0; a < 6.283; a += 0.1) g.fillRect(Math.round(mid(5) + Math.cos(a) * r), Math.round(foot(13) - 14 + Math.sin(a) * r * 0.5), 2, 1);
          g.globalAlpha = 1;
        } });
      }
      [4, 6, 8, 10].forEach((x, i) => things.push({ y: 0, draw: () => smallDoor(g, mid(x), 13 * T, !(s.flags.root && time > givenAt + 0.7 + i * 0.45), calm.matches ? 0 : time + i * 1.7, !!s.flags.wheel) }));
    }
    const feet = foot(me.y);
    things.push({ y: feet + (perch() ? 4 : 0), draw: () => {
      if (seated()) sitting(g, mid(me.x), feet, me.face, false, "none");
      else walker(g, mid(me.x), feet, me.face, me.phase, !!me.step || !!rest2, me.lift + perch(), !!s.flags.barefoot);
    } });
    if (demo) {
      const q = demo;
      const k = calm.matches ? 1 : Math.max(0, Math.min(1, (q.t - 0.9) / 0.55));
      const x = q.from[0] + (q.to[0] - q.from[0]) * k;
      const y = q.from[1] + (q.to[1] - q.from[1]) * k;
      const face2 = q.to[0] > q.from[0] ? "right" : q.to[0] < q.from[0] ? "left" : q.to[1] > q.from[1] ? "down" : "up";
      if (q.t > 0.5 || calm.matches) things.push({ y: foot(y) + 1, draw: () => {
        g.globalAlpha = q.t > DEMO - 0.4 && !calm.matches ? 0.35 : 0.75;
        walker(g, mid(x), foot(y), face2, 0, k > 0 && k < 1, Math.round(Math.sin(k * Math.PI) * (3 + q.over.length * 2)), true);
        g.globalAlpha = 1;
      } });
    }
    if (s.place === "underroot" && !s.flags.copy) {
      const other = { left: "right", right: "left", up: "up", down: "down" };
      things.push({ y: foot(copy.y), draw: () => {
        g.globalAlpha = 0.6;
        const shake = !calm.matches && time > bumped && time < bumped + 0.3 ? Math.round(Math.sin(time * 60) * 1.4) : 0;
        walker(g, mid(copy.x) + shake, foot(copy.y), inHall(s.at) ? other[me.face] : "up", me.phase, !!me.step && inHall(s.at), 0, false, true);
        g.globalAlpha = 1;
      } });
    }
    if (gone) {
      const q = gone;
      things.push({ y: foot(q.y), draw: () => {
        g.globalAlpha = 0.6 * Math.max(0, 1 - q.t / 1.4);
        walker(g, mid(q.x), foot(q.y), "left", 0, false, 0, false, true);
        g.globalAlpha = 1;
      } });
    }
    const imp = scene ? sceneCopy() : null;
    if (imp) things.push({ y: foot(imp.y), draw: () => {
      g.globalAlpha = 0.6 * imp.see;
      walker(g, mid(imp.x), foot(imp.y), imp.face, scene.t * 2.6 % 1, imp.walking, 0, false, true);
      g.globalAlpha = 1;
    } });
    things.sort((a, b) => a.y - b.y).forEach((t) => t.draw());
    g.drawImage(over, 0, 0);
    if (hushed) {
      g.fillStyle = `rgba(28,14,54,${(0.42 * hushed).toFixed(2)})`;
      g.fillRect(cx, cy, VW, VH);
      for (const q of smallOnes()) if (q.out >= 1) {
        g.fillStyle = "#ffe9c0";
        g.fillRect(mid(q.x) - 3, foot(q.y) - 4, 1, 1);
        g.fillRect(mid(q.x) + 1, foot(q.y) - 4, 1, 1);
      }
    }
    shine(0.07, 0.1);
    g.globalCompositeOperation = "lighter";
    for (const b of bursts) {
      const r = 20 + Math.floor(b.t * 7) * 10;
      g.globalAlpha = Math.max(0, 1 - b.t);
      g.drawImage(glow(r, WARM, 0.6), mid(b.x) - r, b.y * T + 8 - r);
      g.globalAlpha = 1;
    }
    if (s.place === "mill") [3 * T + 81, 3 * T + 19].forEach((x, i) => {
      if (panes() > i) g.drawImage(glow(26, [240, 150, 80], 0.5), x - 26, 9 * T - 34 - 26);
    });
    if (s.place === "clearing" && !s.flags.orrel && s.lantern && Math.hypot(me.x - 11, me.y - 14) < 7) {
      g.globalAlpha = calm.matches ? 0.7 : 0.5 + Math.sin(time * 2.4) * 0.35;
      g.drawImage(glow(16, WARM, 0.6), mid(11) - 16, foot(14) + 2 - 27 - 16);
      g.globalAlpha = 1;
    }
    g.globalCompositeOperation = "source-over";
    g.restore();
    if (p.dark) {
      const d = dark.g;
      d.globalCompositeOperation = "source-over";
      d.clearRect(0, 0, VW, VH);
      d.fillStyle = s.flags.root ? "rgba(12,8,14,0.38)" : "rgba(9,6,12,0.66)";
      d.fillRect(0, 0, VW, VH);
      d.globalCompositeOperation = "destination-out";
      const hole = (x, y, r, k = 1) => {
        d.drawImage(glow(r, [0, 0, 0], k, 9), Math.round(x - cx - r), Math.round(y - cy - r));
      };
      if (s.lantern) {
        hole(hx, hy, 66 + s.lantern * 16);
        hole(hx, hy, 50);
      } else hole(mid(me.x), feet - 6, 26, 0.7);
      if (scene?.taken) {
        const q = sceneCopy();
        hole(mid(q.x), foot(q.y) - 9, 60, q.see);
      }
      for (const c of p.cups) if (glowing(c.id)) {
        hole(mid(c.at[0]), c.at[1] * T + 4, 118);
        hole(mid(c.at[0]), c.at[1] * T + 4, 80);
      }
      for (const l of p.glows) hole(mid(l.at[0]), l.at[1] * T + 8, l.r * T + 16, 0.95);
      g.drawImage(dark.c, 0, 0);
    }
    g.save();
    g.translate(-cx, -cy);
    if (p.dark) {
      g.globalCompositeOperation = "lighter";
      for (let y = 0; y < p.rows.length; y++) for (let x = 0; x < p.rows[0].length; x++) if (p.rows[y][x] === "m") g.drawImage(glow(30, PALE, 0.3), mid(x) - 30, y * T - 24);
      g.globalCompositeOperation = "source-over";
    }
    starshine(mid);
    for (const v of p.ways) exit(v.at, p.rows[0].length, p.rows.length);
    const bob = (i) => calm.matches ? 0 : Math.round(Math.sin(time * 1.8 + i) * 2);
    if (s.place === "clearing") {
      if (!s.flags.shy) spark(g, mid(shy.x), Math.round(shy.y * T) + 5 + bob(0), 20);
      if (!s.flags.bait) spark(g, mid(bait.x), Math.round(bait.y * T) + 4 + bob(2), 20);
    }
    if (s.place === "mill" && !s.flags.weir) spark(g, mid(WEIR[0]), WEIR[1] * T + 4 + bob(1), 22);
    if (imp && scene.taken && imp.see > 0.3) spark(g, mid(imp.x) + handAt(imp.face), foot(imp.y) - 8, 20);
    if (s.place === "underroot" && !s.flags.copy) {
      spark(g, mid(copy.x), foot(copy.y) - 8, 20);
    }
    const held2 = hushed ? 0 : Math.max(0, s.lantern - flies.filter((f) => f.home).length);
    for (let i = 0; i < held2; i++) {
      const a = (calm.matches ? 0 : time * 1.5) + i * 6.283 / Math.max(1, held2);
      const r = i === 0 ? 0 : 6;
      spark(g, Math.round(hx + Math.cos(a) * r), Math.round(hy + 3 + Math.sin(a) * r * 0.6), 9);
    }
    const n8 = s.carvings.length;
    if (n8 >= 6) {
      for (let i = 0; i < n8; i++) {
        const a = (calm.matches ? 0 : time * 0.8) + i * 6.283 / n8;
        g.fillStyle = "#d9c8f2";
        g.fillRect(Math.round(mid(me.x) + Math.cos(a) * 15), Math.round(foot(me.y) - 9 - me.lift + Math.sin(a) * 8), 2, 2);
      }
    }
    for (const f of flies) {
      if (f.t < 0) continue;
      const to = f.home && f.b[1] !== 12.4 ? [me.x, me.y - 0.4] : f.b;
      for (const [lag, r] of [[0.12, 7], [0.06, 9], [0, 15]]) {
        const k = Math.max(0, f.t - lag);
        const e = k * k * (3 - 2 * k);
        spark(g, mid(f.a[0] + (to[0] - f.a[0]) * e), Math.round((f.a[1] + (to[1] - f.a[1]) * e - Math.sin(e * Math.PI) * f.high) * T) + 8, r);
      }
    }
    for (const b of bits) {
      const k = b.t / b.life;
      const x = mid(b.x);
      const y = Math.round(b.y * T) + 8;
      g.globalAlpha = Math.min(1, (1 - k) * 2);
      if (b.kind === "moss") {
        const w = k < 0.12 || k > 0.8 ? 2 : 4;
        g.fillStyle = "#5f8a58";
        g.fillRect(x - (w >> 1), y, w, 2);
        g.fillStyle = "#a5c47f";
        g.fillRect(x, y, 1, 1);
      } else if (b.kind === "moth") {
        const wob = Math.round(Math.sin(b.t * 5 + b.vx) * 3);
        g.fillStyle = "#d9c8f2";
        if (Math.sin(b.t * 22) > 0) {
          g.fillRect(x - 2, y + wob, 2, 2);
          g.fillRect(x + 1, y + wob, 2, 2);
        } else {
          g.fillRect(x - 1, y + wob - 1, 1, 3);
          g.fillRect(x + 1, y + wob - 1, 1, 3);
        }
      } else {
        g.fillStyle = k < 0.4 ? "#fff0cc" : "#ffd996";
        g.fillRect(x, y, k < 0.5 ? 2 : 1, k < 0.5 ? 2 : 1);
      }
      g.globalAlpha = 1;
    }
    if (heading && calm.matches) {
      const d = Math.hypot(heading[0] - me.x, heading[1] - me.y) || 1;
      g.fillStyle = hunting() ? "#d9c8f2" : "#ffd996";
      if (d > 1.6) for (const n of [1.3, 1.9, 2.5]) g.fillRect(mid(me.x + (heading[0] - me.x) / d * n) - 1, Math.round((me.y + (heading[1] - me.y) / d * n) * T) + 6, 3, 3);
    }
    if (s.flags.seen) glimmers();
    if (s.place === "clearing" && !s.flags.orrel) snore(g, mid(11) + 18, foot(14) - 38, calm.matches ? 1.2 : time);
    if (thought) thoughts(g, Math.max(cx + 34, Math.min(cx + VW - 34, mid(me.x))), foot(me.y) - 24, thought.what, thought.need, thought.have, calm.matches ? 0 : thought.t);
    if (me.path.length > 2 && want && !follow2) {
      g.fillStyle = "rgba(241,223,174,0.45)";
      me.path.forEach((st, i) => {
        if (i % 2) g.fillRect(mid(st.at[0]) - 1, st.at[1] * T + 9, 2, 2);
      });
    }
    for (const r of ripples) {
      const n = 4 + Math.floor(r.t * 26);
      g.fillStyle = `rgba(241,223,174,${(0.75 * (1 - r.t / 0.6)).toFixed(2)})`;
      for (let a = 0; a < 6.283; a += r.hit ? 0.12 : 0.26) g.fillRect(Math.round(r.x + Math.cos(a) * n), Math.round(r.y + Math.sin(a) * n * 0.55), 1, 1);
    }
    if (!calm.matches) {
      for (let i = 0; i < 16; i++) {
        const w = VW + 40;
        const h = VH + 40;
        const mx = ((hash(i, 1) * w + time * (3 + i % 4) - cx * 0.3) % w + w) % w;
        const my = ((hash(i, 2) * h + Math.sin(time * 0.5 + i) * 9 - cy * 0.3) % h + h) % h;
        g.fillStyle = p.dark ? "rgba(150,200,235,0.3)" : "rgba(255,226,170,0.28)";
        if (Math.sin(time * 0.9 + i * 2) > -0.4) g.fillRect(cx + Math.round(mx) - 20, cy + Math.round(my) - 20, 1, 1);
      }
    }
    g.restore();
  }
  function shadeOf(id, far2, strength) {
    const lane = shadow(id);
    if (!lane.length || far2 <= 0) return;
    const [a, b] = [lane[0], lane[1] ?? lane[0]];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const x = (a[0] - dx) * T + 8;
    const y = (a[1] - dy) * T + 11;
    shade(g, x, y, x + dx * Math.round((far2 + 0.5) * T), y + dy * Math.round((far2 + 0.5) * T), strength);
  }
  function valleyThings(things, mid, foot) {
    const now = calm.matches ? 0 : time;
    s.bales.forEach((b, i) => {
      const h = herd.find((q) => q.i === i);
      let [x, y] = h && !h.done ? [h.x, h.y] : [b[0], b[1]];
      let dir = h ? h.dir : i < 2 ? "left" : "right";
      let walking = !!h && !h.done && !(h.x === h.from[0] && h.y === h.from[1]);
      if (ahead && i === 0) {
        const q = along(SHUFFLE, ahead.t);
        [x, y] = [q.x, q.y];
        walking = q.dx !== 0 && !calm.matches;
        dir = ahead.t < 3.5 && !q.dx ? "left" : q.dx > 0 ? "right" : "left";
      }
      const wet = PLACES.valley.rows[Math.round(y)][Math.round(x)] === "~";
      things.push({ y: foot(y) - (wet ? 2 : 0), draw: () => bale(g, { x: mid(x), y: foot(y), dir, walking, wet, t: now, seed: i + 1 }) });
    });
    const blaze = (x, y, r) => {
      g.globalCompositeOperation = "lighter";
      g.drawImage(glow(r, WARM, 0.55), x - r, y - r);
      g.globalCompositeOperation = "source-over";
    };
    const crown = (x, y) => {
      for (let i = 0; i < 6; i++) {
        const a = now * 1.2 + i * 1.047;
        spark(g, Math.round(x + Math.cos(a) * 13), Math.round(y - 4 + Math.sin(a) * 7), 10);
      }
    };
    if (ahead) {
      const q = along(AHEAD, calm.matches ? 0 : ahead.t);
      const hop = ahead.t > 1.5 && ahead.t < 2.1 ? Math.round(Math.sin((ahead.t - 1.5) / 0.6 * Math.PI) * 10) : 0;
      const see = Math.max(0, Math.min(1, (calm.matches ? AHEAD_END - 1 : 4.4) - ahead.t));
      const face2 = ahead.t < 0.6 ? "right" : q.dx > 0 && Math.abs(q.dx) >= Math.abs(q.dy) && ahead.t > 2.1 ? "right" : "up";
      if (see) things.push({ y: foot(q.y), draw: () => {
        g.globalAlpha = see;
        blaze(mid(q.x) + handAt(face2), foot(q.y) - 9 - hop, 74);
        walker(g, mid(q.x), foot(q.y), face2, ahead.t * 2.6 % 1, !calm.matches && !!(q.dx || q.dy), hop, true, true);
        crown(mid(q.x) + handAt(face2), foot(q.y) - 9 - hop);
        g.globalAlpha = 1;
      } });
    }
    const [ox, oy] = PLACES.valley.people[0].at;
    things.push({ y: foot(oy), draw: () => {
      const shut = shutNow();
      if (!shut) blaze(mid(ox) - 9, foot(oy) - 5, 92);
      sitting(g, mid(ox), foot(oy), rest2 || seated() ? "right" : "up", true, shut ? "shut" : "open");
      if (!shut) crown(mid(ox) - 9, foot(oy) - 5);
    } });
    smallOnes().forEach((q, i) => things.push({ y: foot(q.y), draw: () => littleOne(g, mid(q.x), foot(q.y), i, q.out, now) }));
  }
  var panes = () => !s.flags.wheel ? 0 : time > givenAt + 1.5 ? 2 : time > givenAt + 0.8 ? 1 : 0;
  function glimmers() {
    for (const c of PLACES[s.place].carvings) {
      if (s.carvings.includes(c.id)) continue;
      const wide2 = glimmer(looked);
      const n = Math.min(34, 14 + Math.floor(looked / 4));
      for (let i = 0; i < n; i++) {
        const k = calm.matches ? 0.5 : (time * 0.3 + hash(i, c.id, 3)) % 1;
        const turn2 = calm.matches ? 0 : Math.floor(time * 0.3 + hash(i, c.id, 3));
        const a = hash(i, turn2, 5 + c.id) * 6.283;
        const r = Math.sqrt(hash(i, turn2, 6 + c.id)) * wide2;
        const x = Math.round((c.at[0] + Math.cos(a) * r) * T) + 8;
        const y = Math.round((c.at[1] + Math.sin(a) * r) * T) + 8;
        const t = ground(s, Math.floor(x / T), Math.floor(y / T));
        if (t === "#" || t === "H" || t === "X") continue;
        g.globalAlpha = Math.sin(k * Math.PI);
        g.fillStyle = i % 3 ? "#c9d86f" : "#eef0a0";
        g.fillRect(x, y, 2, 2);
        if (k > 0.35 && k < 0.65) {
          g.fillRect(x - 1, y, 4, 2);
          g.fillRect(x, y - 1, 2, 4);
        }
        g.globalAlpha = 1;
      }
    }
  }
  function starlight(x0, y0, x1, y1, mid) {
    const p = PLACES[s.place];
    const wink = (x, y) => calm.matches ? 0.85 : 0.75 + Math.sin(time * (0.7 + hash(x, y, 21)) + x * 3 + y) * 0.25;
    const see = Math.max(empty, joined);
    if (see > 0) {
      for (let y = Math.max(0, y0); y < Math.min(p.rows.length, y1); y++) for (let x = Math.max(0, x0); x < Math.min(p.rows[0].length, x1); x++) {
        if (hash(x, y, 20) > 0.3 || !isStill(x, y)) continue;
        star(g, x * T + 3 + Math.floor(hash(x, y, 22) * 10), y * T + 3 + Math.floor(hash(x, y, 23) * 10), see * wink(x, y));
      }
    }
    for (const { place, at } of STARS) {
      if (place !== s.place) continue;
      const y = at[1] * T + 9;
      puddle(g, mid(at[0]), y);
      const see2 = s.stars.includes(place) ? 1 : empty;
      if (see2 > 0) star(g, mid(at[0]), y, see2 * wink(at[0], at[1]), true);
    }
    if (joined) {
      const at = POND.map(([x, y]) => [mid(x), y * T + 8]);
      const long = at.map((a, i) => Math.hypot(at[(i + 1) % 3][0] - a[0], at[(i + 1) % 3][1] - a[1]));
      const all = long.reduce((a, b) => a + b);
      const gleam = calm.matches || joined < 1 ? -99 : time * 14 % all;
      let n = 0;
      at.forEach((a, i) => {
        const b = at[(i + 1) % 3];
        for (let d = 0; d < long[i] && n < joined * all; d++, n++) {
          const near = Math.max(0, 1 - Math.abs(n - gleam) / 6);
          g.globalAlpha = 0.5 + near * 0.5;
          g.fillStyle = near > 0.5 ? "#f4f8ff" : "#a9c4ee";
          g.fillRect(Math.round(a[0] + (b[0] - a[0]) * d / long[i]), Math.round(a[1] + (b[1] - a[1]) * d / long[i]), 1, 1);
        }
      });
      g.globalAlpha = 1;
    }
    if (s.place === "clearing") POND.forEach((at, i) => {
      if (s.stars.includes(STARS[i].place)) star(g, mid(at[0]), at[1] * T + 8, wink(at[0], at[1]), true);
    });
  }
  function starshine(mid) {
    const k = (time - risen) / 3.2;
    const at = STARS.find((q) => q.place === s.place)?.at;
    if (k >= 1 || !at || s.stars[s.stars.length - 1] !== s.place) return;
    const x = mid(at[0]);
    const y = at[1] * T + 9;
    const see = Math.min(1, (1 - k) * 2) * (calm.matches ? 1 : Math.min(1, k * 8));
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = see;
    g.drawImage(glow(44, STAR, 0.5), x - 44, y - 48);
    g.drawImage(glow(20, STAR, 0.4), x - 20, y - 22);
    g.globalCompositeOperation = "source-over";
    g.fillStyle = "#d5e4ff";
    for (const lag of [0, 0.22]) {
      const r = calm.matches ? 14 + lag * 40 : (k - lag) * 44;
      if (r <= 0) continue;
      g.globalAlpha = see * (calm.matches ? 0.8 : Math.max(0, 1 - r / 44));
      for (let a = 0; a < 6.283; a += 0.05) g.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * 0.55), 2, 1);
    }
    g.globalAlpha = 1;
  }
  function glint(x, y) {
    for (let i = 0; i < 2; i++) {
      const k = (time * 0.16 + hash(x, y, i)) % 1;
      if (k > 0.3) continue;
      g.fillStyle = s.place === "mill" ? "#4d8f92" : s.place === "valley" ? "#8d6f9e" : "#4a5b7c";
      const w = 2 + Math.floor(Math.sin(k / 0.3 * Math.PI) * 5);
      g.fillRect(x * T + 3 + Math.floor(hash(x, y, i + 4) * 6), y * T + 5 + Math.floor(hash(x, y, i + 8) * 9) + (s.place === "mill" ? Math.floor(k * 20) : 0), w, 1);
    }
  }
  function exit(at, W, H) {
    if (s.place === "clearing" && (at[0] === 23 && !s.flags.orrel || at[0] === 6 && !s.flags.seen)) return;
    const near = Math.hypot(me.x - at[0], me.y - at[1]) < 2.5;
    const [dx, dy] = at[0] <= 1 ? [-1, 0] : at[0] >= W - 1 ? [1, 0] : at[1] <= 1 ? [0, -1] : [0, H > 0 ? 1 : 0];
    const k = calm.matches ? 1 : Math.floor(time * 2.5) % 3;
    const x = at[0] * T + 8 - dx * 12 + dx * k;
    const y = at[1] * T + 8 - dy * 12 + dy * k;
    g.globalCompositeOperation = "lighter";
    g.drawImage(glow(26, [190, 170, 230], 0.45), at[0] * T + 8 - 26, at[1] * T + 8 - 26);
    g.globalCompositeOperation = "source-over";
    if (near) return;
    for (const [edge, colour] of [[1, "#1a1524"], [0, "#ffe7b8"]]) {
      g.fillStyle = colour;
      for (let i = 0; i < 6; i++) {
        const w = 3 + edge * 2;
        const h = 1 + edge * 2;
        if (dx) {
          g.fillRect(x - dx * i - 1 - edge, y - i - edge, w, h);
          g.fillRect(x - dx * i - 1 - edge, y + i - edge, w, h);
        } else {
          g.fillRect(x - i - edge, y - dy * i - 1 - edge, h, w);
          g.fillRect(x + i - edge, y - dy * i - 1 - edge, h, w);
        }
      }
    }
  }
  var deaf = 0;
  var follow2 = null;
  var press = null;
  var world = (sx, sy) => [(sx / scale + Math.round(cam.x)) / T - 0.5, (sy / scale + Math.round(cam.y)) / T - 0.5];
  function thingsHere() {
    const p = PLACES[s.place];
    const out2 = [];
    const add = (want2, r = 1.15, dy = -0.25) => {
      out2.push({ want: want2, x: want2.at[0], y: want2.at[1] + dy, r });
    };
    for (const c of p.cups) if (c.id !== "O") add({ kind: "cup", id: c.id, at: c.at }, c.gift ? 1.3 : 1.1, c.gift ? -0.25 : -0.45);
    for (const n of p.people) add({ kind: "person", id: n.id, at: n.at }, n.id === "orrel" ? 1.9 : 1.2, n.id === "orrel" ? -0.8 : -0.4);
    for (const c of p.carvings) add({ kind: "carving", id: c.id, at: c.at });
    for (const v of p.ways) if (tile(s, v.at[0], v.at[1]) === "walk") add({ kind: "way", at: v.at }, 1.2, 0);
    if (s.place === "clearing") {
      if (!s.flags.shy) add({ kind: "light", id: "shy", at: [Math.round(shy.x), Math.round(shy.y)] });
      if (!s.flags.bait) add({ kind: "light", id: "bait", at: [Math.round(bait.x), Math.round(bait.y)] });
      if (!s.flags.ladder) add({ kind: "ladder", at: [18, 3] }, 1.2, 0.5);
      if (!s.flags.orrel) add({ kind: "brambles", at: [21, 15] }, 1.3, 0);
    }
    if (s.place === "mill") {
      if (!s.flags.weir) add({ kind: "light", id: "weir", at: WEIR });
      const m = mothsAt(s);
      if (m) add({ kind: "moths", at: m }, 1.3);
    }
    if (s.place === "valley") {
      for (const b of s.bales) if (tile(s, b[0], b[1]) === "bale") add({ kind: "bale", at: b }, 1.2, -0.3);
    }
    if (s.place === "underroot") {
      if (!s.flags.copy) add({ kind: "light", id: "copy", at: s.copy });
      if (s.lantern) add({ kind: "snail", at: SNAIL }, 1.3);
    }
    return out2;
  }
  function tap(sx, sy) {
    const [x, y] = world(sx, sy);
    let best = null;
    let near = Infinity;
    for (const t of thingsHere()) {
      const d = Math.hypot(t.x - x, t.y - y) / t.r * (t.want.kind === "light" ? 0.6 : 1);
      if (d <= 1 && d < near) {
        near = d;
        best = t.want;
      }
    }
    const at = best?.at ?? [Math.round(x), Math.round(y)];
    ripples.push({ x: at[0] * T + 8, y: at[1] * T + (best ? 4 : 9), t: 0, hit: !!best });
    blip.tap();
    if (best) {
      goFor(best);
      return;
    }
    want = { kind: "ground", at };
    const hop = me.step ? null : steps(s, s.at).find((st) => st.over.some((o) => same(o, at)));
    if (hop) {
      walkTo(hop.at);
      return;
    }
    if (s.flags.barefoot && !me.step && beside(s.at, at) && tile(s, at[0], at[1]) === "gap") {
      want = null;
      me.path = [];
      why(at);
      return;
    }
    const off = walkTo(at);
    if (off > 0.5 && !me.path.length && !me.step) {
      want = null;
      why(at);
      return;
    }
    if (off <= 1.5) want = me.path.length ? { kind: "ground", at: me.path[me.path.length - 1].at } : null;
  }
  function lead() {
    const [x, y] = world(follow2.sx, follow2.sy);
    if (Math.hypot(x - me.x, y - me.y) < 0.7) {
      me.path = [];
      return;
    }
    walkTo([Math.round(x), Math.round(y)]);
  }
  stage.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
  stage.addEventListener("contextmenu", (e) => e.preventDefault());
  stage.addEventListener("pointerdown", (e) => {
    if (press) return;
    if (mode === "talk") {
      if (!$("talk-close").hidden) closeTalk();
      return;
    }
    if (mode === "valley") {
      hurryOn();
      return;
    }
    if (mode === "scene") {
      closeScene();
      return;
    }
    if (mode !== "play") return;
    if (performance.now() < deaf) return;
    try {
      stage.setPointerCapture(e.pointerId);
    } catch {
    }
    press = { id: e.pointerId, sx: e.clientX, sy: e.clientY, t: performance.now() };
    follow2 = null;
    hush();
    look2 = null;
    tap(e.clientX, e.clientY);
  });
  stage.addEventListener("pointermove", (e) => {
    if (!press || e.pointerId !== press.id || mode !== "play") return;
    if (follow2) {
      follow2 = { sx: e.clientX, sy: e.clientY };
      return;
    }
    if (Math.hypot(e.clientX - press.sx, e.clientY - press.sy) > 14) {
      want = null;
      follow2 = { sx: e.clientX, sy: e.clientY };
    }
  });
  var release = (e) => {
    if (!press || e.pointerId !== press.id) return;
    press = null;
    if (follow2) {
      follow2 = null;
      me.path = [];
      if (!me.step) meet();
    }
  };
  stage.addEventListener("pointerup", release);
  stage.addEventListener("pointercancel", release);
  var KEYS = {
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    w: [0, -1],
    s: [0, 1],
    a: [-1, 0],
    d: [1, 0]
  };
  var down = /* @__PURE__ */ new Set();
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Tab") {
      trap(e);
      return;
    }
    if (mode === "scene" && (e.key === "Escape" || e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      closeScene();
      return;
    }
    if (mode === "valley" && (e.key === "Escape" || e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      hurryOn();
      return;
    }
    if (e.key === "Escape" && mode === "talk") {
      closeTalk();
      return;
    }
    if (e.key === "Escape" && mode === "panel" && !$("panel").hidden) {
      closePanel();
      return;
    }
    if (mode !== "play") return;
    const onButton = document.activeElement instanceof HTMLButtonElement;
    if (KEYS[e.key]) {
      e.preventDefault();
      down.add(e.key);
      want = null;
      hush();
      if (onButton) stage.focus({ preventScroll: true });
    } else if ((e.key === "Enter" || e.key === " ") && !onButton) {
      e.preventDefault();
      const near = thingsHere().filter((t) => t.want.kind !== "way").sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
      if (near && Math.hypot(near.x - me.x, near.y - me.y) < 3) goFor(near.want);
    } else if (e.key === "m") openMap();
  });
  function trap(e) {
    const box = ["panel", "talk", "title"].map((id) => $(id)).find((b) => !b.hidden);
    if (!box) return;
    const all = [...box.querySelectorAll("button")].filter((b) => b.offsetParent !== null || b.getClientRects().length > 0);
    if (!all.length) return;
    const i = all.indexOf(document.activeElement);
    e.preventDefault();
    all[i < 0 ? 0 : (i + (e.shiftKey ? all.length - 1 : 1)) % all.length].focus();
  }
  addEventListener("keyup", (e) => {
    down.delete(e.key);
    if (!down.size && !me.step && mode === "play") meet();
  });
  addEventListener("blur", () => {
    down.clear();
    press = null;
    follow2 = null;
  });
  function keysLead() {
    if (me.step || !down.size || mode !== "play") return;
    let dx = 0;
    let dy = 0;
    for (const k of down) {
      dx += KEYS[k][0];
      dy += KEYS[k][1];
    }
    dx = Math.sign(dx);
    dy = Math.sign(dy);
    if (!dx && !dy) return;
    const all = [...walkNext()];
    const go = all.find((q) => Math.sign(q.at[0] - s.at[0]) === dx && Math.sign(q.at[1] - s.at[1]) === dy) ?? all.find((q) => dx && Math.sign(q.at[0] - s.at[0]) === dx && q.at[1] === s.at[1]) ?? all.find((q) => dy && Math.sign(q.at[1] - s.at[1]) === dy && q.at[0] === s.at[0]);
    if (go) me.path = [go];
  }
  function* walkNext() {
    const w = walkFrom(s);
    for (const { prev, step: step2 } of w.from.values()) if (prev === key(s.at)) yield step2;
  }
  var noteTimer = 0;
  function note2(text, at = 0, of = 0) {
    if (!text) return;
    $("note").textContent = text;
    if (of) {
      const row = document.createElement("span");
      row.className = "steps";
      row.append(...pips(of, at));
      $("note").append(row);
    }
    $("note").classList.add("is-on");
    covered($("note"));
    clearTimeout(noteTimer);
    noteTimer = window.setTimeout(hush, 2600 + text.length * 55);
  }
  function hush() {
    $("note").classList.remove("is-on");
    if ($("talk").hidden) covered(null);
  }
  function told(text) {
    $("told").textContent = text;
  }
  function think(what, text, need = 0, have = 0) {
    silence();
    thought = { what, need, have, t: 0 };
    told(text);
  }
  var saying = null;
  var HEAD = { orrel: 48, mirren: 27, tansy: 17, other: 22 };
  function say(who, lines, wait = 0) {
    if (!lines.length) return;
    saying = { who, at: PLACES[s.place].people.find((q) => q.id === who).at, lines, i: -1, t: calm.matches ? 0 : -wait };
  }
  function silence() {
    saying = null;
    $("say").hidden = true;
  }
  function speech(dt) {
    if (!saying) return;
    saying.t += dt;
    const q = saying;
    const over2 = q.i >= 0 && q.t > (q.i < q.lines.length - 1 ? 2.6 : 5);
    if (q.i < 0 && q.t >= 0 || over2 && q.i < q.lines.length - 1) {
      q.i++;
      q.t = 0;
      $("say").textContent = q.lines[q.i];
      $("say").hidden = false;
      blip.talk(q.who);
    } else if (over2 || q.i === q.lines.length - 1 && Math.hypot(me.x - q.at[0], me.y - q.at[1]) > 2.4) {
      silence();
      return;
    }
    if (q.i < 0) return;
    const el = $("say");
    const half = el.offsetWidth / 2 + 8;
    const x = ((q.at[0] + 0.5) * T - cam.x) * scale;
    const under = q.who !== "orrel" && q.who !== "other" && me.y < q.at[1] + 0.6;
    const y = ((q.at[1] + 1) * T - (under ? 0 : HEAD[q.who]) - cam.y) * scale;
    el.classList.toggle("is-under", under);
    const left = Math.max(half, Math.min(innerWidth - half, x));
    el.style.left = `${left}px`;
    el.style.top = `${Math.max(118, y)}px`;
    el.style.setProperty("--tip", `${x - left}px`);
  }
  function openTalk(which) {
    stop();
    hush();
    silence();
    mode = "talk";
    $("talk-pic").hidden = false;
    for (const id of ["talk-count", "talk-close"]) $(id).hidden = which !== "pic";
    for (const id of ["talk-text", "talk-choice"]) $(id).hidden = which !== "choice";
    document.body.classList.add("is-talking");
    $("talk").hidden = false;
    $("talk").setAttribute("aria-label", which === "pic" ? "A carving" : "A choice");
    covered($("talk"));
  }
  function closeTalk() {
    if (justFound && (s.carvings.length === 6 || s.carvings.length === 8)) {
      bloom([me.x, me.y - 0.5]);
      blip.great();
      if (s.carvings.length === 8) told(TOLD.all);
    }
    justFound = false;
    $("talk").hidden = true;
    covered(null);
    deaf = performance.now() + 350;
    document.body.classList.remove("is-talking");
    mode = "play";
    mood("walk");
    stage.focus({ preventScroll: true });
  }
  function ask(here2, then) {
    openTalk("choice");
    const c = $("talk-pic");
    either(c.getContext("2d"), here2);
    c.setAttribute("aria-label", TOLD.either);
    mood("hush");
    $("talk-text").textContent = GIFT.ask;
    $("talk-yes").textContent = GIFT.yes;
    $("talk-no").textContent = GIFT.no;
    covered($("talk"));
    $("talk-no").focus({ preventScroll: true });
    $("talk-yes").onclick = () => {
      closeTalk();
      then();
    };
    $("talk-no").onclick = closeTalk;
  }
  $("talk-close").addEventListener("click", closeTalk);
  var pips = (of, n) => Array.from({ length: of }, (_, i) => {
    const e = document.createElement("i");
    e.className = i < n ? "mark is-found" : "mark";
    return e;
  });
  function hud() {
    layers(s.lantern);
    $("lantern").replaceChildren(...[0, 1, 2, 3].map((i) => {
      const e = document.createElement("i");
      e.className = i < s.lantern ? "pip is-lit" : "pip";
      return e;
    }));
    $("lantern").setAttribute("aria-label", `Lights in the lantern: ${s.lantern}`);
  }
  var nudged = "";
  var hinted = 0;
  $("goal").addEventListener("click", () => {
    closeScene();
    if (mode !== "play" || performance.now() < deaf) return;
    const steps3 = goal(s, save.been);
    hinted = nudged === steps3.join() ? (hinted + 1) % steps3.length : 0;
    nudged = steps3.join();
    note2(steps3[hinted], hinted + 1, steps3.length);
  });
  var opener = null;
  function openPanel(which) {
    opener = document.activeElement;
    stop();
    hush();
    mode = "panel";
    for (const k of ["map", "menu", "end"]) $(`panel-${k}`).hidden = k !== which;
    $("panel").hidden = false;
    $("panel").setAttribute("aria-labelledby", `${which}-title`);
    $(`${which}-close`).focus({ preventScroll: true });
  }
  function closePanel() {
    const ended = !$("panel-end").hidden;
    $("panel").hidden = true;
    deaf = performance.now() + 350;
    $("sure").hidden = true;
    $("again").hidden = false;
    mode = "play";
    opener?.focus({ preventScroll: true });
    if (!ended) return;
    $("panel-end").hidden = true;
    document.body.classList.remove("is-valley");
    if (!save.met.includes("top")) save.met.push("top");
    mood("walk");
    keep();
    told(TOLD.other2);
  }
  var lying = matchMedia("(min-width: 540px) and (max-height: 500px)");
  function paintMap() {
    const how = lying.matches ? WIDE : TALL;
    const c = $("map");
    [c.width, c.height] = how.size;
    drawMap(c.getContext("2d"), save, how);
    $("map-names").replaceChildren(...PLACE_ORDER.map((id) => {
      const e = document.createElement("span");
      e.textContent = save.been.includes(id) ? PLACES[id].name : "?";
      if (save.been.includes(id) && (s.carvings.length || s.flags.seen)) {
        const all = PLACES[id].carvings;
        const m = document.createElement("b");
        m.append(...pips(all.length, all.filter((c2) => s.carvings.includes(c2.id)).length));
        m.setAttribute("role", "img");
        m.setAttribute("aria-label", `, carvings found: ${all.filter((c2) => s.carvings.includes(c2.id)).length} of ${all.length}`);
        e.append(m);
      }
      e.className = save.been.includes(id) ? "" : "is-far";
      const [x, y, w] = how.at[id];
      e.style.left = `${(x + w / 2) / how.size[0] * 100}%`;
      e.style.top = `${y / how.size[1] * 100}%`;
      return e;
    }));
  }
  lying.addEventListener("change", paintMap);
  function openMap() {
    closeScene();
    if (mode !== "play" || performance.now() < deaf) return;
    paintMap();
    openPanel("map");
  }
  $("open-map").addEventListener("click", openMap);
  $("open-menu").addEventListener("click", () => {
    closeScene();
    if (mode === "play" && performance.now() > deaf) openPanel("menu");
  });
  for (const k of ["map", "menu", "end"]) $(`${k}-close`).addEventListener("click", closePanel);
  $("panel").addEventListener("pointerdown", (e) => {
    if (e.target === $("panel") && performance.now() > deaf) closePanel();
  });
  function showSound(on2) {
    $("sound").setAttribute("aria-pressed", String(on2));
    $("sound").textContent = on2 ? "Sound: on" : "Sound: off";
  }
  var loud = soundWanted();
  showSound(loud);
  function setSound(on2) {
    loud = on2;
    sound(on2, s.place);
    keepSound(on2);
    showSound(on2);
    layers(s.lantern);
  }
  $("sound").addEventListener("click", () => setSound(!loud));
  $("again").addEventListener("click", () => {
    $("again").hidden = true;
    $("sure").hidden = false;
    $("sure-no").focus();
  });
  $("sure-no").addEventListener("click", () => {
    $("sure").hidden = true;
    $("again").hidden = false;
    $("again").focus();
  });
  $("sure-yes").addEventListener("click", () => {
    forget();
    save = newSave();
    start();
    closePanel();
    intro();
  });
  function start() {
    s = save.state;
    [shy.x, shy.y] = SHY_START;
    put(s.at);
    me.face = s.at[1] > 30 ? "up" : "down";
    before = null;
    repaint();
    look();
    aim(1);
    hud();
    hum(s.place);
    $("place").textContent = PLACES[s.place].name;
  }
  function intro() {
    note2(FIRST);
    stage.focus({ preventScroll: true });
  }
  function begin() {
    document.body.classList.remove("is-title");
    $("title").hidden = true;
    mode = "play";
    const isNew = save.seconds < 1;
    keep();
    if (isNew) {
      intro();
      stillWater(6);
      return;
    }
    stage.focus({ preventScroll: true });
    if (isLit(s, "Z")) openView("ledge");
    else if (s.flags.end && !save.met.includes("top")) openView("top");
    else if (s.flags.seen && !save.been.includes("valley") && s.place === "clearing" && s.at[1] <= 3) wayOver();
    else {
      if (s.flags.seen && !save.been.includes("valley")) quiet = 60;
      if (!meet()) openScene();
    }
  }
  $("begin").addEventListener("click", () => {
    if (loud) sound(true, s.place);
    else keepSound(false);
    layers(s.lantern);
    begin();
  });
  $("begin-loud").addEventListener("click", () => {
    setSound(true);
    begin();
  });
  var view = "ledge";
  var vista = 0;
  var valleyAt = 0;
  var vistaTold = -1;
  var VISTA = 3.6;
  function openView(which) {
    view = which;
    document.body.classList.add("is-valley");
    hush();
    silence();
    mode = "valley";
    mood("wide");
    valleyAt = time;
    vista = 0;
    vistaTold = -1;
  }
  function hurryOn() {
    if (vista < (view === "top" ? TOP : VALLEY).length - 1 && vista % 1 * VISTA > 1.2) vista = Math.floor(vista) + 1;
  }
  function ledgeOver() {
    mode = "play";
    document.body.classList.remove("is-valley");
    deaf = performance.now() + 350;
    s = sceneOver(s);
    mood("walk");
    fly([9, 1.5], [me.x, me.y - 0.4], true, () => bloom([me.x, me.y - 0.5]), 0.6);
    changed();
    wayOver();
  }
  var OVER_EDGE = [6, 1];
  function wayOver() {
    quiet = 60;
    glance([6, 3], 2.4);
    bloom(OVER_EDGE);
    told(TOLD.edge);
  }
  function playValley(dt) {
    vista += dt / VISTA;
    const n = Math.floor(vista);
    const words = view === "top" ? TOP : VALLEY;
    if (n >= words.length) {
      vista = words.length - 0.01;
      if (view === "ledge") {
        ledgeOver();
        return;
      }
      $("end-count").replaceChildren(...pips(8, s.carvings.length));
      $("end-count").setAttribute("aria-label", `Carvings found: ${s.carvings.length} of 8`);
      openPanel("end");
      deaf = performance.now() + 700;
      return;
    }
    if (n === vistaTold) return;
    vistaTold = n;
    told(words[n]);
    if (view === "top") {
      if (!n) blip.great();
      return;
    }
    if (n === 1) blip.caught(1);
    if (n === 2) blip.take();
    if (n === 3) blip.great();
  }
  var last = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1e3 || 0);
    last = now;
    if (press && !follow2 && mode === "play" && now - press.t > 280) {
      want = null;
      follow2 = { sx: press.sx, sy: press.sy };
    }
    keysLead();
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    rest(document.hidden);
    if (document.hidden && mode !== "title") keep();
  });
  addEventListener("pagehide", () => {
    if (mode !== "title") keep();
  });
  if (save.seconds >= 1) {
    $("begin").textContent = "Carry on";
    $("begin-loud").textContent = "Carry on with sound";
  }
  if (soundChosen()) $("begin-loud").hidden = true;
  resize();
  start();
  requestAnimationFrame(frame);
  Object.assign(window, {
    longDusk: {
      state: () => ({ ...s, mode, busy: !!me.step || me.path.length > 0, shy: [shy.x, shy.y], me: [me.x, me.y], heading, looked }),
      herding: () => herding().length,
      ways: () => PLACES[s.place].ways.map((v) => v.at),
      screen: (x, y) => [((x + 0.5) * T - Math.round(cam.x)) * scale, ((y + 0.5) * T - Math.round(cam.y)) * scale]
    }
  });
})();
