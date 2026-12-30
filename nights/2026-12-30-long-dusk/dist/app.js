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
      "###^^^^^^^^^^^^^^^^^^###",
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
      { at: [23, 15], to: "mill", land: [1, 11], name: "The mill path" }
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
      { id: "C", at: [11, 11], name: "sluice stone" },
      { id: "E", at: [7, 24], name: "lane stone" },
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
      "####m..............m######",
      "####..._..._.......o######",
      "####................######",
      "####..................####",
      "####..........o.....######",
      "####m..............m######",
      "##########################"
    ],
    shifts: {
      h: { cup: "H", off: "hollow", on: "moss" }
    },
    cups: [
      { id: "H", at: [16, 7], name: "top stone" },
      { id: "I", at: [18, 14], name: "passage stone" },
      { id: "R", at: [5, 13], gift: "root", name: "lamp-root" }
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
      { at: [17, 23], r: 9 }
    ]
  };
  var PLACES = { clearing, mill, underroot };
  var PLACE_ORDER = ["clearing", "mill", "underroot"];
  var START = { place: "clearing", at: [11, 32] };
  var SNAIL = [13, 14];
  var MOTH_HOME = [7, 27];
  var MOTH_PERCH = { E: [7, 26], F: [18, 23] };
  var HALL = { x0: 4, x1: 21, y0: 21, y1: 26, light: [15, 23], other: [6, 24], enter: [6, 21] };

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
        const step = Math.min(bands, Math.floor(a + dither(x, y) * 0.8)) / bands;
        img.data.set([colour[0], colour[1], colour[2], step * strength * 255], (y * r * 2 + x) * 4);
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
    carvings: []
  });
  var same = (a, b) => a[0] === b[0] && a[1] === b[1];
  var far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  var isLit = (s2, cup2) => s2.lit.includes(cup2);
  var findCup = (id) => {
    for (const p of Object.values(PLACES)) for (const c of p.cups) if (c.id === id) return c;
    throw new Error(`no stone ${id}`);
  };
  function ground(s2, x, y) {
    const p = PLACES[s2.place];
    const ch = p.rows[y]?.[x] ?? "#";
    const shift = p.shifts[ch];
    if (!shift) return ch;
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
  function steps(s2, from, stride = s2.flags.barefoot ? s2.lantern : 0, through) {
    const out2 = [];
    const [x, y] = from;
    const ok = (dx, dy) => {
      const k = tile(s2, x + dx, y + dy);
      return k === "walk" || k === through;
    };
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      if (ok(dx, dy)) {
        out2.push({ at: [x + dx, y + dy], over: [] });
        continue;
      }
      const over2 = [];
      let k = 1;
      while (k <= stride && tile(s2, x + dx * k, y + dy * k) === "gap") {
        over2.push([x + dx * k, y + dy * k]);
        k++;
      }
      if (over2.length && ok(dx * k, dy * k)) out2.push({ at: [x + dx * k, y + dy * k], over: over2 });
    }
    for (const [dx, dy] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) {
      if (ok(dx, dy) && ok(dx, 0) && ok(0, dy)) out2.push({ at: [x + dx, y + dy], over: [] });
    }
    return out2;
  }
  var key = (at) => at[1] * 64 + at[0];
  function walkFrom(s2, stride, through) {
    const cost = /* @__PURE__ */ new Map([[key(s2.at), 0]]);
    const from = /* @__PURE__ */ new Map();
    const open = [{ at: s2.at, c: 0 }];
    while (open.length) {
      let b = 0;
      for (let i = 1; i < open.length; i++) if (open[i].c < open[b].c) b = i;
      const { at, c } = open.splice(b, 1)[0];
      if (c > cost.get(key(at))) continue;
      for (const st of steps(s2, at, stride, through)) {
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
  function strideFor(s2, goal2) {
    for (let n = 1; n <= 6; n++) if (closest(walkFrom(s2, n), goal2).off <= 1.01) return n;
    return null;
  }
  function blockedBy(s2, goal2) {
    for (const k of ["dark", "snail", "moths"]) if (closest(walkFrom(s2, void 0, k), goal2).off <= 1.01) return k;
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
    return { ...s2, lantern: s2.lantern - 1, lit: [...s2.lit, id], flags };
  }
  var sceneOver = (s2) => isLit(s2, "Z") ? { ...s2, lantern: s2.lantern + 1, lit: s2.lit.filter((k) => k !== "Z") } : s2;
  var canGive = (s2) => !!s2.flags.barefoot && !s2.flags.wheel && !s2.flags.root;
  var WEIR = [11, 4];
  var BAITED = [16, 24];
  var catchLight = (s2, id) => ({ ...s2, lantern: s2.lantern + 1, flags: { ...s2.flags, [id]: true } });
  var DIZZY = 8;
  function copyStep(s2, to) {
    const t = { ...s2, at: to };
    let did2 = "step";
    if (s2.dizzy) t.dizzy = s2.dizzy - 1;
    else {
      let [x, y] = s2.copy;
      const pillar = (a, b) => ground(s2, a, b) === "o";
      const free = (a, b) => a >= HALL.x0 && a <= HALL.x1 && b >= HALL.y0 && b <= HALL.y1 && tile(t, a, b) === "walk" && !same([a, b], to);
      const dx = Math.sign(to[0] - s2.at[0]);
      const dy = Math.sign(to[1] - s2.at[1]);
      if (dx) {
        if (free(x - dx, y)) x -= dx;
        else if (pillar(x - dx, y)) did2 = "bump";
      }
      if (dy) {
        if (free(x, y + dy)) y += dy;
        else if (pillar(x, y + dy)) did2 = "bump";
      }
      t.copy = [x, y];
      if (did2 === "bump") t.dizzy = DIZZY;
    }
    if (!beside(to, t.copy)) return { s: t, did: did2 };
    if (t.dizzy || s2.dizzy) return { s: t, did: "caught" };
    t.copy = far(HALL.light, to) > far(HALL.other, to) ? HALL.light : HALL.other;
    return { s: t, did: "slip" };
  }
  var inHall = (at) => at[1] >= HALL.y0 && at[0] >= HALL.x0 && at[0] <= HALL.x1;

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
    const look2 = LOOK[s2.place];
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
      floor: look2.floor.map(rgb),
      path: look2.path.map(rgb),
      water: look2.water.map(rgb),
      leaf: look2.leaf.map(rgb),
      rock: look2.rock.map(rgb),
      bank: look2.bank.map(rgb),
      moss: MOSS.map(rgb),
      deep: rgb(look2.deep),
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
            const face = !wall(m(x, y + 9)) && !lip;
            c = lip ? C.leaf[4] : face ? ramp(C.leaf.slice(1, 4), n * 0.7 + noise(x * 2, y, 5, 8) * 0.3) : ramp(C.leaf.slice(0, 2), n);
          } else c = C.deep;
        } else if (k === PLANK) {
          const across = s2.place === "clearing" ? y % 5 === 0 : x % 5 === 0;
          c = across ? C.wood[0] : ramp(C.wood.slice(1), n);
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
            g2.fillStyle = look2.floor[hash(x, y, 41 + i) > 0.5 ? 4 : 3];
            if (under) {
              g2.fillRect(fx, fy, 2, 1);
              continue;
            }
            g2.fillRect(fx, fy - 2, 1, 2);
            g2.fillRect(fx + 2, fy - 3, 1, 3);
            g2.fillRect(fx + 4, fy - 1, 1, 1);
            if (hash(x, y, 51 + i) > 0.86) {
              g2.fillStyle = look2.flowers[i % 2];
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
          const cx = x * T + 8 + Math.round((hash(x, y, 80) - 0.5) * 5);
          const cy = y * T + (at(x, y + 1) === TREE ? 8 : 3) + Math.round((hash(x, y, 81) - 0.5) * 4);
          const r = edge ? 10 + hash(x, y, 82) * 2.5 : 9;
          const cols = edge ? look2.leaf : look2.leaf.slice(0, 3);
          if (at(x, y + 1) !== TREE) {
            g2.fillStyle = look2.bank[0];
            g2.fillRect(cx - 2, cy + 6, 4, 9);
            g2.fillStyle = look2.bank[1];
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
  var drawn = (id, w, h, f) => once(id, () => {
    const { c, g: g2 } = sheet(w, h);
    f(g2);
    return c;
  });
  function walker(g2, x, y, face, phase, moving, lift, bare) {
    const key2 = face === "left" || face === "right" ? "side" : face;
    const body = once(`walk-${key2}`, () => sprite(WALK[key2], CLOAK));
    const step = moving ? Math.sin(phase * Math.PI * 2) : 0;
    const bob = moving ? Math.round(Math.abs(step)) : 0;
    g2.fillStyle = "rgba(8,10,16,0.35)";
    g2.fillRect(x - 5, y - 1, 10, 2);
    g2.fillRect(x - 4, y - 2, 8, 4);
    const top = y - 17 - lift - bob;
    for (const [i, sx] of [[1, -3], [-1, 1]]) {
      const up = step * i > 0.3 ? 1 : 0;
      const dx = key2 === "side" ? Math.round(step * i * 1.5) : 0;
      g2.fillStyle = bare ? SKIN : "#2b3628";
      g2.fillRect(x + sx + dx, y - 3 - up - lift, 2, 3);
    }
    g2.save();
    g2.translate(x, top);
    if (face === "left") g2.scale(-1, 1);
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
  var handAt = (face) => face === "left" ? -6 : 5;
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
    const c = drawn("orrel", 54, 46, (k) => {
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
    const c = drawn(`cup${seed % 3}`, 20, 24, (k) => {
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
    const c = drawn(`rock${seed % 5}`, 22, 20, (k) => {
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
    const c = drawn("slab", 14, 18, (k) => {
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
      g2.fillStyle = "#f6e7bd";
      const k = Math.floor(t % 2.6 * 6);
      g2.fillRect(x + 3, y - 15 + k, 1, 3);
      g2.fillRect(x + 2, y - 14 + k, 3, 1);
    }
  }
  function snail(g2, x, y, shy2) {
    const c = drawn("snail", 34, 30, (k) => {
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
  function millHouse(g2, x, y, warm) {
    const c = drawn(`mill${warm}`, 108, 92, (k) => {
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
      for (const wx of [18, 80]) {
        k.fillStyle = "#2b2320";
        k.fillRect(wx, 50, 14, 12);
        k.fillStyle = warm ? "#ffd996" : "#e0944c";
        k.fillRect(wx + 1, 51, 12, 10);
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
    const c = drawn("lamproot", 40, 44, (k) => {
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
    const c = drawn("bramble", 36, 28, (k) => {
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
  function smallDoor(g2, x, y, lit) {
    g2.fillStyle = "#86654a";
    g2.fillRect(x - 5, y - 11, 10, 11);
    g2.fillRect(x - 4, y - 13, 8, 2);
    g2.fillStyle = "#4f3530";
    g2.fillRect(x - 3, y - 10, 6, 10);
    g2.fillRect(x - 2, y - 11, 4, 1);
    g2.fillStyle = lit ? "#ffd996" : "#2b2024";
    g2.fillRect(x - 1, y - 8, 2, 2);
  }
  function flatStone(g2, x, y) {
    lump(g2, x, y - 7, 8, 6, STONE.slice(1), 8, 0.1);
  }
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
  function valley(g2, w, h, t, look2) {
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
    if (look2 < 1) {
      cup(g2, x + 12, y + 1, 1, false);
      return;
    }
    cup(g2, x + 12, y + 1, 1, look2 < 2);
    if (look2 < 2) {
      g2.globalCompositeOperation = "lighter";
      g2.drawImage(glow(20, WARM, 0.5), x - 8, y - 32);
      g2.globalCompositeOperation = "source-over";
    }
    walker(g2, x - 4, y + 1, look2 < 3 ? "right" : "down", 0, false, 0, true);
    g2.globalCompositeOperation = "lighter";
    g2.drawImage(glow(34, WARM, 0.6), x + 1 - 34, y - 6 - 34);
    g2.globalCompositeOperation = "source-over";
    const n = look2 < 2 ? 5 : 6;
    for (let i = 0; i < n; i++) {
      const a = t * 0.8 + i * 6.283 / n;
      g2.fillStyle = "#fff6dc";
      g2.fillRect(Math.round(x + 1 + Math.cos(a) * 9), Math.round(y - 7 + Math.sin(a) * 5), 2, 2);
    }
    if (look2 >= 3) {
      g2.fillStyle = SKIN;
      g2.fillRect(x - 11, y - 14, 2, 2);
      g2.fillStyle = "#86996b";
      g2.fillRect(x - 10, y - 12, 2, 4);
    }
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
  }

  // src/map.ts
  var Q = 3;
  var MAP_AT = {
    clearing: [2, 14, 24 * Q],
    mill: [82, 14, 26 * Q],
    underroot: [82, 128, 26 * Q]
  };
  var MAP_SIZE = [162, 214];
  var INK = {
    clearing: { land: "#4f7354", wet: "#34456a" },
    mill: { land: "#55806c", wet: "#256672" },
    underroot: { land: "#7a5f43", wet: "#2b2228" }
  };
  function drawMap(g2, save2) {
    g2.clearRect(0, 0, ...MAP_SIZE);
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
      const [ox, oy, w] = MAP_AT[id];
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
    if (save2.state.flags.seen) dashed(14, 140, 50, 50);
  }

  // src/save.ts
  var KEY = "long-dusk:save";
  var SOUND = "long-dusk:sound";
  var blank = (id) => "0".repeat(PLACES[id].rows.length * PLACES[id].rows[0].length);
  var newSave = () => ({
    v: 1,
    state: fresh(),
    seen: { clearing: blank("clearing"), mill: blank("mill"), underroot: blank("underroot") },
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
      if (isLit(state, "Z") && (state.place !== "clearing" || state.at[1] > 3 || state.flags.ladder)) state = sceneOver(state);
      if (tile(state, state.at[0], state.at[1]) !== "walk") {
        const way = PLACES[state.place].ways[0];
        const door = PLACES[way.to].ways.find((w) => w.to === state.place);
        state.at = closest(walkFrom({ ...state, at: door.land }), state.at).at;
      }
      const seen = { ...base2.seen };
      for (const id of Object.keys(seen)) if (got2.seen?.[id]?.length === seen[id].length) seen[id] = got2.seen[id];
      return {
        ...base2,
        state,
        seen,
        been: Array.isArray(got2.been) ? got2.been : [state.place],
        met: Array.isArray(got2.met) ? got2.met : [],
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
  var on = false;
  var SCALE = [220, 246.9, 277.2, 329.6, 370, 440, 493.9, 554.4, 659.3];
  var HUM = { clearing: [110, 165.4], mill: [123.5, 185.6], underroot: [82.4, 123.9] };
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
      drone = [0, 1].map(() => {
        const o = ac.createOscillator();
        const g2 = ac.createGain();
        o.type = "triangle";
        g2.gain.value = 0.035;
        o.connect(g2).connect(low);
        o.start();
        return { o, g: g2 };
      });
    }
    void ac.resume();
    out.gain.setTargetAtTime(1, ac.currentTime, 0.3);
    hum(place);
  }
  function hum(place) {
    if (!ac) return;
    drone.forEach((d, i) => d.o.frequency.setTargetAtTime(HUM[place][i], ac.currentTime, 0.6));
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
  var blip = {
    tap: () => note(SCALE[4], 0, 0.18, 0.02),
    step: (n) => note(SCALE[n % 5] / 2, 0, 0.09, 0.012),
    hop: (n) => note(SCALE[(n + 3) % 9], 0, 0.3, 0.035),
    place: () => run([0, 2, 5], 0.09, 1.4),
    take: () => run([5, 2, 0], 0.07, 0.7, 0.045),
    caught: () => run([2, 5, 7, 8], 0.1, 1.2),
    talk: (who) => note(who === "orrel" ? 110 : who === "tansy" ? 554.4 : 293.7, 0, 0.14, 0.03),
    carving: () => run([4, 3], 0.14, 1),
    no: () => note(165, 0, 0.22, 0.03),
    great: () => run([0, 2, 3, 5, 7, 8], 0.14, 2.2)
  };

  // src/story.ts
  var NAMES = { orrel: "Orrel", mirren: "Mirren", tansy: "Tansy", carving: "A carving", "": "" };
  var say = (who, ...t) => t.map((text) => ({ who, text }));
  function lightsOut(s2) {
    const out2 = [];
    for (const id of PLACE_ORDER) for (const c of PLACES[id].cups) if (s2.lit.includes(c.id) && !c.gift && c.id !== "Z") out2.push(`the ${c.name} ${id === s2.place ? "here" : IN[id]}`);
    if (!out2.length) return "";
    return `You left ${out2.length === 1 ? "one" : "lights"} in ${out2.length > 1 ? `${out2.slice(0, -1).join(", ")} and ${out2[out2.length - 1]}` : out2[0]}.`;
  }
  var IN = { clearing: "in the clearing", mill: "at the mill", underroot: "in Underroot" };
  function carvingsLeft(s2) {
    const out2 = PLACE_ORDER.map((id) => [PLACES[id].carvings.filter((c) => !s2.carvings.includes(c.id)).length, IN[id]]).filter(([n]) => n > 0);
    return `Still to find: ${out2.map(([n, where]) => `${n === 1 ? "one" : "two"} ${where}`).join(", ")}.`;
  }
  function goal(s2, been) {
    const f = s2.flags;
    if (!f.shy) return { now: "Find a light for your empty lantern", hint: "The light by the pond is shy. It backs away when you walk at it, and gets curious when you stand still." };
    if (!f.bait && !s2.lit.includes("A")) return { now: "Find out what the stone by the brook is for", hint: "The stone has a hollow the size of a light. Tap it to put yours in." };
    if (!f.bait) return { now: "Another light has come to look", hint: "It settled beside the lit stone. Tap it." };
    if (!f.orrel) return { now: "Cross the brook and wake the old stone", hint: "One light stays behind and holds the bridge. Carry the other to the biggest stone in the clearing." };
    if (!f.weir) {
      if (!been.includes("mill")) return { now: "Take the path to the mill", hint: "The brambles east of Orrel have opened." };
      return { now: "Reach the light in the middle of the mill race", hint: "The sluice stone dries the ford but floods the weir. It can be reached from both banks, so you can take your light back on the other side." };
    }
    if (!f.copy) {
      if (!been.includes("underroot")) return { now: "Find the way down to Underroot", hint: "Moths cover the lane south of the mill. They sit by the nearest lit stone they can see, and there is one on each bank." };
      if (s2.place === "underroot" && s2.lantern === 0 && closest(walkFrom(s2), HALL.enter).off > 1.01) {
        return { now: "Fetch a light to carry through the dark", hint: `Any stone gives back the light you put in it. ${lightsOut(s2)}` };
      }
      return { now: "Find the light that does what you do", hint: s2.lantern > 0 ? "The snail in the doorway lets nobody by with a light. Leave yours in a stone." : "It steps left when you step right. It never lets you touch it, but it doesn\u2019t look where it is going. Get it to walk into a pillar, then go to it while it sees stars." };
    }
    if (!f.barefoot) return { now: "Tell Tansy you have the copycat", hint: "She is by the big root, on the west side of Underroot." };
    if (!f.wheel && !f.root) return { now: "Give one light away: to the mill wheel, or to Tansy\u2019s root", hint: s2.lantern < 1 && s2.lit.length ? `Your lantern is empty, and either of them needs a light. ${lightsOut(s2)}` : `You only get to do one of them. The hollow tree, the way out at the far left of Underroot, is one hop from the clearing.${s2.lit.length ? ` ${lightsOut(s2)}` : ""}` };
    if (!f.seen) {
      if (s2.lantern < 3 && s2.lit.length > 1) return { now: "Reach the stone on the ledge above the clearing", hint: `The way up takes three lights, and you carry ${["none", "one", "two"][s2.lantern]}. ${lightsOut(s2)}` };
      return {
        now: "Reach the stone on the ledge above the clearing",
        hint: f.wheel ? "The wheel runs again and the pond has dropped. One flat stone is showing below the cliff." : "The root has grown up into the pond, below the cliff. Three lights carry you across three tiles of water."
      };
    }
    if (!f.ladder) return { now: "Let the rope ladder down", hint: "It is rolled up at the east end of the ledge." };
    if (s2.carvings.length < 6) return { now: `Carvings found: ${s2.carvings.length} of 6`, hint: `${carvingsLeft(s2)} Islands and corners you could not reach before are worth another look.` };
    return { now: "All six carvings found", hint: "The way on is still being written." };
  }
  function talk(who, s2, met) {
    const f = s2.flags;
    if (who === "orrel") {
      if (!f.orrel) {
        return say("", s2.lantern > 0 ? "A very old stone, fast asleep." : "A very old stone, fast asleep. There is a hollow in its brow, just the size of a light.");
      }
      if (f.seen) return say("orrel", "You saw someone out there. With a full lantern.", "I won\u2019t say who. I\u2019ll say I\u2019m glad you met them from a distance.", "Go gently, Lantern. I\u2019d like one more evening. I always would.");
      if (f.wheel) return say("orrel", "I can hear the wheel. I\u2019d forgotten that it squeaks.", "Bread in the air, and still no morning. Well. Mirren never did wait for permission.", "There\u2019s a stone on the ledge above me. We haven\u2019t spoken for a hundred years. Wake it, would you? Don\u2019t say it was my idea.");
      if (f.root) return say("orrel", "They\u2019ve gone quiet below. Properly quiet.", "So that is what sleeping sounds like. I had been picturing something worse.", "There\u2019s a stone on the ledge above me. We haven\u2019t spoken for a hundred years. Wake it, would you? Don\u2019t say it was my idea.");
      if (f.barefoot) return say("orrel", "Where are your shoes?", "Hm. The last one went barefoot too, by the end.");
      if (s2.lit.includes("A") && s2.lantern < 2) return say("orrel", "The brambles east of me have let go. They only held on because I asked them to.", "Mind the moss, it\u2019s older than manners.");
      return say("orrel", "I\u2019m not sleeping. I\u2019m resting loudly.", "Bring them home, if you must. Slowly.");
    }
    if (who === "mirren") {
      if (f.wheel) return say("mirren", "Listen to that! Round and round, like it never sulked.", met ? "Your bun. It\u2019s a hundred years late, so it had time to rise." : "You\u2019ll have a bun. Everybody will have a bun.", "The pond up your way will be dropping, now the water has somewhere to go.");
      if (f.root) return say("mirren", "You gave it to the little ones. I heard them stop.", "No, no. I\u2019d have done it too, if I were nicer. Bread can wait. Bread is good at it.");
      if (f.barefoot) return say("mirren", "Barefoot! In my mill!", "Put a light in my wheel and it will turn, night or no night. You won\u2019t get it back. I would like to be honest about that.");
      if (f.weir) return say("mirren", "You got the one on the weir. I\u2019ve been looking at that for years. My legs are long, but my nerve is short.", "More of them below, in Underroot. The lane goes down behind the mill, if the moths will have you.");
      if (met) return say("mirren", "The stone in the race works the sluice. Lit, the ford runs dry and the weir floods. Unlit, the other way about.", "I\u2019ve been about to open for a hundred years.");
      return say("mirren", "Closed! No night, no morning. No morning, no bread.", "The sun stopped halfway down and my wheel stopped with it. I\u2019ve been about to open for a hundred years.", "If it\u2019s lights you want, there is one out on the weir. The stone in the race works the sluice.");
    }
    if (f.root) return say("tansy", "Shh.", "They\u2019re asleep. Really asleep. Pip is snoring and it\u2019s the best thing I ever heard.", "You can go up through the hollow tree. The root has grown all the way into your pond, I think it wanted to see out.");
    if (f.wheel) return say("tansy", "I heard the wheel start.", "It\u2019s all right. It goes round and round, and it\u2019s a bit like a song. Pip is nearly asleep. Pip is always nearly asleep.");
    if (f.barefoot) return say("tansy", "The root wants a light and it keeps it. So does Mirren\u2019s wheel.", "You\u2019ve got one to spare. Not two. I counted.");
    if (f.copy) {
      return say(
        "tansy",
        "You caught it! It never lets me. It did everything I did, but smug.",
        "You should take your shoes off. No, really. That\u2019s how the one in the carving did it. The moss can\u2019t feel you through shoes.",
        "Now it grows under you, one step for every light you carry. If you leave them all in stones, you\u2019ll just get wet feet.",
        "And if you have a light to spare... the big root here used to be our night-light. It would keep it, though. For always. Mirren\u2019s wheel is the same."
      );
    }
    if (met) return say("tansy", "It\u2019s in the hall below. When you go left it goes right. When you go up it goes up.", "I got it to bump into a pillar once. It saw stars, and it stood still for ages. But I was laughing too much to catch it.");
    return say(
      "tansy",
      "Shh. They\u2019re almost asleep. They\u2019ve been almost asleep forever.",
      "Are you the one from the carving? You\u2019re shorter.",
      "There\u2019s a light in the hall below us that does everything I do, the wrong way round. If you catch it, come and tell me how."
    );
  }
  var ORREL_WAKES = say(
    "orrel",
    "Mm. Is it morning?",
    "No. No, it wouldn\u2019t be. We saw to that.",
    "Oh. You\u2019re bringing them back. Was that wise?",
    "Keep it, dear, I only wanted a look at you. There are more at the mill. I\u2019ll have a word with the brambles."
  );
  var GIFT = {
    wheel: {
      ask: "The hub has a hollow the size of a light. If you give it one, the wheel turns again, and the light stays here for good. You need the other three to cross the wide water, so Tansy\u2019s root would go without.",
      yes: "Give it to the wheel",
      no: "Not yet",
      done: [
        { who: "", text: "The wheel shudders, thinks it over, and turns. Somewhere behind the wall an oven sighs." },
        { who: "mirren", text: "Oh. Oh, I\u2019ll have to find my apron. I\u2019m wearing my apron. I\u2019ll have to find some flour!" }
      ]
    },
    root: {
      ask: "The root is cold, with a hollow in it the size of a light. If you give it one, it glows again, and the light stays here for good. You need the other three to cross the wide water, so Mirren\u2019s wheel would go without.",
      yes: "Give it to the root",
      no: "Not yet",
      done: [
        { who: "", text: "The glow goes down into the root, and along it, and round every small door. One by one, the voices behind them stop." },
        { who: "tansy", text: "...Pip? Pip!" },
        { who: "tansy", text: "They\u2019re asleep. You did it. Now go away, please. Quietly. Thank you. Go away." }
      ]
    }
  };
  var HOME = {
    away: "The lights you had left in stones saw it from where they were, and have come home to the lantern. You carry three.",
    moths: " Over at the mill, the moths have nothing left to look at. They will be back across the lane.",
    here: "The other three lean out of the lantern to look. Then they settle down again, closer together."
  };
  var AGAIN = {
    "Where are your shoes?": say("orrel", "Still no shoes.", "The moss doesn\u2019t mind. It would have said.")
  };
  var ENOUGH = "It would take another light, and keep it. With fewer than three you could never cross the wide water. You leave it be.";
  var NOT_YET = "It has a hollow the size of a light, but something tells you it wouldn\u2019t give it back. Better to ask somebody first.";
  var EMPTY = "A hollow the size of a light. Your lantern is empty.";
  var LIGHTS = {
    shy: "It climbs into the lantern as if it had been its own idea. You carry one light.",
    bait: "It only wanted company.",
    weir: "It smells of river. It holds on tight.",
    copy: "It holds up a lantern of its own, sees yours, and gives in."
  };
  var CARVINGS = [
    "A hooded figure with a lantern. They are not putting a light into the stone. They are taking it out.",
    "Somebody in a hood, tucking a light in behind a weir, the way you would hide a present.",
    "A ring of people round one big stone, holding on to each other. Everyone is awake. Nobody looks tired yet.",
    "Somebody in a hood sits by a small bed. The lantern is shut, so as not to wake anyone. It didn\u2019t help.",
    "The sun, halfway down, with a rope round it. A great many hands are on the rope.",
    "Two hooded figures, facing each other. One lantern is full and one is empty. Someone has worn the empty one smooth, by touching it."
  ];
  var VALLEY = [
    { who: "", text: "From up here you can see over the trees. The stones go on and on, all of them dark." },
    { who: "", text: "No. Not all of them. Far off, one is lit, and somebody is standing by it. A hood. A lantern." },
    { who: "", text: "They reach in and take the light out. Their lantern is very bright. It must be nearly full." },
    { who: "", text: "Then they look up, straight at you, and lift a hand." }
  ];
  var mothLine = (s2) => s2.place === "mill" && s2.at[1] > 27 ? REMARKS.mothsBehind : mothsAt(s2) && s2.lit.some((k) => k === "E" || k === "F") ? "They have settled in the glow, wing to wing. They always choose the lit stone nearest the lane." : "Moths, hundreds of them, asleep across the lane. A few lean towards your lantern, but it won\u2019t hold still for them.";
  var REMARKS = {
    after: "Your light climbs back into the lantern. The stone stays awake. At the east end of the ledge there is a rope ladder, rolled up.",
    afterAgain: "Your light climbs back into the lantern.",
    taken: "It took its light back out of the stone, and the moss went with it.",
    takenEmpty: "It took its light back out of the stone, and the moss went with it. Yours is empty, and it is too dark in there to follow.",
    mothsBehind: "With no stone lit at the mill, the moths have settled across the lane again. The other way out is the hollow tree, on the far left of Underroot.",
    snail: "A snail the size of a door, in the door. It draws in its eyes at your lantern. It isn\u2019t moving for anything that bright.",
    dark: "It is too dark to walk there with an empty lantern.",
    ladder: "A rope ladder, rolled up at the top. Of course it is.",
    ladderDown: "You kick it over the edge. It unrolls all the way down, with a very satisfying clatter.",
    brambles: "Brambles, wound so tight that they must be doing it on purpose.",
    water: "Too wide to step over.",
    bump: "It walked straight into a pillar! It is seeing stars. Quick, before it has its wits back.",
    slip: "You almost had it. It ducks under your arm and is off to the other end of the hall.",
    slipAgain: "Gone again, and quite pleased with itself. It would have to walk into something first.",
    turned: "You went one way, so it went the other. It never looks where it is going, though.",
    back: "That is the way you came in. You aren\u2019t done here yet.",
    mothsLane: "The moths lift, all at once, and settle by the lane stone. That puts them right in the gap.",
    mothsFar: "The moths lift, all at once, and pour across the water to the lit stone. The lane is clear.",
    mothsBack: "With no lit stone to look at, the moths drift back to the lane.",
    over: "It hovers over the water, watching you. It looks as if it would like company.",
    weir: "It has settled out on the weir."
  };
  var wide = (need, have) => {
    const n = ["no lights", "one light", "two lights", "three lights", "four lights", "five lights", "six lights"];
    return `That gap takes ${n[need]}. You carry ${n[have]}.`;
  };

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
    const fit = (at, view, size, a, b) => size + a + b <= view ? (size - view) / 2 : Math.max(-a, Math.min(size + b - view, at - view / 2));
    const [ex, ey] = scene ? SCENE.eye : [me.x, me.y];
    const tx = fit(ex * T + 8, VW, w, 0, 0);
    let ty = fit(ey * T + 4, VH, h, Math.ceil(104 / scale), Math.ceil(68 / scale));
    if (cover) ty = Math.max(ty, me.y * T + 26 - cover / scale);
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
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
    path: []
  };
  var still = 0;
  var want = null;
  var pads = [];
  var ripples = [];
  var bursts = [];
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
    follow = null;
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
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const a = [t.at[0] + dx, t.at[1] + dy];
        if (w.cost.has(key(a)) && (!best || w.cost.get(key(a)) < w.cost.get(key(best)))) best = a;
      }
      me.path = pathTo(w, best ?? closest(w, t.at).at);
    } else me.path = pathTo(w, closest(w, t.at).at);
    if (!me.path.length && !me.step) arrive();
  }
  function beginStep() {
    const next = me.path.shift();
    if (!next) return;
    const kind = tile(s, next.at[0], next.at[1]);
    if (kind !== "walk") {
      me.path = [];
      return;
    }
    me.from = s.at;
    me.step = next;
    me.t = 0;
    const dx = next.at[0] - s.at[0];
    const dy = next.at[1] - s.at[1];
    me.len = next.over.length ? 0.24 + next.over.length * 0.13 : Math.hypot(dx, dy) / PACE;
    me.face = Math.abs(dx) >= Math.abs(dy) && dx ? dx > 0 ? "right" : "left" : dy > 0 ? "down" : "up";
    did = "step";
    if (s.place === "underroot" && !s.flags.copy && inHall(next.at) && inHall(s.at)) ({ s, did } = copyStep(s, next.at));
    s.at = next.at;
    still = 0;
  }
  var steps2 = 0;
  var did = "step";
  var dodged = 0;
  function landed() {
    const st = me.step;
    me.step = null;
    me.lift = 0;
    steps2++;
    if (st.over.length) blip.hop(st.over.length);
    else if (steps2 % 2) blip.step(steps2 >> 1);
    look();
    if (s.place === "underroot" && !s.flags.copy) {
      if (!inHall(s.at)) {
        s.copy = HALL.light;
        s.dizzy = 0;
      }
      if (did === "caught") {
        got("copy");
        return;
      }
      if (did === "bump") {
        stop();
        bursts.push({ x: s.copy[0], y: s.copy[1] - 0.6, t: 0 });
        blip.no();
        note2(REMARKS.bump);
        return;
      }
      if (did === "slip") {
        stop();
        blip.no();
        note2(dodged++ ? REMARKS.slipAgain : REMARKS.slip);
        return;
      }
    }
    if (s.place === "clearing" && s.at[1] === 33) {
      stop();
      note2(REMARKS.back);
      return;
    }
    if (s.place === "mill" && !s.flags.weir && beside(s.at, WEIR)) {
      got("weir");
      return;
    }
    const way = PLACES[s.place].ways.find((v) => same(v.at, s.at));
    if (way) {
      travel(way.to, way.land);
      return;
    }
    if (!me.path.length && !follow) arrive();
  }
  function arrive() {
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
      note2(mothLine(s));
      return;
    }
    if (t.kind === "snail") {
      note2(REMARKS.snail);
      return;
    }
    if (t.kind === "brambles") {
      note2(REMARKS.brambles);
      return;
    }
    if (t.kind === "light") {
      if (t.id === "bait" && !isLit(s, "A")) note2(REMARKS.over);
      else if (t.id === "copy" && inHall(s.at)) note2(REMARKS.turned);
      else if (t.id === "weir" && !near) note2(REMARKS.weir);
      return;
    }
    if (t.kind === "ladder") {
      if (s.at[1] > 3 || !near) {
        note2(REMARKS.ladder);
        return;
      }
      s.flags.ladder = true;
      note2(REMARKS.ladderDown);
      blip.place();
      changed([18, 3]);
      return;
    }
    if (!near) {
      note2(why(t.at));
      return;
    }
    if (t.kind === "cup") useStone(t.id);
    if (t.kind === "person") chat(t.id);
    if (t.kind === "carving") readCarving(t.id);
  }
  function why(at) {
    const by = blockedBy(s, at);
    if (by === "moths") return mothLine(s);
    if (by === "snail") return REMARKS.snail;
    if (by === "dark" || s.lantern === 0 && !lamplit(s, at[0], at[1])) return `${REMARKS.dark} ${lightsOut(s)}`;
    if (s.flags.barefoot) {
      const need = strideFor(s, at);
      if (need !== null && need > s.lantern) return wide(need, s.lantern);
    }
    const k = ground(s, at[0], at[1]);
    return k === "~" || k === "water" || k === "_" || k === "hollow" || strideFor(s, at) !== null ? REMARKS.water : "";
  }
  function travel(to, land) {
    const veil = $("veil");
    veil.classList.add("is-on");
    stop();
    const held = mode;
    mode = "panel";
    setTimeout(() => {
      s.place = to;
      s.copy = HALL.light;
      s.dizzy = 0;
      put(land);
      if (!save.been.includes(to)) {
        save.been.push(to);
        quiet = 0;
      }
      repaint();
      look();
      aim(1);
      hum(to);
      keep();
      hud();
      $("place").textContent = PLACES[to].name;
      veil.classList.remove("is-on");
      mode = held;
      if (!openScene() && to === "mill" && s.at[1] > 27 && blockedBy(s, [7, 25]) === "moths") note2(REMARKS.mothsBehind);
    }, calm.matches ? 0 : 260);
  }
  function put(at) {
    s.at = at;
    me.x = at[0];
    me.y = at[1];
    me.step = null;
    me.path = [];
    still = 0;
    const m = mothsAt(s);
    if (m) [swarm.x, swarm.y] = m;
    [slug.x, slug.y] = snailHome();
    [copy.x, copy.y] = s.copy;
    if (isLit(s, "A")) [bait.x, bait.y] = BAITED;
    else [bait.x, bait.y] = OVER_BROOK;
  }
  var snailHome = () => s.lantern > 0 ? SNAIL : [11.4, 12.6];
  function changed(from) {
    quiet = 0;
    save.state = s;
    repaint(from);
    keep();
    hud();
  }
  function keep() {
    save.state = s;
    store(save);
  }
  function got(id) {
    s = catchLight(s, id);
    me.path = [];
    want = null;
    follow = null;
    bursts.push({ x: me.x, y: me.y - 0.5, t: 0 });
    blip.caught();
    changed();
    note2(id === "shy" || s.lantern === 1 ? LIGHTS[id] : `${LIGHTS[id]} You carry ${["no", "one", "two", "three", "four"][s.lantern]}.`);
  }
  var usedAt = -1;
  function useStone(id) {
    const c = findCup(id);
    if (c.gift) {
      if (isLit(s, id)) return;
      if (s.flags.wheel || s.flags.root) {
        note2(ENOUGH);
        return;
      }
      if (!canGive(s)) {
        note2(NOT_YET);
        return;
      }
      if (!s.lantern) {
        note2(EMPTY);
        return;
      }
      const q = GIFT[c.gift];
      const away = s.lit.length > 0;
      const moths2 = c.gift === "root" && (isLit(s, "E") || isLit(s, "F"));
      ask(q.ask, q.yes, q.no, () => {
        s = useCup(s, id);
        bursts.push({ x: c.at[0], y: c.at[1], t: 0 });
        blip.great();
        changed(c.at);
        speak([...q.done, { who: "", text: away ? HOME.away + (moths2 ? HOME.moths : "") : HOME.here }]);
      });
      return;
    }
    if (time - usedAt < 0.4) return;
    usedAt = time;
    const lit = isLit(s, id);
    const next = useCup(s, id);
    const swarmed = mothsAt(s);
    if (!next) {
      if (!lit) {
        note2(EMPTY);
        blip.no();
      }
      return;
    }
    s = next;
    bursts.push({ x: c.at[0], y: c.at[1] - 0.4, t: 0 });
    if (lit) blip.take();
    else blip.place();
    changed(c.at);
    if (s.place === "mill") {
      const to = mothsAt(s);
      if (to && swarmed && !same(to, swarmed)) note2(isLit(s, "E") ? REMARKS.mothsLane : isLit(s, "F") ? REMARKS.mothsFar : REMARKS.mothsBack);
    }
    if (id === "Z") {
      setTimeout(openValley, calm.matches ? 0 : 1100);
      mode = "panel";
    }
  }
  var heard = /* @__PURE__ */ new Set();
  function chat(id) {
    if (id === "orrel" && !s.flags.orrel && s.lantern > 0) {
      s = useCup(s, "O");
      bursts.push({ x: 11, y: 13, t: 0 });
      blip.great();
      changed([20, 15]);
      speak(ORREL_WAKES);
      return;
    }
    let lines2 = talk(id, s, save.met.includes(id));
    const first = lines2[0].text;
    if (heard.has(first) && AGAIN[first]) lines2 = AGAIN[first];
    heard.add(first);
    if (id !== "orrel" || s.flags.orrel) {
      if (!save.met.includes(id)) save.met.push(id);
    }
    speak(lines2, () => {
      if (id === "tansy" && s.flags.copy && !s.flags.barefoot) {
        s.flags.barefoot = true;
        bursts.push({ x: me.x, y: me.y, t: 0 });
        blip.great();
        changed();
        note2("You take your shoes off. The moss is warm. Now you can cross gaps as wide as the lights you carry.");
      } else keep();
    });
  }
  function readCarving(id) {
    const first = !s.carvings.includes(id);
    if (first) s.carvings = [...s.carvings, id];
    blip.carving();
    speak([{ who: "carving", text: CARVINGS[id] }], () => {
      if (first) {
        changed();
        note2(`Carvings found: ${s.carvings.length} of 6.`);
      }
    }, id);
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
    if (before) {
      before.r += dt * 260;
      if (before.r > 520) before = null;
    }
    if (scene) playScene(dt);
    if (mode === "play") {
      save.seconds += dt;
      quiet += dt;
      if (quiet > 100) {
        quiet = -200;
        note2(goal(s, save.been).hint);
      }
      still += dt;
      if (!me.step && follow) lead();
      if (!me.step && me.path.length) beginStep();
      if (!me.step && !me.path.length && want && !follow) arrive();
      if (me.step) {
        me.t += dt / me.len;
        me.phase = (me.phase + dt * 2.6) % 1;
        const k = Math.min(1, me.t);
        me.x = me.from[0] + (s.at[0] - me.from[0]) * k;
        me.y = me.from[1] + (s.at[1] - me.from[1]) * k;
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
      if (d < 1.05) got("shy");
    } else if (!s.flags.bait && isLit(s, "A") && Math.hypot(bait.x - BAITED[0], bait.y - BAITED[1]) < 0.2 && beside(s.at, BAITED) && !me.step) got("bait");
  }
  var SCENE = { eye: [18, 5], by: [17, 7], stone: [16, 7], take: 1.5, look: 2.3, run: 3, end: 4.6, off: [[17, 7], [17, 8], [18, 9], [18, 13]] };
  var scene = null;
  function openScene() {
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
    if (!scene) return;
    const cut = !scene.taken;
    scene = null;
    mode = "play";
    if (cut) repaint(SCENE.stone);
    save.met.push("stone");
    keep();
    note2(s.lantern ? REMARKS.taken : REMARKS.takenEmpty);
  }
  function sceneCopy() {
    const { t } = scene;
    const face = t < SCENE.look ? "left" : t < SCENE.run ? "up" : "down";
    if (t < SCENE.run || calm.matches) return { x: SCENE.by[0], y: SCENE.by[1], face: t < SCENE.look ? "left" : "up", walking: false, see: calm.matches && t > SCENE.end - 0.6 ? 0 : 1 };
    const k = (t - SCENE.run) / (SCENE.end - SCENE.run);
    const at = k * (SCENE.off.length - 1);
    const i = Math.min(SCENE.off.length - 2, Math.floor(at));
    const [a, b] = [SCENE.off[i], SCENE.off[i + 1]];
    return { x: a[0] + (b[0] - a[0]) * (at - i), y: a[1] + (b[1] - a[1]) * (at - i), face, walking: true, see: Math.min(1, (1 - k) * 3) };
  }
  var glowing = (id) => isLit(s, id) || id === "Z" && !!s.flags.seen || id === "H" && !!scene && !scene.taken;
  function render() {
    if (mode === "valley") {
      valley(g, VW, VH, time, talkAt);
      return;
    }
    const cx = Math.round(cam.x);
    const cy = Math.round(cam.y);
    const p = PLACES[s.place];
    g.fillStyle = s.place === "underroot" ? "#150f13" : "#10171a";
    g.fillRect(0, 0, VW, VH);
    g.drawImage(base, -cx, -cy);
    if (before) {
      g.save();
      g.beginPath();
      g.rect(0, 0, VW, VH);
      g.arc(before.x - cx, before.y - cy, before.r, 0, 7, true);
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
        if (ch === "m") things.push({ y: foot(y), draw: () => mushrooms(g, mid(x), foot(y), x + y) });
        if (ch === "n") things.push({ y: foot(y) + 1, draw: () => doorway(g, mid(x), foot(y) + 4) });
      }
    }
    for (const q of pads) {
      const r = q.t < 0.15 ? 4 : q.t > 1.1 ? 3 : 7;
      g.fillStyle = "#3f6045";
      g.fillRect(mid(q.x) - r, q.y * T + 8 - (r >> 1), r * 2, r + 2);
      g.fillStyle = "#8fb271";
      g.fillRect(mid(q.x) - r + 1, q.y * T + 8 - (r >> 1), r * 2 - 2, Math.max(2, r - 2));
    }
    const hx = mid(me.x) + handAt(me.face);
    const hy = foot(me.y) - 9 - me.lift;
    const lampR = 26 + s.lantern * 14;
    const shine = (lamp, stone) => {
      g.globalCompositeOperation = "lighter";
      if (s.lantern) g.drawImage(glow(lampR, WARM, lamp), hx - lampR, hy - lampR);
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
    for (const n of p.people) things.push({ y: foot(n.at[1]), draw: () => person(g, n.id, mid(n.at[0]), foot(n.at[1]) + (n.id === "orrel" ? 2 : 0), time, !!s.flags.orrel) });
    for (const c of p.carvings) things.push({ y: foot(c.at[1]) - 2, draw: () => slab(g, mid(c.at[0]), foot(c.at[1]) - 1, s.carvings.includes(c.id), time + c.id) });
    if (s.place === "clearing") {
      if (!s.flags.orrel) for (const y of [15.4]) things.push({ y: foot(y), draw: () => {
        brambles(g, mid(20.6), foot(y));
        brambles(g, mid(21.8), foot(y) - 2);
      } });
      things.push({ y: 6 * T, draw: () => ladder(g, mid(18), 4 * T, 6 * T, !!s.flags.ladder) });
    }
    if (s.place === "mill") {
      things.push({ y: 9 * T, draw: () => millHouse(g, 3 * T, 9 * T, !!s.flags.wheel) });
      if (mothsAt(s)) things.push({ y: foot(swarm.y) + 1, draw: () => moths(g, mid(swarm.x), foot(swarm.y), time, calm.matches) });
      if (s.flags.wheel && !calm.matches) {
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
      for (const [x, y] of [[4, 13], [6, 13], [8, 13], [10, 13]]) things.push({ y: 0, draw: () => smallDoor(g, mid(x), y * T, !!s.flags.root) });
    }
    const feet = foot(me.y);
    things.push({ y: feet, draw: () => walker(g, mid(me.x), feet, me.face, me.phase, !!me.step, me.lift, !!s.flags.barefoot) });
    if (s.place === "underroot" && !s.flags.copy) {
      const other = { left: "right", right: "left", up: "up", down: "down" };
      things.push({ y: foot(copy.y), draw: () => {
        g.globalAlpha = 0.45;
        walker(g, mid(copy.x), foot(copy.y), other[me.face], me.phase, !!me.step, 0, false);
        g.globalAlpha = 1;
      } });
    }
    const imp = scene ? sceneCopy() : null;
    if (imp) things.push({ y: foot(imp.y), draw: () => {
      g.globalAlpha = 0.6 * imp.see;
      walker(g, mid(imp.x), foot(imp.y), imp.face, scene.t * 2.6 % 1, imp.walking, 0, false);
      g.globalAlpha = 1;
    } });
    things.sort((a, b) => a.y - b.y).forEach((t) => t.draw());
    g.drawImage(over, 0, 0);
    shine(0.07, 0.1);
    g.globalCompositeOperation = "lighter";
    for (const b of bursts) {
      const r = 20 + Math.floor(b.t * 7) * 10;
      g.globalAlpha = Math.max(0, 1 - b.t);
      g.drawImage(glow(r, WARM, 0.6), mid(b.x) - r, b.y * T + 8 - r);
      g.globalAlpha = 1;
    }
    if (s.place === "mill") for (const x of [3 * T + 19, 3 * T + 81]) g.drawImage(glow(26, [240, 150, 80], s.flags.wheel ? 0.5 : 0.3), x - 26, 9 * T - 34 - 26);
    g.globalCompositeOperation = "source-over";
    g.restore();
    if (p.dark) {
      const d = dark.g;
      d.globalCompositeOperation = "source-over";
      d.clearRect(0, 0, VW, VH);
      d.fillStyle = s.flags.root ? "rgba(12,8,14,0.38)" : "rgba(9,6,12,0.8)";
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
      const n = Math.ceil((s.dizzy ?? 0) / 2);
      for (let i = 0; i < n; i++) {
        const a = (calm.matches ? 0.6 : time * 3) + i * 6.283 / n;
        const x = mid(copy.x) + Math.round(Math.cos(a) * 9);
        const y = foot(copy.y) - 22 + Math.round(Math.sin(a) * 3);
        g.fillStyle = "#ffe9a8";
        g.fillRect(x - 1, y, 3, 1);
        g.fillRect(x, y - 1, 1, 3);
      }
    }
    for (let i = 0; i < s.lantern; i++) {
      const a = (calm.matches ? 0 : time * 1.5) + i * 6.283 / Math.max(1, s.lantern);
      const r = i === 0 ? 0 : 6;
      spark(g, Math.round(hx + Math.cos(a) * r), Math.round(hy + 3 + Math.sin(a) * r * 0.6), 9);
    }
    if (me.path.length > 2 && want && !follow) {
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
  function glint(x, y) {
    for (let i = 0; i < 2; i++) {
      const k = (time * 0.16 + hash(x, y, i)) % 1;
      if (k > 0.3) continue;
      g.fillStyle = s.place === "mill" ? "#4d8f92" : "#4a5b7c";
      const w = 2 + Math.floor(Math.sin(k / 0.3 * Math.PI) * 5);
      g.fillRect(x * T + 3 + Math.floor(hash(x, y, i + 4) * 6), y * T + 5 + Math.floor(hash(x, y, i + 8) * 9) + (s.place === "mill" ? Math.floor(k * 20) : 0), w, 1);
    }
  }
  function exit(at, W, H) {
    if (s.place === "clearing" && at[0] === 23 && !s.flags.orrel) return;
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
  var follow = null;
  var press = null;
  var world = (sx, sy) => [(sx / scale + Math.round(cam.x)) / T - 0.5, (sy / scale + Math.round(cam.y)) / T - 0.5];
  function thingsHere() {
    const p = PLACES[s.place];
    const out2 = [];
    const add = (want2, r = 1.15, dy = -0.25) => {
      out2.push({ want: want2, x: want2.at[0], y: want2.at[1] + dy, r });
    };
    for (const c of p.cups) if (c.id !== "O") add({ kind: "cup", id: c.id, at: c.at }, c.gift ? 1.3 : 0.98);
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
    if (walkTo(at) <= 1.5) want = me.path.length ? { kind: "ground", at: me.path[me.path.length - 1].at } : null;
  }
  function lead() {
    const [x, y] = world(follow.sx, follow.sy);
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
    if (mode === "talk" || mode === "valley") {
      advance();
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
    follow = null;
    hush();
    tap(e.clientX, e.clientY);
  });
  stage.addEventListener("pointermove", (e) => {
    if (!press || e.pointerId !== press.id || mode !== "play") return;
    if (follow) {
      follow = { sx: e.clientX, sy: e.clientY };
      return;
    }
    if (Math.hypot(e.clientX - press.sx, e.clientY - press.sy) > 14) {
      want = null;
      follow = { sx: e.clientX, sy: e.clientY };
    }
  });
  var release = (e) => {
    if (!press || e.pointerId !== press.id) return;
    press = null;
    if (follow) {
      follow = null;
      me.path = [];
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
  addEventListener("keyup", (e) => down.delete(e.key));
  addEventListener("blur", () => {
    down.clear();
    press = null;
    follow = null;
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
    for (const { prev, step } of w.from.values()) if (prev === key(s.at)) yield step;
  }
  var noteTimer = 0;
  function note2(text) {
    if (!text) return;
    $("note").textContent = text;
    $("note").classList.add("is-on");
    covered($("note"));
    clearTimeout(noteTimer);
    noteTimer = window.setTimeout(hush, 2600 + text.length * 55);
  }
  function hush() {
    $("note").classList.remove("is-on");
    if ($("talk").hidden) covered(null);
  }
  var lines = [];
  var talkAt = 0;
  var after;
  function speak(what, then, pic) {
    stop();
    hush();
    lines = what;
    talkAt = 0;
    after = then;
    if (mode !== "valley") mode = "talk";
    const c = $("talk-pic");
    c.hidden = pic === void 0;
    if (pic !== void 0) carving(c.getContext("2d"), pic);
    $("talk-choice").hidden = true;
    $("talk-next").hidden = false;
    document.body.classList.add("is-talking");
    $("talk").hidden = false;
    showLine();
  }
  function showLine() {
    const l = lines[talkAt];
    $("talk").dataset.who = l.who || "none";
    $("talk-who").textContent = NAMES[l.who];
    $("talk-who").hidden = !l.who;
    $("talk-text").textContent = l.text;
    $("talk-next").textContent = talkAt < lines.length - 1 ? "Go on" : "Done";
    covered($("talk"));
    blip.talk(l.who);
    $("talk-next").focus({ preventScroll: true });
  }
  function advance() {
    if ($("talk").hidden || !$("talk-choice").hidden) return;
    if (++talkAt < lines.length) {
      showLine();
      return;
    }
    closeTalk();
    const f = after;
    after = void 0;
    f?.();
  }
  function closeTalk() {
    $("talk").hidden = true;
    covered(null);
    deaf = performance.now() + 350;
    document.body.classList.remove("is-talking");
    if (mode === "talk") mode = "play";
    stage.focus({ preventScroll: true });
  }
  function ask(text, yes, no, then) {
    speak([{ who: "", text }]);
    $("talk-next").hidden = true;
    $("talk-choice").hidden = false;
    $("talk-yes").textContent = yes;
    $("talk-no").textContent = no;
    covered($("talk"));
    $("talk-no").focus({ preventScroll: true });
    $("talk-yes").onclick = () => {
      closeTalk();
      then();
    };
    $("talk-no").onclick = () => {
      closeTalk();
    };
  }
  $("talk-next").addEventListener("click", advance);
  function hud() {
    $("goal-text").textContent = goal(s, save.been).now;
    $("lantern").replaceChildren(...[0, 1, 2, 3].map((i) => {
      const e = document.createElement("i");
      e.className = i < s.lantern ? "pip is-lit" : "pip";
      return e;
    }));
    $("lantern").setAttribute("aria-label", `Lights in the lantern: ${s.lantern}`);
  }
  $("goal").addEventListener("click", () => {
    closeScene();
    if (mode === "play" && performance.now() > deaf) note2(goal(s, save.been).hint);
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
    s = sceneOver(s);
    bursts.push({ x: me.x, y: me.y - 0.5, t: 0 });
    changed();
    note2(s.flags.ladder ? REMARKS.afterAgain : REMARKS.after);
  }
  function openMap() {
    closeScene();
    if (mode !== "play" || performance.now() < deaf) return;
    const c = $("map");
    [c.width, c.height] = MAP_SIZE;
    drawMap(c.getContext("2d"), save);
    $("map-names").replaceChildren(...PLACE_ORDER.map((id) => {
      const e = document.createElement("span");
      e.textContent = save.been.includes(id) ? PLACES[id].name : "?";
      e.className = save.been.includes(id) ? "" : "is-far";
      const [x, y, w] = MAP_AT[id];
      e.style.left = `${(x + w / 2) / MAP_SIZE[0] * 100}%`;
      e.style.top = `${y / MAP_SIZE[1] * 100}%`;
      return e;
    }));
    $("map-count").textContent = `Carvings found: ${s.carvings.length} of 6`;
    openPanel("map");
  }
  $("open-map").addEventListener("click", openMap);
  $("open-menu").addEventListener("click", () => {
    closeScene();
    if (mode === "play" && performance.now() > deaf) openPanel("menu");
  });
  for (const k of ["map", "menu", "end"]) $(`${k}-close`).addEventListener("click", closePanel);
  $("panel").addEventListener("pointerdown", (e) => {
    if (e.target === $("panel")) closePanel();
  });
  var SOUND2 = ["sound", "title-sound"];
  function showSound(on2) {
    for (const id of SOUND2) {
      $(id).setAttribute("aria-pressed", String(on2));
      $(id).textContent = on2 ? "Sound: on" : "Sound: off";
    }
  }
  var loud = soundWanted();
  showSound(loud);
  for (const id of SOUND2) $(id).addEventListener("click", () => {
    loud = !loud;
    sound(loud, s.place);
    keepSound(loud);
    showSound(loud);
  });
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
    speak([
      { who: "", text: "It has been dusk for as long as anyone can remember." },
      { who: "", text: "Your lantern is empty. You are almost sure that it didn\u2019t use to be." }
    ], () => note2("Tap where you want to go, or hold your finger down and lead."));
  }
  $("begin").addEventListener("click", () => {
    document.body.classList.remove("is-title");
    $("title").hidden = true;
    mode = "play";
    if (loud) sound(true, s.place);
    const isNew = save.seconds < 1;
    keep();
    if (isNew) {
      intro();
      return;
    }
    stage.focus({ preventScroll: true });
    if (isLit(s, "Z")) openValley();
    else openScene();
  });
  function openValley() {
    document.body.classList.add("is-valley");
    mode = "valley";
    time = 0;
    speak(VALLEY, () => {
      const min = Math.max(1, Math.round(save.seconds / 60));
      const left = 6 - s.carvings.length;
      $("end-text").textContent = `That was the first part, in ${min} ${min === 1 ? "minute" : "minutes"}. Who that is, and what they want with the lights, is still being written. ${left ? `Your walk isn\u2019t over, though: ${left === 1 ? "one carving is" : `${left} carvings are`} still out there, and you have three lights to go looking with.` : "You found all six carvings, too."}`;
      openPanel("end");
    });
  }
  var last = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1e3 || 0);
    last = now;
    if (press && !follow && mode === "play" && now - press.t > 280) {
      want = null;
      follow = { sx: press.sx, sy: press.sy };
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
  if (save.seconds >= 1) $("begin").textContent = "Carry on";
  resize();
  start();
  requestAnimationFrame(frame);
  Object.assign(window, {
    longDusk: {
      state: () => ({ ...s, mode, busy: !!me.step || me.path.length > 0, shy: [shy.x, shy.y], me: [me.x, me.y] }),
      ways: () => PLACES[s.place].ways.map((v) => v.at),
      screen: (x, y) => [((x + 0.5) * T - Math.round(cam.x)) * scale, ((y + 0.5) * T - Math.round(cam.y)) * scale]
    }
  });
})();
