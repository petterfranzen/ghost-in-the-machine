"use strict";
(() => {
  // src/config.ts
  var GRID = { cols: 7, rows: 11, tile: 60 };
  var START_BRASS = 120;
  var SHED_CONDITION = 100;
  var MAX_LEVEL = 4;
  var EVOLVE_AT = 3;
  var SELL_REFUND = 0.6;
  var CROWD = { shoe: 0.2, crane: 0.35, brake: 0.2, caps: 0.2 };
  var WAVE_BONUS_BASE = 14;
  var WAVE_BONUS_PER = 1;
  var EARLY_BASE = 8;
  var EARLY_PER = 2.5;
  var EARLY_SECONDS = 30;
  var AIMS = {
    first: { label: "First", says: "the wagon furthest along" },
    last: { label: "Last", says: "the wagon furthest back" },
    heavy: { label: "Heavy", says: "the wagon with the most strength left" },
    weak: { label: "Weak", says: "the wagon nearest to wrecking" },
    fast: { label: "Fast", says: "the fastest wagon" },
    crowd: { label: "Crowd", says: "where the wagons stand thickest" },
    helper: { label: "Vans", says: "workshop vans and oil tanks, then the first wagon" }
  };
  var MACHINES = {
    shoe: {
      key: "shoe",
      name: "Drag shoe",
      cost: 25,
      up: 20,
      specs: ["twin", "derail"],
      aims: ["first", "weak", "fast", "helper"],
      marks: [{ range: 1.9, rate: 0.85, dmg: 10 }, { range: 2, rate: 1, dmg: 15 }],
      brief: "Quick and cheap. Slings an iron shoe under a wheel.",
      role: "Slings an iron shoe under a wagon in reach. The wheel climbs it and grinds. Cheap and quick, but plate shrugs most of it off."
    },
    crane: {
      key: "crane",
      name: "Yard crane",
      cost: 60,
      up: 40,
      specs: ["ball", "grab"],
      aims: ["heavy", "first", "last", "helper"],
      marks: [{ range: 2.6, rate: 0.42, dmg: 44 }, { range: 2.7, rate: 0.46, dmg: 68 }],
      brief: "Swings out and drops an iron weight. Goes through plate.",
      role: "Swings its jib over a wagon and lets an iron weight fall on the roof. Slow, but it goes through plate."
    },
    brake: {
      key: "brake",
      name: "Rail brake",
      cost: 45,
      up: 30,
      specs: ["sand", "clasp"],
      aims: [],
      marks: [{ range: 1.15, rate: 0, dmg: 0, slow: 0.6 }, { range: 1.15, rate: 0, dmg: 0, slow: 0.5 }],
      brief: "Squeezes the wheels on the rails beside it. No damage.",
      role: "Beams beside the rail squeeze passing wheels, as in every hump yard. No damage, but wagons spend longer in front of everything else. Oily wheels slip through."
    },
    caps: {
      key: "caps",
      name: "Rail caps",
      cost: 55,
      up: 40,
      specs: ["charge", "row"],
      aims: ["crowd", "first", "last"],
      marks: [{ range: 2.1, rate: 0.52, dmg: 21, splash: 1.1 }, { range: 2.2, rate: 0.58, dmg: 32, splash: 1.15 }],
      brief: "Lays a cap where they crowd. It bangs under all of them.",
      role: "An arm lays a detonating cap on the rail. The wheel sets it off and the bang catches every wagon close by."
    }
  };
  var MACHINE_ORDER = ["shoe", "crane", "brake", "caps"];
  var EVOLUTIONS = {
    twin: {
      key: "twin",
      from: "shoe",
      name: "Shoe rack",
      costs: [45, 130],
      aims: ["first", "weak", "fast", "helper"],
      marks: [{ range: 2.2, rate: 1.25, dmg: 20, targets: 2 }, { range: 2.3, rate: 1.3, dmg: 28, targets: 3 }],
      brief: "Shoes for two wagons at once, and faster.",
      role: "A full rack: every throw goes to two wagons, three at the last mark. Good against packs, poor against plate."
    },
    derail: {
      key: "derail",
      from: "shoe",
      name: "Derail",
      costs: [50, 150],
      aims: ["heavy", "first", "helper"],
      marks: [{ range: 2, rate: 0.36, dmg: 24, bite: 0.08 }, { range: 2.1, rate: 0.42, dmg: 34, bite: 0.1 }],
      brief: "Tips a wheel off the rail. The heavier the wagon, the worse.",
      role: "A hinged wedge lifts the wheel off the rail. It costs a wagon a share of its full strength whatever its plate, so the heavier the better. An engine feels a third of it."
    },
    ball: {
      key: "ball",
      from: "crane",
      name: "Drop ball",
      costs: [80, 230],
      aims: ["heavy", "first", "last", "helper"],
      marks: [{ range: 2.8, rate: 0.36, dmg: 130, crack: 2 }, { range: 2.9, rate: 0.4, dmg: 200, crack: 4 }],
      brief: "A far heavier ball, and it cracks plate for good.",
      role: "An iron ball on a long cable. One very heavy blow at a time, and every one knocks plate off the wagon for good. Wasted on skates."
    },
    grab: {
      key: "grab",
      from: "crane",
      name: "Grab crane",
      costs: [75, 200],
      aims: ["first", "heavy", "fast", "helper"],
      marks: [{ range: 2.8, rate: 0.4, dmg: 125, haul: 9 }, { range: 3, rate: 0.5, dmg: 210, haul: 13 }],
      brief: "Lifts a wagon off the rails and sets it down further back.",
      role: "Lifts a wagon clear of the rails and sets it down as far back up the line as the jib reaches. Best where two runs lie side by side. A wagon can be lifted twice, an engine never."
    },
    sand: {
      key: "sand",
      from: "brake",
      name: "Sand drag",
      costs: [50, 130],
      aims: [],
      marks: [{ range: 1.9, rate: 0, dmg: 0, slow: 0.5 }, { range: 2.3, rate: 0, dmg: 0, slow: 0.42 }],
      brief: "Sands a long run of rail. Works on oily wheels too.",
      role: "Buries a long run of rail in sand. It slows everything on it, oily wheels as well, but holds nothing."
    },
    clasp: {
      key: "clasp",
      from: "brake",
      name: "Clasp brake",
      costs: [55, 140],
      aims: ["first", "heavy", "fast"],
      marks: [{ range: 1.15, rate: 0.22, dmg: 50, slow: 0.5, hold: 1.2 }, { range: 1.15, rate: 0.28, dmg: 90, slow: 0.45, hold: 1.4 }],
      brief: "Clamps one wagon dead for a moment and grinds it.",
      role: "Heavy jaws clamp one wagon to a stand and grind its wheels, and the line behind has to wait. Each wagon is held once. Oily wheels and engines cannot be held."
    },
    charge: {
      key: "charge",
      from: "caps",
      name: "Blasting box",
      costs: [80, 220],
      aims: ["crowd", "first", "last"],
      marks: [{ range: 2.3, rate: 0.3, dmg: 58, splash: 1.5 }, { range: 2.4, rate: 0.33, dmg: 88, splash: 1.7 }],
      brief: "One big charge. Wide, and very slow to load.",
      role: "A plunger and one big charge. The bang is half as wide again and catches a whole crowd, but it is slow to load and a lone wagon is a waste of it."
    },
    row: {
      key: "row",
      from: "caps",
      name: "Cap layer",
      costs: [70, 190],
      aims: [],
      marks: [{ range: 2.2, rate: 0.75, dmg: 40, splash: 0.8, lay: 6 }, { range: 2.4, rate: 0.95, dmg: 56, splash: 0.85, lay: 10 }],
      brief: "Keeps a row of caps waiting on the rail, even between waves.",
      role: "Lays caps along the rail and leaves them there for the next wheel, between waves too. A full row stops the head of a wave; an empty one stops little."
    }
  };
  var WAGONS = {
    skate: {
      key: "skate",
      name: "Skate",
      hp: 28,
      speed: 1.65,
      reward: 4,
      armor: 0,
      leak: 3,
      carries: 0,
      len: 0.6,
      brief: "fast, and hides behind slower wagons.",
      role: "Fast and light, and never alone. It runs up behind slower wagons and hides there. A crane is wasted on it."
    },
    box: {
      key: "box",
      name: "Box wagon",
      hp: 85,
      speed: 1.1,
      reward: 7,
      armor: 0,
      leak: 6,
      carries: 0,
      len: 0.8,
      brief: "solid and unhurried.",
      role: "Solid and unhurried. Nothing special about it except the weight."
    },
    plate: {
      key: "plate",
      name: "Plate wagon",
      hp: 125,
      speed: 0.95,
      reward: 11,
      armor: 8,
      leak: 9,
      carries: 0,
      len: 0.84,
      brief: "takes 8 off every blow. Derail it.",
      role: "Plate takes 8 off every blow, so a shoe hardly marks it. Drop something on it, derail it, or crack the plate."
    },
    well: {
      key: "well",
      name: "Well wagon",
      hp: 105,
      speed: 1,
      reward: 6,
      armor: 0,
      leak: 6,
      carries: 2,
      len: 0.95,
      brief: "wreck it and two skates roll off.",
      role: "Carries two skates. Wreck it and they roll off and run, so do it early, or with something quick close behind."
    },
    oil: {
      key: "oil",
      name: "Oil tank",
      hp: 120,
      speed: 1.05,
      reward: 11,
      armor: 0,
      leak: 8,
      carries: 0,
      len: 0.87,
      brief: "brakes slip near it. Sand still grips.",
      role: "Leaks oil. Brakes and clasps slip on it and on every wagon close by. Sand still bites."
    },
    shop: {
      key: "shop",
      name: "Workshop van",
      hp: 190,
      speed: 0.85,
      reward: 18,
      armor: 3,
      leak: 12,
      carries: 0,
      len: 1,
      brief: "mends the wagons close to it.",
      role: "Fitters aboard mend the wagons close to it as they roll. Tell a machine to go for vans, or hit harder than they can mend."
    },
    loco: {
      key: "loco",
      name: "Runaway engine",
      hp: 640,
      speed: 0.62,
      reward: 70,
      armor: 6,
      leak: 18,
      carries: 0,
      len: 1.3,
      brief: "cannot be lifted or held.",
      role: "A locomotive with nobody aboard. Too heavy to lift or hold, brakes only half work on it, and it takes 18 of the 100 sheds with it."
    }
  };
  var BUFFER = 0.06;
  var OIL_REACH = 1.6;
  var MEND_REACH = 1.8;
  var MEND_RATE = 0.07;
  var SPLASH_SHARE = 0.6;
  var wavePoints = (n) => 1.3 + 2.35 * n + 0.05 * n * n;
  var POINTS = { skate: 1, box: 2, plate: 3, well: 3.2, oil: 3.4, shop: 6, loco: 0 };
  var OPENERS = [
    { name: "Skates", from: 1, share: { skate: 1 } },
    { name: "Boxes", from: 2, share: { skate: 0.55, box: 0.45 } },
    { name: "Boxes", from: 3, share: { skate: 0.3, box: 0.7 } }
  ];
  var THEMES = [
    { name: "Skate rush", from: 4, share: { skate: 0.8, box: 0.2 } },
    { name: "Plated", from: 4, share: { plate: 0.5, box: 0.25, skate: 0.25 } },
    { name: "Well wagons", from: 5, share: { well: 0.65, skate: 0.35 } },
    { name: "Oil", from: 6, share: { oil: 0.35, box: 0.35, skate: 0.3 } },
    { name: "Workshops", from: 8, share: { shop: 0.35, box: 0.2, plate: 0.25, skate: 0.2 } },
    { name: "All sorts", from: 10, share: { shop: 0.2, oil: 0.2, well: 0.25, plate: 0.2, skate: 0.15 } }
  ];
  var MIX_FROM = 8;
  var MIX_SHARE = 0.35;
  var PAIRS_FROM = 12;
  var PAIRS_FROM_TWO_WAYS = 5;
  var LOCO_FIRST = 7;
  var LOCO_EVERY = 5;
  var hasLoco = (n) => n >= LOCO_FIRST && (n - LOCO_FIRST) % LOCO_EVERY === 0;
  var GOLDEN_EVERY = 5;
  var EARLY_HP = [1, 1.15, 1.35, 2, 2.45, 2.75, 3.1, 3.9, 4.7];
  var hpMulForWave = (n) => EARLY_HP[n - 1] ?? 4.7 * 1.15 ** (Math.min(n, 12) - 9) * 1.16 ** Math.max(0, n - 12);
  var BUNCH_GAP = 0.55;
  var lullForWave = (n) => Math.max(3, 6 - 0.15 * n);
  var bunchesForWave = (n) => Math.min(5, 2 + Math.floor(n / 4));
  var cellCentre = (col, row) => ({
    x: (col + 0.5) * GRID.tile,
    y: (row + 0.5) * GRID.tile
  });

  // src/yards.ts
  var at = (col, row) => ({ col, row });
  var mirror = (route) => route.map((c) => at(6 - c.col, c.row));
  var turned = (route) => route.map((c) => at(6 - c.col, 10 - c.row));
  var BRANCH = [at(3, -1), at(3, 1), at(0, 1), at(0, 3), at(2, 3), at(2, 5), at(0, 5), at(0, 7), at(3, 7), at(3, 10)];
  var CORNER = [at(0, -1), at(0, 10), at(4, 10), at(4, 7), at(2, 7), at(2, 5), at(3, 5)];
  var YARDS = {
    hairpin: {
      key: "hairpin",
      name: "Hairpin",
      idea: "One line folded back on itself. A machine between two runs covers both.",
      // Lanes sit two rows apart so a strip of ballast lies between each pair.
      routes: [[at(0, -1), at(0, 0), at(6, 0), at(6, 2), at(0, 2), at(0, 4), at(6, 4), at(6, 6), at(0, 6), at(0, 8), at(3, 8), at(3, 10)]],
      sheds: at(3, 10),
      hills: [],
      hp: 0.94
    },
    flyover: {
      key: "flyover",
      name: "Flyover",
      idea: "The line crosses over itself. The four squares at the bridge see every wagon twice.",
      routes: [[at(3, -1), at(3, 6), at(6, 6), at(6, 2), at(0, 2), at(0, 8), at(3, 8), at(3, 10)]],
      sheds: at(3, 10),
      hills: [],
      hp: 1
    },
    tunnel: {
      key: "tunnel",
      name: "The hill",
      idea: "Nothing can touch a wagon inside the hill, so be ready on both sides of it.",
      routes: [[at(6, -1), at(6, 1), at(0, 1), at(0, 4), at(6, 4), at(6, 7), at(0, 7), at(0, 9), at(3, 9), at(3, 10)]],
      sheds: at(3, 10),
      hills: [[at(2, 0), at(4, 7)]],
      hp: 0.58
    },
    points: {
      key: "points",
      name: "The points",
      idea: "The points change after every bunch: left, right, left. The strip in the middle reaches both.",
      routes: [BRANCH, mirror(BRANCH)],
      sheds: at(3, 10),
      hills: [],
      hp: 0.56
    },
    corners: {
      key: "corners",
      name: "Two inclines",
      idea: "Two ways in, from opposite corners, and the sheds in the middle. Neither side can be left alone.",
      routes: [CORNER, turned(CORNER)],
      sheds: at(3, 5),
      hills: [],
      hp: 0.5
    }
  };
  var YARD_ORDER = ["hairpin", "flyover", "tunnel", "points", "corners"];

  // src/field.ts
  var TILE = GRID.tile;
  var W = GRID.cols * TILE;
  var H = GRID.rows * TILE;
  var RAIL_STEP = 0.1;
  var IN_SIGHT = 0.4;
  var name = (col, row) => `${col},${row}`;
  function walkCells(from, to) {
    const out2 = [];
    let { col, row } = from;
    while (col !== to.col || row !== to.row) {
      col += Math.sign(to.col - col);
      row += Math.sign(to.row - row);
      out2.push({ col, row });
    }
    return out2;
  }
  var Route = class {
    constructor(corners) {
      this.points = corners.map((c) => cellCentre(c.col, c.row));
      this.cells = [corners[0], ...corners.slice(1).flatMap((c, i) => walkCells(corners[i], c))];
      this.legs = this.points.slice(1).map((p, i) => Math.hypot(p.x - this.points[i].x, p.y - this.points[i].y));
      this.length = this.legs.reduce((a, b) => a + b, 0) / TILE;
    }
    /** The point `dist` tiles along. Before the start it runs on straight back, off
     *  the board, where wagons wait their turn; past the end it stays at the sheds. */
    pointAt(dist) {
      let left = dist * TILE;
      for (let i = 0; i < this.legs.length; i += 1) {
        if (left <= this.legs[i] || i === this.legs.length - 1) {
          const [a, b] = [this.points[i], this.points[i + 1]];
          const t = Math.min(1, left / this.legs[i]);
          return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
        }
        left -= this.legs[i];
      }
      return { ...this.points[0] };
    }
  };
  var Field = class {
    constructor(yard2) {
      this.rails = /* @__PURE__ */ new Set();
      this.hill = /* @__PURE__ */ new Set();
      this.cover = /* @__PURE__ */ new Map();
      this.common = /* @__PURE__ */ new Map();
      this.yard = yard2;
      this.routes = yard2.routes.map((r) => new Route(r));
      this.sheds = cellCentre(yard2.sheds.col, yard2.sheds.row);
      for (const r of this.routes) for (const c of r.cells) this.rails.add(name(c.col, c.row));
      for (const [a, b] of yard2.hills) {
        for (let row = a.row; row <= b.row; row += 1) for (let col = a.col; col <= b.col; col += 1) this.hill.add(name(col, row));
      }
    }
    isPath(col, row) {
      return this.rails.has(name(col, row));
    }
    canPlant(col, row) {
      return col >= 0 && row >= 0 && col < GRID.cols && row < GRID.rows && !this.isPath(col, row) && !this.hill.has(name(col, row));
    }
    /** Every square you may build on. */
    plots() {
      const out2 = [];
      for (let row = 0; row < GRID.rows; row += 1) {
        for (let col = 0; col < GRID.cols; col += 1) if (this.canPlant(col, row)) out2.push({ col, row });
      }
      return out2;
    }
    pointAt(at2) {
      return this.routes[at2.route].pointAt(at2.dist);
    }
    /** Can a machine see this place? Not off the board, and not inside a hill. */
    inSight(at2) {
      if (at2.dist < IN_SIGHT) return false;
      if (this.hill.size === 0) return true;
      const p = this.pointAt(at2);
      return !this.hill.has(name(Math.floor(p.x / TILE), Math.floor(p.y / TILE)));
    }
    /**
     * The same place measured along another route, or null where the two do not
     * share rails. Routes may share a way in and a way out, and cross between.
     * `slack` counts that much rail either side of the points as shared too, so that
     * wagons coming together there take turns.
     */
    onto(at2, route, slack = 0) {
      if (at2.route === route) return at2.dist;
      const [a, b] = [this.routes[at2.route], this.routes[route]];
      const { head, tail } = this.shared(at2.route, route);
      if (head >= 0 && at2.dist <= head + slack) return at2.dist;
      const left = a.length - at2.dist;
      return tail >= 0 && left <= tail + slack ? b.length - left : null;
    }
    /** How many tiles two routes have in common from the entry, and into the sheds. */
    shared(r, q) {
      const key = `${r}|${q}`;
      const known = this.common.get(key);
      if (known) return known;
      const [a, b] = [this.routes[r].cells, this.routes[q].cells];
      let head = 0;
      while (head < a.length && head < b.length && same(a[head], b[head])) head += 1;
      let tail = 0;
      while (tail < a.length && tail < b.length && same(a[a.length - 1 - tail], b[b.length - 1 - tail])) tail += 1;
      const out2 = { head: head - 1, tail: tail - 1 };
      this.common.set(key, out2);
      return out2;
    }
    /** Where rails go in under a hill: on the edge between two squares. */
    mouths() {
      return this.routes.flatMap((r) => r.cells.slice(1).flatMap((c, i) => {
        const o = r.cells[i];
        if (this.hill.has(name(o.col, o.row)) === this.hill.has(name(c.col, c.row))) return [];
        const [p, q] = [cellCentre(o.col, o.row), cellCentre(c.col, c.row)];
        return [{ at: { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, along: { x: q.x - p.x, y: q.y - p.y } }];
      }));
    }
    /** Which sides the rails reach the sheds from, as steps of one square. */
    ends() {
      const steps = this.routes.map((r) => {
        const [o, c] = r.cells.slice(-2);
        return { x: o.col - c.col, y: o.row - c.row };
      });
      return steps.filter((s, i) => steps.findIndex((q) => q.x === s.x && q.y === s.y) === i);
    }
    /** Where the line runs over itself: the tiles along it of the later pass, which
     *  is the one on the bridge. */
    bridges() {
      this.over ?? (this.over = this.routes.flatMap((r, route) => r.cells.flatMap((c, dist) => {
        const first = r.cells.findIndex((o) => same(o, c));
        return first < dist ? [{ route, dist }] : [];
      })));
      return this.over;
    }
    /** Where the ways part, one place for each; none when they never ran together. */
    parting() {
      if (this.routes.length < 2) return [];
      return this.routes.flatMap((_, route) => {
        const { head } = this.shared(route, route === 0 ? 1 : 0);
        return head >= 0 ? [{ route, dist: head }] : [];
      });
    }
    /** The rail a machine on `cell` covers, every tenth of a tile, entry first. This
     *  is what the rules use and what the drawing lights up. */
    covered(cell, range) {
      const key = `${cell.col},${cell.row}|${range}`;
      const known = this.cover.get(key);
      if (known) return known;
      const p = cellCentre(cell.col, cell.row);
      const out2 = [];
      this.routes.forEach((r, route) => {
        for (let i = 0; i * RAIL_STEP <= r.length; i += 1) {
          const at2 = { route, dist: i * RAIL_STEP };
          const q = r.pointAt(at2.dist);
          if (Math.hypot(q.x - p.x, q.y - p.y) <= range * TILE && this.inSight(at2)) out2.push(at2);
        }
      });
      this.cover.set(key, out2);
      return out2;
    }
  };
  var same = (a, b) => a.col === b.col && a.row === b.row;
  var fields = /* @__PURE__ */ new Map();
  function fieldOf(key) {
    let f = fields.get(key);
    if (!f) fields.set(key, f = new Field(YARDS[key]));
    return f;
  }

  // src/rng.ts
  function makeRng(seed2) {
    let h = 2166136261;
    for (let i = 0; i < seed2.length; i += 1) {
      h ^= seed2.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    let a = h >>> 0;
    return () => {
      a |= 0;
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var pick = (rng, items) => items[Math.floor(rng() * items.length) % items.length];

  // src/waves.ts
  function themeFor(seed2, n) {
    if (n <= OPENERS.length) return OPENERS[n - 1];
    let last = -1;
    for (let w = OPENERS.length + 1; w <= n; w += 1) {
      const open2 = THEMES.map((t, i) => ({ t, i })).filter(({ t, i }) => t.from <= w && i !== last);
      last = open2[Math.floor(makeRng(`${seed2}|theme|${w}`)() * open2.length)].i;
    }
    return THEMES[last];
  }
  function sideFor(seed2, n) {
    if (n < MIX_FROM) return null;
    const main = themeFor(seed2, n);
    return pick(makeRng(`${seed2}|side|${n}`), THEMES.filter((t) => t !== main));
  }
  function waveCounts(seed2, n) {
    const side = sideFor(seed2, n);
    const share = { ...themeFor(seed2, n).share };
    if (side) {
      for (const key of Object.keys(share)) share[key] = (share[key] ?? 0) * (1 - MIX_SHARE);
      for (const key of Object.keys(side.share)) share[key] = (share[key] ?? 0) + (side.share[key] ?? 0) * MIX_SHARE;
    }
    const groups = Object.keys(share).map((key) => ({
      key,
      count: Math.max(1, Math.round(wavePoints(n) * (share[key] ?? 0) / POINTS[key]))
    }));
    if (hasLoco(n)) groups.push({ key: "loco", count: 1 });
    return groups;
  }
  function bunches(groups, count, from) {
    const out2 = Array.from({ length: count }, () => []);
    let i = from;
    for (const g of groups) {
      for (let k = 0; k < g.count; k += 1) {
        out2[i % count].push(g.key);
        i += 1;
      }
    }
    const slowFirst = (a, b) => WAGONS[a].speed - WAGONS[b].speed;
    return out2.filter((b) => b.length > 0).map((b) => b.sort(slowFirst));
  }
  function planWave(seed2, n, routes = 1) {
    const rng = makeRng(`${seed2}|wave|${n}`);
    const dealt = bunches(waveCounts(seed2, n), bunchesForWave(n), Math.floor(rng() * 5));
    const pairs = n >= (routes > 1 ? PAIRS_FROM_TWO_WAYS : PAIRS_FROM);
    const spawns = [];
    let at2 = 0;
    dealt.forEach((bunch, b) => {
      const route = (b + n) % routes;
      for (const key of bunch) {
        spawns.push({ at: at2, key, golden: false, route });
        at2 += BUNCH_GAP * (0.8 + 0.4 * rng());
      }
      if (!pairs || b % 2 === 1) at2 += lullForWave(n) * (0.8 + 0.4 * rng());
    });
    if (n % GOLDEN_EVERY === 0) spawns.push({ at: at2 - 1, key: "skate", golden: true, route: n % routes });
    return spawns;
  }

  // src/state.ts
  var OPENING = "Build on the ballast beside the rails, then send the first wave.";
  function newGame(seed2, run = 0, carried2 = {}) {
    return {
      yard: "hairpin",
      seed: seed2,
      run,
      best: 0,
      seen: [],
      habits: {},
      wave: 1,
      brass: START_BRASS,
      condition: SHED_CONDITION,
      elapsed: 0,
      phase: "rest",
      paused: false,
      trains: [],
      sinceOut: null,
      wagons: [],
      machines: [],
      shots: [],
      caps: [],
      marks: [],
      pops: [],
      tally: { cleared: 0, through: {}, wrecked: 0, early: 0, top: null, record: false },
      nextId: 1,
      selected: null,
      placing: null,
      inspecting: null,
      hint: OPENING,
      showRanges: false,
      ...carried2
    };
  }
  function nextRun(state2) {
    if (state2.phase !== "over") return;
    const { best: best2, seen, habits, yard: yard2 } = state2;
    Object.assign(state2, newGame(state2.seed, state2.run + 1, { best: best2, seen, habits, yard: yard2 }));
  }
  function openYard(state2, yard2, best2) {
    Object.assign(state2, newGame(state2.seed, state2.run + 1, { best: best2, seen: state2.seen, habits: state2.habits, yard: yard2 }));
  }
  var dealSeed = (state2) => `${state2.seed}|${state2.run}`;
  var machineAt = (state2, cell) => state2.machines.find((m) => m.cell.col === cell.col && m.cell.row === cell.row);
  var machineById = (state2, id) => state2.machines.find((m) => m.id === id);
  var statsOf = (m) => m.spec ? EVOLUTIONS[m.spec].marks[m.level - EVOLVE_AT] : MACHINES[m.key].marks[m.level - 1];
  var wordsOf = (m) => m.spec ? EVOLUTIONS[m.spec] : MACHINES[m.key];
  function costOf(state2, key) {
    const standing = state2.machines.filter((m) => m.key === key).length;
    return Math.round(MACHINES[key].cost * (1 + CROWD[key] * standing));
  }
  var canEvolve = (m) => m.level === EVOLVE_AT - 1;
  function upgradeCostFor(m) {
    if (m.level >= MAX_LEVEL || canEvolve(m)) return null;
    return m.spec ? EVOLUTIONS[m.spec].costs[1] : MACHINES[m.key].up;
  }
  var scrapValue = (machine) => Math.round(machine.spent * SELL_REFUND);
  function habitOf(state2, m) {
    const { aims } = wordsOf(m);
    const mine = state2.habits[m.spec ?? m.key];
    if (mine && aims.includes(mine)) return mine;
    if (m.aim && m.aim !== MACHINES[m.key].aims[0] && aims.includes(m.aim)) return m.aim;
    return aims[0] ?? null;
  }
  function setAim(state2, id, aim) {
    const m = machineById(state2, id);
    if (!m || !wordsOf(m).aims.includes(aim)) return false;
    m.aim = aim;
    state2.habits[m.spec ?? m.key] = aim;
    state2.hint = `${wordsOf(m).name} goes for ${AIMS[aim].says}.`;
    return true;
  }
  function mark(state2, kind, x, y, more = {}) {
    state2.marks.push({ kind, x, y, r: 0, wagon: null, golden: false, age: 0, ...more });
  }
  function pay(state2, machine, cost) {
    state2.brass -= cost;
    machine.spent += cost;
    machine.level += 1;
    const p = cellCentre(machine.cell.col, machine.cell.row);
    mark(state2, "build", p.x, p.y);
  }
  function build(state2, cell, key) {
    const spec = MACHINES[key];
    const cost = costOf(state2, key);
    if (state2.phase === "over" || state2.brass < cost || machineAt(state2, cell)) return false;
    state2.brass -= cost;
    const m = { id: state2.nextId, key, spec: null, aim: null, cell, level: 1, cooldown: 0, spent: cost, work: 0, wrecks: 0 };
    m.aim = habitOf(state2, m);
    state2.machines.push(m);
    state2.nextId += 1;
    const p = cellCentre(cell.col, cell.row);
    mark(state2, "build", p.x, p.y);
    state2.hint = `${spec.name} in place. Tap it to improve, aim or scrap it.`;
    return true;
  }
  function upgrade(state2, id) {
    const machine = machineById(state2, id);
    const cost = machine ? upgradeCostFor(machine) : null;
    if (!machine || cost === null || state2.phase === "over" || state2.brass < cost) return false;
    pay(state2, machine, cost);
    const { name: name2 } = wordsOf(machine);
    state2.hint = canEvolve(machine) ? `${name2} is at mark 2. Next it can become one of two things.` : `${name2} is at mark ${machine.level}.`;
    return true;
  }
  function evolve(state2, id, spec) {
    const machine = machineById(state2, id);
    if (!machine || !canEvolve(machine) || EVOLUTIONS[spec].from !== machine.key) return false;
    const [cost] = EVOLUTIONS[spec].costs;
    if (state2.phase === "over" || state2.brass < cost) return false;
    machine.spec = spec;
    machine.aim = habitOf(state2, machine);
    machine.cooldown = 0;
    pay(state2, machine, cost);
    state2.hint = `${EVOLUTIONS[spec].name}. ${EVOLUTIONS[spec].brief}`;
    return true;
  }
  function scrap(state2, id) {
    const machine = machineById(state2, id);
    if (!machine || state2.phase === "over") return false;
    const value = scrapValue(machine);
    state2.brass += value;
    noteTop(state2, machine);
    state2.machines = state2.machines.filter((m) => m.id !== id);
    state2.caps = state2.caps.filter((c) => c.by !== id);
    state2.inspecting = null;
    state2.selected = null;
    state2.hint = `Scrapped for ${value} brass.`;
    return true;
  }
  function noteTop(state2, m) {
    if (m.work > (state2.tally.top?.work ?? 0)) state2.tally.top = { ...m };
  }
  var canSend = (state2) => state2.phase === "rest" || state2.phase === "wave" && state2.sinceOut !== null;
  var nextWave = (state2) => state2.phase === "wave" ? state2.wave + 1 : state2.wave;
  function earlyBonus(state2) {
    if (!canSend(state2) || state2.sinceOut === null) return 0;
    const most = EARLY_BASE + EARLY_PER * nextWave(state2);
    return Math.max(0, Math.ceil(most * (1 - state2.sinceOut / EARLY_SECONDS)));
  }
  function sendWave(state2) {
    if (state2.paused || !canSend(state2)) return false;
    const bonus = earlyBonus(state2);
    state2.wave = nextWave(state2);
    state2.brass += bonus;
    state2.tally.early += bonus;
    const spawns = planWave(dealSeed(state2), state2.wave, fieldOf(state2.yard).routes.length);
    state2.trains.push({ n: state2.wave, spawns, next: 0, time: 0 });
    state2.sinceOut = null;
    state2.phase = "wave";
    state2.hint = `Wave ${state2.wave}: ${spawns.length} wagons on the incline.${bonus > 0 ? ` ${bonus} brass for sending it early.` : ""}`;
    return true;
  }
  function wagonsLeft(state2) {
    const heads = (key) => 1 + WAGONS[key].carries;
    const coming = state2.trains.reduce((sum, t) => sum + t.spawns.slice(t.next).reduce((a, s) => a + heads(s.key), 0), 0);
    return coming + state2.wagons.reduce((a, w) => a + heads(w.key), 0);
  }

  // src/view.ts
  var TILE2 = 60;
  var BLEED = 16;
  var place = (v, wide) => wide ? { x: v.y, y: v.x } : v;
  var WIDE = "(min-width: 900px) and (min-aspect-ratio: 6/5), (min-aspect-ratio: 3/2) and (max-height: 560px)";
  var isWide = () => window.matchMedia(WIDE).matches;
  function corner(route, k, r, t) {
    const o = route[k - 1];
    const q = route[k];
    const n = route[k + 1];
    const l0 = Math.hypot(q.x - o.x, q.y - o.y);
    const l1 = Math.hypot(n.x - q.x, n.y - q.y);
    const bend = {
      s: { x: q.x - (q.x - o.x) / l0 * r, y: q.y - (q.y - o.y) / l0 * r },
      e: { x: q.x + (n.x - q.x) / l1 * r, y: q.y + (n.y - q.y) / l1 * r }
    };
    const m = 1 - t;
    return {
      x: m * m * bend.s.x + 2 * m * t * q.x + t * t * bend.e.x,
      y: m * m * bend.s.y + 2 * m * t * q.y + t * t * bend.e.y
    };
  }
  function railPoint(route, dist, r = 0.5) {
    const radius = r * TILE2;
    let left = dist * TILE2;
    for (let i = 1; i < route.length; i += 1) {
      const a = route[i - 1];
      const b = route[i];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (left <= len || i === route.length - 1) {
        if (i > 1 && left < radius) return corner(route, i - 1, radius, 0.5 + left / (2 * radius));
        if (i < route.length - 1 && left > len - radius) return corner(route, i, radius, (left - (len - radius)) / (2 * radius));
        const d = Math.min(left, len);
        return { x: a.x + (b.x - a.x) / len * d, y: a.y + (b.y - a.y) / len * d };
      }
      left -= len;
    }
    return { ...route[route.length - 1] };
  }

  // src/input.ts
  function toLogical(view2, x, y) {
    const lx = (x - view2.ox) / view2.scale - BLEED;
    const ly = (y - view2.oy) / view2.scale - BLEED;
    return view2.wide ? { x: ly, y: lx } : { x: lx, y: ly };
  }
  function cellAt(view2, x, y) {
    const p = toLogical(view2, x, y);
    return { col: Math.floor(p.x / TILE), row: Math.floor(p.y / TILE) };
  }
  var putAway = (key) => `${MACHINES[key].name} put away. Nothing in hand.`;
  function setRanges(state2, on) {
    state2.showRanges = on;
  }
  function letGo(state2) {
    if (state2.placing) state2.hint = putAway(state2.placing);
    else if (state2.selected) state2.hint = "Tap a square to build on, or a machine to look at it.";
    state2.inspecting = null;
    state2.selected = null;
    state2.placing = null;
  }
  function nextCell(state2, from, dx, dy, wide) {
    const field = fieldOf(state2.yard);
    if (!from) return field.plots()[0];
    const [col, row] = wide ? [dy, dx] : [dx, dy];
    for (let i = 1; i < 11; i += 1) {
      const to = { col: from.col + col * i, row: from.row + row * i };
      if (field.canPlant(to.col, to.row)) return to;
    }
    return from;
  }
  function tapCell(state2, cell, wide, keep = false) {
    if (state2.phase === "over") return;
    const machine = machineAt(state2, cell);
    if (machine) {
      const again = state2.inspecting === machine.id;
      letGo(state2);
      if (again) return;
      state2.inspecting = machine.id;
      state2.hint = `${wordsOf(machine).name}, mark ${machine.level}. ${wordsOf(machine).brief}`;
      return;
    }
    state2.inspecting = null;
    if (fieldOf(state2.yard).canPlant(cell.col, cell.row)) return pickCell(state2, cell, wide, keep);
    state2.selected = null;
    state2.hint = "You can build on the ballast squares beside the rails.";
  }
  function pickCell(state2, cell, wide, keep) {
    if (state2.placing) {
      if (!build(state2, cell, state2.placing)) {
        state2.hint = `${MACHINES[state2.placing].name} costs ${costOf(state2, state2.placing)} brass now. You have ${state2.brass}.`;
      } else if (keep) state2.hint = `${MACHINES[state2.placing].name} in place, and still in hand. Esc or right-click to stop.`;
      else state2.placing = null;
      return;
    }
    state2.selected = cell;
    state2.hint = wide ? "Now choose a machine on the right." : "Now choose a machine below.";
  }
  function choose(state2, key, touch = false) {
    if (state2.phase === "over") return;
    const spec = MACHINES[key];
    const spot2 = state2.selected;
    const cost = costOf(state2, key);
    if (spot2 && build(state2, spot2, key)) {
      state2.selected = null;
      state2.placing = null;
      return;
    }
    state2.placing = state2.placing === key ? null : key;
    state2.inspecting = null;
    if (!state2.placing) {
      state2.hint = putAway(key);
      return;
    }
    const how = touch ? "Tap a square to place one; tap the card to cancel." : "Click a square to place one. Shift keeps it, Esc cancels.";
    const purse = state2.brass < cost ? `${spec.name} costs ${cost}, you have ${state2.brass}. ` : "";
    state2.hint = `${purse}${how} ${spec.brief}`;
  }

  // src/paint.ts
  var C = {
    ground: "#D9BC8C",
    groundLit: "#E4CB9F",
    groundDim: "#C9A876",
    bed: "#5A5450",
    bedLit: "#6E675F",
    sleeper: "#352B28",
    rail: "#F1E7D0",
    railDark: "#26262A",
    bracket: "#A5855A",
    navy: "#14252D",
    slate: "#24404B",
    cream: "#F5E9CF",
    red: "#D2452F",
    redDim: "#A53323",
    brass: "#E8A92C",
    blue: "#2F6FA8",
    blueLit: "#4C8FC9",
    orange: "#DE7A35",
    sand: "#F1D9A0",
    shadow: "rgba(32,34,56,0.34)"
  };
  var LIGHT = { x: 0.7, y: 0.7 };
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
  }
  function cast(c, height, path) {
    c.fillStyle = C.shadow;
    c.beginPath();
    c.save();
    c.translate(LIGHT.x * height, LIGHT.y * height);
    path();
    c.restore();
    c.fill();
  }
  var hash = (a, b) => (Math.sin(a * 12.9898 + b * 78.233) * 43758.5453 % 1 + 1) % 1;
  function paintGround(c, W2, H2) {
    c.fillStyle = C.ground;
    c.fillRect(0, 0, W2, H2);
    for (let i = 0; i < 14; i += 1) {
      c.fillStyle = i % 2 ? "rgba(228,203,159,0.55)" : "rgba(201,168,118,0.40)";
      c.beginPath();
      c.ellipse(hash(i, 1) * W2, hash(i, 2) * H2, 40 + hash(i, 3) * 70, 18 + hash(i, 4) * 26, -0.6, 0, 7);
      c.fill();
    }
    for (let i = 0; i < 260; i += 1) {
      c.fillStyle = i % 3 ? "rgba(120,92,58,0.30)" : "rgba(255,246,220,0.55)";
      c.fillRect(hash(i, 7) * W2, hash(i, 8) * H2, 1 + hash(i, 9) * 1.6, 1 + hash(i, 10) * 1.2);
    }
  }
  function paintPlot(c, p, lit) {
    c.fillStyle = lit ? "rgba(232,169,44,0.34)" : "rgba(255,244,214,0.26)";
    rr(c, p.x - 25, p.y - 25, 50, 50, 4);
    c.fill();
    c.strokeStyle = lit ? "#A56A00" : C.bracket;
    c.lineWidth = 2;
    c.beginPath();
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      c.moveTo(p.x + sx * 25, p.y + sy * 15);
      c.lineTo(p.x + sx * 25, p.y + sy * 25);
      c.lineTo(p.x + sx * 15, p.y + sy * 25);
    }
    c.stroke();
  }
  function paintTrack(c, runs2, wide, bridge = false) {
    const lines = runs2.map(({ points, from, to }) => {
      const pts = [];
      for (let d = from; d <= to + 1e-9; d += 0.05) pts.push(place(railPoint(points, d), wide));
      return pts;
    });
    const all = (off, colour, width, dx = 0, dy = dx) => {
      c.strokeStyle = colour;
      c.lineWidth = width;
      for (const pts of lines) {
        c.beginPath();
        pts.forEach((p, i) => {
          const q = pts[Math.min(i + 1, pts.length - 1)];
          const o = pts[Math.max(i - 1, 0)];
          const l = Math.hypot(q.x - o.x, q.y - o.y) || 1;
          const x = p.x - (q.y - o.y) / l * off + dx;
          const y = p.y + (q.x - o.x) / l * off + dy;
          if (i) c.lineTo(x, y);
          else c.moveTo(x, y);
        });
        c.stroke();
      }
    };
    c.lineJoin = "round";
    c.lineCap = bridge ? "butt" : "round";
    if (bridge) {
      all(0, C.shadow, 46, 7);
      all(0, "#8D9CA4", 46);
      all(0, C.navy, 40);
    } else all(0, "rgba(120,88,52,0.55)", 38, 2, 3);
    all(0, C.bed, 36);
    all(0, C.bedLit, 28);
    c.strokeStyle = C.sleeper;
    c.lineWidth = 5;
    c.lineCap = "butt";
    c.beginPath();
    for (const { points, from, to } of runs2) {
      for (let d = from + 0.1; d < to; d += 0.2) {
        const p = place(railPoint(points, d), wide);
        const q = place(railPoint(points, d + 0.02), wide);
        const l = Math.hypot(q.x - p.x, q.y - p.y) || 1;
        const nx = -(q.y - p.y) / l * 12;
        const ny = (q.x - p.x) / l * 12;
        c.moveTo(p.x - nx, p.y - ny);
        c.lineTo(p.x + nx, p.y + ny);
      }
    }
    c.stroke();
    c.lineCap = bridge ? "butt" : "round";
    for (const off of [-7, 7]) all(off, C.railDark, 3, 1.5);
    for (const off of [-7, 7]) all(off, C.rail, 2.2);
  }
  function paintHill(c, a, b, mouths) {
    const [w, h] = [b.x - a.x, b.y - a.y];
    cast(c, 13, () => c.roundRect(a.x, a.y, w, h, 18));
    ["#7D8C55", "#8D9C61", "#9CAA70"].forEach((colour, i) => {
      const by = i * Math.min(w, h) * 0.13;
      c.fillStyle = colour;
      c.beginPath();
      c.roundRect(a.x + by * 0.8, a.y + by * 0.7, w - by * 2, h - by * 2, 18 + i * 14);
      c.fill();
    });
    for (let i = 0; i < 26; i += 1) {
      const x = a.x + 16 + hash(i, 31) * (w - 34);
      const y = a.y + 16 + hash(i, 32) * (h - 34);
      const r = 5 + hash(i, 33) * 5;
      if (mouths.some((m) => Math.hypot(m.at.x - x, m.at.y - y) < 34)) continue;
      c.fillStyle = C.shadow;
      c.beginPath();
      c.arc(x + 4, y + 4, r, 0, 7);
      c.fill();
      c.fillStyle = "#4F6B42";
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
      c.fillStyle = "#6A8653";
      c.beginPath();
      c.arc(x - r * 0.25, y - r * 0.25, r * 0.55, 0, 7);
      c.fill();
    }
    for (const { at: at2, across } of mouths) {
      const [mw, mh] = across ? [12, 54] : [54, 12];
      c.fillStyle = "#C9BFA8";
      c.fillRect(at2.x - mw / 2, at2.y - mh / 2, mw, mh);
      c.fillStyle = C.navy;
      if (across) c.fillRect(at2.x - mw / 2, at2.y - 18, mw, 36);
      else c.fillRect(at2.x - 18, at2.y - mh / 2, 36, mh);
    }
  }
  function paintSignal(c, p, ang, on) {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(ang);
    c.fillStyle = C.navy;
    c.beginPath();
    c.arc(0, 0, 11, 0, 7);
    c.fill();
    c.fillStyle = on ? "#6FCF7C" : "#8A4A40";
    c.beginPath();
    c.moveTo(-5, -6);
    c.lineTo(6, 0);
    c.lineTo(-5, 6);
    c.fill();
    c.restore();
  }
  var shedBox = (p, wide, ends) => {
    if (ends.length > 1) return { x: p.x - 26, y: p.y - 26, w: 52, h: 52 };
    const w = wide ? 48 : 58;
    const h = wide ? 58 : 48;
    return { x: wide ? p.x - 20 : p.x - 29, y: wide ? p.y - 29 : p.y - 20, w, h };
  };
  function paintSheds(c, p, wide, ends) {
    const { x, y, w, h } = shedBox(p, wide, ends);
    const across = ends[0].x !== 0;
    cast(c, 12, () => c.rect(x, y, w, h));
    const n = 4;
    for (let i = 0; i < n; i += 1) {
      const s = (across ? w : h) / n;
      c.fillStyle = i % 2 ? C.redDim : "#E2603F";
      if (across) c.fillRect(x + i * s, y, s, h);
      else c.fillRect(x, y + i * s, w, s);
      c.fillStyle = "rgba(245,233,207,0.85)";
      if (across) c.fillRect(x + i * s + 2, y + 8, 3, h - 16);
      else c.fillRect(x + 8, y + i * s + 2, w - 16, 3);
    }
    c.fillStyle = C.navy;
    for (const e of ends) {
      if (e.x) c.fillRect(e.x < 0 ? x - 4 : x + w - 2, p.y - 15, 6, 30);
      else c.fillRect(p.x - 15, e.y < 0 ? y - 4 : y + h - 2, 30, 6);
    }
  }
  var lampFor = (health) => health > 0.6 ? "#6FCF7C" : health > 0.35 ? "#F2B632" : "#FF5A3C";
  function paintShedLamp(c, p, wide, lamp, ends) {
    const { x, y } = shedBox(p, wide, ends);
    const lx = wide ? x - 6 : p.x + 22;
    const ly = wide ? p.y - 22 : y - 6;
    c.fillStyle = C.navy;
    c.beginPath();
    c.arc(lx, ly, 6, 0, 7);
    c.fill();
    c.fillStyle = lamp;
    c.beginPath();
    c.arc(lx, ly, 3.6, 0, 7);
    c.fill();
  }

  // src/stamps.ts
  var stampScale = 0;
  var stamps = /* @__PURE__ */ new Map();
  function used(c, w, h) {
    const { data } = c.getImageData(0, 0, w, h);
    let [x0, y0, x1, y1] = [w, h, 0, 0];
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        if (data[(y * w + x) * 4 + 3] === 0) continue;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x + 1);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y + 1);
      }
    }
    return x1 > x0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : { x: 0, y: 0, w: 1, h: 1 };
  }
  function make(scale, want, paint2) {
    const all = document.createElement("canvas");
    all.width = Math.ceil(want.w * scale) + 2;
    all.height = Math.ceil(want.h * scale) + 2;
    const c = all.getContext("2d", { willReadFrequently: want.loose });
    c.setTransform(scale, 0, 0, scale, 1 - want.x * scale, 1 - want.y * scale);
    paint2(c);
    if (!want.loose) return { img: all, box: { x: want.x - 1 / scale, y: want.y - 1 / scale, w: all.width / scale, h: all.height / scale } };
    const part = used(c, all.width, all.height);
    const img = document.createElement("canvas");
    img.width = part.w;
    img.height = part.h;
    img.getContext("2d").drawImage(all, -part.x, -part.y);
    return { img, box: { x: want.x + (part.x - 1) / scale, y: want.y + (part.y - 1) / scale, w: part.w / scale, h: part.h / scale } };
  }
  var landed = () => {
  };
  var onStamp = (tell) => {
    landed = tell;
  };
  function stamp(ctx2, scale, name2, x, y, box, paint2) {
    if (scale !== stampScale) {
      stamps.clear();
      stampScale = scale;
    }
    let s = stamps.get(name2);
    if (!s) stamps.set(name2, s = make(scale, box, paint2));
    const m = ctx2.getTransform();
    let px = m.e + (x + s.box.x) * m.a;
    let py = m.f + (y + s.box.y) * m.d;
    const sharp = scale >= 1.75;
    if (sharp) [px, py] = [Math.round(px), Math.round(py)];
    ctx2.setTransform(1, 0, 0, 1, 0, 0);
    ctx2.imageSmoothingEnabled = !sharp;
    ctx2.drawImage(s.img, px, py);
    ctx2.imageSmoothingEnabled = true;
    ctx2.setTransform(m);
    landed(px - 1, py - 1, px + s.img.width + 1, py + s.img.height + 1);
  }
  var PATCH = 16;
  var Patches = class {
    constructor(w, h) {
      this.cols = Math.ceil(w / PATCH);
      this.rows = Math.ceil(h / PATCH);
      this.on = new Uint8Array(this.cols * this.rows);
    }
    /** Something was drawn inside this box, in device pixels. */
    mark(x0, y0, x1, y1) {
      const c0 = Math.max(0, Math.floor(x0 / PATCH));
      const c1 = Math.min(this.cols - 1, Math.floor(x1 / PATCH));
      const r1 = Math.min(this.rows - 1, Math.floor(y1 / PATCH));
      for (let r = Math.max(0, Math.floor(y0 / PATCH)); r <= r1; r += 1) {
        for (let c = c0; c <= c1; c += 1) this.on[r * this.cols + c] = 1;
      }
    }
    /** Hand every marked patch to `put` as a few flat boxes, and unmark them. */
    drain(put) {
      const { on, cols, rows } = this;
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          if (!on[r * cols + c]) continue;
          const from = c;
          while (c < cols && on[r * cols + c]) c += 1;
          let to = r + 1;
          while (to < rows && on.subarray(to * cols + from, to * cols + c).every((v) => v === 1)) to += 1;
          for (let q = r; q < to; q += 1) on.fill(0, q * cols + from, q * cols + c);
          put(from * PATCH, r * PATCH, (c - from) * PATCH, (to - r) * PATCH);
        }
      }
    }
  };

  // src/sprites.ts
  var WAGON = {
    skate: { l: 30, w: 16, h: 4, a: "#2E9C95", b: "#1F746F" },
    box: { l: 42, w: 22, h: 8, a: "#C0623A", b: "#94452A" },
    plate: { l: 44, w: 22, h: 9, a: "#C3CED3", b: "#8D9CA4" },
    well: { l: 51, w: 22, h: 5, a: "#5B6F7C", b: "#465865" },
    oil: { l: 46, w: 20, h: 10, a: "#3A3F4A", b: "#23272F" },
    shop: { l: 54, w: 24, h: 11, a: "#4F7F55", b: "#355C3C" },
    loco: { l: 72, w: 26, h: 14, a: "#39454C", b: "#222B31" }
  };
  var GOLD = { a: "#F6C445", b: "#C98A14" };
  var halfLength = (key) => WAGON[key].l / 2;
  var coloursOf = (key, golden) => golden ? [GOLD.a, GOLD.b] : [WAGON[key].a, WAGON[key].b];
  function wagonShadow(ctx2, key, at2, ang) {
    const s = WAGON[key];
    ctx2.save();
    ctx2.translate(at2.x + LIGHT.x * s.h, at2.y + LIGHT.y * s.h);
    ctx2.rotate(ang);
    ctx2.fillStyle = C.shadow;
    ctx2.beginPath();
    ctx2.roundRect(-s.l / 2, -s.w / 2, s.l, s.w, 3);
    ctx2.fill();
    ctx2.restore();
  }
  var litSide = (ang) => Math.sin(ang) * LIGHT.x - Math.cos(ang) * LIGHT.y < 0 ? -1 : 1;
  var EDGE = 1.6;
  function wagonBody(ctx2, key, golden, lit) {
    const { l: L, w: W2, a, b } = golden ? { ...WAGON[key], ...GOLD } : WAGON[key];
    ctx2.fillStyle = "rgba(20,37,45,0.5)";
    ctx2.beginPath();
    ctx2.roundRect(-L / 2 - EDGE, -W2 / 2 - EDGE, L + 2 * EDGE, W2 + 2 * EDGE, 3 + EDGE);
    ctx2.fill();
    ctx2.fillStyle = C.navy;
    ctx2.fillRect(-L / 2 - 3, -W2 / 2 + 4, 3, 3);
    ctx2.fillRect(-L / 2 - 3, W2 / 2 - 7, 3, 3);
    ctx2.fillRect(L / 2, -W2 / 2 + 4, 3, 3);
    ctx2.fillRect(L / 2, W2 / 2 - 7, 3, 3);
    ctx2.fillStyle = b;
    ctx2.beginPath();
    ctx2.roundRect(-L / 2, -W2 / 2, L, W2, 3);
    ctx2.fill();
    ctx2.fillStyle = a;
    ctx2.beginPath();
    ctx2.roundRect(-L / 2, lit < 0 ? -W2 / 2 : 0, L, W2 / 2, 3);
    ctx2.fill();
    if (key === "skate") {
      ctx2.fillStyle = C.sleeper;
      for (let x = -L / 2 + 5; x < L / 2 - 2; x += 6) ctx2.fillRect(x, -W2 / 2, 1.4, W2);
      ctx2.fillStyle = C.sand;
      ctx2.fillRect(-7, -5, 9, 9);
      ctx2.fillStyle = "#C8A868";
      ctx2.fillRect(3, -3, 7, 7);
    }
    if (key === "box") {
      ctx2.fillStyle = "rgba(20,37,45,0.35)";
      for (let x = -14; x <= 14; x += 7) ctx2.fillRect(x - 0.6, -W2 / 2, 1.3, W2);
      ctx2.fillStyle = C.cream;
      ctx2.fillRect(-L / 2 + 3, -0.8, L - 6, 1.6);
    }
    if (key === "plate") {
      ctx2.strokeStyle = C.navy;
      ctx2.lineWidth = 1.4;
      ctx2.beginPath();
      ctx2.roundRect(-L / 2 + 4, -W2 / 2 + 4, L - 8, W2 - 8, 1);
      ctx2.stroke();
      ctx2.fillStyle = C.navy;
      for (let x = -16; x <= 16; x += 8) {
        ctx2.fillRect(x - 0.9, -W2 / 2 + 1.4, 1.8, 1.8);
        ctx2.fillRect(x - 0.9, W2 / 2 - 3.2, 1.8, 1.8);
      }
      ctx2.fillStyle = C.red;
      ctx2.fillRect(-4, -W2 / 2 + 4, 8, W2 - 8);
    }
    if (key === "well") {
      ctx2.fillStyle = "rgba(20,37,45,0.55)";
      ctx2.fillRect(-L / 2 + 3, -W2 / 2 + 3, L - 6, W2 - 6);
      for (const x of [-12, 12]) {
        ctx2.fillStyle = WAGON.skate.b;
        ctx2.fillRect(x - 10, -7, 20, 14);
        ctx2.fillStyle = WAGON.skate.a;
        ctx2.fillRect(x - 10, lit < 0 ? -7 : 0, 20, 7);
        ctx2.fillStyle = C.sand;
        ctx2.fillRect(x - 4, -3.5, 7, 7);
      }
    }
    if (key === "oil") {
      ctx2.fillStyle = "rgba(245,233,207,0.28)";
      ctx2.fillRect(-L / 2 + 4, lit < 0 ? -W2 / 2 + 3 : W2 / 2 - 5, L - 8, 2);
      ctx2.fillStyle = "#F2B632";
      ctx2.fillRect(-L / 2 + 5, -W2 / 2, 4, W2);
      ctx2.fillRect(L / 2 - 9, -W2 / 2, 4, W2);
      ctx2.fillStyle = C.navy;
      ctx2.beginPath();
      ctx2.arc(0, 0, 6, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.fillStyle = "#F2B632";
      ctx2.beginPath();
      ctx2.arc(0, 0, 3.4, 0, Math.PI * 2);
      ctx2.fill();
    }
    if (key === "shop") {
      ctx2.fillStyle = C.brass;
      ctx2.fillRect(-L / 2 + 2, -W2 / 2, 3, W2);
      ctx2.fillRect(L / 2 - 5, -W2 / 2, 3, W2);
      ctx2.fillStyle = C.cream;
      ctx2.fillRect(-10, -2, 20, 4);
      for (const side of [-1, 1]) {
        ctx2.beginPath();
        ctx2.arc(side * 11, 0, 5.5, 0, Math.PI * 2);
        ctx2.fill();
      }
      ctx2.fillStyle = b;
      for (const side of [-1, 1]) ctx2.fillRect(side > 0 ? 11 : -17, -2, 6, 4);
    }
    if (key === "loco") {
      ctx2.fillStyle = C.red;
      ctx2.beginPath();
      ctx2.roundRect(-L / 2, -W2 / 2, 24, W2, 2);
      ctx2.fill();
      ctx2.fillStyle = C.redDim;
      ctx2.fillRect(-L / 2, lit < 0 ? 0 : -W2 / 2, 24, W2 / 2);
      ctx2.fillStyle = "rgba(245,233,207,0.85)";
      ctx2.fillRect(-L / 2 + 4, -1, 16, 2);
      ctx2.fillStyle = C.brass;
      for (const x of [-8, 22]) ctx2.fillRect(x, -W2 / 2, 2.4, W2);
      ctx2.beginPath();
      ctx2.arc(5, 0, 5, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.fillStyle = C.navy;
      ctx2.beginPath();
      ctx2.arc(29, 0, 5.5, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.fillStyle = "#8D9CA4";
      ctx2.beginPath();
      ctx2.arc(29, 0, 2.6, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.fillStyle = C.red;
      ctx2.fillRect(L / 2 - 2, -W2 / 2 + 2, 3, W2 - 4);
    }
  }
  var TURNS = 64;
  function nearest(ang) {
    const step2 = (Math.round(ang / (Math.PI * 2) * TURNS) % TURNS + TURNS) % TURNS;
    return [step2, step2 / TURNS * Math.PI * 2];
  }
  var extent = (turn, long, across) => {
    const [c, d] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))];
    return { x: c * long + d * across, y: d * long + c * across };
  };
  function drawWagon(ctx2, key, at2, ang, golden, scale = 0) {
    const whole = (c, turn) => {
      wagonShadow(c, key, { x: 0, y: 0 }, turn);
      c.rotate(turn);
      wagonBody(c, key, golden, litSide(turn));
    };
    if (scale > 0) {
      const { l, w, h } = WAGON[key];
      const [step2, turn] = nearest(ang);
      const { x, y } = extent(turn, l / 2 + 3, w / 2 + EDGE);
      const box = { x: -x, y: -y, w: 2 * x + LIGHT.x * h, h: 2 * y + LIGHT.y * h };
      stamp(ctx2, scale, `${key}|${golden}|${step2}`, at2.x, at2.y, box, (c) => whole(c, turn));
      return;
    }
    ctx2.save();
    ctx2.translate(at2.x, at2.y);
    whole(ctx2, ang);
    ctx2.restore();
  }
  function drawHealth(ctx2, at2, share, scale = 0) {
    if (scale > 0) {
      const part = Math.max(1, Math.ceil(share * 30));
      return stamp(ctx2, scale, `bar|${part}`, at2.x, at2.y, { x: -16, y: -23, w: 32, h: 6 }, (c) => drawHealth(c, { x: 0, y: 0 }, part / 30));
    }
    ctx2.fillStyle = C.navy;
    ctx2.beginPath();
    ctx2.roundRect(at2.x - 16, at2.y - 23, 32, 6, 3);
    ctx2.fill();
    ctx2.fillStyle = share > 0.5 ? "#6FCF7C" : share > 0.25 ? "#F2B632" : "#FF5A3C";
    ctx2.beginPath();
    ctx2.roundRect(at2.x - 15, at2.y - 22, 30 * share, 4, 2);
    ctx2.fill();
  }
  var PIVOT = -2;
  var JIB = 28;
  var YELLOW = "#F2B632";
  var STEEL = "#8D9CA4";
  var IRON = "#3A464D";
  function disc(c, x, y, r, colour) {
    c.fillStyle = colour;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function poly(c, colour, pts) {
    c.fillStyle = colour;
    c.beginPath();
    pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.closePath();
    c.fill();
  }
  function hazard(c, x, y, w, h) {
    c.save();
    c.fillStyle = YELLOW;
    c.beginPath();
    c.rect(x, y, w, h);
    c.fill();
    c.clip();
    c.fillStyle = C.navy;
    for (let i = -h; i < w + h; i += 9) {
      c.beginPath();
      c.moveTo(x + i, y + h);
      c.lineTo(x + i + 4.5, y + h);
      c.lineTo(x + i + 4.5 + h, y);
      c.lineTo(x + i + h, y);
      c.fill();
    }
    c.restore();
  }
  function drawAim(c, aim, x, y, colour = C.cream) {
    c.fillStyle = colour;
    const tri = (dx, way) => {
      c.beginPath();
      c.moveTo(x + dx - 2.6 * way, y - 3.6);
      c.lineTo(x + dx + 2.6 * way, y);
      c.lineTo(x + dx - 2.6 * way, y + 3.6);
      c.fill();
    };
    if (aim === "first") {
      tri(-1.5, 1);
      c.fillRect(x + 2, y - 3.6, 1.8, 7.2);
    }
    if (aim === "last") {
      tri(1.5, -1);
      c.fillRect(x - 3.8, y - 3.6, 1.8, 7.2);
    }
    if (aim === "heavy") c.fillRect(x - 3.8, y - 3.8, 7.6, 7.6);
    if (aim === "weak") {
      c.fillRect(x - 3.8, y - 3.8, 7.6, 1.5);
      c.fillRect(x - 3.8, y + 2.3, 7.6, 1.5);
      c.fillRect(x - 3.8, y - 3.8, 1.5, 7.6);
      c.fillRect(x + 2.3, y - 3.8, 1.5, 7.6);
    }
    if (aim === "fast") {
      tri(-2.2, 1);
      tri(2.2, 1);
    }
    if (aim === "crowd") for (const [dx, dy] of [[0, -2.6], [-2.8, 2.2], [2.8, 2.2]]) disc(c, x + dx, y + dy, 1.9, colour);
    if (aim === "helper") {
      c.fillRect(x - 3.8, y - 1.2, 7.6, 2.4);
      c.fillRect(x - 1.2, y - 3.8, 2.4, 7.6);
    }
  }
  function drawBadge(c, aim, p) {
    c.fillStyle = C.navy;
    c.beginPath();
    c.roundRect(p.x - 22, p.y - 22, 13, 13, [6, 0, 5, 0]);
    c.fill();
    drawAim(c, aim, p.x - 15.5, p.y - 15.5);
  }
  function drawMachineBase(c, m, p) {
    cast(c, 4, () => c.roundRect(p.x - 21, p.y - 21, 42, 42, 6));
    c.fillStyle = C.slate;
    c.beginPath();
    c.roundRect(p.x - 21, p.y - 21, 42, 42, 6);
    c.fill();
    c.fillStyle = "rgba(52,88,100,0.56)";
    c.beginPath();
    c.roundRect(p.x - 21, p.y - 21, 42, 3, [6, 6, 0, 0]);
    c.fill();
    if (m.spec) {
      c.strokeStyle = C.brass;
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(p.x - 21, p.y - 21, 42, 42, 6);
      c.stroke();
    }
    for (let i = 0; i < 4; i += 1) {
      c.fillStyle = i < m.level ? C.brass : C.navy;
      c.fillRect(p.x - 15 + i * 8, p.y + 15.5, 6, 3);
    }
    c.save();
    c.translate(p.x, p.y + PIVOT);
    const look = m.spec ?? m.key;
    if (look === "shoe" || look === "twin" || look === "derail") {
      cast(c, 4, () => c.arc(0, 0, 12, 0, Math.PI * 2));
      disc(c, 0, 0, 12, C.navy);
    }
    if (m.key === "crane") {
      cast(c, 5, () => c.arc(0, 0, 14, 0, Math.PI * 2));
      disc(c, 0, 0, 14, C.blue);
      disc(c, -2, -2, 9, C.blueLit);
    }
    if (look === "brake" || look === "clasp") {
      const big = look === "clasp";
      c.fillStyle = STEEL;
      c.fillRect(-19, -2, 38, 4);
      c.fillRect(-2, -17, 4, 32);
      cast(c, 7, () => c.arc(0, 0, big ? 13 : 10, 0, Math.PI * 2));
      disc(c, 0, 0, big ? 13 : 10, "#A9521D");
      disc(c, -1, -1, big ? 11 : 8, C.orange);
      disc(c, -1, -1, big ? 4 : 3, C.navy);
      if (big) for (let i = 0; i < 6; i += 1) disc(c, -1 + Math.cos(i * 1.047) * 7.6, -1 + Math.sin(i * 1.047) * 7.6, 1.4, C.navy);
    }
    if (look === "sand") {
      cast(c, 8, () => c.rect(-15, -15, 30, 28));
      poly(c, "#A9521D", [[-15, -15], [15, -15], [6, -6], [-6, -6]]);
      poly(c, "#A9521D", [[-15, -15], [-6, -6], [-6, 5], [-15, 13]]);
      poly(c, "#F09A52", [[15, -15], [15, 13], [6, 5], [6, -6]]);
      poly(c, C.orange, [[-15, 13], [15, 13], [6, 5], [-6, 5]]);
      c.fillStyle = C.sand;
      c.beginPath();
      c.roundRect(-9, -9, 18, 17, 5);
      c.fill();
      disc(c, 1, 0, 4, "#D9B871");
    }
    if (look === "caps") {
      cast(c, 6, () => c.rect(-13, -12, 26, 24));
      c.fillStyle = C.red;
      c.fillRect(-13, -12, 26, 24);
      c.fillStyle = C.redDim;
      c.fillRect(-13, 0, 26, 12);
    }
    if (look === "row") {
      cast(c, 6, () => c.arc(0, 0, 14, 0, Math.PI * 2));
      disc(c, 0, 0, 14, C.redDim);
      disc(c, -1, -1, 12.5, C.red);
      for (let i = 0; i < 7; i += 1) drawCapDisc(c, -1 + Math.cos(i * 0.898) * 8.4, -1 + Math.sin(i * 0.898) * 8.4, 2.8);
    }
    if (look === "charge") {
      cast(c, 8, () => c.rect(-15, -14, 30, 27));
      c.fillStyle = C.red;
      c.fillRect(-15, -14, 30, 27);
      c.fillStyle = C.redDim;
      for (const y of [-7, 0, 7]) c.fillRect(-15, y - 0.8, 30, 1.6);
      hazard(c, -15, -14, 30, 5);
    }
    c.restore();
  }
  function drawCapDisc(c, x, y, r) {
    disc(c, x, y, r, C.cream);
    disc(c, x, y, r * 0.62, C.redDim);
  }
  function drawShoe(c, s = 1) {
    c.fillStyle = C.navy;
    c.fillRect(-9 * s, -5 * s, 18 * s, 10 * s);
    c.fillStyle = YELLOW;
    c.fillRect(-8 * s, -4 * s, 10 * s, 8 * s);
    poly(c, "#C98A14", [[2 * s, -4 * s], [9 * s, -1.6 * s], [9 * s, 1.6 * s], [2 * s, 4 * s]]);
    c.fillStyle = C.navy;
    c.fillRect(-5 * s, -4 * s, 2 * s, 8 * s);
  }
  var TOP_BOX = {
    shoe: { x: -15, y: -8, w: 32, h: 16 },
    twin: { x: -14, y: -15, w: 31, h: 30 },
    derail: { x: -15, y: -12, w: 34, h: 24 },
    caps: { x: -8, y: -6, w: 30, h: 12 },
    row: { x: -5, y: -5, w: 27, h: 10 },
    charge: { x: -11, y: -5, w: 22, h: 10 }
  };
  function machineTop(c, look) {
    if (look === "shoe") {
      c.fillStyle = STEEL;
      c.fillRect(-14, -7, 28, 2.6);
      c.fillRect(-14, 4.4, 28, 2.6);
      c.fillStyle = IRON;
      c.fillRect(-15, -7, 4, 14);
      c.save();
      c.translate(4, 0);
      drawShoe(c, 1.1);
      c.restore();
    }
    if (look === "twin") {
      c.fillStyle = IRON;
      c.fillRect(-14, -14.5, 4, 29);
      for (const y of [-9.5, 0, 9.5]) {
        c.fillStyle = STEEL;
        c.fillRect(-12, y - 0.9, 26, 1.8);
        c.save();
        c.translate(5 + (y === 0 ? 3 : 0), y);
        drawShoe(c, 0.86);
        c.restore();
      }
    }
    if (look === "derail") {
      c.fillStyle = STEEL;
      c.fillRect(-15, -4, 10, 8);
      hazard(c, -8, -11, 16, 22);
      poly(c, C.cream, [[8, -11], [18, -4], [18, 2], [8, 11]]);
      poly(c, STEEL, [[8, 0], [18, -1], [18, 2], [8, 11]]);
    }
    if (look === "caps" || look === "row") {
      c.fillStyle = C.cream;
      c.fillRect(-4, -2, 18, 4);
      disc(c, -3, 0, look === "row" ? 3 : 5, C.navy);
      if (look === "caps") {
        c.fillStyle = C.brass;
        c.fillRect(-8, -1.4, 8, 2.8);
      }
      drawCapDisc(c, 16, 0, look === "row" ? 4.6 : 5.4);
    }
    if (look === "charge") {
      c.fillStyle = C.navy;
      c.fillRect(-9, -4, 18, 8);
      c.fillStyle = C.brass;
      c.fillRect(-11, -1.8, 22, 3.6);
    }
  }
  function drawMachineTop(c, m, p, aim, scale = 0, kick = 0) {
    const look = m.spec ?? m.key;
    if (m.key === "crane") return drawCrane(c, m.spec, p, aim, JIB, 1);
    const box = TOP_BOX[look];
    if (!box) return;
    const turn = look === "charge" ? 0 : aim;
    const push = look === "charge" ? 0 : kick * 5;
    const x = p.x + Math.cos(turn) * push;
    const y = p.y + PIVOT + Math.sin(turn) * push + (look === "charge" ? 3 - kick * 3 : 0);
    if (scale > 0) {
      const [step2, at2] = nearest(turn);
      const far = Math.hypot(Math.max(-box.x, box.x + box.w), Math.max(-box.y, box.y + box.h));
      return stamp(c, scale, `top|${look}|${step2}`, x, y, { x: -far, y: -far, w: 2 * far, h: 2 * far, loose: true }, (k) => {
        k.rotate(at2);
        machineTop(k, look);
      });
    }
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    machineTop(c, look);
    c.restore();
  }
  function drawLoad(c, spec, at2, h) {
    const size = 1 + 0.45 * h;
    const r = (spec === "ball" ? 11 : spec === "grab" ? 8 : 7.5) * size;
    c.fillStyle = C.shadow;
    c.beginPath();
    if (spec) c.arc(at2.x + 4 + 14 * h, at2.y + 4 + 14 * h, r, 0, Math.PI * 2);
    else c.rect(at2.x + 4 + 14 * h - r, at2.y + 4 + 14 * h - r, r * 2, r * 2);
    c.fill();
    if (spec === "ball") {
      disc(c, at2.x, at2.y, r, IRON);
      disc(c, at2.x - r * 0.22, at2.y - r * 0.22, r * 0.68, "#5B6A72");
      disc(c, at2.x - r * 0.36, at2.y - r * 0.36, r * 0.26, STEEL);
      return;
    }
    if (spec === "grab") {
      c.strokeStyle = C.red;
      c.lineCap = "round";
      c.lineWidth = 4 * size;
      c.beginPath();
      for (let i = 0; i < 4; i += 1) {
        const a = Math.PI / 4 + i * Math.PI / 2;
        c.moveTo(at2.x, at2.y);
        c.lineTo(at2.x + Math.cos(a) * r * 1.25, at2.y + Math.sin(a) * r * 1.25);
      }
      c.stroke();
      disc(c, at2.x, at2.y, 4.4 * size, C.cream);
      return;
    }
    c.fillStyle = IRON;
    c.fillRect(at2.x - r, at2.y - r, r * 2, r * 2);
    c.fillStyle = "#5B6A72";
    c.fillRect(at2.x - r, at2.y - r, r * 2, r);
    disc(c, at2.x, at2.y, 2.6 * size, C.brass);
  }
  function drawCrane(c, spec, p, aim, reach, h, scale = 0) {
    if (scale > 0 && h !== null && h > 0.98 && Math.abs(reach - JIB) < 0.4) {
      const [step2, at3] = nearest(aim);
      return stamp(c, scale, `crane|${spec}|${step2}`, p.x, p.y, { x: -50, y: -50, w: 114, h: 114, loose: true }, (k) => drawCrane(k, spec, { x: 0, y: 0 }, at3, JIB, 1));
    }
    const y = p.y + PIVOT;
    const at2 = { x: p.x + Math.cos(aim) * reach, y: y + Math.sin(aim) * reach };
    c.lineCap = "round";
    c.strokeStyle = C.shadow;
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(p.x + 9 + Math.cos(aim) * 8, y + 9 + Math.sin(aim) * 8);
    c.lineTo(at2.x + 14, at2.y + 14);
    c.stroke();
    if (h !== null && spec !== "grab") drawLoad(c, spec, at2, h);
    c.save();
    c.translate(p.x, y);
    c.rotate(aim);
    c.fillStyle = C.navy;
    c.fillRect(-18, -8, 10, 16);
    c.fillStyle = spec === "grab" ? C.red : spec === "ball" ? YELLOW : C.cream;
    poly(c, c.fillStyle, [[-9, -7], [reach, -2.4], [reach, -0.4], [-9, -4.4]]);
    poly(c, c.fillStyle, [[-9, 7], [reach, 2.4], [reach, 0.4], [-9, 4.4]]);
    c.strokeStyle = c.fillStyle;
    c.lineWidth = 1.4;
    c.beginPath();
    const bays = Math.max(3, Math.round(reach / 11));
    for (let i = 0; i <= bays; i += 1) {
      const x = -8 + (reach + 4) * i / bays;
      const half = 6 - 4 * i / bays;
      if (i) c.lineTo(x, i % 2 ? half : -half);
      else c.moveTo(x, -half);
    }
    c.stroke();
    c.fillStyle = C.navy;
    c.fillRect(-6, -5, 9, 10);
    c.fillStyle = C.blueLit;
    c.fillRect(-1, -3.4, 3, 6.8);
    c.restore();
    if (h !== null && spec === "grab") drawLoad(c, spec, at2, h);
    disc(c, at2.x, at2.y, 3, C.navy);
    disc(c, at2.x, at2.y, 1.5, C.brass);
  }
  function drawMachine(c, m, at2, aim = -0.6) {
    drawMachineBase(c, m, at2);
    if (m.key === "crane") drawCrane(c, m.spec, at2, aim, 24, 0.1);
    else drawMachineTop(c, m, at2, aim);
  }
  function drawBeams(c, pts, gap, heavy, blocked = () => false) {
    if (pts.length < 2) return;
    c.lineCap = "butt";
    c.lineJoin = "round";
    for (const side of [-gap, gap]) {
      const line = () => {
        let down = false;
        c.beginPath();
        pts.forEach((p, i) => {
          const a = pts[Math.max(0, i - 1)];
          const b = pts[Math.min(pts.length - 1, i + 1)];
          const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          const x = p.x - (b.y - a.y) / l * side;
          const y = p.y + (b.x - a.x) / l * side;
          const off = blocked(x, y);
          if (down && !off) c.lineTo(x, y);
          else c.moveTo(x, y);
          down = !off;
        });
      };
      line();
      c.strokeStyle = C.navy;
      c.lineWidth = heavy ? 8 : 6;
      c.stroke();
      c.strokeStyle = heavy ? C.red : C.orange;
      c.lineWidth = heavy ? 5 : 3.4;
      c.stroke();
    }
  }
  function drawSand(c, pts) {
    c.lineCap = c.lineJoin = "round";
    c.beginPath();
    pts.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y));
    c.strokeStyle = "rgba(241,217,160,0.62)";
    c.lineWidth = 27;
    c.stroke();
    pts.forEach((p, i) => {
      for (let k = 0; k < 7; k += 1) {
        const u = hash(i * 7 + k, 21) - 0.5;
        const v = hash(i * 7 + k, 22) - 0.5;
        c.fillStyle = k % 3 ? "#E9CB8B" : "#C9A35F";
        c.fillRect(p.x + u * 26, p.y + v * 26, 2.4, 2);
      }
    });
  }
  function drawCap(c, at2, ang, scale = 0) {
    if (scale > 0) {
      const [step2, turn] = nearest(ang);
      return stamp(c, scale, `cap|${step2}`, at2.x, at2.y, { x: -12, y: -12, w: 24, h: 24 }, (k) => drawCap(k, { x: 0, y: 0 }, turn));
    }
    c.save();
    c.translate(at2.x, at2.y);
    c.rotate(ang);
    c.fillStyle = STEEL;
    c.fillRect(-1.5, -11, 3, 22);
    c.restore();
    disc(c, at2.x + 1.5, at2.y + 1.5, 5.6, C.shadow);
    disc(c, at2.x, at2.y, 5.6, C.cream);
    disc(c, at2.x, at2.y, 3.8, C.red);
  }
  function drawShot(c, s) {
    c.save();
    c.translate(s.x, s.y);
    c.rotate(Math.atan2(s.ty - s.y, s.tx - s.x));
    if (s.kind === "caps") {
      disc(c, 2, 2, 6, C.shadow);
      drawCapDisc(c, 0, 0, s.spec === "charge" ? 8 : 6);
    } else if (s.spec === "derail") {
      hazard(c, -8, -6, 12, 12);
      poly(c, C.cream, [[4, -6], [11, 0], [4, 6]]);
    } else drawShoe(c, 0.95);
    c.restore();
  }
  var POP_INK = "#14252D";
  var POP_CREAM = "#FFF6DC";
  var POP_LOSS_IN = "#d96a5a";
  var POP_LOSS_OUT = "#FF5A3C";
  function drawPop(ctx2, p) {
    ctx2.globalAlpha = Math.min(1, p.life * 3);
    ctx2.font = '700 20px "Barlow Condensed", "Arial Narrow", sans-serif';
    ctx2.textAlign = "center";
    ctx2.lineJoin = "round";
    ctx2.lineWidth = 4;
    ctx2.strokeStyle = POP_INK;
    ctx2.strokeText(p.text, p.x, p.y);
    ctx2.fillStyle = p.colour === POP_LOSS_IN ? POP_LOSS_OUT : POP_CREAM;
    ctx2.fillText(p.text, p.x, p.y);
    ctx2.globalAlpha = 1;
  }

  // src/fx.ts
  var spread = (m) => m.kind === "bang" ? m.r + 8 : m.kind === "wreck" ? 78 : 46;
  var out = (age, len) => 1 - (1 - Math.min(1, age / len)) ** 2.4;
  function sparks(c, at2, age, n, far, len, colour, seed2) {
    if (age > len) return;
    const t = out(age, len);
    c.strokeStyle = colour;
    c.lineCap = "round";
    c.lineWidth = 2.4 * (1 - t) + 0.6;
    c.beginPath();
    for (let i = 0; i < n; i += 1) {
      const a = hash(seed2 + i, 3) * Math.PI * 2;
      const r = far * (0.5 + 0.5 * hash(seed2 + i, 4));
      c.moveTo(at2.x + Math.cos(a) * r * t * 0.6, at2.y + Math.sin(a) * r * t * 0.6);
      c.lineTo(at2.x + Math.cos(a) * r * t, at2.y + Math.sin(a) * r * t);
    }
    c.stroke();
  }
  function ring(c, at2, r, width, colour) {
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.beginPath();
    c.arc(at2.x, at2.y, Math.max(0.1, r), 0, Math.PI * 2);
    c.stroke();
  }
  function puffs(c, at2, age, len, n, far, size, colour, seed2) {
    if (age > len) return;
    const t = out(age, len);
    c.fillStyle = colour;
    c.globalAlpha = 0.75 * (1 - age / len);
    for (let i = 0; i < n; i += 1) {
      const a = i / n * Math.PI * 2 + hash(seed2, i) * 1.2;
      c.beginPath();
      c.arc(at2.x + Math.cos(a) * far * t, at2.y + Math.sin(a) * far * t, size * (0.4 + 0.6 * t), 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  function pieces(c, at2, age, m, seed2) {
    const len = 0.55;
    if (!m.wagon || age > len) return;
    const t = out(age, len);
    const n = m.wagon === "loco" ? 18 : m.golden ? 14 : 8;
    const [a, b] = coloursOf(m.wagon, m.golden);
    c.globalAlpha = Math.min(1, (len - age) * 6);
    for (let pass = 0; pass < 2; pass += 1) {
      for (let i = 0; i < n; i += 1) {
        const way = i / n * Math.PI * 2 + hash(seed2, i);
        const far = (26 + 40 * hash(seed2 + 1, i)) * t;
        const w = 5 + 6 * hash(seed2 + 2, i);
        const lift = 7 * Math.sin(Math.PI * t);
        c.save();
        c.translate(at2.x + Math.cos(way) * far + (pass ? 0 : LIGHT.x * (3 + lift)), at2.y + Math.sin(way) * far + (pass ? 0 : LIGHT.y * (3 + lift)));
        c.rotate(way + t * 5 * (hash(seed2 + 3, i) - 0.5));
        c.fillStyle = pass ? i % 2 ? a : b : C.shadow;
        c.fillRect(-w / 2, -w / 3, w, w * 0.66);
        c.restore();
      }
    }
    c.globalAlpha = 1;
  }
  function stillMark(c, at2, m) {
    if (m.age > 0.16) return;
    c.fillStyle = m.kind === "bang" ? "rgba(245,233,207,0.45)" : "rgba(245,233,207,0.7)";
    c.beginPath();
    c.arc(at2.x, at2.y, m.kind === "bang" ? m.r : 12, 0, Math.PI * 2);
    c.fill();
  }
  function drawMark(c, at2, m, reduced2) {
    if (reduced2) return stillMark(c, at2, m);
    const { age } = m;
    const seed2 = Math.round(m.x * 3 + m.y * 7);
    if (m.kind === "spark") sparks(c, at2, age, 7, 24, 0.22, "#FFE7A3", seed2);
    if (m.kind === "derail") {
      sparks(c, at2, age, 12, 34, 0.3, "#FFE7A3", seed2);
      if (age < 0.2) ring(c, at2, 8 + 90 * age, 3, C.brass);
    }
    if (m.kind === "thud" || m.kind === "set") {
      if (age < 0.3) {
        c.globalAlpha = 1 - age / 0.3;
        ring(c, at2, 10 + 26 * out(age, 0.3), 4 * (1 - age / 0.3) + 1, "#FFF3D6");
        c.globalAlpha = 1;
      }
      puffs(c, at2, age, 0.42, 7, 26, 7, "#EBD9B4", seed2);
    }
    if (m.kind === "build") puffs(c, at2, age, 0.4, 9, 32, 6, "#EBD9B4", seed2);
    if (m.kind === "bang") {
      const grow = out(age, 0.16);
      const fade = age < 0.16 ? 1 : Math.max(0, 1 - (age - 0.16) / 0.28);
      if (fade > 0) {
        c.globalAlpha = fade * 0.42;
        c.fillStyle = age < 0.07 ? "#FFFFFF" : "#FFE1A0";
        c.beginPath();
        c.arc(at2.x, at2.y, m.r * grow, 0, Math.PI * 2);
        c.fill();
        c.globalAlpha = fade;
        ring(c, at2, m.r * grow, 3, C.red);
        c.globalAlpha = 1;
      }
      puffs(c, at2, Math.max(0, age - 0.08), 0.5, 8, m.r * 0.62, m.r * 0.2, C.cream, seed2);
    }
    if (m.kind === "wreck") {
      puffs(c, at2, age, 0.4, 5, 24, 13, C.cream, seed2);
      pieces(c, at2, age, m, seed2);
    }
  }

  // src/update.ts
  var SHOT_SPEED = 400;
  var FALL_SECONDS = 0.5;
  var LIFT_SECONDS = 1.3;
  var MARK_SECONDS = 0.7;
  var LEAST_HAUL = 1.5;
  var MAX_LIFTS = 2;
  var LOCO_BITE = 0.33;
  var CAP_SPACING = 0.5;
  var POINTS_SLACK = 0.8;
  var machinePoint = (m) => cellCentre(m.cell.col, m.cell.row);
  var apart = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  var spot = (state2, at2) => fieldOf(state2.yard).pointAt(at2);
  var open = (state2, w) => w.hp > 0 && !w.lift && fieldOf(state2.yard).inSight(w);
  var pop = (state2, at2, text, colour) => {
    state2.pops.push({ x: at2.x, y: at2.y, text, colour, life: 1.1 });
  };
  var room = (a, b) => (WAGONS[a].len + WAGONS[b].len) / 2 + BUFFER;
  var stands = (w) => w.lift ? { route: w.route, dist: w.lift.to } : w;
  function ahead(state2, w, o) {
    if (o === w || o.hp <= 0) return null;
    const d = fieldOf(state2.yard).onto(stands(o), w.route, POINTS_SLACK);
    if (d === null || d < w.dist || d === w.dist && o.id > w.id) return null;
    return d - w.dist;
  }
  function roll(state2, key, wave, at2, golden) {
    const spec = WAGONS[key];
    const hp = Math.round(spec.hp * hpMulForWave(wave) * fieldOf(state2.yard).yard.hp * (golden ? 3 : 1));
    const w = {
      id: state2.nextId,
      key,
      wave,
      route: at2.route,
      dist: at2.dist,
      hp,
      maxHp: hp,
      armor: spec.armor,
      slow: 1,
      golden,
      oiled: false,
      heldUntil: 0,
      heldBy: [],
      lifts: 0,
      lift: null,
      by: 0
    };
    state2.nextId += 1;
    state2.wagons.push(w);
    return w;
  }
  function introduce(state2, key) {
    if (state2.seen.includes(key)) return;
    state2.seen.push(key);
    state2.hint = `${WAGONS[key].name}: ${WAGONS[key].brief}`;
  }
  function release(state2, train, dt) {
    train.time += dt;
    while (train.next < train.spawns.length && train.spawns[train.next].at <= train.time) {
      const s = train.spawns[train.next];
      const field = fieldOf(state2.yard);
      const back = Math.min(0, ...state2.wagons.flatMap((o) => {
        const d = field.onto(stands(o), s.route);
        return d === null ? [] : [d - room(o.key, s.key)];
      }));
      roll(state2, s.key, train.n, { route: s.route, dist: back }, s.golden);
      introduce(state2, s.key);
      train.next += 1;
    }
  }
  var toGo = (state2, w) => fieldOf(state2.yard).routes[w.route].length - w.dist;
  function inReach(state2, m) {
    const p = machinePoint(m);
    const r = statsOf(m).range * TILE;
    return state2.wagons.filter((w) => open(state2, w) && apart(p, spot(state2, w)) <= r).sort((a, b) => toGo(state2, a) - toGo(state2, b));
  }
  function sortByAim(state2, m, near) {
    const by = (score) => [...near].sort((a, b) => score(b) - score(a));
    switch (m.aim) {
      case "last":
        return [...near].reverse();
      case "heavy":
        return by((w) => w.hp);
      case "weak":
        return by((w) => -w.hp);
      case "fast":
        return by((w) => WAGONS[w.key].speed);
      case "helper":
        return by((w) => w.key === "shop" ? 2 : w.key === "oil" ? 1 : 0);
      case "crowd": {
        const r = (statsOf(m).splash ?? 0) * TILE;
        const standing = state2.wagons.filter((w) => open(state2, w)).map((w) => spot(state2, w));
        const score = new Map(near.map((w) => [w, standing.filter((q) => apart(q, spot(state2, w)) <= r).length]));
        return by((w) => score.get(w) ?? 0);
      }
      default:
        return near;
    }
  }
  function pickTargets(state2, m) {
    const stats = statsOf(m);
    let near = inReach(state2, m);
    if (stats.haul) near = near.filter((w) => canLift(state2, m, w));
    if (stats.hold) near = near.filter((w) => !w.oiled && w.key !== "loco" && !w.heldBy.includes(m.id));
    return sortByAim(state2, m, near).slice(0, stats.targets ?? 1);
  }
  function hurt(state2, w, amount, by) {
    if (w.hp <= 0) return;
    const done = Math.min(w.hp, Math.max(1, amount));
    w.hp -= done;
    w.by = by;
    const m = machineById(state2, by);
    if (m) m.work += done;
  }
  var blow = (state2, w, dmg, by) => hurt(state2, w, dmg - w.armor, by);
  function bang(state2, at2, stats, by, under) {
    const r = (stats.splash ?? 0) * TILE;
    mark(state2, "bang", at2.x, at2.y, { r });
    for (const w of state2.wagons) {
      if (!open(state2, w)) continue;
      if (w.id === under) blow(state2, w, stats.dmg, by);
      else if (apart(at2, spot(state2, w)) <= r) blow(state2, w, stats.dmg * SPLASH_SHARE, by);
    }
  }
  function land(state2, s) {
    const { stats } = s;
    if (stats.splash) return bang(state2, { x: s.tx, y: s.ty }, stats, s.by, s.targetId);
    const kind = s.kind === "crane" ? "thud" : stats.bite ? "derail" : "spark";
    mark(state2, kind, s.tx, s.ty);
    const w = state2.wagons.find((o) => o.id === s.targetId);
    if (!w || !open(state2, w)) return;
    if (stats.crack) w.armor = Math.max(0, w.armor - stats.crack);
    blow(state2, w, stats.dmg, s.by);
    if (stats.bite) hurt(state2, w, w.maxHp * stats.bite * (w.key === "loco" ? LOCO_BITE : 1), s.by);
  }
  var fits = (state2, w, at2) => state2.wagons.every((o) => {
    if (o === w || o.hp <= 0) return true;
    const d = fieldOf(state2.yard).onto(stands(o), at2.route, POINTS_SLACK);
    return d === null || Math.abs(d - at2.dist) >= room(o.key, w.key);
  });
  function haulTo(state2, m, w, from) {
    const stats = statsOf(m);
    const back = fieldOf(state2.yard).covered(m.cell, stats.range).find((q) => q.route === w.route && q.dist <= from - LEAST_HAUL && q.dist >= from - (stats.haul ?? 0) && fits(state2, w, q));
    return back ? back.dist : from;
  }
  var canLift = (state2, m, w) => w.key !== "loco" && w.lifts < MAX_LIFTS && haulTo(state2, m, w, w.dist) < w.dist;
  function strike(state2, m, target) {
    const stats = statsOf(m);
    if (stats.haul) {
      target.lift = { by: m.id, from: target.dist, to: haulTo(state2, m, target, target.dist), t: 0 };
      target.lifts += 1;
      return;
    }
    const p = machinePoint(m);
    const q = spot(state2, target);
    if (stats.hold) {
      target.heldUntil = state2.elapsed + stats.hold;
      target.heldBy.push(m.id);
      blow(state2, target, stats.dmg, m.id);
      mark(state2, "spark", q.x, q.y);
      return;
    }
    state2.shots.push({
      x: p.x,
      y: p.y,
      tx: q.x,
      ty: q.y,
      targetId: target.id,
      by: m.id,
      kind: m.key,
      spec: m.spec,
      stats,
      fall: m.key === "crane" ? FALL_SECONDS : 0
    });
  }
  function layCap(state2, m, stats) {
    if (state2.caps.filter((c) => c.by === m.id).length >= (stats.lay ?? 0)) return false;
    const field = fieldOf(state2.yard);
    const free = field.covered(m.cell, stats.range).find((q) => state2.caps.every((c) => {
      const d = field.onto(c, q.route);
      return d === null || Math.abs(d - q.dist) >= CAP_SPACING;
    }));
    if (!free) return false;
    state2.caps.push({ id: state2.nextId, route: free.route, dist: free.dist, by: m.id, stats });
    state2.nextId += 1;
    return true;
  }
  function act(state2, m, stats) {
    if (stats.lay) return layCap(state2, m, stats);
    const targets = pickTargets(state2, m);
    for (const w of targets) strike(state2, m, w);
    return targets.length > 0;
  }
  function brakeWagons(state2, m, stats) {
    for (const w of inReach(state2, m)) {
      if (w.oiled && m.spec !== "sand") continue;
      const slow = w.key === "loco" ? (1 + (stats.slow ?? 1)) / 2 : stats.slow ?? 1;
      w.slow = Math.min(w.slow, slow);
    }
  }
  function tickMachines(state2, dt) {
    for (const w of state2.wagons) w.slow = 1;
    for (const m of state2.machines) {
      const stats = statsOf(m);
      if (stats.slow) brakeWagons(state2, m, stats);
      m.cooldown = Math.max(0, m.cooldown - dt);
      if (stats.rate > 0 && m.cooldown === 0 && act(state2, m, stats)) m.cooldown = 1 / stats.rate;
    }
  }
  function advanceShot(state2, s, dt) {
    const target = state2.wagons.find((w) => w.id === s.targetId);
    if (target && open(state2, target)) {
      const q = spot(state2, target);
      s.tx = q.x;
      s.ty = q.y;
    }
    const flies = s.kind !== "crane";
    s.fall = Math.max(0, s.fall - dt);
    const d = Math.hypot(s.tx - s.x, s.ty - s.y);
    const far = SHOT_SPEED * dt;
    if (flies ? d <= far || d < 1 : s.fall === 0) {
      land(state2, s);
      return false;
    }
    if (!flies) return true;
    s.x += (s.tx - s.x) / d * far;
    s.y += (s.ty - s.y) / d * far;
    return true;
  }
  function tripCaps(state2, w, from) {
    if (state2.caps.length === 0) return;
    const field = fieldOf(state2.yard);
    const hit = state2.caps.filter((c) => {
      const d = field.onto(c, w.route);
      return d !== null && d > from && d <= w.dist;
    });
    if (hit.length === 0) return;
    state2.caps = state2.caps.filter((c) => !hit.includes(c));
    for (const c of hit) bang(state2, field.pointAt(c), c.stats, c.by, w.id);
  }
  function tickCompany(state2, dt) {
    const field = fieldOf(state2.yard);
    const helpers = state2.wagons.filter((w) => (w.key === "oil" || w.key === "shop") && w.hp > 0 && !w.lift);
    for (const w of state2.wagons) {
      const close = (key, reach) => helpers.some((o) => {
        if (o.key !== key) return false;
        const d = field.onto(o, w.route);
        return d !== null && Math.abs(d - w.dist) <= reach && (key === "oil" || o !== w);
      });
      w.oiled = close("oil", OIL_REACH);
      if (w.hp > 0 && w.hp < w.maxHp && close("shop", MEND_REACH)) w.hp = Math.min(w.maxHp, w.hp + w.maxHp * MEND_RATE * dt);
    }
  }
  function wreck(state2, w) {
    const spec = WAGONS[w.key];
    const at2 = spot(state2, w);
    const brass = Math.round(spec.reward * (w.golden ? 8 : 1));
    state2.brass += brass;
    state2.tally.wrecked += 1;
    const m = machineById(state2, w.by);
    if (m) m.wrecks += 1;
    mark(state2, "wreck", at2.x, at2.y, { wagon: w.key, golden: w.golden });
    pop(state2, at2, `+${brass}`, w.golden ? "#f2c14e" : "#f0e3a8");
    for (let i = 0; i < spec.carries; i += 1) roll(state2, "skate", w.wave, { route: w.route, dist: w.dist + 0.36 - i * 0.72 }, false);
    if (w.golden) state2.hint = `A brass special wrecked: ${brass} brass.`;
  }
  function leak(state2, w) {
    const spec = WAGONS[w.key];
    const bite = spec.leak + spec.carries * WAGONS.skate.leak;
    state2.condition = Math.max(0, state2.condition - bite);
    state2.tally.through[w.key] = (state2.tally.through[w.key] ?? 0) + 1;
    const at2 = spot(state2, w);
    mark(state2, "leak", at2.x, at2.y);
    pop(state2, at2, `\u2212${bite}`, "#d96a5a");
  }
  function tickLift(state2, w, dt) {
    const lift = w.lift;
    const m = lift ? machineById(state2, lift.by) : void 0;
    if (!lift) return;
    lift.t += dt;
    if (lift.t < LIFT_SECONDS) return;
    w.dist = lift.to;
    w.lift = null;
    const at2 = spot(state2, w);
    mark(state2, "set", at2.x, at2.y);
    if (m) blow(state2, w, statsOf(m).dmg, m.id);
  }
  function advance(state2, w, front, dt) {
    const from = w.dist;
    let free = Infinity;
    for (const o of front) {
      const d = ahead(state2, w, o);
      if (d !== null) free = Math.min(free, d - room(o.key, w.key));
    }
    w.dist += Math.max(0, Math.min(WAGONS[w.key].speed * w.slow * dt, free));
    tripCaps(state2, w, from);
  }
  function tickWagons(state2, dt) {
    tickCompany(state2, dt);
    const order = [...state2.wagons].sort((a, b) => toGo(state2, stands(a)) - toGo(state2, stands(b)));
    const single = fieldOf(state2.yard).routes.length === 1;
    let front = [];
    for (const w of order) {
      if (w.lift) {
        tickLift(state2, w, dt);
        front = [w];
        continue;
      }
      if (w.hp <= 0) continue;
      if (state2.elapsed >= w.heldUntil) advance(state2, w, single ? front : state2.wagons, dt);
      front = [w];
    }
    const gone = state2.wagons.filter((w) => w.hp <= 0 || !w.lift && toGo(state2, w) <= 1e-6);
    if (gone.length === 0) return;
    state2.wagons = state2.wagons.filter((w) => !gone.includes(w));
    for (const w of gone) (w.hp <= 0 ? wreck : leak)(state2, w);
  }
  function tickTrace(state2, dt) {
    for (const p of state2.pops) {
      p.life -= dt;
      p.y -= 22 * dt;
    }
    for (const m of state2.marks) m.age += dt;
    if (state2.pops.some((p) => p.life <= 0)) state2.pops = state2.pops.filter((p) => p.life > 0);
    if (state2.marks.some((m) => m.age >= MARK_SECONDS)) state2.marks = state2.marks.filter((m) => m.age < MARK_SECONDS);
  }
  function clearWaves(state2) {
    while (state2.trains.length > 0) {
      const [train] = state2.trains;
      if (train.next < train.spawns.length || state2.wagons.some((w) => w.wave === train.n)) return;
      state2.trains.shift();
      const bonus = WAVE_BONUS_BASE + WAVE_BONUS_PER * train.n;
      state2.brass += bonus;
      state2.tally.cleared = train.n;
      if (train.n > state2.best) {
        state2.best = train.n;
        state2.tally.record = true;
      }
      state2.hint = `Wave ${train.n} cleared: ${bonus} brass.${state2.trains.length === 0 ? " Send the next when you are ready." : ""}`;
    }
    state2.wave += 1;
    state2.phase = "rest";
    state2.shots = [];
  }
  function overrun(state2) {
    if (state2.condition > 0) return false;
    state2.phase = "over";
    state2.inspecting = null;
    state2.selected = null;
    state2.placing = null;
    for (const m of state2.machines) noteTop(state2, m);
    const n = state2.tally.cleared;
    state2.hint = `The sheds are full. ${n} ${n === 1 ? "wave" : "waves"} cleared.`;
    return true;
  }
  function step(state2, dt) {
    if (state2.paused) return;
    if (state2.phase === "over") return tickTrace(state2, dt);
    state2.elapsed += dt;
    if (state2.sinceOut !== null) state2.sinceOut += dt;
    if (state2.phase === "wave") {
      for (const t of state2.trains) release(state2, t, dt);
      const newest = state2.trains[state2.trains.length - 1];
      if (state2.sinceOut === null && newest.next >= newest.spawns.length) state2.sinceOut = 0;
    }
    tickMachines(state2, dt);
    if (state2.phase === "wave") {
      state2.shots = state2.shots.filter((s) => advanceShot(state2, s, dt));
      tickWagons(state2, dt);
      if (!overrun(state2)) clearWaves(state2);
    }
    tickTrace(state2, dt);
  }

  // src/render.ts
  var TURN_RATE = 8;
  var poses = /* @__PURE__ */ new Map();
  var clock = 0;
  var lastRun = "";
  var ground = null;
  var still = null;
  var groundKey = "";
  var stillKey = "";
  var patches = new Patches(1, 1);
  function sheet(old, w, h, frame2) {
    const canvas2 = old ?? document.createElement("canvas");
    canvas2.width = w;
    canvas2.height = h;
    const c = canvas2.getContext("2d", { alpha: false });
    c.setTransform(w / frame2.lw, 0, 0, h / frame2.lh, 0, 0);
    return [canvas2, c];
  }
  var centre = (cell, wide) => place(cellCentre(cell.col, cell.row), wide);
  var runs = /* @__PURE__ */ new Map();
  function stretches(state2, cell, range, wide) {
    const field = fieldOf(state2.yard);
    const key = `${state2.yard}|${cell.col},${cell.row}|${range}|${wide}`;
    const known = runs.get(key);
    if (known) return known;
    const out2 = [];
    let last = null;
    for (const q of field.covered(cell, range)) {
      if (!last || q.route !== last.route || q.dist - last.dist > 0.15) out2.push({ at: [], line: [] });
      const run = out2[out2.length - 1];
      run.at.push(q);
      run.line.push(place(railPoint(field.routes[q.route].points, q.dist), wide));
      last = q;
    }
    runs.set(key, out2);
    return out2;
  }
  var BRIDGE = 0.8;
  function paintBridges(c, field, wide) {
    for (const b of field.bridges()) paintTrack(c, [{ points: field.routes[b.route].points, from: b.dist - BRIDGE, to: b.dist + BRIDGE }], wide, true);
  }
  var doors = (field, wide) => field.ends().map((e) => place(e, wide));
  function paintYard(c, field, wide, lw, lh) {
    paintGround(c, lw, lh);
    c.save();
    c.translate(BLEED, BLEED);
    for (const cell of field.plots()) paintPlot(c, centre(cell, wide), false);
    paintTrack(c, field.routes.map((r) => ({ points: r.points, from: 0, to: r.length })), wide);
    paintBridges(c, field, wide);
    const mouths = field.mouths().map((m) => ({ at: place(m.at, wide), across: place(m.along, wide).x !== 0 }));
    for (const box of hillBoxes(field)) paintHill(c, place(box.a, wide), place(box.b, wide), mouths);
    paintSheds(c, place(field.sheds, wide), wide, doors(field, wide));
    c.restore();
  }
  var hillBoxes = (field) => field.yard.hills.map(([a, b]) => ({
    a: { x: a.col * TILE, y: a.row === 0 ? -2 * BLEED : a.row * TILE },
    b: { x: (b.col + 1) * TILE, y: (b.row + 1) * TILE }
  }));
  function coverAt(field, at2) {
    const over2 = hillBoxes(field);
    for (const b of field.bridges()) {
      if (at2.dist > b.dist - 1.5) continue;
      const p = field.pointAt(b);
      const q = field.pointAt({ route: b.route, dist: b.dist + 0.1 });
      const [w, h] = Math.abs(q.x - p.x) > 1 ? [BRIDGE * TILE, 23] : [23, BRIDGE * TILE];
      over2.push({ a: { x: p.x - w, y: p.y - h }, b: { x: p.x + w, y: p.y + h } });
    }
    return over2;
  }
  function beneath(c, over2, wide, draw) {
    if (over2.length === 0) return draw();
    c.save();
    c.beginPath();
    c.rect(-200, -200, 1200, 1200);
    for (const box of over2) {
      const [a, b] = [place(box.a, wide), place(box.b, wide)];
      c.rect(a.x, a.y, b.x - a.x, b.y - a.y);
    }
    c.clip("evenodd");
    draw();
    c.restore();
  }
  var buried = (p, rx, ry, a, b) => p.x - rx > a.x && p.x + rx < b.x && p.y - ry > a.y && p.y + ry < b.y;
  function hide(ctx2, over2, wide, p, rx, ry = rx) {
    for (const box of over2) {
      const [a, b] = [place(box.a, wide), place(box.b, wide)];
      const m = ctx2.getTransform();
      const x0 = Math.max(0, Math.round(m.e + Math.max(a.x, p.x - rx) * m.a));
      const y0 = Math.max(0, Math.round(m.f + Math.max(a.y, p.y - ry) * m.d));
      const x1 = Math.min(ctx2.canvas.width, Math.round(m.e + Math.min(b.x, p.x + rx) * m.a));
      const y1 = Math.min(ctx2.canvas.height, Math.round(m.f + Math.min(b.y, p.y + ry) * m.d));
      if (x1 <= x0 || y1 <= y0) continue;
      ctx2.setTransform(1, 0, 0, 1, 0, 0);
      ctx2.drawImage(still, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
      ctx2.setTransform(m);
    }
  }
  var railsOf = /* @__PURE__ */ new Map();
  function otherRails(field, route, wide) {
    if (field.routes.length < 2) return void 0;
    const key = `${field.yard.key}|${route}|${wide}`;
    let pts = railsOf.get(key);
    if (!pts) {
      const line = (r) => Array.from({ length: Math.floor(r.length * 8) }, (_, k) => place(railPoint(r.points, k / 8), wide));
      const own = line(field.routes[route]);
      pts = field.routes.flatMap((r, i) => i === route ? [] : line(r).filter((p) => own.every((q) => Math.hypot(p.x - q.x, p.y - q.y) > 5)));
      railsOf.set(key, pts);
    }
    const rails = pts;
    return (x, y) => rails.some((p) => Math.hypot(p.x - x, p.y - y) < 20);
  }
  var within = (p, box) => p.x > box.a.x && p.x < box.b.x && p.y > box.a.y && p.y < box.b.y;
  var sent = { key: "", routes: [] };
  function nextRoute(state2) {
    const train = state2.trains[state2.trains.length - 1];
    if (train && train.next < train.spawns.length) return train.spawns[train.next].route;
    const key = `${dealSeed(state2)}|${state2.yard}|${nextWave(state2)}`;
    if (sent.key !== key) sent = { key, routes: planWave(dealSeed(state2), nextWave(state2), fieldOf(state2.yard).routes.length).map((s) => s.route) };
    return sent.routes[0];
  }
  var armed = (state2) => state2.placing !== null && state2.brass >= costOf(state2, state2.placing);
  function readyStill(state2, frame2, w, h) {
    const { wide } = frame2;
    const field = fieldOf(state2.yard);
    const size = `${state2.yard}|${wide}|${w}|${h}`;
    const lit = armed(state2) ? "all" : state2.selected ? `${state2.selected.col},${state2.selected.row}` : "";
    const lamp = lampFor(state2.condition / SHED_CONDITION);
    const built = `${size}|${lit}|${lamp}|${state2.machines.map((m) => `${m.spec ?? m.key}${m.cell.col},${m.cell.row}:${m.level}${m.aim}`).join(" ")}`;
    if (built === stillKey) return false;
    if (size !== groundKey) {
      const [canvas3, c2] = sheet(ground, w, h, frame2);
      ground = canvas3;
      paintYard(c2, field, wide, frame2.lw, frame2.lh);
      groundKey = size;
    }
    const [canvas2, c] = sheet(still, w, h, frame2);
    still = canvas2;
    c.drawImage(ground, 0, 0, frame2.lw, frame2.lh);
    c.translate(BLEED, BLEED);
    for (const cell of field.plots()) {
      const picked = state2.selected && state2.selected.col === cell.col && state2.selected.row === cell.row;
      if ((lit === "all" || picked) && !machineAt(state2, cell)) paintPlot(c, centre(cell, wide), true);
    }
    for (const m of state2.machines) {
      if (m.spec === "sand") for (const s of stretches(state2, m.cell, statsOf(m).range, wide)) beneath(c, coverAt(field, s.at[0]), wide, () => drawSand(c, s.line));
    }
    for (const m of state2.machines) {
      if (m.key === "brake" && m.spec !== "sand") for (const s of stretches(state2, m.cell, statsOf(m).range, wide)) {
        beneath(c, coverAt(field, s.at[0]), wide, () => drawBeams(c, s.line, 15.5, m.spec === "clasp", otherRails(field, s.at[0].route, wide)));
      }
    }
    for (const m of state2.machines) {
      drawMachineBase(c, m, centre(m.cell, wide));
      if (m.aim) drawBadge(c, m.aim, centre(m.cell, wide));
    }
    paintShedLamp(c, place(field.sheds, wide), wide, lamp, doors(field, wide));
    patches = new Patches(w, h);
    stillKey = built;
    return true;
  }
  var bearing = (p, q) => Math.atan2(q.y - p.y, q.x - p.x);
  var onRails = (state2, at2, wide) => place(railPoint(fieldOf(state2.yard).routes[at2.route].points, at2.dist), wide);
  function placedAim(state2, m, wide) {
    const [target] = pickTargets(state2, m);
    return target ? bearing(centre(m.cell, wide), onRails(state2, target, wide)) : null;
  }
  function turnTowards(from, to, max) {
    let step2 = (to - from) % (Math.PI * 2);
    if (step2 > Math.PI) step2 -= Math.PI * 2;
    if (step2 < -Math.PI) step2 += Math.PI * 2;
    return from + Math.max(-max, Math.min(max, step2));
  }
  var atRest = (p) => Math.abs(p.reach - JIB) < 0.4 && p.h > 0.98;
  var poseOf = (m) => {
    let pose = poses.get(m.id);
    if (!pose) poses.set(m.id, pose = { aim: m.key === "crane" ? -0.6 : 0, reach: JIB, h: 1 });
    return pose;
  };
  var starts = /* @__PURE__ */ new WeakMap();
  var ease = (t) => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  var hold = (v, most) => Math.max(18, Math.min(most - 18, v));
  function carried(state2, w, p, wide) {
    const lift = w.lift;
    const a = onRails(state2, { route: w.route, dist: lift.from }, wide);
    const b = onRails(state2, { route: w.route, dist: lift.to }, wide);
    const t = Math.min(1, lift.t / LIFT_SECONDS);
    const k = ease((t - 0.2) / 0.6);
    const turn = turnTowards(bearing(p, a), bearing(p, b), Infinity) - bearing(p, a);
    const ang = bearing(p, a) + turn * k;
    const far = Math.hypot(a.x - p.x, a.y - p.y) * (1 - k) + Math.hypot(b.x - p.x, b.y - p.y) * k;
    const lies = (d) => bearing(onRails(state2, { route: w.route, dist: d }, wide), onRails(state2, { route: w.route, dist: d + 0.1 }, wide));
    return {
      // It swings the short way round, but never out over the edge of the board.
      at: { x: hold(p.x + Math.cos(ang) * far, wide ? H : W), y: hold(p.y + Math.sin(ang) * far, wide ? W : H) },
      h: Math.min(ease(t / 0.2), ease((1 - t) / 0.2)),
      ang: turnTowards(lies(lift.from), lies(lift.to), Infinity) * k + lies(lift.from) * (1 - k)
    };
  }
  function settle(state2, m, wide, dt) {
    const pose = poseOf(m);
    const p = centre(m.cell, wide);
    const pivot = { x: p.x, y: p.y + PIVOT };
    if (m.key === "crane") {
      const drop = state2.shots.find((s) => s.by === m.id);
      const held2 = state2.wagons.find((w) => w.lift?.by === m.id);
      if (held2) {
        const { at: at2, h } = carried(state2, held2, pivot, wide);
        return Object.assign(pose, { aim: bearing(pivot, at2), reach: Math.hypot(at2.x - pivot.x, at2.y - pivot.y), h });
      }
      if (drop) {
        const from = starts.get(drop) ?? { ...pose };
        starts.set(drop, from);
        const t = dt === Infinity ? 1 : 1 - drop.fall / FALL_SECONDS;
        const w = state2.wagons.find((o) => o.id === drop.targetId && !o.lift);
        const to = w ? onRails(state2, w, wide) : place({ x: drop.tx, y: drop.ty }, wide);
        const k = ease(t / 0.55);
        pose.aim = from.aim + (turnTowards(from.aim, bearing(pivot, to), Infinity) - from.aim) * k;
        pose.reach = from.reach + (Math.hypot(to.x - pivot.x, to.y - pivot.y) - from.reach) * k;
        pose.h = t < 0.55 ? 1 : 1 - ((t - 0.55) / 0.45) ** 2;
        return pose;
      }
      pose.reach += (JIB - pose.reach) * Math.min(1, dt * 12);
      pose.h += (1 - pose.h) * Math.min(1, dt * 7);
    }
    const want = placedAim(state2, m, wide);
    if (want !== null) pose.aim = turnTowards(pose.aim, want, TURN_RATE * dt * (pose.reach > JIB * 1.6 ? 0.15 : 1));
    return pose;
  }
  var MAX_LIFT = 5;
  function stackBars(at2) {
    const set = [];
    return at2.map((p) => {
      let lift = 0;
      const hits = (y) => set.some((q) => Math.abs(q.x - p.x) < 33 && Math.abs(q.y - y) < 7);
      while (lift < MAX_LIFT && hits(p.y - lift * 7)) lift += 1;
      set.push({ x: p.x, y: p.y - lift * 7 });
      return lift * 7;
    });
  }
  function paintReach(c, state2, cell, range, wide, at2, solid = false) {
    const r = range * TILE;
    const p = at2(centre(cell, wide), r + 6);
    c.beginPath();
    c.arc(p.x, p.y, r, 0, Math.PI * 2);
    if (!solid) {
      c.fillStyle = "rgba(245,233,207,0.12)";
      c.fill();
    }
    c.strokeStyle = solid ? C.brass : C.cream;
    c.lineWidth = 2;
    c.setLineDash(solid ? [] : [8, 6]);
    c.stroke();
    c.setLineDash([]);
    if (solid) return;
    c.globalAlpha = 0.7;
    c.strokeStyle = C.brass;
    c.lineWidth = 5;
    c.lineCap = c.lineJoin = "round";
    for (const { line } of stretches(state2, cell, range, wide)) {
      c.beginPath();
      line.forEach((q, i) => i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y));
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  function paintGhost(c, state2, frame2, at2) {
    const cell = frame2.hover ?? state2.selected;
    const { placing } = state2;
    if (!placing || !cell || !fieldOf(state2.yard).canPlant(cell.col, cell.row) || machineAt(state2, cell)) return;
    const ghost = { key: placing, spec: null, level: 1 };
    paintReach(c, state2, cell, MACHINES[placing].marks[0].range, frame2.wide, at2);
    const p = at2(centre(cell, frame2.wide), 56);
    c.globalAlpha = 0.6;
    drawMachineBase(c, ghost, p);
    drawMachineTop(c, ghost, p, -0.6);
    c.globalAlpha = 1;
  }
  function paintMoving(ctx2, state2, reduced2, frame2, dt, scale) {
    const { wide } = frame2;
    const field = fieldOf(state2.yard);
    onStamp((x0, y0, x1, y1) => patches.mark(x0, y0, x1, y1));
    const at2 = (p, rx, ry = rx) => {
      const x = (p.x + BLEED) * scale;
      const y = (p.y + BLEED) * scale;
      patches.mark(x - rx * scale - 1, y - ry * scale - 1, x + rx * scale + 1, y + ry * scale + 1);
      return p;
    };
    const along = (line, r) => {
      for (let i = 1; i < line.length; i += 1) {
        const [a, b] = [line[i - 1], line[i]];
        const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 14));
        for (let k = 0; k <= n; k += 1) at2({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n }, r);
      }
    };
    const round = (p, r) => {
      for (let y = -r + 5; y < r; y += 10) at2({ x: p.x, y: p.y + y }, Math.sqrt(Math.max(0, r * r - Math.max(0, Math.abs(y) - 5) ** 2)), 5);
      return p;
    };
    for (const m of state2.machines) {
      if (m.key !== "brake" || m.spec === "sand") continue;
      const inside = inReach(state2, m).filter((w) => !w.oiled);
      if (inside.length === 0) continue;
      for (const s of stretches(state2, m.cell, statsOf(m).range, wide)) {
        const [a, b] = [s.at[0], s.at[s.at.length - 1]];
        if (!inside.some((w) => w.route === a.route && w.dist >= a.dist - 0.2 && w.dist <= b.dist + 0.2)) continue;
        along(s.line.filter((_, i) => i % 2 === 0 || i === s.line.length - 1), 19);
        beneath(ctx2, coverAt(field, a), wide, () => drawBeams(ctx2, s.line, 12.5, m.spec === "clasp", otherRails(field, a.route, wide)));
      }
    }
    for (const cap of state2.caps) {
      const p = onRails(state2, cap, wide);
      drawCap(ctx2, p, bearing(p, onRails(state2, { route: cap.route, dist: cap.dist + 0.1 }, wide)), scale);
      hide(ctx2, coverAt(field, cap), wide, p, 13);
    }
    if (field.routes.length > 1) {
      const next2 = nextRoute(state2);
      const parts = field.parting();
      field.routes.forEach((_, route) => {
        const dist = parts.length > 0 ? parts[route].dist + 1 : 0.6;
        const p = at2(onRails(state2, { route, dist }, wide), 13);
        paintSignal(ctx2, p, bearing(p, onRails(state2, { route, dist: dist + 0.1 }, wide)), route === next2);
      });
    }
    const tipped = state2.marks.filter((m) => m.kind === "derail" && m.age < 0.35);
    const spot2 = /* @__PURE__ */ new Map();
    const rolling = state2.wagons.filter((w) => !w.lift).sort((a, b) => a.dist - b.dist);
    for (const w of rolling) {
      const p = onRails(state2, w, wide);
      spot2.set(w.id, p);
      let ang = bearing(p, onRails(state2, { route: w.route, dist: w.dist + 0.1 }, wide));
      const half = halfLength(w.key);
      const nose = { x: Math.cos(ang) * half, y: Math.sin(ang) * half };
      const over2 = coverAt(field, w);
      if (over2.some((box) => buried(p, Math.abs(nose.x) + 26, Math.abs(nose.y) + 26, place(box.a, wide), place(box.b, wide)))) continue;
      if (!reduced2 && tipped.length > 0) {
        const q = field.pointAt(w);
        const hit = tipped.find((m) => Math.hypot(m.x - q.x, m.y - q.y) < 22);
        if (hit) ang += 0.3 * Math.sin(hit.age / 0.35 * Math.PI);
      }
      drawWagon(ctx2, w.key, p, ang, w.golden, scale);
      hide(ctx2, over2, wide, p, Math.abs(nose.x) + 30, Math.abs(nose.y) + 30);
    }
    const cranes = [];
    for (const m of state2.machines) {
      const pose = settle(state2, m, wide, dt);
      if (m.key === "crane") {
        cranes.push({ m, pose });
        continue;
      }
      const stats = statsOf(m);
      const kick = reduced2 || stats.rate === 0 || m.cooldown === 0 ? 0 : Math.max(0, 1 - (1 / stats.rate - m.cooldown) / 0.16);
      drawMachineTop(ctx2, m, centre(m.cell, wide), pose.aim, scale, kick);
    }
    const hills = hillBoxes(field);
    const hurt2 = rolling.filter((w) => w.hp > 0 && w.hp < w.maxHp && !hills.some((box) => within(field.pointAt(w), box))).sort((a, b) => b.dist - a.dist);
    const lifts = stackBars(hurt2.map((w) => spot2.get(w.id)));
    hurt2.forEach((w, i) => {
      const p = spot2.get(w.id);
      const y = p.y - lifts[i];
      drawHealth(ctx2, { x: p.x, y }, w.hp / w.maxHp, scale);
    });
    for (const { m, pose } of cranes) {
      const p = centre(m.cell, wide);
      const tip = { x: p.x + Math.cos(pose.aim) * pose.reach, y: p.y + PIVOT + Math.sin(pose.aim) * pose.reach };
      if (!atRest(pose)) {
        along([{ x: p.x - Math.cos(pose.aim) * 12, y: p.y - Math.sin(pose.aim) * 12 }, p], 20);
        along([p, { x: tip.x + 14, y: tip.y + 14 }], 24);
        at2({ x: tip.x + 9, y: tip.y + 9 }, 29);
      }
      const held2 = state2.wagons.find((w) => w.lift?.by === m.id);
      if (held2) {
        const { at: hang, h, ang } = carried(state2, held2, { x: p.x, y: p.y + PIVOT }, wide);
        const size = 1 + 0.16 * h;
        at2(hang, halfLength(held2.key) * size + 34);
        ctx2.save();
        ctx2.globalAlpha = 0.5;
        ctx2.translate(hang.x + 16 * h, hang.y + 16 * h);
        ctx2.rotate(ang);
        ctx2.fillStyle = C.shadow;
        ctx2.fillRect(-halfLength(held2.key), -11, halfLength(held2.key) * 2, 22);
        ctx2.restore();
        ctx2.save();
        ctx2.translate(hang.x, hang.y);
        ctx2.scale(size, size);
        drawWagon(ctx2, held2.key, { x: 0, y: 0 }, ang, held2.golden);
        ctx2.restore();
      }
      drawCrane(ctx2, m.spec, p, pose.aim, pose.reach, pose.h, scale);
    }
    if (state2.showRanges) for (const m of state2.machines) paintReach(ctx2, state2, m.cell, statsOf(m).range, wide, at2);
    const picked = state2.inspecting === null ? void 0 : machineById(state2, state2.inspecting);
    if (picked) {
      const p = at2(centre(picked.cell, wide), 30);
      ctx2.strokeStyle = C.cream;
      ctx2.lineWidth = 2.5;
      ctx2.beginPath();
      ctx2.roundRect(p.x - 26, p.y - 26, 52, 52, 9);
      ctx2.stroke();
      paintReach(ctx2, state2, picked.cell, statsOf(picked).range, wide, at2);
      if (frame2.nextRange) paintReach(ctx2, state2, picked.cell, frame2.nextRange, wide, at2, true);
    }
    paintGhost(ctx2, state2, frame2, at2);
    for (const s of state2.shots) {
      if (s.kind === "crane") continue;
      const to = place({ x: s.tx, y: s.ty }, wide);
      drawShot(ctx2, { ...s, ...at2(place(s, wide), 18), tx: to.x, ty: to.y });
    }
    for (const s of state2.shots) if (s.kind === "crane" && !machineById(state2, s.by)) drawLoad(ctx2, s.spec, at2(place({ x: s.tx, y: s.ty }, wide), 40), s.fall / FALL_SECONDS);
    for (const m of state2.marks) if (m.kind !== "leak") drawMark(ctx2, round(place(m, wide), spread(m)), m, reduced2);
    if (state2.marks.some((m) => m.kind === "leak" && m.age < 0.14)) {
      const shed = at2(place(field.sheds, wide), 32);
      ctx2.fillStyle = "rgba(255,246,220,0.65)";
      ctx2.fillRect(shed.x - 30, shed.y - 30, 60, 60);
    }
    for (const p of state2.pops) {
      const risen = 22 * (1.1 - p.life);
      const from = place({ x: p.x, y: p.y + risen }, wide);
      drawPop(ctx2, { ...p, ...at2({ x: from.x, y: from.y - risen }, 30, 18) });
    }
  }
  var restKey = (state2, frame2) => [
    state2.wave,
    state2.inspecting,
    state2.machines.map((m) => m.aim).join(),
    state2.placing,
    state2.showRanges,
    state2.condition,
    state2.caps.length,
    frame2.nextRange,
    frame2.hover?.col,
    frame2.hover?.row,
    state2.selected?.col,
    state2.selected?.row,
    state2.brass >= 0 && armed(state2)
  ].join("|");
  var lastRest = "";
  function render(ctx2, state2, reduced2, frame2) {
    const dt = reduced2 ? Infinity : Math.max(0, Math.min(0.1, state2.elapsed - clock));
    clock = state2.elapsed;
    const run = `${state2.yard}|${state2.run}`;
    if (run !== lastRun) poses.clear();
    lastRun = run;
    const { width: w, height: h } = ctx2.canvas;
    const fresh = readyStill(state2, frame2, w, h);
    const moving = state2.phase === "wave" || state2.pops.length > 0 || state2.marks.length > 0 || [...poses.values()].some((p) => !atRest(p));
    const rest = moving ? "" : restKey(state2, frame2);
    if (!fresh && !moving && rest === lastRest) return;
    lastRest = rest;
    const picture2 = still;
    ctx2.setTransform(1, 0, 0, 1, 0, 0);
    ctx2.imageSmoothingEnabled = false;
    if (fresh) ctx2.drawImage(picture2, 0, 0);
    else patches.drain((x, y, pw, ph) => ctx2.drawImage(picture2, x, y, pw, ph, x, y, pw, ph));
    ctx2.imageSmoothingEnabled = true;
    const scale = w / frame2.lw;
    ctx2.setTransform(scale, 0, 0, h / frame2.lh, BLEED * scale, BLEED * scale);
    paintMoving(ctx2, state2, reduced2, frame2, dt, scale);
  }

  // src/page.ts
  function preview(state2) {
    const n = nextWave(state2);
    const seed2 = dealSeed(state2);
    const groups = waveCounts(seed2, n).map((g) => ({ ...g, golden: false })).sort((a, b) => WAGONS[a.key].speed - WAGONS[b.key].speed);
    if (n % GOLDEN_EVERY === 0) groups.push({ key: "skate", count: 1, golden: true });
    const side = sideFor(seed2, n);
    return { n, name: `${themeFor(seed2, n).name}${side ? ` + ${side.name.toLowerCase()}` : ""}`, groups };
  }
  var TOLD = [
    ["damage", (s) => s.dmg ? String(s.dmg) : null],
    ["wagons a throw", (s) => s.targets ? String(s.targets) : null],
    ["share of strength", (s) => s.bite ? `${Math.round(s.bite * 100)}%` : null],
    ["speed left", (s) => s.slow ? `${Math.round(s.slow * 100)}%` : null],
    ["holds", (s) => s.hold ? `${s.hold} s` : null],
    ["caps waiting", (s) => s.lay ? String(s.lay) : null],
    ["plate cracked", (s) => s.crack ? String(s.crack) : null],
    ["a minute", (s) => s.rate ? String(Math.round(s.rate * 60)) : null],
    ["reach", (s) => s.range.toFixed(1)]
  ];
  function gains(from, to) {
    const said = TOLD.flatMap(([name2, read]) => {
      const [a, b] = [read(from), read(to)];
      return b !== null && a !== null && a !== b ? [`${name2} ${a} \u2192 ${b}`] : [];
    });
    const line = said.slice(0, 3).join(", ");
    return line && line[0].toUpperCase() + line.slice(1);
  }
  function nextStats(m, spec) {
    if (canEvolve(m)) return spec ? EVOLUTIONS[spec].marks[0] : null;
    if (m.spec) return m.level === EVOLVE_AT ? EVOLUTIONS[m.spec].marks[1] : null;
    return MACHINES[m.key].marks[m.level] ?? null;
  }
  function outlook(m, spec) {
    if (canEvolve(m)) return spec ? EVOLUTIONS[spec].brief : "Choose what it becomes. It stays that for good.";
    const next2 = nextStats(m, spec);
    return next2 ? gains(statsOf(m), next2) : "As good as it gets.";
  }
  var record = (m) => m.work > 0 ? `${Math.round(m.work).toLocaleString("en-GB")} damage, ${m.wrecks} wrecked` : "Nothing done yet";

  // src/sound/kit.ts
  var RECIPES = {
    // ---- the machines letting go
    shoe: {
      parts: [{ wave: "triangle", hz: 320, to: 210, gain: 0.16, fall: 0.1 }],
      grain: { gain: 0.13, fall: 0.09, band: [1800, 900] },
      span: 0.12,
      weight: "plain"
    },
    crane: {
      parts: [{ wave: "sawtooth", hz: 96, to: 140, gain: 0.1, fall: 0.18 }],
      grain: { gain: 0.09, fall: 0.16, band: [420, 260] },
      span: 0.2,
      weight: "plain"
    },
    caps: {
      parts: [{ wave: "triangle", hz: 240, to: 170, gain: 0.16, fall: 0.08 }],
      span: 0.09,
      weight: "plain"
    },
    // ---- what a machine's work sounds like when it lands
    spark: {
      parts: [
        { wave: "triangle", hz: 760, to: 620, gain: 0.13, fall: 0.16 },
        { wave: "sine", hz: 1520, gain: 0.05, fall: 0.1 }
      ],
      grain: { gain: 0.1, fall: 0.06, band: [3200, 1600] },
      span: 0.18,
      weight: "plain"
    },
    thud: {
      parts: [{ wave: "sine", hz: 86, to: 52, gain: 0.3, fall: 0.26 }],
      grain: { gain: 0.14, fall: 0.14, band: [300, 120] },
      span: 0.3,
      weight: "plain"
    },
    bang: {
      parts: [{ wave: "sine", hz: 150, to: 62, gain: 0.26, fall: 0.28 }],
      grain: { gain: 0.26, fall: 0.22, band: [1400, 180] },
      span: 0.3,
      weight: "plain"
    },
    derail: {
      parts: [
        { wave: "sawtooth", hz: 220, to: 150, gain: 0.1, fall: 0.3 },
        { wave: "triangle", hz: 96, gain: 0.14, fall: 0.22, at: 0.06 }
      ],
      grain: { gain: 0.12, fall: 0.34, band: [2400, 700] },
      span: 0.4,
      weight: "plain"
    },
    set: {
      parts: [
        { wave: "sine", hz: 78, to: 56, gain: 0.22, fall: 0.16 },
        { wave: "sine", hz: 64, to: 48, gain: 0.18, fall: 0.18, at: 0.1 }
      ],
      span: 0.3,
      weight: "plain"
    },
    // ---- wagons: buffered, braked, wrecked, and into the sheds
    clank: {
      parts: [
        { wave: "triangle", hz: 430, to: 330, gain: 0.12, fall: 0.09 },
        { wave: "sine", hz: 860, gain: 0.04, fall: 0.06 }
      ],
      grain: { gain: 0.08, fall: 0.05, band: [2600, 1200] },
      span: 0.11,
      weight: "minor"
    },
    brake: {
      parts: [
        { wave: "triangle", hz: 1180, to: 1320, gain: 0.055, fall: 0.3 },
        { wave: "sine", hz: 1770, to: 1980, gain: 0.035, fall: 0.26 }
      ],
      grain: { gain: 0.05, fall: 0.28, band: [2600, 1500] },
      span: 0.32,
      weight: "plain"
    },
    wreck: {
      parts: [
        { wave: "sawtooth", hz: 160, to: 110, gain: 0.12, fall: 0.16 },
        { wave: "sine", hz: 74, to: 50, gain: 0.2, fall: 0.2 },
        { wave: "triangle", hz: 520, to: 700, gain: 0.06, fall: 0.22, at: 0.12 }
      ],
      grain: { gain: 0.16, fall: 0.14, band: [2e3, 600] },
      span: 0.38,
      weight: "plain"
    },
    shed: {
      parts: [
        { wave: "sine", hz: 150, to: 118, gain: 0.22, fall: 0.7 },
        { wave: "sine", hz: 226, gain: 0.1, fall: 0.6 },
        { wave: "sine", hz: 338, gain: 0.05, fall: 0.44 }
      ],
      grain: { gain: 0.14, fall: 0.18, band: [600, 150] },
      span: 0.8,
      weight: "key"
    },
    // ---- building, and changing a machine
    build: {
      parts: [{ wave: "triangle", hz: 200, to: 150, gain: 0.14, fall: 0.12 }],
      span: 0.14,
      weight: "minor"
    },
    upgrade: {
      parts: [
        { wave: "sine", hz: 660, gain: 0.07, fall: 0.34 },
        { wave: "sine", hz: 990, gain: 0.05, fall: 0.26 }
      ],
      span: 0.36,
      weight: "minor"
    },
    evolve: {
      parts: [
        { wave: "triangle", hz: 196, to: 150, gain: 0.12, fall: 0.1 },
        { wave: "sine", hz: 392, gain: 0.1, fall: 0.34, at: 0.04 },
        { wave: "sine", hz: 588, gain: 0.09, fall: 0.32, at: 0.13 }
      ],
      span: 0.48,
      weight: "plain"
    },
    // ---- waves, and the run
    wave: {
      parts: [
        { wave: "triangle", hz: 262, gain: 0.11, fall: 0.26 },
        { wave: "triangle", hz: 392, gain: 0.09, fall: 0.3, at: 0.12 }
      ],
      span: 0.46,
      weight: "plain"
    },
    early: {
      parts: [
        { wave: "sine", hz: 523, gain: 0.1, fall: 0.24 },
        { wave: "sine", hz: 784, gain: 0.09, fall: 0.28, at: 0.08 },
        { wave: "sine", hz: 1046, gain: 0.05, fall: 0.22, at: 0.16 }
      ],
      span: 0.44,
      weight: "key"
    },
    win: {
      parts: [
        { wave: "sine", hz: 523, gain: 0.09, fall: 0.3 },
        { wave: "sine", hz: 659, gain: 0.08, fall: 0.3, at: 0.1 },
        { wave: "sine", hz: 784, gain: 0.08, fall: 0.36, at: 0.2 }
      ],
      span: 0.6,
      weight: "key"
    },
    record: {
      parts: [
        { wave: "sine", hz: 523, gain: 0.09, fall: 0.3 },
        { wave: "sine", hz: 659, gain: 0.08, fall: 0.32, at: 0.1 },
        { wave: "sine", hz: 784, gain: 0.08, fall: 0.36, at: 0.2 },
        { wave: "sine", hz: 1046, gain: 0.06, fall: 0.44, at: 0.3 }
      ],
      span: 0.78,
      weight: "key"
    },
    loss: {
      parts: [
        { wave: "triangle", hz: 124, to: 96, gain: 0.1, fall: 0.9 },
        { wave: "sine", hz: 330, to: 300, gain: 0.12, fall: 0.9, at: 0.06 },
        { wave: "sine", hz: 247, to: 216, gain: 0.11, fall: 1.1, at: 0.24 }
      ],
      span: 1.3,
      weight: "key"
    }
  };
  var SPEC_PITCH = {
    twin: 1.07,
    derail: 0.8,
    ball: 0.7,
    grab: 0.92,
    sand: 0.95,
    clasp: 1.14,
    charge: 0.88,
    row: 1.18
  };
  var WAGON_PITCH = {
    skate: 1.18,
    box: 1,
    plate: 0.82,
    well: 1.06,
    oil: 0.95,
    shop: 0.88,
    loco: 0.62
  };

  // src/sound/cues.ts
  var LANDING = {
    spark: "spark",
    thud: "thud",
    bang: "bang",
    derail: "derail",
    wreck: "wreck",
    leak: "shed",
    // A 'build' mark is only the puff of dust: the machine's own cue says what
    // went in, and whether it was a build, a mark better or a change of kind.
    build: null,
    set: "set"
  };
  var TOUCHED = 0.85;
  var BRAKED = 0.9;
  var STILL = 4e-3;
  var Watch = class {
    constructor() {
      this.shots = /* @__PURE__ */ new Set();
      this.marks = /* @__PURE__ */ new Set();
      this.machines = /* @__PURE__ */ new Map();
      this.wagons = /* @__PURE__ */ new Map();
      this.braking = /* @__PURE__ */ new Set();
      this.touching = /* @__PURE__ */ new Set();
      this.trains = 0;
      this.cleared = 0;
      this.record = false;
      this.phase = "";
      this.heard = false;
    }
    hear(state2, dt) {
      const cues = [];
      this.landings(state2, cues);
      this.firing(state2, cues);
      this.building(state2, cues);
      this.rolling(state2, dt, cues);
      this.waves(state2, cues);
      const first = !this.heard;
      this.heard = true;
      return first ? [] : cues;
    }
    /** Marks are what a shot, a crane's load or a wagon did on arriving. */
    landings(state2, cues) {
      const seen = /* @__PURE__ */ new Set();
      for (const m of state2.marks) {
        seen.add(m);
        if (this.marks.has(m)) continue;
        const key = LANDING[m.kind];
        if (key) cues.push({ key, pitch: m.wagon ? WAGON_PITCH[m.wagon] : 1 });
      }
      this.marks = seen;
    }
    /** A fresh shot is a machine letting go of whatever it throws. */
    firing(state2, cues) {
      const seen = /* @__PURE__ */ new Set();
      for (const s of state2.shots) {
        seen.add(s);
        if (!this.shots.has(s)) cues.push({ key: s.kind, pitch: s.spec ? SPEC_PITCH[s.spec] : 1 });
      }
      this.shots = seen;
    }
    /** A machine going in, a mark better, or a machine made into its own kind. */
    building(state2, cues) {
      for (const m of state2.machines) {
        const before = this.machines.get(m.id);
        if (!before) cues.push({ key: "build", pitch: 1 });
        else if (m.spec !== before.spec) cues.push({ key: "evolve", pitch: 1 });
        else if (m.level > before.level) cues.push({ key: "upgrade", pitch: 1 });
      }
      this.machines = new Map(state2.machines.map((m) => [m.id, { spec: m.spec, level: m.level }]));
    }
    /** The wagons: braked, and buffers meeting, at the moment it happens. */
    rolling(state2, dt, cues) {
      const moved = /* @__PURE__ */ new Map();
      const braking = /* @__PURE__ */ new Set();
      const touching = /* @__PURE__ */ new Set();
      for (const w of state2.wagons) {
        moved.set(w.id, w.dist);
        const before = this.wagons.get(w.id);
        const rolling = w.hp > 0 && !w.lift && state2.elapsed >= w.heldUntil;
        if (rolling && w.slow < BRAKED) {
          braking.add(w.id);
          if (!this.braking.has(w.id)) cues.push({ key: "brake", pitch: WAGON_PITCH[w.key] });
        }
        const want = WAGONS[w.key].speed * w.slow * dt;
        const held2 = before !== void 0 && rolling && want > STILL && w.dist - before < want * TOUCHED;
        if (!held2) continue;
        touching.add(w.id);
        if (!this.touching.has(w.id)) cues.push({ key: "clank", pitch: WAGON_PITCH[w.key] });
      }
      this.wagons = moved;
      this.braking = braking;
      this.touching = touching;
    }
    /** Waves going out, waves cleared, records, and the sheds filling up. */
    waves(state2, cues) {
      if (state2.trains.length > this.trains) {
        cues.push({ key: this.trains === 0 ? "wave" : "early", pitch: 1 });
      }
      this.trains = state2.trains.length;
      const record2 = state2.tally.record;
      if (state2.tally.cleared > this.cleared) {
        cues.push({ key: record2 && !this.record ? "record" : "win", pitch: 1 });
      }
      this.cleared = state2.tally.cleared;
      this.record = record2;
      if (state2.phase === "over" && this.phase !== "over") cues.push({ key: "loss", pitch: 1 });
      this.phase = state2.phase;
    }
  };

  // src/sound/engine.ts
  var MASTER = 0.5;
  var GONE = 0.03;
  var Engine = class {
    constructor(ctx2) {
      this.noise = null;
      this.ctx = ctx2;
      const squash = ctx2.createDynamicsCompressor();
      squash.threshold.value = -18;
      squash.knee.value = 12;
      squash.ratio.value = 10;
      squash.attack.value = 4e-3;
      squash.release.value = 0.25;
      this.out = ctx2.createGain();
      this.out.gain.value = MASTER;
      this.out.connect(squash);
      squash.connect(ctx2.destination);
    }
    now() {
      return this.ctx.currentTime;
    }
    /** What the browser says the audio is doing: 'running' once it may be heard. */
    state() {
      return this.ctx.state;
    }
    /** Start the clock. Only ever reached from a tap or a key. */
    open() {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      this.out.gain.value = MASTER;
    }
    /** Nothing is heard while the tab is away or sound is off. */
    hush() {
      const at2 = this.ctx.currentTime;
      this.out.gain.cancelScheduledValues(at2);
      this.out.gain.setValueAtTime(0, at2);
    }
    play(key, play, pitch = 1) {
      const recipe = RECIPES[key];
      if (!recipe) return;
      const at2 = this.ctx.currentTime + 2e-3;
      for (const part of recipe.parts) this.part(at2, part, play, pitch);
      if (recipe.grain) this.grain(at2, recipe.grain, play, pitch);
    }
    /** One oscillator with a short fall: the tone of a sound. */
    part(at2, part, play, pitch) {
      const mul = pitch * play.pitch;
      const start = at2 + (part.at ?? 0);
      const fall = part.fall / Math.max(0.7, mul);
      const osc = this.ctx.createOscillator();
      osc.type = part.wave;
      osc.frequency.setValueAtTime(Math.max(30, part.hz * mul), start);
      if (part.to) osc.frequency.exponentialRampToValueAtTime(Math.max(30, part.to * mul), start + fall);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(1e-4, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(2e-4, part.gain * play.gain), start + 6e-3);
      gain.gain.exponentialRampToValueAtTime(1e-4, start + fall);
      osc.connect(gain);
      gain.connect(this.out);
      osc.start(start);
      osc.stop(start + fall + GONE);
      osc.addEventListener("ended", () => {
        osc.disconnect();
        gain.disconnect();
      });
    }
    /** A grain of filtered noise: the iron-on-iron in a sound. Starting somewhere
     *  else in the same noise each time is what keeps repeats from being exact. */
    grain(at2, grain, play, pitch) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noise ?? (this.noise = this.buffer());
      src.loop = true;
      const start = at2 + (grain.at ?? 0);
      const fall = grain.fall / Math.max(0.7, pitch);
      const band = this.ctx.createBiquadFilter();
      band.type = "bandpass";
      band.Q.value = 0.8;
      band.frequency.setValueAtTime(Math.max(60, grain.band[0] * pitch), start);
      band.frequency.exponentialRampToValueAtTime(Math.max(60, grain.band[1] * pitch), start + fall);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(1e-4, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(2e-4, grain.gain * play.gain), start + 8e-3);
      gain.gain.exponentialRampToValueAtTime(1e-4, start + fall);
      src.connect(band);
      band.connect(gain);
      gain.connect(this.out);
      src.start(start, Math.random() * 0.6);
      src.stop(start + fall + GONE);
      src.addEventListener("ended", () => {
        src.disconnect();
        band.disconnect();
        gain.disconnect();
      });
    }
    buffer() {
      const len = Math.floor(this.ctx.sampleRate * 0.75);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const wave = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) wave[i] = Math.random() * 2 - 1;
      return buf;
    }
  };

  // src/sound/mixer.ts
  var VOICES = 6;
  var GAP = 0.045;
  var BUSY = 3;
  var CROWDED = VOICES + 2;
  var Mixer = class {
    constructor(rnd = Math.random) {
      this.live = [];
      this.rnd = rnd;
    }
    /** Silence: forget every voice, for a hidden tab or sound turned off. */
    clear() {
      this.live = [];
    }
    /** How many sounds are ringing: for the tests, and for a look at the yard. */
    liveCount(now) {
      return this.live.filter((v) => v.until > now).length;
    }
    /** May this sound play now? Null when it should be skipped instead. */
    ask(now, key, span, weight = "plain") {
      this.live = this.live.filter((v) => v.until > now);
      if (weight === "minor" && this.live.length >= BUSY) return null;
      if (weight === "key") {
        if (this.live.length >= CROWDED && !this.yield()) return null;
      } else {
        if (this.live.length >= VOICES) return null;
        const gap = weight === "minor" ? GAP * 3 : GAP;
        if (this.live.some((v) => v.key === key && now - v.at < gap)) return null;
      }
      const pitch = 0.94 + this.rnd() * 0.12;
      const gain = 0.62 + this.rnd() * 0.38;
      const held2 = span * (0.86 + this.rnd() * 0.28);
      this.live.push({ key, at: now, until: now + held2, weight });
      return { gain, pitch, span: held2 };
    }
    /** An important sound makes room by dropping the least of what is ringing. */
    yield() {
      const at2 = this.live.findIndex((v) => v.weight === "minor");
      const spot2 = at2 >= 0 ? at2 : this.live.findIndex((v) => v.weight === "plain");
      if (spot2 < 0) return false;
      this.live.splice(spot2, 1);
      return true;
    }
  };

  // src/sound/preference.ts
  var SOUND_KEY = "switchyard.sound";
  var soundPref = (stored) => stored === "1";
  var soundValue = (wants) => wants ? "1" : "0";

  // src/main.ts
  var el = (sel) => document.querySelector(sel);
  var canvas = el("#stage");
  var yard = el(".yard");
  var ctx = canvas.getContext("2d", { alpha: false });
  var hud = { best: el("#hud-best"), wave: el("#hud-wave"), brass: el("#hud-brass"), sheds: el("#hud-sheds") };
  var hint = el("#hint");
  var palette = el("#palette");
  var panel = el("#inspect");
  var panelPic = el("#inspect-pic");
  var panelName = el("#inspect-name");
  var panelMark = el("#inspect-mark");
  var panelRecord = el("#inspect-record");
  var panelText = el("#inspect-text");
  var aimRow = el("#aims");
  var upgradeBtn = el("#upgrade");
  var scrapBtn = el("#scrap");
  var next = el("#next");
  var nextName = el("#next-name");
  var nextList = el("#next-list");
  var pauseBtn = el("#pause");
  var pausedNote = el("#paused");
  var sheetNotes = document.querySelectorAll(".panel__wait");
  var speedBtn = el("#speed");
  var soundBtn = el("#sound");
  var sendBtn = el("#send");
  var sendText = el("#send-text");
  var sendSub = el("#send-sub");
  var sendFill = el("#send-fill");
  var ledger = el("#ledger");
  var over = el("#over");
  var yards = el("#yards");
  var tour = el("#tour");
  var tourText = el("#tour-text");
  var tourNext = el("#tour-next");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function readStore(key, fallback) {
    try {
      return localStorage.getItem(key) ?? fallback;
    } catch {
      return fallback;
    }
  }
  function writeStore(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
    }
  }
  var seed = new URLSearchParams(location.search).get("seed") ?? "switchyard";
  var bestKey = (yard2) => `switchyard.best2.${yard2}`;
  var saved = (key) => {
    const n = Number(readStore(key, "0"));
    return Number.isInteger(n) && n > 0 && n < 1e3 ? n : 0;
  };
  var bestOf = (yard2) => saved(bestKey(yard2));
  var lastYard = YARD_ORDER.find((key) => key === readStore("switchyard.yard", "")) ?? "hairpin";
  var oldBest = saved("switchyard.best");
  var best = bestOf(lastYard);
  function savedHabits() {
    try {
      const saved2 = JSON.parse(readStore("switchyard.aims", "{}"));
      return saved2 && typeof saved2 === "object" ? saved2 : {};
    } catch {
      return {};
    }
  }
  var state = newGame(seed, 0, { yard: lastYard, best, habits: savedHabits() });
  var fast = readStore("switchyard.fast", "") === "1";
  var wantsSound = soundPref(readStore(SOUND_KEY, ""));
  var engine = null;
  var watch = null;
  var mixer = new Mixer();
  var held = false;
  var roomy = true;
  var hover = null;
  var holdTimer = 0;
  var pick2 = null;
  var eyed = null;
  var logical = (wide) => ({ w: (wide ? 660 : 420) + 2 * BLEED, h: (wide ? 420 : 660) + 2 * BLEED });
  function view() {
    const rect = canvas.getBoundingClientRect();
    const wide = isWide();
    const { w, h } = logical(wide);
    const scale = Math.min(rect.width / w, rect.height / h);
    return { ox: (rect.width - w * scale) / 2, oy: (rect.height - h * scale) / 2, scale, wide };
  }
  function say(node, text) {
    if (node.textContent !== text) node.textContent = text;
  }
  function flag(node, name2, on) {
    if (node.classList.contains(name2) !== on) node.classList.toggle(name2, on);
  }
  function paintHud() {
    say(hud.best, String(state.best));
    say(hud.wave, String(state.wave));
    say(hud.brass, String(state.brass));
    say(hud.sheds, String(state.condition));
    flag(hud.sheds, "is-low", state.condition <= 35);
    flag(hud.sheds, "is-hit", state.marks.some((m) => m.kind === "leak" && m.age < 0.4));
    say(hint, state.hint);
  }
  function able(node, on) {
    if (node.getAttribute("aria-disabled") !== String(!on)) node.setAttribute("aria-disabled", String(!on));
  }
  function paintPalette() {
    for (const [key, { button, tag }] of cards) {
      const cost = costOf(state, key);
      const short = state.brass < cost;
      say(tag, String(cost));
      flag(button, "card--arms", state.placing === key);
      if (button.getAttribute("aria-pressed") !== String(state.placing === key)) button.setAttribute("aria-pressed", String(state.placing === key));
      flag(button, "card--short", short);
      able(button, !short);
      const label = `${MACHINES[key].name}, ${cost} brass. ${MACHINES[key].role}`;
      if (button.getAttribute("aria-label") !== label) button.setAttribute("aria-label", label);
    }
  }
  function show(node, key, make2) {
    if (node.dataset.shows === key) return;
    node.dataset.shows = key;
    node.replaceChildren(make2());
  }
  function paintPanel() {
    const m = state.inspecting === null ? void 0 : machineById(state, state.inspecting);
    if (pick2 && pick2.id !== m?.id) pick2 = null;
    if (panel.hidden !== !m) {
      panel.hidden = !m;
      palette.classList.toggle("is-away", Boolean(m));
      eyed = null;
    }
    if (!m) return;
    const choosing = canEvolve(m);
    flag(panel, "inspect--high", m.cell.row >= LOW_ROW);
    flag(panel, "inspect--choosing", choosing);
    show(panelPic, `${m.spec ?? m.key}${m.level}`, () => machinePicture(m.key, 72, m.spec, m.level));
    say(panelName, wordsOf(m).name);
    say(panelMark, `Mark ${m.level}`);
    say(panelRecord, record(m));
    say(panelText, outlook(m, pick2?.spec ?? null));
    aimRow.hidden = wordsOf(m).aims.length === 0;
    for (const [aim, button] of aimButtons) {
      button.hidden = !wordsOf(m).aims.includes(aim);
      if (button.getAttribute("aria-pressed") !== String(m.aim === aim)) button.setAttribute("aria-pressed", String(m.aim === aim));
    }
    upgradeBtn.hidden = choosing;
    const cost = upgradeCostFor(m);
    say(upgradeBtn, cost === null ? "Top mark" : `Mark ${m.level + 1} \xB7 ${cost}`);
    const off = cost === null || state.brass < cost;
    if (upgradeBtn.disabled !== off) upgradeBtn.disabled = off;
    MACHINES[m.key].specs.forEach((spec, i) => {
      const c = choices[i];
      c.button.hidden = !choosing;
      if (!choosing) return;
      const { name: name2, brief, costs } = EVOLUTIONS[spec];
      const picked = pick2?.spec === spec;
      c.button.dataset.spec = spec;
      show(c.pic, spec, () => machinePicture(m.key, 56, spec, 3));
      say(c.name, name2);
      say(c.brief, brief);
      say(c.cost, picked ? state.brass < costs[0] ? `Need ${costs[0] - state.brass} more` : `Buy \xB7 ${costs[0]}` : String(costs[0]));
      flag(c.button, "choice--picked", picked);
      flag(c.button, "choice--short", state.brass < costs[0]);
      if (c.button.getAttribute("aria-pressed") !== String(picked)) c.button.setAttribute("aria-pressed", String(picked));
    });
    say(scrapBtn, `Scrap +${scrapValue(m)}`);
  }
  function paintSend() {
    const ready = canSend(state) && !state.paused;
    const left = wagonsLeft(state);
    const bonus = earlyBonus(state);
    if (sendBtn.disabled !== !ready) sendBtn.disabled = !ready;
    say(sendText, state.paused ? "Paused" : ready ? `Send wave ${nextWave(state)}` : `Wave ${state.wave}`);
    const early = bonus > 0 ? `+${bonus} brass now${roomy ? `, ${left} left` : ""}` : `${left} left`;
    say(sendSub, state.paused ? "Resume to send" : state.phase === "rest" ? "When ready" : ready ? early : `${left} left`);
    flag(sendBtn, "send--early", state.phase === "wave" && ready);
    const share = state.phase === "rest" || state.sinceOut === null ? 0 : Math.max(0, 1 - state.sinceOut / EARLY_SECONDS);
    const fill = `scaleX(${share.toFixed(3)})`;
    if (sendFill.style.transform !== fill) sendFill.style.transform = fill;
  }
  function paintPause() {
    const label = state.paused ? "Resume" : "Pause";
    if (pauseBtn.getAttribute("aria-label") !== label) {
      pauseBtn.setAttribute("aria-label", label);
      pauseBtn.title = `${label} (P)`;
      pauseBtn.dataset.paused = String(state.paused);
    }
    const off = state.phase === "over";
    if (pauseBtn.disabled !== off) pauseBtn.disabled = off;
    say(pausedNote, state.paused ? "Paused" : "");
    const wait = off || !state.paused ? "" : heldBySheet ? "The yard waits while this is open." : "Paused. The yard stays still when you close this.";
    for (const note of sheetNotes) say(note, wait);
  }
  var heldBySheet = false;
  function openSheet(sheet2) {
    if (!state.paused && state.phase !== "over") {
      setPaused(true);
      heldBySheet = true;
    }
    sheet2.hidden = false;
    paint();
  }
  function closeSheet(sheet2) {
    sheet2.hidden = true;
    if (heldBySheet) setPaused(false);
  }
  function togglePause() {
    if (ledger.hidden && yards.hidden) return setPaused(!state.paused);
    if (state.phase === "over") return;
    heldBySheet = !heldBySheet;
    paint();
  }
  function setPaused(on) {
    if (state.phase === "over" || state.paused === on) return;
    state.paused = on;
    heldBySheet = false;
    if (on) {
      mixer.clear();
      watch = null;
      engine?.hush();
    } else if (wantsSound && engine) {
      watch = new Watch();
      engine.open();
    }
    paint();
  }
  function paintNext() {
    const key = `${state.yard}|${state.run}|${nextWave(state)}`;
    if (next.dataset.shows === key) return;
    next.dataset.shows = key;
    const { n, name: name2, groups } = preview(state);
    say(nextName, `${n}: ${name2}`);
    flag(next, "next--many", groups.length > 5);
    nextList.replaceChildren(...groups.map((g) => {
      const item = document.createElement("li");
      const name3 = g.golden ? "Brass skate, worth extra" : WAGONS[g.key].name;
      item.append(wagonPicture(g.key, 32, g.golden), String(g.count));
      item.title = name3;
      item.setAttribute("aria-label", `${g.count} ${name3}`);
      return item;
    }));
  }
  function paintOver() {
    const done = state.phase === "over";
    if (over.hidden !== done) return;
    over.hidden = !done;
    if (!done) return;
    const { cleared, through, wrecked, early, top, record: isRecord } = state.tally;
    say(el("#over-waves"), cleared === 1 ? "1 wave cleared" : `${cleared} waves cleared`);
    say(el("#over-best"), isRecord ? `Your best in ${YARDS[state.yard].name}.` : `Best in ${YARDS[state.yard].name}: ${state.best}.`);
    const list = Object.keys(WAGONS).filter((k) => through[k]).map((k) => {
      const item = document.createElement("li");
      item.append(wagonPicture(k, 40), String(through[k]));
      item.title = WAGONS[k].name;
      item.setAttribute("aria-label", `${through[k]} ${WAGONS[k].name}`);
      return item;
    });
    el("#over-through").replaceChildren(...list);
    el("#over-worker").hidden = !top;
    if (top) {
      el("#over-pic").replaceChildren(machinePicture(top.key, 72, top.spec, top.level));
      say(el("#over-name"), `${wordsOf(top).name}, mark ${top.level}`);
      say(el("#over-work"), record(top));
    }
    say(el("#over-rest"), `${wrecked} wagons wrecked in all.${early > 0 ? ` ${early} brass earned by sending early.` : ""}`);
    el("#again").focus();
  }
  function nextRange() {
    const m = state.inspecting === null ? void 0 : machineById(state, state.inspecting);
    if (!m) return null;
    const spec = eyed && eyed !== "up" ? eyed : pick2?.spec ?? null;
    return canEvolve(m) ? nextStats(m, spec)?.range ?? null : eyed === "up" ? nextStats(m, null)?.range ?? null : null;
  }
  function paint() {
    paintHud();
    paintPalette();
    paintPanel();
    paintSend();
    paintPause();
    paintNext();
    paintOver();
    if (state.best > best) {
      best = state.best;
      writeStore(bestKey(state.yard), String(best));
    }
  }
  function picture(css, units, paint2) {
    const pic = document.createElement("canvas");
    const px = Math.round(css * Math.max(2, Math.min(3, window.devicePixelRatio || 1)));
    pic.width = pic.height = px;
    pic.className = "pic";
    pic.setAttribute("aria-hidden", "true");
    const c = pic.getContext("2d");
    c.scale(px / units, px / units);
    paint2(c);
    return pic;
  }
  var machinePicture = (key, css, spec = null, level = 1) => picture(css, 62, (c) => drawMachine(c, { key, spec, level }, { x: 24, y: 33 }));
  var wagonPicture = (key, css, golden = false) => picture(css, key === "loco" ? 80 : 60, (c) => drawWagon(c, key, key === "loco" ? { x: 38, y: 38 } : { x: 28, y: 28 }, 0, golden));
  var EDGE2 = { shoe: "#F2B632", crane: "#4C8FC9", brake: "#DE7A35", caps: "#D2452F" };
  var LOW_ROW = 9;
  var cards = /* @__PURE__ */ new Map();
  var aimButtons = /* @__PURE__ */ new Map();
  function buildPalette() {
    for (const key of MACHINE_ORDER) {
      const spec = MACHINES[key];
      const button = document.createElement("button");
      button.type = "button";
      button.className = "card";
      button.dataset.key = key;
      button.style.setProperty("--edge", EDGE2[key]);
      button.innerHTML = `<span class="card__label">${spec.name}</span><span class="card__tag"></span><span class="card__brief">${spec.brief}</span>`;
      button.prepend(machinePicture(key, 80));
      button.addEventListener("click", () => {
        choose(state, key, window.matchMedia("(pointer: coarse)").matches);
        paint();
      });
      cards.set(key, { button, tag: button.querySelector(".card__tag") });
      palette.append(button);
    }
  }
  function buildAims() {
    for (const aim of Object.keys(AIMS)) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "aim";
      button.append(picture(14, 12, (c) => drawAim(c, aim, 6, 6)), AIMS[aim].label);
      button.setAttribute("aria-label", `Go for ${AIMS[aim].says}`);
      button.addEventListener("click", () => {
        if (state.inspecting !== null && setAim(state, state.inspecting, aim)) writeStore("switchyard.aims", JSON.stringify(state.habits));
        paint();
      });
      aimButtons.set(aim, button);
      aimRow.append(button);
    }
  }
  var choices = [0, 1].map(() => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice";
    button.hidden = true;
    const part = (cls) => {
      const span = document.createElement("span");
      span.className = `choice__${cls}`;
      button.append(span);
      return span;
    };
    const parts = { button, pic: part("pic"), name: part("name"), cost: part("cost"), brief: part("brief") };
    button.addEventListener("click", () => {
      const spec = button.dataset.spec;
      const id = state.inspecting;
      if (id === null) return;
      if (pick2?.spec === spec) evolve(state, id, spec);
      else pick2 = { id, spec };
      paint();
    });
    const eye = (on) => () => {
      eyed = on ? button.dataset.spec : null;
    };
    button.addEventListener("pointerenter", eye(true));
    button.addEventListener("pointerleave", eye(false));
    upgradeBtn.before(button);
    return parts;
  });
  function ledgerRows(rows) {
    const list = document.createElement("ul");
    list.className = "rows";
    for (const { pic, name: name2, tag, role, sub } of rows) {
      const row = document.createElement("li");
      row.className = sub ? "row row--sub" : "row";
      row.innerHTML = `<span class="row__name">${name2}</span><span class="row__tag">${tag}</span><span class="row__role">${role}</span>`;
      row.prepend(pic);
      list.append(row);
    }
    return list;
  }
  function buildLedger() {
    const heading = (text2) => {
      const h = document.createElement("h2");
      h.className = "panel__h";
      h.textContent = text2;
      return h;
    };
    const text = (words) => {
      const p = document.createElement("p");
      p.className = "panel__p";
      p.textContent = words;
      return p;
    };
    const machines = MACHINE_ORDER.flatMap((key) => [
      { pic: machinePicture(key, 56), name: MACHINES[key].name, tag: `${MACHINES[key].cost} brass`, role: MACHINES[key].role },
      ...MACHINES[key].specs.map((spec) => ({
        pic: machinePicture(key, 56, spec, 3),
        name: EVOLUTIONS[spec].name,
        tag: `${EVOLUTIONS[spec].costs[0]} brass`,
        role: EVOLUTIONS[spec].role,
        sub: true
      }))
    ]);
    const wagons = Object.keys(WAGONS).map((key) => {
      const spec = WAGONS[key];
      const plate = spec.armor > 0 ? ` \xB7 armour ${spec.armor}` : "";
      return { pic: wagonPicture(key, 56), name: spec.name, tag: `${spec.hp} hp${plate}`, role: spec.role };
    });
    const old = oldBest > 0 ? [heading("Before the rework"), text(`Your best was ${oldBest} waves. The rules are new, so Best counts from the start again.`)] : [];
    el("#ledger-body").append(
      heading("How the yard works"),
      text(`Every machine improves to mark 2. At mark 3 it becomes one of two things, for good. Mark ${MAX_LEVEL} is the last. Each machine of a kind makes the next one of that kind dearer.`),
      text("Wagons cannot pass each other, so quick ones bunch up behind slow ones. Two brakes on the same rail work no harder than one."),
      text("Once the last wagon of a wave is on the rails you may send the next. The sooner you do, the more brass it pays."),
      heading("Machines you build"),
      ledgerRows(machines),
      heading("What rolls down the rails"),
      ledgerRows(wagons),
      ...old
    );
  }
  var TOUR = [
    { text: "Runaway wagons roll down the rails to your sheds. Each one that gets there costs you some. At none the run is over.", target: "#hud-sheds" },
    { text: "Tap a square beside the rails, then a machine. Hold a finger on the yard to see what every machine reaches.", target: "#palette" },
    { text: "Brass pays for machines. You get it for wrecking wagons and clearing waves. Tap a machine to improve it. At mark 3 you choose what it becomes.", target: "#hud-brass" },
    { text: "A picked machine can also be told what to go for: the first wagon, the heaviest, the weakest. It matters more each wave.", target: ".yard" },
    { text: "Send a wave when you are ready. Send the next one before this one is done and it pays extra, if you can hold both.", target: "#send" },
    { text: "There are five yards, each with its own trick and its own best. Start wherever you like.", target: "#yards-btn" }
  ];
  function map(yard2) {
    const wide = isWide();
    const { w, h } = logical(wide);
    const pic = document.createElement("canvas");
    const k = 0.55;
    pic.width = Math.round(w * k);
    pic.height = Math.round(h * k);
    pic.className = "map";
    pic.setAttribute("aria-hidden", "true");
    const c = pic.getContext("2d");
    c.scale(k, k);
    paintYard(c, fieldOf(yard2), wide, w, h);
    return pic;
  }
  function openYards() {
    const busy = state.phase !== "over" && (state.wave > 1 || state.phase === "wave" || state.machines.length > 0);
    el("#yards-note").textContent = busy ? "Going to another yard ends the run you are in." : "Each yard keeps its own best.";
    el("#yards-list").replaceChildren(...YARD_ORDER.map((key) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "plan";
      const here = key === state.yard;
      button.innerHTML = `<span class="plan__name">${YARDS[key].name}</span><span class="plan__best">${here ? "You are here \xB7 " : ""}Best ${here ? state.best : bestOf(key)}</span><span class="plan__idea">${YARDS[key].idea}</span>`;
      if (here) button.setAttribute("aria-current", "true");
      button.prepend(map(key));
      button.addEventListener("click", () => goTo(key));
      return button;
    }));
    openSheet(yards);
    el("#yards-close").focus();
  }
  function closeYards() {
    if (yards.hidden) return;
    closeSheet(yards);
    el("#yards-btn").focus();
  }
  function goTo(key) {
    if (key !== state.yard) {
      best = bestOf(key);
      setPaused(false);
      openYard(state, key, best);
      writeStore("switchyard.yard", key);
      state.hint = YARDS[key].idea;
    } else if (state.phase === "over") nextRun(state);
    closeYards();
    paint();
  }
  var tourAt = -1;
  function tourStep(at2) {
    document.querySelectorAll(".touring").forEach((node) => node.classList.remove("touring"));
    if (at2 >= TOUR.length) return closeTour();
    tourAt = at2;
    tourText.textContent = TOUR[at2].text;
    tourNext.textContent = at2 === TOUR.length - 1 ? "Start" : "Next";
    if (TOUR[at2].target) document.querySelector(TOUR[at2].target)?.classList.add("touring");
  }
  function closeTour() {
    document.querySelectorAll(".touring").forEach((node) => node.classList.remove("touring"));
    tour.hidden = true;
    tourAt = -1;
    writeStore("switchyard.toured", "1");
  }
  function openTour() {
    tour.hidden = false;
    tourStep(0);
  }
  function openLedger() {
    openSheet(ledger);
    el("#ledger-close").focus();
  }
  function closeLedger() {
    if (ledger.hidden) return;
    closeSheet(ledger);
    el("#ledger-btn").focus();
  }
  function startSound() {
    if (!engine) engine = new Engine(new AudioContext({ latencyHint: "interactive" }));
    watch = new Watch();
    mixer.clear();
    engine.open();
  }
  function setSound(wanted) {
    wantsSound = wanted;
    writeStore(SOUND_KEY, soundValue(wanted));
    paintSound();
    if (wanted) startSound();
    else {
      mixer.clear();
      watch = null;
      engine?.hush();
    }
  }
  function paintSound() {
    soundBtn.setAttribute("aria-pressed", String(wantsSound));
  }
  function armSound() {
    const go = () => {
      if (wantsSound) startSound();
    };
    window.addEventListener("pointerdown", go, { once: true, capture: true });
    window.addEventListener("keydown", go, { once: true, capture: true });
  }
  function hear(step2) {
    if (!engine || !watch) return;
    for (const cue of watch.hear(state, step2)) {
      const recipe = RECIPES[cue.key];
      if (!recipe) continue;
      const play = mixer.ask(engine.now(), cue.key, recipe.span, recipe.weight);
      if (play) engine.play(cue.key, play, cue.pitch);
    }
  }
  function wire() {
    tourNext.addEventListener("click", () => tourStep(tourAt + 1));
    el("#tour-skip").addEventListener("click", closeTour);
    el("#ledger-btn").addEventListener("click", openLedger);
    el("#ledger-close").addEventListener("click", closeLedger);
    ledger.addEventListener("click", (event) => {
      if (event.target === ledger) closeLedger();
    });
    pauseBtn.addEventListener("click", togglePause);
    document.addEventListener("keydown", (event) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const space = event.key === " " && ledger.hidden && yards.hidden && (event.target === canvas || event.target === document.body);
      if (!space && event.key.toLowerCase() !== "p") return;
      event.preventDefault();
      togglePause();
    });
    document.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "mouse" || event.button !== 2) return;
      letGo(state);
      paint();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (ledger.hidden && yards.hidden) letGo(state);
      closeLedger();
      closeYards();
    });
    el("#yards-btn").addEventListener("click", openYards);
    el("#over-yards").addEventListener("click", openYards);
    el("#yards-close").addEventListener("click", closeYards);
    yards.addEventListener("click", (event) => {
      if (event.target === yards) closeYards();
    });
    el("#inspect-back").addEventListener("click", () => {
      letGo(state);
      paint();
    });
    el("#again").addEventListener("click", () => {
      nextRun(state);
      paint();
      sendBtn.focus();
    });
    speedBtn.addEventListener("click", () => {
      fast = !fast;
      writeStore("switchyard.fast", fast ? "1" : "");
      speedBtn.setAttribute("aria-checked", String(fast));
    });
    speedBtn.setAttribute("aria-checked", String(fast));
    soundBtn.addEventListener("click", () => setSound(!wantsSound));
    paintSound();
    if (wantsSound) armSound();
    sendBtn.addEventListener("click", () => {
      sendWave(state);
      paint();
    });
    upgradeBtn.addEventListener("click", () => {
      if (state.inspecting !== null) upgrade(state, state.inspecting);
      paint();
    });
    for (const [type, on] of [["pointerenter", true], ["pointerleave", false], ["focus", true], ["blur", false]]) {
      upgradeBtn.addEventListener(type, () => {
        eyed = on ? "up" : null;
      });
    }
    scrapBtn.addEventListener("click", () => {
      if (state.inspecting !== null) scrap(state, state.inspecting);
      paint();
    });
    canvas.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      held = false;
      holdTimer = window.setTimeout(() => {
        held = true;
        setRanges(state, true);
      }, 420);
    });
    canvas.addEventListener("pointerup", (event) => {
      window.clearTimeout(holdTimer);
      setRanges(state, false);
      if (held || event.button !== 0) return;
      const box = canvas.getBoundingClientRect();
      const at2 = view();
      tapCell(state, cellAt(at2, event.clientX - box.left, event.clientY - box.top), at2.wide, event.shiftKey);
      paint();
    });
    canvas.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse") return;
      const box = canvas.getBoundingClientRect();
      hover = cellAt(view(), event.clientX - box.left, event.clientY - box.top);
    });
    canvas.addEventListener("pointerleave", () => {
      hover = null;
      window.clearTimeout(holdTimer);
      setRanges(state, false);
    });
    canvas.addEventListener("keydown", (event) => {
      const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      const { wide } = board;
      if (way) {
        event.preventDefault();
        const picked = state.inspecting === null ? void 0 : machineById(state, state.inspecting);
        const to = nextCell(state, picked?.cell ?? state.selected ?? hover, ...way, wide);
        if (state.placing) hover = to;
        else if (to && to !== picked?.cell && to !== state.selected) tapCell(state, to, wide);
      } else if (event.key === "Enter" && state.placing && hover) tapCell(state, hover, wide, event.shiftKey);
      paint();
    });
    canvas.addEventListener("contextmenu", (event) => event.preventDefault());
    canvas.addEventListener("touchstart", (event) => event.preventDefault(), { passive: false });
  }
  function fit() {
    const wide = isWide();
    const { w, h } = logical(wide);
    const room2 = yard.getBoundingClientRect();
    const scale = Math.max(0.1, Math.min(room2.width / w, room2.height / h));
    const cw = Math.round(w * scale);
    const ch = Math.round(h * scale);
    const dpr = Math.min(2, window.devicePixelRatio || 1, Math.max(1, Math.sqrt(45e5 / (cw * ch))));
    const width = Math.round(cw * dpr);
    const height = Math.round(ch * dpr);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = `${cw}px`;
      canvas.style.height = `${ch}px`;
    }
    roomy = sendBtn.clientWidth > 180;
    return { wide, lw: w, lh: h };
  }
  function sway() {
    const hits = reduced ? [] : state.marks.filter((m) => m.kind === "leak" && m.age < 0.22).map((m) => 1 - m.age / 0.22);
    const by = 4 * Math.max(0, ...hits);
    const to = by === 0 ? "" : `translate(${(Math.sin(state.elapsed * 48) * by).toFixed(1)}px, ${(Math.cos(state.elapsed * 41) * by).toFixed(1)}px)`;
    if (canvas.style.transform !== to) canvas.style.transform = to;
  }
  function frame(now, last = { t: now }) {
    const dt = Math.min(0.05, (now - last.t) / 1e3);
    last.t = now;
    if (document.hidden) return void requestAnimationFrame((t) => frame(t, last));
    const speed = fast ? 2 : 1;
    for (let i = 0; i < speed; i += 1) step(state, dt);
    if (wantsSound && !state.paused) hear(dt * speed);
    render(ctx, state, reduced, { ...board, hover, nextRange: nextRange() });
    sway();
    paint();
    requestAnimationFrame((t) => frame(t, last));
  }
  var board = fit();
  new ResizeObserver(() => {
    board = fit();
  }).observe(yard);
  window.addEventListener("resize", () => {
    board = fit();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      mixer.clear();
      watch = null;
      engine?.hush();
      if (state.phase === "wave") {
        heldBySheet = false;
        setPaused(true);
      }
    } else if (state.paused) return;
    else if (wantsSound && !engine) startSound();
    else if (wantsSound) {
      watch = new Watch();
      engine?.open();
    }
  });
  buildPalette();
  buildAims();
  buildLedger();
  wire();
  paint();
  if (readStore("switchyard.toured", "") === "") openTour();
  requestAnimationFrame((t) => frame(t));
})();
