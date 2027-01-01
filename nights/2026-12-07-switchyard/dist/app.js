"use strict";
(() => {
  // src/config.ts
  var GRID = { cols: 7, rows: 11, tile: 60 };
  var START_BRASS = 180;
  var ENDLESS_HP = 0.9;
  var HEAVY_AFTER = 25;
  var HEAVY_STEP = 0.75;
  var HEAVY_SAY = `From wave ${HEAVY_AFTER + 1} the wagons get heavier every wave. Brakes, clasps, derails and powder work less and less on them.`;
  var heavyFor = (wave) => HEAVY_STEP ** Math.max(0, wave - HEAVY_AFTER);
  var SHED_CONDITION = 100;
  var MAX_LEVEL = 4;
  var EVOLVE_AT = 3;
  var SELL_REFUND = 0.6;
  var CROWD = { shoe: 0.2, crane: 0.35, brake: 0.2, caps: 0.2 };
  var WAVE_BONUS_BASE = 14;
  var WAVE_BONUS_PER = 1;
  var WAVE_BONUS_SINGLE = 5;
  var EARLY_BASE = 8;
  var EARLY_PER = 2.5;
  var EARLY_SECONDS = 30;
  var gapAfter = (n) => Math.min(8, 2 + n);
  var LEG_SECONDS = 15;
  var LEG_LULL = 0.7;
  var legGapAfter = (n) => Math.min(5, 2 + n);
  var FIRST_SECONDS = 15;
  var OPEN_SECONDS = 25;
  var RUSH_SECONDS = 12;
  var AIMS = {
    first: { label: "First", says: "the wagon furthest along" },
    last: { label: "Last", says: "the wagon furthest back" },
    heavy: { label: "Heavy", says: "the wagon with the most strength left" },
    weak: { label: "Weak", says: "the wagon with the least strength left" },
    fast: { label: "Fast", says: "the fastest wagon" },
    crowd: { label: "Crowd", says: "where most wagons are close together" },
    helper: { label: "Vans", says: "vans of every kind and oil tanks, then the first wagon" }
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
      brief: "Quick and cheap. Throws an iron shoe under a wheel.",
      role: "Throws an iron shoe under a wagon in reach. Cheap and quick, but armour stops most of the damage."
    },
    crane: {
      key: "crane",
      name: "Yard crane",
      cost: 60,
      up: 40,
      specs: ["ball", "grab"],
      aims: ["heavy", "first", "last", "helper"],
      marks: [{ range: 2.6, rate: 0.42, dmg: 44 }, { range: 2.7, rate: 0.46, dmg: 68 }],
      brief: "Drops an iron weight. Goes through armour.",
      role: "Swings over a wagon and drops an iron weight on its roof. Slow, but it goes through armour."
    },
    brake: {
      key: "brake",
      name: "Rail brake",
      cost: 45,
      up: 30,
      specs: ["sand", "clasp"],
      aims: [],
      marks: [{ range: 1.15, rate: 0, dmg: 0, slow: 0.6 }, { range: 1.15, rate: 0, dmg: 0, slow: 0.5 }],
      brief: "Slows the wagons on the rails beside it.",
      role: "Squeezes the wheels of passing wagons to slow them. It does no damage itself, but your other machines get more time to hit. Oily wheels slip through."
    },
    caps: {
      key: "caps",
      name: "Rail caps",
      cost: 55,
      up: 40,
      specs: ["charge", "row"],
      aims: ["crowd", "first", "last"],
      marks: [{ range: 2.1, rate: 0.52, dmg: 21, splash: 1.1 }, { range: 2.2, rate: 0.58, dmg: 32, splash: 1.15 }],
      brief: "Lays small explosives on the rail. Good against groups.",
      role: "Lays a cap, a small explosive, on the rail. A wheel sets it off, and the blast hits every wagon close by."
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
      role: "Every throw goes to two wagons, or three at the top level. Good against groups, weak against armour."
    },
    derail: {
      key: "derail",
      from: "shoe",
      name: "Derail",
      costs: [50, 150],
      aims: ["heavy", "first", "helper"],
      marks: [{ range: 2, rate: 0.36, dmg: 24, bite: 0.08 }, { range: 2.1, rate: 0.42, dmg: 34, bite: 0.1 }],
      brief: "Tips wheels off the rail. Best against heavy wagons.",
      role: "Lifts a wheel off the rail. It also takes a share of the wagon\u2019s full strength, whatever its armour, so it is best against heavy wagons. An engine loses only a third as much."
    },
    ball: {
      key: "ball",
      from: "crane",
      name: "Drop ball",
      costs: [80, 230],
      aims: ["heavy", "first", "last", "helper"],
      marks: [{ range: 2.8, rate: 0.36, dmg: 130, crack: 2 }, { range: 2.9, rate: 0.4, dmg: 200, crack: 4 }],
      brief: "A far heavier ball. It breaks armour for good.",
      role: "An iron ball on a long cable. It hits slowly and very hard, and every hit takes off some of the wagon\u2019s armour for good. Too much for a small skate."
    },
    grab: {
      key: "grab",
      from: "crane",
      name: "Grab crane",
      costs: [75, 200],
      aims: ["first", "heavy", "fast", "helper"],
      marks: [{ range: 2.8, rate: 0.4, dmg: 125, haul: 9 }, { range: 3, rate: 0.5, dmg: 210, haul: 13 }],
      brief: "Lifts a wagon off the rails and sets it down further back.",
      role: "Lifts a wagon off the rails and sets it down as far back as the crane can reach. Best where two stretches of track lie side by side. It can lift a wagon twice, but never an engine."
    },
    sand: {
      key: "sand",
      from: "brake",
      name: "Sand drag",
      costs: [50, 130],
      aims: [],
      marks: [{ range: 1.9, rate: 0, dmg: 0, slow: 0.5 }, { range: 2.3, rate: 0, dmg: 0, slow: 0.42 }],
      brief: "Slows a longer stretch of rail. Oil does not matter.",
      role: "Covers a long stretch of rail in sand. It slows every wagon there, oily wheels too, but cannot stop one."
    },
    clasp: {
      key: "clasp",
      from: "brake",
      name: "Clasp brake",
      costs: [55, 140],
      aims: ["first", "heavy", "fast"],
      marks: [{ range: 1.15, rate: 0.22, dmg: 50, slow: 0.5, hold: 1.2 }, { range: 1.15, rate: 0.28, dmg: 90, slow: 0.45, hold: 1.4 }],
      brief: "Stops one wagon for a moment and damages it.",
      role: "Grabs one wagon, stops it for a moment and damages it. The wagons behind have to wait. Each wagon can be stopped once, but not engines or oily wheels."
    },
    charge: {
      key: "charge",
      from: "caps",
      name: "Blasting box",
      costs: [80, 220],
      aims: ["crowd", "first", "last"],
      marks: [{ range: 2.3, rate: 0.3, dmg: 58, splash: 1.5 }, { range: 2.4, rate: 0.33, dmg: 88, splash: 1.7 }],
      brief: "One big blast. Wide, but very slow to load.",
      role: "One big blast, wide enough for a whole group. It is slow to load, so do not waste it on a single wagon."
    },
    row: {
      key: "row",
      from: "caps",
      name: "Cap layer",
      costs: [70, 190],
      aims: [],
      marks: [{ range: 2.2, rate: 0.75, dmg: 40, splash: 0.8, lay: 6 }, { range: 2.4, rate: 0.95, dmg: 56, splash: 0.85, lay: 10 }],
      brief: "Leaves caps waiting on the rail, even between waves.",
      role: "Lays caps along the rail, between waves too, and they wait there for the next wagon. A full row stops the first wagons of a wave. An empty one does little."
    }
  };
  var LAMP_REACH = 2;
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
      role: "Fast and light, and never alone. It hides behind slower wagons. A crane is too slow for it.",
      answer: "Skates come in groups. Use rail caps against the group, or set a drag shoe to aim at Fast."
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
      brief: "heavy and slow.",
      role: "Heavy and rather slow. Nothing special about it.",
      answer: "Box wagons only need more hits. Raise a machine to the next level, or brake them where your machines reach."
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
      brief: "armour takes 8 off every hit.",
      role: "Its armour takes 8 off every hit, so a drag shoe does very little. Use a crane or a derail, or break the armour.",
      answer: "Its armour takes 8 off every hit. Cranes and derails get through it."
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
      role: "Carries two skates. When you wreck it they roll on, so do it early, or have a quick machine further along.",
      answer: "Wreck a well wagon early, so there is track left to stop its two skates."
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
      brief: "brakes slip near it. Sand works.",
      role: "Leaks oil. Brakes slip on it and on every wagon close by. A sand drag still works.",
      answer: "Brakes slip near an oil tank. A sand drag still works."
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
      brief: "repairs the wagons close to it.",
      role: "A crew on board repairs the wagons close to it. Set a machine to aim at Vans, or do damage faster than they can repair it.",
      answer: "A van repairs the wagons near it. Set a machine to aim at Vans."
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
      role: "A locomotive with nobody on board. It is too heavy to lift or stop, and brakes only half work on it. It does 18 damage to the sheds.",
      answer: "An engine cannot be lifted or held. Raise the machines that do most damage to higher levels, all along the track."
    },
    mail: {
      key: "mail",
      name: "Mail van",
      hp: 60,
      speed: 2.1,
      reward: 45,
      armor: 0,
      leak: 5,
      carries: 0,
      len: 0.8,
      brief: "very fast, and brakes do not slow it. It pays 45 brass.",
      role: "Very fast, and brakes do nothing to it. It is light, and pays 45 brass if you wreck it. Quick machines have the best chance.",
      answer: "Brakes do not slow a mail van. Set quick machines to aim at Vans, all along the track."
    },
    straw: {
      key: "straw",
      name: "Straw wagon",
      hp: 90,
      speed: 1,
      reward: 16,
      armor: 0,
      leak: 8,
      carries: 0,
      len: 0.92,
      brief: "it takes 12 hits, however hard they are.",
      role: "Soft all the way through: no hit takes more than a twelfth of its strength. Many quick hits wreck it. A crane does little.",
      answer: "A straw wagon takes at least 12 hits. Use drag shoes and other quick machines, not cranes."
    },
    powder: {
      key: "powder",
      name: "Powder van",
      hp: 110,
      speed: 1,
      reward: 14,
      armor: 0,
      leak: 18,
      carries: 0,
      len: 0.8,
      brief: "it explodes when wrecked, and takes the wagons around it along.",
      role: "Full of gunpowder. When it is wrecked, the wagons around it take heavy damage. At the sheds it does 18 damage.",
      answer: "Wreck a powder van while other wagons are around it. Set a machine to aim at Vans."
    },
    plough: {
      key: "plough",
      name: "Snow plough",
      hp: 210,
      speed: 0.8,
      reward: 20,
      armor: 4,
      leak: 10,
      carries: 0,
      len: 0.96,
      brief: "wagons close behind it take half damage.",
      role: "Goes first, and the wagons close behind it take half damage until it is wrecked. Set machines to aim at First.",
      answer: "Wagons close behind a snow plough take half damage. Set your strong machines to aim at First."
    },
    ghost: {
      key: "ghost",
      name: "Ghost wagon",
      hp: 130,
      speed: 1.05,
      reward: 18,
      armor: 0,
      leak: 8,
      carries: 0,
      len: 0.84,
      brief: "hits barely touch it unless a brake slows it.",
      role: "Hits do only a quarter of their damage to it, unless a brake is slowing it or holding it. Then it takes full damage.",
      answer: "A ghost wagon takes full damage only while a brake slows it. Put machines around a brake."
    }
  };
  var RARE = ["mail", "straw", "powder", "plough", "ghost"];
  var BUFFER = 0.06;
  var OIL_REACH = 1.6;
  var MEND_REACH = 1.8;
  var MEND_RATE = 0.07;
  var STRAW_HITS = 12;
  var SHELTER_REACH = 2.4;
  var SHELTERED = 0.5;
  var GHOSTLY = 0.25;
  var POWDER_SHARE = 1.5;
  var POWDER_REACH = 1.7;
  var SPLASH_SHARE = 0.6;
  var wavePoints = (n) => 1.3 + 2.35 * n + 0.05 * n * n;
  var POINTS = { skate: 1, box: 2, plate: 3, well: 3.2, oil: 3.4, shop: 6, loco: 0, mail: 3, straw: 4, powder: 3.5, plough: 6, ghost: 4.5 };
  var RARE_FROM = 10;
  var RARE_MORE = 0.05;
  var RARE_STEP = 6;
  var RARE_MOST = 3;
  var OPENERS = [
    { name: "Skates", from: 1, share: { skate: 1 } },
    { name: "Boxes", from: 2, share: { skate: 0.55, box: 0.45 } },
    { name: "Boxes", from: 3, share: { skate: 0.3, box: 0.7 } }
  ];
  var THEMES = [
    { name: "Skate rush", from: 4, share: { skate: 0.8, box: 0.2 } },
    { name: "Armoured", from: 4, share: { plate: 0.5, box: 0.25, skate: 0.25 } },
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
      idea: "The track folds back beside itself. A machine between the two stretches reaches both.",
      // Lanes sit two rows apart so a strip of ballast lies between each pair.
      routes: [[at(0, -1), at(0, 0), at(6, 0), at(6, 2), at(0, 2), at(0, 4), at(6, 4), at(6, 6), at(0, 6), at(0, 8), at(3, 8), at(3, 10)]],
      sheds: at(3, 10),
      hills: [],
      hp: 0.94
    },
    flyover: {
      key: "flyover",
      name: "Flyover",
      idea: "The track crosses over itself. The four squares at the bridge see every wagon twice.",
      routes: [[at(3, -1), at(3, 6), at(6, 6), at(6, 2), at(0, 2), at(0, 8), at(3, 8), at(3, 10)]],
      sheds: at(3, 10),
      hills: [],
      hp: 1.03
    },
    tunnel: {
      key: "tunnel",
      name: "The hill",
      idea: "Nothing can hit a wagon inside the hill, so build on both sides of it.",
      routes: [[at(6, -1), at(6, 1), at(0, 1), at(0, 4), at(6, 4), at(6, 7), at(0, 7), at(0, 9), at(3, 9), at(3, 10)]],
      sheds: at(3, 10),
      hills: [[at(2, 0), at(4, 7)]],
      hp: 0.58
    },
    points: {
      key: "points",
      name: "The points",
      idea: "The track splits in two, and groups go left and right in turn. Machines in the middle reach both.",
      routes: [BRANCH, mirror(BRANCH)],
      sheds: at(3, 10),
      hills: [],
      hp: 0.58
    },
    corners: {
      key: "corners",
      name: "Two ways in",
      idea: "Wagons come from two opposite corners, and the sheds are in the middle. Defend both sides.",
      routes: [CORNER, turned(CORNER)],
      sheds: at(3, 5),
      hills: [],
      hp: 0.5
    },
    roads: {
      key: "roads",
      name: "Four roads",
      idea: "Four long tracks side by side. A machine between two of them can reach a wagon for a long time.",
      routes: [[at(0, -1), at(0, 9), at(2, 9), at(2, 1), at(4, 1), at(4, 9), at(6, 9), at(6, 0)]],
      sheds: at(6, 0),
      hills: [],
      hp: 0.96
    }
  };
  var YARD_ORDER = ["hairpin", "flyover", "tunnel", "points", "corners", "roads"];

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
      const known2 = this.common.get(key);
      if (known2) return known2;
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
      const known2 = this.cover.get(key);
      if (known2) return known2;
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

  // src/rules.ts
  var kindRules = () => ({ dmg: 0, rate: 0, cost: 0, splash: 0, reach: 0, targets: 0, first: 0, headStart: false });
  function plainRules() {
    const rules = {
      kind: { shoe: kindRules(), crane: kindRules(), brake: kindRules(), caps: kindRules() },
      skip: 0,
      heat: 0,
      rack: 0,
      chock: 0,
      tip: 0,
      pierce: 0,
      swing: 0,
      haulBack: 0,
      finish: 0,
      follow: false,
      salvage: 0,
      squeeze: 0,
      grind: 0,
      squeal: 0,
      stack: false,
      bell: 0,
      grip: 0,
      oilFire: false,
      drag: 0,
      vice: false,
      chain: 0,
      echo: 0,
      flash: false,
      shove: 0,
      spread: SPLASH_SHARE,
      smoke: 0,
      packed: 0,
      opening: 0,
      closing: 0,
      jam: 0,
      rust: 0,
      topDmg: 0,
      lowDmg: 0,
      mixed: 0,
      trade: 0,
      small: 0,
      smallMax: 6,
      elbow: 0,
      alone: 0,
      most: Infinity,
      head: 0,
      veteran: 0,
      across: 0,
      coupled: 0,
      sanded: 0,
      hold: 0,
      weight: 0,
      capped: 0,
      fullSet: 0,
      deals: 0,
      brass: 0,
      sheds: SHED_CONDITION,
      mend: 0,
      refund: SELL_REFUND,
      crowding: 1,
      markCost: 0,
      mark2Cost: 0,
      mark4Cost: 0,
      apprentice: false,
      early: 0,
      stake: 0,
      earlySeconds: EARLY_SECONDS,
      rush: 0,
      sweep: 0,
      rushSeconds: RUSH_SECONDS,
      interest: 0,
      interestMax: 0,
      wavePay: 0,
      halfPay: false,
      goldenEvery: GOLDEN_EVERY,
      padding: 0,
      buffers: 0,
      signal: 0,
      lamp: 0,
      speed: 1,
      thrown: {},
      without: () => rules,
      cache: /* @__PURE__ */ new Map()
    };
    return rules;
  }
  var PLAIN = plainRules();
  function everyKind(r, edit) {
    for (const key of MACHINE_ORDER) edit(r.kind[key]);
  }
  var VETERAN = 10;
  var HEAD_MOST = 3;
  var near2 = (n) => Math.round(n * 100) / 100;
  function statsOf(m, rules = PLAIN) {
    const base = m.spec ? EVOLUTIONS[m.spec].marks[m.level - EVOLVE_AT] : MACHINES[m.key].marks[m.level - 1];
    if (rules === PLAIN) return base;
    const key = `${m.spec ?? m.key}${m.level}`;
    const known2 = rules.cache.get(key);
    if (known2) return known2;
    const k = rules.kind[m.key];
    const out2 = {
      ...base,
      range: near2(base.range + k.reach),
      rate: near2(base.rate * Math.max(0.3, 1 + k.rate)),
      // Not to whole numbers: 4% on a blow of 10 would be nothing at all.
      dmg: near2(base.dmg * Math.max(0.2, 1 + k.dmg + (m.level === MAX_LEVEL ? rules.topDmg : rules.lowDmg)))
    };
    if (base.splash) out2.splash = near2(base.splash * (1 + k.splash));
    if (base.slow) out2.slow = near2(Math.max(0.2, base.slow + rules.squeeze));
    if (k.targets > 0 && !base.lay && m.key !== "brake") out2.targets = (base.targets ?? 1) + k.targets;
    rules.cache.set(key, out2);
    return out2;
  }

  // src/levers.ts
  var LINES = [
    { key: "office", name: "Yard office", short: "Office", idea: "Small helps for any way of playing. Start anywhere." },
    { key: "express", name: "Express", short: "Express", idea: "Send waves early, and get more brass and faster machines for it." },
    { key: "skeleton", name: "Skeleton crew", short: "Skeleton", idea: "Few machines, far apart, each of them strong." },
    { key: "gang", name: "Big gang", short: "Gang", idea: "Many cheap machines, packed close together." },
    { key: "signals", name: "Signals", short: "Signals", idea: "Slow the wagons down, and lose less when one gets through." },
    { key: "couplings", name: "Couplings", short: "Couplings", idea: "Put different machines side by side, and they help each other." }
  ];
  var FRAME = {
    /** Tallies that yards pay, over every shift together. */
    yards: 24,
    /** What the dearest frame from before there were tallies costs now. Whoever had it keeps it. */
    old: 39,
    /** Lines that can be thrown to their end. */
    ends: 1
  };
  var PAYS = {
    held: 2,
    /** For a yard that was lost, once this many of its waves were cleared. */
    lost: 1,
    lostAfter: 6,
    /** The first shift ever won on each turn. These are paid on top of `FRAME.yards`. */
    firstWin: 2
  };
  var said = (text, row) => text.replace(/\{(\d)\}/g, (_, i) => String(row[Number(i)]));
  var notches = ({ costs, sums, from, unit, apply, ...lever }) => costs.map((cost, i) => {
    const more = sums[i].map((v, n) => v - ((sums[i - 1] ?? from)?.[n] ?? 0));
    return {
      ...lever,
      cost,
      base: lever.key,
      key: i === 0 ? lever.key : `${lever.key}${i + 1}`,
      notch: i + 1,
      of: costs.length,
      text: said(lever.text, sums[i]),
      row: sums[i],
      sum: said(unit, sums[i]),
      ...lever.but ? { but: said(lever.but, sums[i]) + (lever.yet && i < sums.length - 1 ? ` ${lever.yet}` : "") } : {},
      ...i > 0 ? { needs: [i === 1 ? lever.key : `${lever.key}${i}`], ofThem: void 0 } : {},
      apply: (r) => apply(r, ...more)
    };
  });
  var SMALL = [1, 2, 2];
  var DEEP = [2, 3, 3];
  var END = [3, 3, 3, 3];
  var NO_GAIN = "Brakes that only slow wagons gain nothing.";
  var LIST = [
    { key: "float", line: "office", at: 0, costs: [1, 2, 3], sums: [[10], [20], [30]], unit: "+{0} brass", name: "Float", text: "You start every yard with {0} more brass.", apply: (r, n) => {
      r.brass += n;
    } },
    { key: "timbers", line: "office", at: 1, costs: [1, 2, 3], sums: [[4], [8], [12]], unit: "+{0}", name: "Shed timbers", text: "The sheds can take {0} more damage before the yard is lost.", apply: (r, n) => {
      r.sheds += n;
    } },
    { key: "second", line: "office", at: 2, costs: [3], sums: [[1]], unit: "twice", name: "Second look", text: "Between yards you choose one of three tickets. You can swap them for three others twice, not once.", apply: (r) => {
      r.deals += 1;
    } },
    { key: "whistle", line: "express", at: 0, costs: [1], sums: [[1]], unit: "x2", name: "Whistle up", text: "Sending a wave early pays twice as much. You get half at once, and half when the wave is cleared, if no wagon got through before then.", apply: (r) => {
      r.early += 1;
      r.stake += 1;
    } },
    { key: "steam", line: "express", at: 1, costs: SMALL, sums: [[12], [16], [20]], unit: "+{0}%", needs: ["whistle"], name: "Full steam", text: `After you send a wave early, every machine works {0}% faster for 12 seconds. ${NO_GAIN}`, apply: (r, n) => {
      r.rush += n / 100;
    } },
    { key: "swept", line: "express", at: 1, costs: SMALL, sums: [[2], [3], [4]], unit: "+{0}", needs: ["whistle"], name: "Swept platforms", text: "Every wave you send early gives the sheds {0} strength back.", apply: (r, n) => {
      r.sweep += n;
    } },
    { key: "latefare", line: "express", at: 2, costs: SMALL, sums: [[5], [6], [8]], unit: "+{0} s", needs: ["steam", "swept"], name: "Late fare", text: "The countdown to each wave is {0} seconds longer, and the bonus for sending early lasts as long.", apply: (r, n) => {
      r.earlySeconds += n;
    } },
    { key: "head", line: "express", at: 3, costs: DEEP, sums: [[3, 9], [3.5, 10.5], [4, 12]], unit: "+{1}%", needs: ["latefare"], name: "Head of steam", text: `Machines work {0}% faster for every wave in a row you send early in a yard, {1}% at most. ${NO_GAIN}`, apply: (r, n) => {
      r.head += n / 100;
    } },
    {
      key: "nonstop",
      line: "express",
      at: 3,
      costs: END,
      sums: [[10, 18, 3], [15, 20, 4], [20, 22, 5], [25, 24, 5]],
      from: [0, RUSH_SECONDS, 0],
      unit: "+{0}%",
      needs: ["latefare"],
      name: "Non-stop",
      text: `After you send a wave early, machines work another {0}% faster, for {1} seconds. ${NO_GAIN}`,
      but: "Machines work {2}% slower all the time, also during those seconds.",
      apply: (r, n, seconds, slower) => {
        r.rush += n / 100;
        r.rushSeconds += seconds;
        everyKind(r, (k) => {
          k.rate -= slower / 100;
        });
      }
    },
    { key: "tools", line: "skeleton", at: 0, costs: [1], sums: [[25]], unit: "\u2212{0}%", name: "Good tools", text: "Level 2 costs {0}% less.", apply: (r) => {
      r.mark2Cost -= 0.25;
    } },
    { key: "corner", line: "skeleton", at: 1, costs: SMALL, sums: [[15], [20], [25]], unit: "+{0}%", needs: ["tools"], name: "A corner each", text: `A machine with no other machine next to it works {0}% faster. ${NO_GAIN}`, apply: (r, n) => {
      r.alone += n / 100;
    } },
    { key: "oldiron", line: "skeleton", at: 1, costs: SMALL, sums: [[18], [24], [30]], unit: "\u2212{0}%", needs: ["tools"], name: "Old iron", text: "Level 4 costs {0}% less.", apply: (r, n) => {
      r.mark4Cost -= n / 100;
    } },
    { key: "masterwork", line: "skeleton", at: 2, costs: SMALL, sums: [[15], [20], [25]], unit: "+{0}%", needs: ["corner", "oldiron"], name: "Masterwork", text: "Machines at level 4 do {0}% more damage.", apply: (r, n) => {
      r.topDmg += n / 100;
    } },
    { key: "oldhands", line: "skeleton", at: 3, costs: DEEP, sums: [[6], [8], [10]], unit: "+{0}%", needs: ["masterwork"], name: "Old hands", text: "A machine that has wrecked 10 wagons does {0}% more damage until the yard ends. You can tell it by its stripe.", apply: (r, n) => {
      r.veteran += n / 100;
    } },
    {
      key: "five",
      line: "skeleton",
      at: 3,
      costs: END,
      sums: [[10, 8], [12, 7], [16, 6], [20, 5]],
      unit: "+{0}%",
      needs: ["masterwork"],
      name: "Five and no more",
      text: "Every machine does {0}% more damage.",
      but: "You can have no more than {1} machines.",
      yet: "Each step makes it one fewer, down to 5.",
      bars: ["bigcrew", "racks", "trade"],
      apply: (r, dmg, most) => {
        r.most = Number.isFinite(r.most) ? r.most + most : most;
        everyKind(r, (k) => {
          k.dmg += dmg / 100;
        });
      }
    },
    { key: "spares", line: "gang", at: 0, costs: [1], sums: [[25]], unit: "\u2212{0}%", name: "Spare parts", text: "The first machine of each kind costs {0}% less.", apply: (r) => {
      everyKind(r, (k) => {
        k.first = 0.25;
      });
    } },
    { key: "shoulder", line: "gang", at: 1, costs: SMALL, sums: [[2, 10], [2.5, 12.5], [3, 15]], unit: "+{1}%", needs: ["spares"], name: "Shoulder to shoulder", text: `Every machine works {0}% faster for each machine next to it, up to {1}% with five. ${NO_GAIN}`, apply: (r, n) => {
      r.elbow += n / 100;
    } },
    { key: "daylabour", line: "gang", at: 1, costs: SMALL, sums: [[30], [40], [50]], unit: "\u2212{0}%", needs: ["spares"], name: "Day labour", text: "Each extra machine of the same kind normally costs more. Now the price rises {0}% slower.", apply: (r, n) => {
      r.crowding -= n / 100;
    } },
    { key: "rough", line: "gang", at: 2, costs: SMALL, sums: [[4], [5], [6]], unit: "+{0}%", needs: ["shoulder", "daylabour"], name: "Rough and ready", text: "Machines at levels 1 to 3 do {0}% more damage.", apply: (r, n) => {
      r.lowDmg += n / 100;
    } },
    { key: "across", line: "gang", at: 3, costs: DEEP, sums: [[6], [8], [10]], unit: "+{0}%", needs: ["rough"], name: "Across the road", text: "Two machines that face each other across one square of rail both do {0}% more damage.", apply: (r, n) => {
      r.across += n / 100;
    } },
    {
      key: "allhands",
      line: "gang",
      at: 3,
      costs: END,
      sums: [[7, 14], [10, 20], [13, 26], [15, 30]],
      unit: "\u2212{0}%",
      needs: ["rough"],
      name: "All hands",
      text: "Machines cost {0}% less to build.",
      but: "Every level costs {1}% more.",
      bars: ["smallcrew"],
      apply: (r, less, more) => {
        everyKind(r, (k) => {
          k.cost -= less / 100;
        });
        r.markCost += more / 100;
      }
    },
    { key: "sandbags", line: "signals", at: 0, costs: [1], sums: [[1]], unit: "\u2212{0}", name: "Sandbags", text: "Each wagon that gets through does {0} less damage to the sheds.", apply: (r) => {
      r.padding += 1;
    } },
    { key: "sprags", line: "signals", at: 1, costs: SMALL, sums: [[0.2], [0.25], [0.3]], unit: "+{0}", needs: ["sandbags"], name: "Long arms", text: "Brakes reach {0} squares further.", apply: (r, n) => {
      r.kind.brake.reach += n;
    } },
    { key: "nightshift", line: "signals", at: 1, costs: [2, 3], sums: [[1], [2]], unit: "+{0}", needs: ["sandbags"], name: "Night repairs", text: "The sheds get {0} strength back after every cleared wave.", apply: (r, n) => {
      r.mend += n;
    } },
    { key: "redlight", line: "signals", at: 2, costs: SMALL, sums: [[2], [3], [4]], unit: "{0} s", needs: ["sprags", "nightshift"], name: "Red light", text: "Once in each wave, when a wagon comes close to the sheds, all wagons stop. They stand still for {0} seconds.", apply: (r, n) => {
      r.signal += n;
    } },
    {
      key: "slow",
      line: "signals",
      at: 3,
      costs: END,
      sums: [[4, 3], [6, 4], [7, 5], [8, 6]],
      unit: "\u2212{0}%",
      needs: ["redlight"],
      name: "Slow orders",
      text: "All wagons roll {0}% slower.",
      but: "Machines do {1}% less damage.",
      apply: (r, slower, softer) => {
        r.speed -= slower / 100;
        everyKind(r, (k) => {
          k.dmg -= softer / 100;
        });
      }
    },
    { key: "coupled", line: "couplings", at: 0, costs: [1], sums: [[12]], unit: "+{0}%", name: "Coupled up", text: `A machine next to a machine of another kind works {0}% faster. ${NO_GAIN}`, apply: (r, n) => {
      r.coupled += n / 100;
    } },
    { key: "sanded", line: "couplings", at: 1, costs: SMALL, sums: [[20], [30], [40]], unit: "+{0}%", needs: ["coupled"], name: "Sanded shoes", text: "Put a drag shoe next to a brake: it does {0}% more damage to a wagon held in that brake. Each brake helps one drag shoe.", apply: (r, n) => {
      r.sanded += n / 100;
    } },
    { key: "hold", line: "couplings", at: 1, costs: SMALL, sums: [[20], [30], [40]], unit: "+{0}%", needs: ["coupled"], name: "Hold it there", text: "Put a crane next to a brake: it works {0}% faster while that brake holds a wagon. Each brake helps one crane.", apply: (r, n) => {
      r.hold += n / 100;
    } },
    { key: "weight", line: "couplings", at: 2, costs: SMALL, sums: [[20], [30], [40]], unit: "+{0}%", needs: ["coupled"], name: "Weight on the cap", text: "Put a crane next to rail caps: it does {0}% more damage to a wagon hit by a blast in the last 2 seconds. One set of rail caps helps one crane.", apply: (r, n) => {
      r.weight += n / 100;
    } },
    { key: "capped", line: "couplings", at: 2, costs: SMALL, sums: [[25], [38], [50]], unit: "{0}%", needs: ["coupled"], name: "Capped shoes", text: "Put a drag shoe next to rail caps: every third shoe explodes, with {0}% of the damage of a cap. One set of rail caps helps one drag shoe.", apply: (r, n) => {
      r.capped += n / 100;
    } },
    { key: "fullset", line: "couplings", at: 3, costs: DEEP, sums: [[0.5], [0.6], [0.8]], unit: "+{0}", needs: ["sanded", "hold", "weight", "capped"], ofThem: 2, name: "Full set", text: "Put one of each of the four machines in a block of two by two squares. All four reach {0} squares further.", apply: (r, n) => {
      r.fullSet += n;
    } }
  ].flatMap(notches);
  var LEVERS = Object.fromEntries(LIST.map((l) => [l.key, l]));
  var LEVER_ORDER = LIST.map((l) => l.key);
  var WHOLE = LIST.filter((l) => l.notch === 1);
  var notchesOf = (key) => LIST.filter((l) => l.base === LEVERS[key].base);
  var nextNotch = (thrown, key) => {
    const all = notchesOf(key);
    return all.find((l) => !thrown.includes(l.key)) ?? all[all.length - 1];
  };
  var ALWAYS = ["float", "timbers"];
  var inNotches = (list) => list.flatMap((k) => LEVER_ORDER.includes(k) && !ALWAYS.includes(LEVERS[k].base) ? notchesOf(k).map((l) => l.key) : [k]);
  var leversOf = (line3) => LIST.filter((l) => l.line === line3);
  var met = (lever, thrown) => !lever.needs || lever.needs.filter((k) => thrown.includes(k)).length >= (lever.ofThem ?? 1);
  var spent = (thrown) => thrown.reduce((sum, k) => sum + LEVERS[k].cost, 0);
  var wordsFor = (keys, how) => {
    const names = keys.map((k) => LEVERS[k].name);
    return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} ${how} ${names[names.length - 1]}`;
  };
  function lockedBy(thrown, key, tallies) {
    const lever = LEVERS[key];
    if (!met(lever, thrown)) {
      if (lever.notch > 1) return "Buy the step before it first.";
      return lever.ofThem ? `Buy any two of ${wordsFor(lever.needs ?? [], "and")} first.` : `Buy ${wordsFor(lever.needs ?? [], "or")} first.`;
    }
    const ends = [...new Set(lever.but ? thrown.map((k) => LEVERS[k]).filter((l) => l.but && l.base !== lever.base).map((l) => l.base) : [])];
    if (ends.length >= FRAME.ends) return `You can buy the last lever of one line only, and you have ${LEVERS[ends[0]].name}.`;
    const left = tallies - spent(thrown);
    return lever.cost > left ? `Costs ${lever.cost}, you have ${left > 0 ? left : "none"}.` : null;
  }
  var throwLever = (thrown, key, tallies) => thrown.includes(key) || lockedBy(thrown, key, tallies) ? thrown : [...thrown, key];
  var putBack = (thrown, key) => LIST.reduce((left, l) => thrown.includes(l.key) && l.key !== key && met(l, left) ? [...left, l.key] : left, []);
  var trueLevers = (list, tallies) => LEVER_ORDER.filter((k) => list.includes(k)).reduce((thrown, k) => throwLever(thrown, k, tallies), []);
  var talliesFor = (yards) => Math.min(FRAME.yards, yards);
  var EARNED_AT = [1, 3, 6, 10, 15, 21, 28, 36];
  var DEAREST = [0, 1, 6, 11, 23, 28, 29, 34, FRAME.old];
  var oldTallies = (yards) => Math.max(talliesFor(yards), DEAREST[EARNED_AT.filter((at2) => yards >= at2).length]);

  // src/pairs.ts
  var PAIRS = {
    sanded: ["shoe", "brake"],
    hold: ["crane", "brake"],
    weight: ["crane", "caps"],
    capped: ["shoe", "caps"]
  };
  var PAIR_ORDER = Object.keys(PAIRS);
  var touch = (a, b) => (a.col !== b.col || a.row !== b.row) && Math.abs(a.col - b.col) <= 1 && Math.abs(a.row - b.row) <= 1;
  function match(machines, [helped, helper]) {
    const taken = /* @__PURE__ */ new Map();
    const others = machines.filter((m) => m.key === helper);
    const find = (m, tried) => others.some((o) => {
      if (tried.has(o.id) || !touch(m.cell, o.cell)) return false;
      tried.add(o.id);
      const by = taken.get(o.id);
      if (by !== void 0 && !find(machines.find((q) => q.id === by), tried)) return false;
      taken.set(o.id, m.id);
      return true;
    });
    for (const m of machines) if (m.key === helped) find(m, /* @__PURE__ */ new Set());
    return new Map([...taken].map(([o, m]) => [m, o]));
  }
  var isAcross = (state2, a, b) => {
    const [dc, dr] = [b.col - a.col, b.row - a.row];
    return Math.abs(dc) + Math.abs(dr) === 2 && dc * dr === 0 && fieldOf(state2.yard).isPath(a.col + dc / 2, a.row + dr / 2);
  };
  function blocks(machines) {
    return machines.flatMap((m) => {
      const set = machines.filter((o) => [0, 1].includes(o.cell.col - m.cell.col) && [0, 1].includes(o.cell.row - m.cell.row));
      return set.length === 4 && MACHINE_ORDER.every((k) => set.some((o) => o.key === k)) ? [set.map((o) => o.id)] : [];
    });
  }
  var kept = /* @__PURE__ */ new WeakMap();
  function linksOf(state2) {
    const list = state2.machines;
    const old = kept.get(state2);
    const last2 = list.length > 0 ? list[list.length - 1].id : 0;
    if (old && old.list === list && old.n === list.length && old.last === last2) return old;
    const links = {
      list,
      n: list.length,
      last: last2,
      pairs: Object.fromEntries(PAIR_ORDER.map((k) => [k, match(list, PAIRS[k])])),
      across: new Set(list.filter((m) => list.some((o) => isAcross(state2, m.cell, o.cell))).map((m) => m.id)),
      full: new Set(blocks(list).flat())
    };
    kept.set(state2, links);
    return links;
  }
  function partner(state2, m, pair) {
    const id = linksOf(state2).pairs[pair].get(m.id);
    return id === void 0 ? void 0 : state2.machines.find((o) => o.id === id);
  }
  var reachOf = (state2, m) => statsOf(m, state2.rules).range + (state2.rules.fullSet > 0 && linksOf(state2).full.has(m.id) ? state2.rules.fullSet : 0);
  var pairsOn = (rules) => PAIR_ORDER.filter((k) => rules[k] > 0);
  function standing(state2) {
    const { rules, machines } = state2;
    if (rules.coupled === 0) return [];
    const strong = new Set(pairsOn(rules).flatMap((k) => [...linksOf(state2).pairs[k]].map(([a, b]) => a < b ? `${a}-${b}` : `${b}-${a}`)));
    return machines.flatMap((a, i) => machines.slice(i + 1).filter((b) => a.key !== b.key && touch(a.cell, b.cell)).map((b) => ({ a: a.cell, b: b.cell, strong: strong.has(a.id < b.id ? `${a.id}-${b.id}` : `${b.id}-${a.id}`) })));
  }
  function linksAt(state2, cell, key) {
    if (state2.rules.coupled === 0) return [];
    const after = [...state2.machines, { id: Infinity, key, cell }];
    const gained = new Set(pairsOn(state2.rules).flatMap((k) => {
      const found = match(after, PAIRS[k]);
      const mine = PAIRS[k][0] === key ? found.get(Infinity) : [...found].find(([, o]) => o === Infinity)?.[0];
      return mine !== void 0 && found.size > linksOf(state2).pairs[k].size ? [mine] : [];
    }));
    return state2.machines.filter((o) => o.key !== key && touch(o.cell, cell)).map((o) => ({ a: cell, b: o.cell, strong: gained.has(o.id) }));
  }

  // src/gave.ts
  var UNITS = {
    whistle: "brass",
    steam: "damage",
    swept: "sheds",
    latefare: "brass",
    head: "damage",
    nonstop: "damage",
    tools: "brass",
    corner: "damage",
    oldiron: "brass",
    masterwork: "damage",
    oldhands: "damage",
    five: "damage",
    spares: "brass",
    shoulder: "damage",
    daylabour: "brass",
    rough: "damage",
    across: "damage",
    allhands: "brass",
    sandbags: "sheds",
    sprags: "seconds",
    nightshift: "sheds",
    redlight: "seconds",
    slow: "seconds",
    coupled: "damage",
    sanded: "damage",
    hold: "damage",
    weight: "damage",
    capped: "damage",
    fullset: "damage"
  };
  var TOLD = {
    damage: (n) => `${n} damage`,
    brass: (n) => `${n} brass`,
    sheds: (n) => `${n} for the sheds`,
    seconds: (n) => `${n} s`
  };
  var SECONDS = { sprags: "of braking", redlight: "of standing still", slow: "more on the rails" };
  var NAME_EVERY = 1.6;
  var NAME_LIFE = 1.8;
  function credit(state2, key, n, at2) {
    if (n <= 0 || !(key in state2.rules.thrown)) return;
    const { gave } = state2.tally;
    if (!(key in gave)) state2.names.push({ x: at2.x, y: at2.y, text: LEVERS[key].name });
    gave[key] = (gave[key] ?? 0) + n;
  }
  function tickNames(state2) {
    if (state2.names.length === 0 || state2.elapsed < state2.nameAt) return;
    const { x, y, text } = state2.names.shift();
    state2.pops.push({ x, y, text, colour: "#f2c14e", life: NAME_LIFE, name: true });
    state2.nameAt = state2.elapsed + NAME_EVERY;
  }
  var FROM = {
    rush: ["steam", "nonstop"],
    alone: ["corner"],
    elbow: ["shoulder"],
    head: ["head"],
    coupled: ["coupled"],
    hold: ["hold"],
    veteran: ["oldhands"],
    across: ["across"],
    weight: ["weight"],
    sanded: ["sanded"]
  };
  function creditBlow(state2, done, at2, shares, all) {
    const { rules } = state2;
    for (const [rule, share] of shares) {
      const whole4 = rules[rule];
      for (const k of FROM[rule]) if (k in rules.thrown) credit(state2, k, done * share / all * (1 - rules.without(k)[rule] / whole4), at2);
    }
  }
  function creditOwn(state2, m, done, at2) {
    const { rules } = state2;
    const top = m.level === MAX_LEVEL;
    const hits = (r) => 1 + r.kind[m.key].dmg + (top ? r.topDmg : r.lowDmg);
    for (const k of [top ? "masterwork" : "rough", "five"]) if (k in rules.thrown) credit(state2, k, done * (1 - hits(rules.without(k)) / hits(rules)), at2);
  }
  var whole = (key, n) => {
    const unit = UNITS[key];
    const r = Math.round(n);
    return unit && r > 0 ? [TOLD[unit](r.toLocaleString("en")), SECONDS[key]].filter(Boolean).join(" ") : null;
  };
  var gift = (gave, key) => whole(key, gave[key] ?? 0);
  var WEIGH = { damage: 0.05, brass: 1, sheds: 4, seconds: 1.5 };
  var gifts = (gave) => Object.keys(gave).flatMap((key) => {
    const told = gift(gave, key);
    return told ? [{ key, name: LEVERS[key].name, told }] : [];
  }).sort((a, b) => gave[b.key] * WEIGH[UNITS[b.key]] - gave[a.key] * WEIGH[UNITS[a.key]]);
  var TOLD_OF = 3;
  var ranWith = (state2, key) => {
    const row = state2.rules.thrown[LEVERS[key].base];
    return row !== void 0 && notchesOf(key).some((l) => l.notch >= LEVERS[key].notch && l.row === row);
  };
  var PAIR_OF = { sanded: "sanded", hold: "hold", weight: "weight", capped: "capped" };
  var CALLED = { shoe: "drag shoe", crane: "crane", brake: "brake", caps: "rail caps" };
  function whyIdle(state2, key) {
    const { machines, tally, rules, built } = state2;
    const near = machines.some((m) => machines.some((o) => touch(m.cell, o.cell)));
    const noHit = "it never came to a hit";
    const pair = PAIR_OF[key];
    if (built.length === 0) return "nothing was built";
    if (pair) {
      const [helped, helper] = PAIRS[pair];
      return linksOf(state2).pairs[pair].size > 0 ? noHit : `no ${CALLED[helped]} was next to ${helper === "brake" ? "a brake" : CALLED[helper]}`;
    }
    switch (key) {
      case "steam":
      case "nonstop":
      case "latefare":
      case "swept":
      case "head":
        if (tally.early === 0) return "no wave was sent early";
        return key === "swept" ? "the sheds were undamaged each time" : key === "latefare" ? "the waves were sent at once" : "nothing was hit while it worked";
      case "whistle":
        return tally.early > 0 ? "a wagon got through before the second half was paid" : "no wave was sent early";
      case "tools":
        return "no level two was bought";
      case "oldiron":
        return "no level four was bought";
      case "masterwork":
        return machines.some((m) => m.level === MAX_LEVEL) ? noHit : "no machine was at level four";
      case "oldhands":
        return `no machine wrecked more than ${VETERAN} wagons`;
      case "corner":
        return machines.every((m) => machines.some((o) => touch(m.cell, o.cell))) ? "every machine had another next to it" : noHit;
      case "shoulder":
        return near ? noHit : "no machine had another next to it";
      case "coupled":
        return near ? "no two machines of different kinds were side by side" : "no machine had another next to it";
      case "spares":
        return "it saved less than one brass";
      case "daylabour":
        return rules.crowding === rules.without(key).crowding ? "your ticket Big crew already keeps the price the same" : "no second machine of a kind was built";
      case "across":
        return linksOf(state2).across.size > 0 ? noHit : "no two machines faced each other across the rails";
      case "sandbags":
        return "no wagon got through";
      case "sprags":
        return built.includes("brake") ? "no wagon was held that far out" : "no brake was built";
      case "nightshift":
        return tally.cleared > 0 ? "the sheds were undamaged each time" : "no wave was cleared";
      case "redlight":
        return "no wagon came close to the sheds";
      case "fullset":
        return linksOf(state2).full.size > 0 ? "nothing was hit that far out" : "no block had all four machines";
      default:
        return noHit;
    }
  }
  function tell(state2, key) {
    const { name: name2 } = LEVERS[key];
    const row = state2.rules.thrown[key];
    const always = {
      float: `gave ${row[0]} brass to start with`,
      timbers: `made room for ${row[0]} more in the sheds`,
      second: "lets you change the tickets once more"
    };
    if (always[key]) return { key, name: name2, told: always[key] };
    const told = gift(state2.tally.gave, key);
    return told ? { key, name: name2, told } : { key, name: name2, told: `did nothing: ${whyIdle(state2, key)}`, idle: true };
  }
  function report(state2, newest) {
    const first = [...new Set(newest.filter((k) => ranWith(state2, k)).map((k) => LEVERS[k].base).reverse())].slice(0, TOLD_OF);
    return [...first.map((k) => tell(state2, k)), ...gifts(state2.tally.gave).filter((g) => !first.includes(g.key))].slice(0, TOLD_OF);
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
  var mayCome = (theme, n, turn) => {
    if (!turn) return true;
    const first = THEMES.findIndex((t) => t.name === turn.name);
    return THEMES.indexOf(theme) < first || theme === THEMES[first] && n >= turn.at;
  };
  function themeFor(seed2, n, turn) {
    if (n <= OPENERS.length) return OPENERS[n - 1];
    let last2 = -1;
    for (let w = OPENERS.length + 1; w <= n; w += 1) {
      const open2 = THEMES.map((t, i) => ({ t, i })).filter(({ t, i }) => t.from <= w && i !== last2 && mayCome(t, w, turn));
      if (turn && w === turn.at) {
        last2 = THEMES.findIndex((t) => t.name === turn.name);
        continue;
      }
      last2 = open2[Math.floor(makeRng(`${seed2}|theme|${w}`)() * open2.length)].i;
    }
    return THEMES[last2];
  }
  function sideFor(seed2, n, turn) {
    if (n < MIX_FROM) return null;
    const main = themeFor(seed2, n, turn);
    return pick(makeRng(`${seed2}|side|${n}`), THEMES.filter((t) => t !== main && mayCome(t, n, turn)));
  }
  var ordinary = (seed2, n) => ({ seed: seed2, n, grade: n, engines: hasLoco(n) ? 1 : 0, golden: n % GOLDEN_EVERY === 0, rare: rareIn(seed2, n) });
  function rareOrder(seed2, round = 0) {
    const rng = makeRng(`${seed2}|rare|${round}`);
    const left = [...RARE];
    return RARE.map(() => left.splice(Math.floor(rng() * left.length), 1)[0]);
  }
  function rareIn(seed2, n) {
    let dealt = 0;
    for (let w = RARE_FROM; w <= n; w += 1) {
      const past = w - RARE_FROM;
      if (past % 2 === 1 && makeRng(`${seed2}|rarely|${w}`)() >= RARE_MORE * past) continue;
      const kinds = Math.min(RARE_MOST, 1 + Math.floor(past / RARE_STEP));
      if (w === n) {
        const keys = Array.from({ length: kinds }, (_, i) => rareOrder(seed2, Math.floor((dealt + i) / RARE.length))[(dealt + i) % RARE.length]);
        const count2 = Math.min(RARE_MOST, 1 + Math.floor(past / (RARE_STEP + 2)));
        return [...new Set(keys)].map((key) => ({ key, count: count2 }));
      }
      dealt += kinds;
    }
    return [];
  }
  function waveCounts(deal2) {
    const { seed: seed2, grade: n, size = 1, turn, rare = [] } = deal2;
    const points = Math.max(wavePoints(n) * size * 0.4, wavePoints(n) * size - rare.reduce((sum, g) => sum + g.count * POINTS[g.key], 0));
    const side = sideFor(seed2, n, turn);
    const share = { ...themeFor(seed2, n, turn).share };
    if (side) {
      for (const key of Object.keys(share)) share[key] = (share[key] ?? 0) * (1 - MIX_SHARE);
      for (const key of Object.keys(side.share)) share[key] = (share[key] ?? 0) + (side.share[key] ?? 0) * MIX_SHARE;
    }
    const groups = Object.keys(share).map((key) => ({
      key,
      count: Math.max(1, Math.round(points * (share[key] ?? 0) / POINTS[key]))
    }));
    groups.push(...rare);
    if (deal2.engines > 0) groups.push({ key: "loco", count: deal2.engines });
    return groups;
  }
  function bunches(groups, count2, from) {
    const out2 = Array.from({ length: count2 }, () => []);
    let i = from;
    for (const g of groups) {
      for (let k = 0; k < g.count; k += 1) {
        out2[i % count2].push(g.key);
        i += 1;
      }
    }
    const slowFirst = (a, b) => WAGONS[a].speed - WAGONS[b].speed;
    return out2.filter((b) => b.length > 0).map((b) => b.sort(slowFirst));
  }
  function place(rare, dealt) {
    const mail = [];
    let i = 0;
    for (const { key, count: count2 } of rare) {
      for (let k = 0; k < count2; k += 1) {
        if (key === "mail") {
          mail.push([key]);
          continue;
        }
        const free = dealt.filter((b) => !b.includes("loco") && !b.includes("plough"));
        const bunch = (key === "plough" && free.length > 0 ? free : dealt)[i % (key === "plough" && free.length > 0 ? free : dealt).length];
        i += 1;
        const behind2 = bunch.findIndex((o) => WAGONS[o].speed >= WAGONS[key].speed);
        const at2 = key === "plough" ? 0 : key === "powder" ? Math.ceil(bunch.length / 2) : behind2 < 0 ? bunch.length : behind2;
        bunch.splice(at2, 0, key);
      }
    }
    dealt.unshift(...mail);
  }
  function planWave(deal2, routes = 1) {
    const { seed: seed2, grade: n, size } = deal2;
    const lull = lullForWave(n) * (size === void 0 ? 1 : LEG_LULL * Math.min(1, size));
    const rng = makeRng(`${seed2}|wave|${n}`);
    const rare = deal2.rare ?? [];
    const dealt = bunches(waveCounts(deal2).filter((g) => !rare.some((r) => r.key === g.key)), bunchesForWave(n), Math.floor(rng() * 5));
    place(rare, dealt);
    const pairs = n >= (routes > 1 ? PAIRS_FROM_TWO_WAYS : PAIRS_FROM);
    const spawns = [];
    let at2 = 0;
    dealt.forEach((bunch, b) => {
      const route = (b + deal2.n) % routes;
      for (const key of bunch) {
        spawns.push({ at: at2, key, golden: false, route });
        at2 += BUNCH_GAP * (0.8 + 0.4 * rng());
      }
      if (!pairs || b % 2 === 1) at2 += lull * (0.8 + 0.4 * rng());
    });
    if (deal2.golden) spawns.push({ at: at2 - 1, key: "skate", golden: true, route: deal2.n % routes });
    return spawns;
  }

  // src/state.ts
  var OPENING = "Build on a square beside the rails. The first wave comes when you have a machine.";
  function newGame(seed2, run = 0, carried2 = {}) {
    const rules = carried2.rules ?? PLAIN;
    return {
      yard: "hairpin",
      seed: seed2,
      run,
      rules,
      leg: null,
      best: 0,
      seen: [],
      habits: {},
      wave: 1,
      brass: START_BRASS,
      condition: rules.sheds,
      elapsed: 0,
      phase: "rest",
      paused: false,
      trains: [],
      sinceOut: null,
      emptyAt: null,
      opens: null,
      wagons: [],
      machines: [],
      shots: [],
      caps: [],
      marks: [],
      pops: [],
      names: [],
      nameAt: 0,
      echoes: [],
      built: [],
      buffers: rules.buffers,
      signal: rules.signal > 0,
      haltUntil: 0,
      rushUntil: 0,
      head: 0,
      tally: { cleared: 0, through: {}, wrecked: 0, early: 0, top: null, record: false, held: false, learned: { shoe: 0, crane: 0, brake: 0, caps: 0 }, gave: {} },
      nextId: 1,
      selected: null,
      placing: null,
      reading: null,
      inspecting: null,
      hint: OPENING,
      told: "",
      waiting: {},
      nextWaiting: 0,
      showRanges: false,
      ...carried2
    };
  }
  function nextRun(state2) {
    if (state2.phase !== "over") return;
    const { best: best2, seen: seen2, habits, yard: yard2 } = state2;
    Object.assign(state2, newGame(state2.seed, state2.run + 1, { best: best2, seen: seen2, habits, yard: yard2 }));
  }
  function openYard(state2, yard2, best2) {
    Object.assign(state2, newGame(state2.seed, state2.run + 1, { best: best2, seen: state2.seen, habits: state2.habits, yard: yard2 }));
  }
  var dealSeed = (state2) => state2.leg ? state2.seed : `${state2.seed}|${state2.run}`;
  var machineAt = (state2, cell) => state2.machines.find((m) => m.cell.col === cell.col && m.cell.row === cell.row);
  var machineById = (state2, id) => state2.machines.find((m) => m.id === id);
  function dealFor(state2, n) {
    const { leg, rules } = state2;
    const plain = ordinary(dealSeed(state2), n);
    if (!leg) return plain;
    return {
      ...plain,
      grade: n + leg.grade,
      engines: n === leg.waves ? leg.engines : 0,
      golden: n % rules.goldenEvery === 0,
      size: leg.shape?.[n - 1] ?? 1,
      turn: leg.turn && { name: leg.turn.name, at: leg.turn.at + leg.grade },
      rare: leg.rare?.[n] ? [{ key: leg.rare[n], count: 1 }] : []
    };
  }
  var wordsOf = (m) => m.spec ? EVOLUTIONS[m.spec] : MACHINES[m.key];
  function costOf(state2, key) {
    const standing2 = state2.machines.filter((m) => m.key === key).length;
    const { kind, crowding, apprentice } = state2.rules;
    const base = MACHINES[key].cost + (apprentice ? MACHINES[key].up * 0.6 : 0);
    const first = state2.built.includes(key) ? 1 : 1 - kind[key].first;
    return Math.round(base * (1 + CROWD[key] * crowding * standing2) * (1 + kind[key].cost) * first);
  }
  var noRoom = (state2) => state2.machines.length >= state2.rules.most ? `No more than ${state2.rules.most} machines in this shift. Sell one first.` : null;
  var canEvolve = (m) => m.level === EVOLVE_AT - 1;
  function upgradeCostFor(m, rules = PLAIN) {
    if (m.level >= MAX_LEVEL || canEvolve(m)) return null;
    return m.spec ? Math.round(EVOLUTIONS[m.spec].costs[1] * (1 + rules.markCost + rules.mark4Cost)) : Math.round(MACHINES[m.key].up * (1 + rules.markCost + rules.mark2Cost));
  }
  var evolveCost = (spec, rules = PLAIN) => Math.round(EVOLUTIONS[spec].costs[0] * (1 + rules.markCost));
  var scrapValue = (machine, rules = PLAIN) => Math.round(machine.spent * rules.refund);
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
    state2.hint = `${wordsOf(m).name} aims at ${AIMS[aim].says}.`;
    return true;
  }
  function mark(state2, kind, x, y, more = {}) {
    const made2 = { kind, x, y, r: 0, wagon: null, golden: false, age: 0, by: 0, look: null, from: null, hits: [], ...more };
    state2.marks.push(made2);
    return made2;
  }
  function pay(state2, machine, cost) {
    state2.brass -= cost;
    machine.spent += cost;
    machine.level += 1;
    const p = cellCentre(machine.cell.col, machine.cell.row);
    mark(state2, "build", p.x, p.y);
  }
  function creditPrice(state2, levers, cost, at2, price) {
    for (const lever of levers) if (lever in state2.rules.thrown) credit(state2, lever, (price({ ...state2, rules: state2.rules.without(lever) }) ?? cost) - cost, at2);
  }
  function build(state2, cell, key) {
    const spec = MACHINES[key];
    const cost = costOf(state2, key);
    if (state2.phase === "over" || state2.brass < cost || machineAt(state2, cell) || noRoom(state2)) return false;
    state2.brass -= cost;
    creditPrice(state2, ["spares", "daylabour", "allhands"], cost, cellCentre(cell.col, cell.row), (s) => costOf(s, key));
    const { apprentice, kind } = state2.rules;
    const level = apprentice || kind[key].headStart && !state2.built.includes(key) ? 2 : 1;
    const m = { id: state2.nextId, key, spec: null, aim: null, cell, level, cooldown: 0, spent: cost, work: 0, wrecks: 0, turns: 0, bell: 0 };
    if (!state2.built.includes(key)) state2.built.push(key);
    m.aim = habitOf(state2, m);
    state2.machines.push(m);
    if (state2.opens === null) state2.opens = { left: FIRST_SECONDS, of: FIRST_SECONDS };
    state2.nextId += 1;
    const p = cellCentre(cell.col, cell.row);
    mark(state2, "build", p.x, p.y);
    if (lampBearer(state2) === m) state2.hint = `${spec.name} in place, with the lamp. Build near it.`;
    else state2.hint = level > 1 && !apprentice ? `${spec.name} in place, at level 2 thanks to its foremen.` : `${spec.name} in place. Tap it to improve, aim or sell it.`;
    return true;
  }
  function upgrade(state2, id) {
    const machine = machineById(state2, id);
    const cost = machine ? upgradeCostFor(machine, state2.rules) : null;
    if (!machine || cost === null || state2.phase === "over" || state2.brass < cost) return false;
    creditPrice(state2, ["tools", "oldiron"], cost, cellCentre(machine.cell.col, machine.cell.row), (s) => upgradeCostFor(machine, s.rules));
    pay(state2, machine, cost);
    const { name: name2 } = wordsOf(machine);
    state2.hint = canEvolve(machine) ? `${name2} is at level 2. Next it can become one of two things.` : `${name2} is at level ${machine.level}.`;
    return true;
  }
  function evolve(state2, id, spec) {
    const machine = machineById(state2, id);
    if (!machine || !canEvolve(machine) || EVOLUTIONS[spec].from !== machine.key) return false;
    const cost = evolveCost(spec, state2.rules);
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
    const value = scrapValue(machine, state2.rules);
    const lamp = lampBearer(state2);
    state2.brass += value;
    noteTop(state2, machine);
    state2.machines = state2.machines.filter((m) => m.id !== id);
    state2.caps = state2.caps.filter((c) => c.by !== id);
    state2.inspecting = null;
    state2.selected = null;
    state2.reading = null;
    const next2 = lamp === machine ? lampBearer(state2) : null;
    state2.hint = `Sold for ${value} brass.${next2 ? ` The lamp goes to your next oldest, ${wordsOf(next2).name.toLowerCase()}.` : ""}`;
    return true;
  }
  function noteTop(state2, m) {
    if (m.work > (state2.tally.top?.work ?? 0)) state2.tally.top = { ...m };
  }
  function biteOf(key, padding = 0) {
    return WAGONS[key].leak + WAGONS[key].carries * WAGONS.skate.leak - padding;
  }
  var allSent = (state2) => state2.leg !== null && nextWave(state2) > state2.leg.waves;
  var canSend = (state2) => !allSent(state2) && (state2.phase === "rest" || state2.phase === "wave" && state2.sinceOut !== null);
  var nextWave = (state2) => state2.phase === "wave" ? state2.wave + 1 : state2.wave;
  var gapFor = (state2, seconds) => (state2.leg ? legGapAfter(nextWave(state2) - 1) - LEG_SECONDS : gapAfter(nextWave(state2) - 1) - EARLY_SECONDS) + seconds;
  function dueAt(state2, seconds) {
    if (state2.emptyAt === null) return seconds;
    return Math.min(seconds, state2.emptyAt + gapFor(state2, seconds));
  }
  function untilNext(state2) {
    if (state2.phase === "over" || allSent(state2)) return null;
    if (state2.sinceOut !== null) return Math.max(0, dueAt(state2, state2.rules.earlySeconds) - state2.sinceOut);
    if (state2.phase === "rest") return state2.opens && Math.max(0, state2.opens.left);
    const newest = state2.trains[state2.trains.length - 1];
    return Math.max(0, (newest.spawns[newest.spawns.length - 1]?.at ?? 0) - newest.time) + state2.rules.earlySeconds;
  }
  function sureOfNext(state2) {
    if (state2.sinceOut === null) return state2.phase === "rest";
    return state2.emptyAt !== null || (untilNext(state2) ?? 0) <= gapFor(state2, state2.rules.earlySeconds);
  }
  var WEIGHTS = ["loss", "wagon", "sign", "other"];
  var READING_TIME = 5;
  var reading = (state2) => state2.placing !== null || state2.reading !== null || state2.inspecting !== null;
  function news(state2, text, weight2 = "other", later = text) {
    if (!reading(state2)) {
      state2.hint = text;
      delete state2.waiting[weight2];
      delete state2.waiting.other;
    } else if (later) state2.waiting[weight2] = later;
  }
  function sayWaiting(state2) {
    if (reading(state2) || state2.elapsed < state2.nextWaiting) return;
    const first = WEIGHTS.find((w) => state2.waiting[w]);
    if (!first) return;
    state2.hint = state2.waiting[first];
    delete state2.waiting[first];
    state2.nextWaiting = state2.elapsed + READING_TIME;
  }
  function earlyShare(state2, seconds = state2.rules.earlySeconds) {
    if (!canSend(state2) || state2.sinceOut === null) return 0;
    const { sinceOut, emptyAt } = state2;
    if (emptyAt === null) return Math.max(0, 1 - sinceOut / seconds);
    const due = dueAt(state2, seconds);
    return due <= emptyAt ? 0 : Math.max(0, (1 - emptyAt / seconds) * ((due - sinceOut) / (due - emptyAt)));
  }
  function earlyBonus(state2, seconds = state2.rules.earlySeconds) {
    const most = (EARLY_BASE + EARLY_PER * (nextWave(state2) + (state2.leg?.grade ?? 0))) * (1 + state2.rules.early);
    return Math.max(0, Math.ceil(most * earlyShare(state2, seconds) - 1e-9));
  }
  var stakeOf = (state2, bonus) => bonus - Math.ceil(bonus * (1 - state2.rules.stake / (1 + state2.rules.early)) - 1e-9);
  var lampBearer = (state2) => state2.rules.lamp > 0 ? state2.machines[0] ?? null : null;
  function lit(state2, cell) {
    const lamp = lampBearer(state2);
    return !lamp || Math.max(Math.abs(lamp.cell.col - cell.col), Math.abs(lamp.cell.row - cell.row)) <= LAMP_REACH;
  }
  function mendSheds(state2, how, lever) {
    const { rules } = state2;
    const room2 = Math.max(0, rules.sheds - state2.condition);
    const n = Math.min(room2, rules[how]);
    state2.condition += n;
    credit(state2, lever, n - Math.min(room2, rules.without(lever)[how]), fieldOf(state2.yard).sheds);
  }
  function sendWave(state2, byItself = false) {
    if (state2.paused || !canSend(state2)) return false;
    const bonus = byItself ? 0 : earlyBonus(state2);
    const { rules } = state2;
    const { sheds } = fieldOf(state2.yard);
    if (bonus > 0) {
      if (rules.rush > 0) state2.rushUntil = state2.elapsed + rules.rushSeconds;
      if (rules.sweep > 0) mendSheds(state2, "sweep", "swept");
    }
    const had = state2.head;
    state2.head = bonus > 0 ? Math.min(HEAD_MOST, had + 1) : 0;
    state2.wave = nextWave(state2);
    state2.buffers = rules.buffers;
    state2.signal = rules.signal > 0;
    const stake = stakeOf(state2, bonus);
    const less = "latefare" in rules.thrown ? earlyBonus(state2, rules.without("latefare").earlySeconds) : bonus;
    credit(state2, "latefare", bonus - stake - (less - stakeOf(state2, less)), sheds);
    state2.brass += bonus - stake;
    state2.tally.early += bonus - stake;
    const spawns = planWave(dealFor(state2, state2.wave), fieldOf(state2.yard).routes.length);
    state2.trains.push({ n: state2.wave, spawns, next: 0, time: 0, stake, sent: !byItself });
    state2.sinceOut = null;
    state2.emptyAt = null;
    state2.phase = "wave";
    let said2 = `Wave ${state2.wave}: ${spawns.length} wagons on the way.${bonus > 0 ? ` ${bonus - stake} brass for sending it early${stake > 0 ? `, ${stake} more if no wagon gets through before it is cleared` : ""}.` : ""}`;
    if (rules.head > 0 && (state2.head > 0 || had > 0)) said2 += state2.head > 0 ? ` Head of steam: ${Math.round(rules.head * state2.head * 100)}% faster.` : " Head of steam starts again from zero.";
    news(state2, said2);
    const sign = state2.leg ? state2.leg.signs?.[state2.wave] : state2.wave === HEAVY_AFTER ? HEAVY_SAY : void 0;
    if (sign) {
      state2.waiting.sign = sign;
      state2.nextWaiting = Math.max(state2.nextWaiting, state2.elapsed + READING_TIME);
    }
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
  var place2 = (v, wide) => wide ? { x: v.y, y: v.x } : v;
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
  var HOW_TAP = "Tap a square to place one; tap the card to cancel.";
  var HOW_TAP_NARROW = "Tap a square to place it; the card cancels.";
  var HOW_CLICK = "Click a square to place one. Shift keeps it, Esc cancels.";
  var NARROW = "(max-width: 340px)";
  function placeHint(state2, spec, touch2, cost) {
    const narrow = touch2 && typeof window !== "undefined" && window.matchMedia(NARROW).matches;
    const how = !touch2 ? HOW_CLICK : narrow ? HOW_TAP_NARROW : HOW_TAP;
    const purse2 = narrow || state2.brass >= cost ? "" : `${spec.name} costs ${cost}, you have ${state2.brass}. `;
    return `${purse2}${how} ${spec.brief}`;
  }
  function setRanges(state2, on) {
    state2.showRanges = on;
  }
  function letGo(state2) {
    const card = shown(state2);
    if (card) state2.hint = putAway(card);
    else if (state2.selected) state2.hint = "Tap a square to build on, or a machine to look at it.";
    state2.inspecting = null;
    state2.selected = null;
    state2.placing = null;
    state2.reading = null;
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
      state2.hint = `${wordsOf(machine).name}, level ${machine.level}. ${wordsOf(machine).brief}`;
      return;
    }
    state2.inspecting = null;
    if (fieldOf(state2.yard).canPlant(cell.col, cell.row)) return pickCell(state2, cell, wide, keep);
    state2.selected = null;
    state2.reading = null;
    state2.hint = "You can build on the squares beside the rails.";
  }
  var shown = (state2) => state2.placing ?? state2.reading;
  var readHint = (state2, key, cost, how = "Tap again to build.") => `${MACHINES[key].brief} ${state2.brass < cost ? `It costs ${cost}, you have ${state2.brass}.` : how}`;
  function reread(state2) {
    const key = state2.reading;
    if (!key || !/ It costs \d+, you have \d+\.$/.test(state2.hint)) return;
    state2.hint = readHint(state2, key, costOf(state2, key));
  }
  var sameCell = (a, b) => a?.col === b.col && a.row === b.row;
  function pickCell(state2, cell, wide, keep) {
    const full = noRoom(state2);
    const key = shown(state2);
    if (key && full) {
      state2.placing = null;
      state2.reading = null;
      state2.hint = full;
      return;
    }
    if (state2.reading && !sameCell(state2.selected, cell)) {
      state2.selected = cell;
      state2.hint = readHint(state2, state2.reading, costOf(state2, state2.reading), "Tap this square again to build here.");
      return;
    }
    if (key) {
      if (!build(state2, cell, key)) {
        state2.hint = `${MACHINES[key].name} costs ${costOf(state2, key)} brass now. You have ${state2.brass}.`;
        return;
      }
      state2.selected = null;
      state2.reading = null;
      state2.placing = keep ? key : null;
      if (keep) state2.hint = `${MACHINES[key].name} in place, and still in hand. Click to build another, Esc or right-click to stop.`;
      return;
    }
    state2.selected = cell;
    state2.hint = full ?? (wide ? "Now choose a machine on the right." : "Now choose a machine below.");
  }
  function choose(state2, key, touch2 = false, terse = false) {
    if (state2.phase === "over") return;
    const spec = MACHINES[key];
    const spot2 = state2.selected;
    const cost = costOf(state2, key);
    if (spot2 && (terse || state2.reading)) {
      const full2 = noRoom(state2);
      if (full2 || state2.reading !== key || state2.brass < cost) {
        state2.reading = full2 ? null : key;
        state2.hint = full2 ?? readHint(state2, key, cost);
        return;
      }
    }
    if (spot2 && build(state2, spot2, key)) {
      state2.selected = null;
      state2.reading = null;
      return;
    }
    state2.placing = state2.placing === key ? null : key;
    state2.inspecting = null;
    if (!state2.placing) {
      state2.hint = putAway(key);
      return;
    }
    const full = noRoom(state2);
    if (full) {
      state2.placing = null;
      state2.hint = full;
      return;
    }
    state2.selected = null;
    state2.hint = placeHint(state2, spec, touch2, cost);
  }

  // src/motion.ts
  var QUICK = 0.12;
  var MOVE = 0.18;
  var COUNT = 2 * QUICK;
  var BUILD = 0.52;
  var EASE = "cubic-bezier(0.33, 1, 0.68, 1)";
  var hold01 = (t) => t < 0 ? 0 : t > 1 ? 1 : t;
  var part = (t, from, to) => hold01((t - from) / (to - from));
  var easeOut = (t) => 1 - (1 - hold01(t)) ** 3;
  var falling = (t) => hold01(t) ** 2;
  var settling = (t, len = 0.16) => t <= 0 || t >= len ? 0 : Math.sin(t / len * Math.PI * 2) * (1 - t / len) * 1.3;
  var WORK_SECONDS = { raise: BUILD, better: 0.36, turn: 0.5, gone: 0.34 };
  var kept2 = (p) => ({ ...p, m: { ...p.m } });
  var Works = class {
    constructor() {
      this.going = [];
      this.known = /* @__PURE__ */ new Map();
    }
    /** Take the yard as it is, with nothing to show for it: a new yard, or a saved one. */
    adopt(now) {
      this.going.length = 0;
      this.known = new Map(now.map((p) => [p.id, kept2(p)]));
    }
    /** Is a machine not in the still picture for now? */
    busy(id) {
      return this.going.some((w) => w.id === id && w.kind !== "gone");
    }
    /** Let `dt` seconds of the clock on the wall go by, then look for differences.
     *  Finished work stays until `clear` is called. */
    follow(now, dt) {
      for (const w of this.going) w.age += dt;
      for (const p of now) {
        const old = this.known.get(p.id);
        if (!old) this.start("raise", p, null);
        else if (old.look !== p.look) this.start("turn", p, old.m);
        else if (old.level !== p.level) this.start("better", p, old.m);
        else continue;
        this.known.set(p.id, kept2(p));
      }
      if (this.known.size === now.length) return;
      for (const old of [...this.known.values()]) {
        if (now.some((p) => p.id === old.id)) continue;
        this.start("gone", old, null);
        this.known.delete(old.id);
      }
    }
    /** Is there finished work to put away? */
    get done() {
      return this.going.some((w) => w.age >= WORK_SECONDS[w.kind]);
    }
    clear() {
      for (let i = this.going.length - 1; i >= 0; i -= 1) if (this.going[i].age >= WORK_SECONDS[this.going[i].kind]) this.going.splice(i, 1);
    }
    start(kind, p, was) {
      const at2 = this.going.findIndex((w) => w.id === p.id);
      if (at2 >= 0) this.going.splice(at2, 1);
      this.going.push({ kind, id: p.id, age: 0, m: p.m, was });
    }
  };
  var Glide = class {
    constructor() {
      this.at = /* @__PURE__ */ new Map();
      /** Is everything where it should be? */
      this.still = true;
    }
    /** One step: `want` holds what should be showing now. What it no longer holds fades. */
    step(want, dt) {
      for (const [k, v] of want) {
        const g = this.at.get(k);
        if (!g) this.at.set(k, { v, to: v, show: dt === Infinity ? 1 : 0 });
        else {
          g.to = v;
          g.v = Math.abs(g.v - v) < 5e-3 || dt === Infinity ? v : g.v + (v - g.v) * Math.min(1, dt / MOVE * 3);
          g.show = Math.min(1, g.show + dt / MOVE);
        }
      }
      for (const [k, g] of this.at) {
        if (want.has(k)) continue;
        g.show -= dt / QUICK;
        if (g.show <= 0) this.at.delete(k);
      }
      this.still = [...this.at].every(([k, g]) => want.get(k) === g.v && g.show === 1);
    }
    /** What is showing: its name, its number now, where that is going, and how much of it there is, 0 to 1. */
    all() {
      return [...this.at].map(([key, g]) => ({ key, v: g.v, to: g.to, show: easeOut(g.show) }));
    }
    clear() {
      this.at.clear();
      this.still = true;
    }
  };
  var Count = class {
    constructor() {
      this.from = 0;
      this.to = Number.NaN;
      this.at = 0;
    }
    /** What to show `now`, in ms. The first number, and one that is not to be counted to, is there at once. */
    show(want, now, count2 = true) {
      const v = this.value(now);
      if (!count2 || Number.isNaN(this.to)) {
        this.from = this.to = want;
        return want;
      }
      if (want !== this.to) {
        this.from = v;
        this.to = want;
        this.at = now;
      }
      return this.value(now);
    }
    value(now) {
      const t = Math.min(1, Math.max(0, (now - this.at) / (1e3 * COUNT)));
      return Math.round(this.from + (this.to - this.from) * easeOut(t));
    }
  };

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
  function paintPlot(c, p, lit2) {
    c.fillStyle = lit2 ? "rgba(232,169,44,0.34)" : "rgba(255,244,214,0.26)";
    rr(c, p.x - 25, p.y - 25, 50, 50, 4);
    c.fill();
    c.strokeStyle = lit2 ? "#A56A00" : C.bracket;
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
      for (let d = from; d <= to + 1e-9; d += 0.05) pts.push(place2(railPoint(points, d), wide));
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
        const p = place2(railPoint(points, d), wide);
        const q = place2(railPoint(points, d + 0.02), wide);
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
    for (const { at: at2, across: across2 } of mouths) {
      const [mw, mh] = across2 ? [12, 54] : [54, 12];
      c.fillStyle = "#C9BFA8";
      c.fillRect(at2.x - mw / 2, at2.y - mh / 2, mw, mh);
      c.fillStyle = C.navy;
      if (across2) c.fillRect(at2.x - mw / 2, at2.y - 18, mw, 36);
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
    const across2 = ends[0].x !== 0;
    cast(c, 12, () => c.rect(x, y, w, h));
    const n = 4;
    for (let i = 0; i < n; i += 1) {
      const s = (across2 ? w : h) / n;
      c.fillStyle = i % 2 ? C.redDim : "#E2603F";
      if (across2) c.fillRect(x + i * s, y, s, h);
      else c.fillRect(x, y + i * s, w, s);
      c.fillStyle = "rgba(245,233,207,0.85)";
      if (across2) c.fillRect(x + i * s + 2, y + 8, 3, h - 16);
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

  // src/punch.ts
  var smooth = (t) => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  var COCKED = -3;
  var DRIVE = 8;
  function stroke(left, period) {
    if (left <= 0) return COCKED;
    const k = Math.min(1, period / 0.6);
    const since = Math.max(0, period - left);
    if (since < 0.05 * k) return COCKED + (DRIVE - COCKED) * (since / (0.05 * k));
    const back = DRIVE * (1 - smooth((since - 0.05 * k) / (0.2 * k)));
    return back + COCKED * smooth(1 - left / (0.2 * k));
  }
  var KNOCK = 0.34;
  function knock(age) {
    if (age < 0 || age >= KNOCK) return 0;
    if (age < 0.04) return age / 0.04;
    const t = age - 0.04;
    return Math.exp(-13 * t) * Math.cos(20 * t) * (1 - smooth((age - KNOCK + 0.08) / 0.08));
  }
  var press = (age) => age < 0 || age > 0.24 ? 0 : age < 0.04 ? age / 0.04 : 1 - smooth((age - 0.04) / 0.2);
  function knocks(marks) {
    const best2 = /* @__PURE__ */ new Map();
    for (const mark2 of marks) {
      if (mark2.age >= KNOCK) continue;
      for (const hit of mark2.hits) {
        const much = (hit.glance ? 0.1 : 0.3 + hit.power) * (1 - mark2.age / KNOCK);
        const was = best2.get(hit.id);
        if (!was || much > was.much) best2.set(hit.id, { mark: mark2, hit, much });
      }
    }
    return best2;
  }
  function bleed(was, share, dt) {
    if (share >= was.from) return { from: share, held: 0.2 };
    if (was.held > 0) return { from: was.from, held: was.held - dt };
    return { from: Math.max(share, was.from - (0.25 + 3 * (was.from - share)) * dt), held: 0 };
  }
  var hardest = (m) => ({
    power: m.hits.reduce((most, h) => Math.max(most, h.power), 0),
    glance: m.hits.length > 0 && m.hits.every((h) => h.glance),
    cracked: m.hits.some((h) => h.cracked)
  });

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
    const part2 = used(c, all.width, all.height);
    const img = document.createElement("canvas");
    img.width = part2.w;
    img.height = part2.h;
    img.getContext("2d").drawImage(all, -part2.x, -part2.y);
    return { img, box: { x: want.x + (part2.x - 1) / scale, y: want.y + (part2.y - 1) / scale, w: part2.w / scale, h: part2.h / scale } };
  }
  var landed = () => {
  };
  var onStamp = (tell3) => {
    landed = tell3;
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
    const sharp2 = scale >= 1.75;
    if (sharp2) [px, py] = [Math.round(px), Math.round(py)];
    ctx2.setTransform(1, 0, 0, 1, 0, 0);
    ctx2.imageSmoothingEnabled = !sharp2;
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
    loco: { l: 72, w: 26, h: 14, a: "#39454C", b: "#222B31" },
    mail: { l: 42, w: 20, h: 8, a: "#D8433B", b: "#A62C2C" },
    straw: { l: 50, w: 26, h: 9, a: "#E8C65A", b: "#C79E35" },
    powder: { l: 42, w: 22, h: 9, a: "#2B2B33", b: "#1A1A20" },
    plough: { l: 52, w: 24, h: 10, a: "#E9793A", b: "#B9551F" },
    ghost: { l: 44, w: 22, h: 7, a: "#EAF3F5", b: "#BFD3DA" }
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
  function wagonBody(ctx2, key, golden, lit2) {
    const { l: L2, w: W2, a, b } = golden ? { ...WAGON[key], ...GOLD } : WAGON[key];
    ctx2.fillStyle = "rgba(20,37,45,0.5)";
    ctx2.beginPath();
    ctx2.roundRect(-L2 / 2 - EDGE, -W2 / 2 - EDGE, L2 + 2 * EDGE, W2 + 2 * EDGE, 3 + EDGE);
    ctx2.fill();
    ctx2.fillStyle = C.navy;
    ctx2.fillRect(-L2 / 2 - 3, -W2 / 2 + 4, 3, 3);
    ctx2.fillRect(-L2 / 2 - 3, W2 / 2 - 7, 3, 3);
    ctx2.fillRect(L2 / 2, -W2 / 2 + 4, 3, 3);
    ctx2.fillRect(L2 / 2, W2 / 2 - 7, 3, 3);
    ctx2.fillStyle = b;
    ctx2.beginPath();
    ctx2.roundRect(-L2 / 2, -W2 / 2, L2, W2, 3);
    ctx2.fill();
    ctx2.fillStyle = a;
    ctx2.beginPath();
    ctx2.roundRect(-L2 / 2, lit2 < 0 ? -W2 / 2 : 0, L2, W2 / 2, 3);
    ctx2.fill();
    if (key === "skate") {
      ctx2.fillStyle = C.sleeper;
      for (let x = -L2 / 2 + 5; x < L2 / 2 - 2; x += 6) ctx2.fillRect(x, -W2 / 2, 1.4, W2);
      ctx2.fillStyle = C.sand;
      ctx2.fillRect(-7, -5, 9, 9);
      ctx2.fillStyle = "#C8A868";
      ctx2.fillRect(3, -3, 7, 7);
    }
    if (key === "box") {
      ctx2.fillStyle = "rgba(20,37,45,0.35)";
      for (let x = -14; x <= 14; x += 7) ctx2.fillRect(x - 0.6, -W2 / 2, 1.3, W2);
      ctx2.fillStyle = C.cream;
      ctx2.fillRect(-L2 / 2 + 3, -0.8, L2 - 6, 1.6);
    }
    if (key === "plate") {
      ctx2.strokeStyle = C.navy;
      ctx2.lineWidth = 1.4;
      ctx2.beginPath();
      ctx2.roundRect(-L2 / 2 + 4, -W2 / 2 + 4, L2 - 8, W2 - 8, 1);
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
      ctx2.fillRect(-L2 / 2 + 3, -W2 / 2 + 3, L2 - 6, W2 - 6);
      for (const x of [-12, 12]) {
        ctx2.fillStyle = WAGON.skate.b;
        ctx2.fillRect(x - 10, -7, 20, 14);
        ctx2.fillStyle = WAGON.skate.a;
        ctx2.fillRect(x - 10, lit2 < 0 ? -7 : 0, 20, 7);
        ctx2.fillStyle = C.sand;
        ctx2.fillRect(x - 4, -3.5, 7, 7);
      }
    }
    if (key === "oil") {
      ctx2.fillStyle = "rgba(245,233,207,0.28)";
      ctx2.fillRect(-L2 / 2 + 4, lit2 < 0 ? -W2 / 2 + 3 : W2 / 2 - 5, L2 - 8, 2);
      ctx2.fillStyle = "#F2B632";
      ctx2.fillRect(-L2 / 2 + 5, -W2 / 2, 4, W2);
      ctx2.fillRect(L2 / 2 - 9, -W2 / 2, 4, W2);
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
      ctx2.fillRect(-L2 / 2 + 2, -W2 / 2, 3, W2);
      ctx2.fillRect(L2 / 2 - 5, -W2 / 2, 3, W2);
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
    if (key === "mail") {
      ctx2.fillStyle = "#FFF8E6";
      ctx2.fillRect(-11, -7, 22, 14);
      ctx2.strokeStyle = "#A62C2C";
      ctx2.lineWidth = 1.8;
      ctx2.beginPath();
      ctx2.moveTo(-11, -7);
      ctx2.lineTo(0, 2);
      ctx2.lineTo(11, -7);
      ctx2.stroke();
    }
    if (key === "straw") {
      for (const x of [-16, 0, 16]) {
        ctx2.fillStyle = "rgba(122,84,20,0.5)";
        ctx2.fillRect(x - 0.9, -W2 / 2, 1.8, W2);
        ctx2.fillStyle = "rgba(255,244,190,0.75)";
        for (const y of [-8, -2, 4, 9]) ctx2.fillRect(x - 6, y, 4, 1.4);
        for (const y of [-6, 1, 7]) ctx2.fillRect(x + 2, y, 4, 1.4);
      }
      for (const x of [-8, 8]) {
        ctx2.fillStyle = "rgba(80,52,10,0.75)";
        ctx2.fillRect(x - 1.2, -W2 / 2, 2.4, W2);
      }
    }
    if (key === "powder") {
      ctx2.fillStyle = "#FFD23C";
      ctx2.beginPath();
      ctx2.moveTo(0, -11);
      ctx2.lineTo(12, 0);
      ctx2.lineTo(0, 11);
      ctx2.lineTo(-12, 0);
      ctx2.fill();
      ctx2.fillStyle = "#D8332A";
      ctx2.beginPath();
      for (let i = 0; i < 12; i += 1) {
        const r = i % 2 ? 2.8 : 6.6;
        ctx2.lineTo(Math.cos(i / 12 * Math.PI * 2) * r, Math.sin(i / 12 * Math.PI * 2) * r);
      }
      ctx2.fill();
    }
    if (key === "plough") {
      ctx2.fillStyle = C.navy;
      for (const x of [-20, -11, -2]) ctx2.fillRect(x, -W2 / 2 + 4, 4, W2 - 8);
      ctx2.fillStyle = "#F4F8F9";
      ctx2.strokeStyle = C.navy;
      ctx2.lineWidth = 1.4;
      ctx2.beginPath();
      ctx2.moveTo(L2 / 2 + 2, 0);
      ctx2.lineTo(L2 / 2 - 14, -W2 / 2 - 4);
      ctx2.lineTo(L2 / 2 - 19, -W2 / 2 - 4);
      ctx2.lineTo(L2 / 2 - 9, 0);
      ctx2.lineTo(L2 / 2 - 19, W2 / 2 + 4);
      ctx2.lineTo(L2 / 2 - 14, W2 / 2 + 4);
      ctx2.closePath();
      ctx2.fill();
      ctx2.stroke();
    }
    if (key === "ghost") {
      ctx2.fillStyle = "#2C4450";
      for (const y of [-5, 5]) {
        ctx2.beginPath();
        ctx2.ellipse(9, y, 4.4, 3, 0, 0, Math.PI * 2);
        ctx2.fill();
      }
      for (const y of [-7.5, 0, 7.5]) {
        ctx2.beginPath();
        ctx2.moveTo(-L2 / 2, y - 2.6);
        ctx2.lineTo(-L2 / 2 + 9, y);
        ctx2.lineTo(-L2 / 2, y + 2.6);
        ctx2.fill();
      }
    }
    if (key === "loco") {
      ctx2.fillStyle = C.red;
      ctx2.beginPath();
      ctx2.roundRect(-L2 / 2, -W2 / 2, 24, W2, 2);
      ctx2.fill();
      ctx2.fillStyle = C.redDim;
      ctx2.fillRect(-L2 / 2, lit2 < 0 ? 0 : -W2 / 2, 24, W2 / 2);
      ctx2.fillStyle = "rgba(245,233,207,0.85)";
      ctx2.fillRect(-L2 / 2 + 4, -1, 16, 2);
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
      ctx2.fillRect(L2 / 2 - 2, -W2 / 2 + 2, 3, W2 - 4);
    }
  }
  var TURNS = 64;
  function nearest(ang) {
    const step3 = (Math.round(ang / (Math.PI * 2) * TURNS) % TURNS + TURNS) % TURNS;
    return [step3, step3 / TURNS * Math.PI * 2];
  }
  var extent = (turn, long, across2) => {
    const [c, d] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))];
    return { x: c * long + d * across2, y: d * long + c * across2 };
  };
  function drawWagon(ctx2, key, at2, ang, golden, scale = 0) {
    const whole4 = (c, turn) => {
      wagonShadow(c, key, { x: 0, y: 0 }, turn);
      c.rotate(turn);
      wagonBody(c, key, golden, litSide(turn));
    };
    if (scale > 0) {
      const { l, w, h } = WAGON[key];
      const [step3, turn] = nearest(ang);
      const { x, y } = extent(turn, l / 2 + 4, w / 2 + (key === "plough" ? 5 : EDGE));
      const box = { x: -x, y: -y, w: 2 * x + LIGHT.x * h, h: 2 * y + LIGHT.y * h };
      stamp(ctx2, scale, `${key}|${golden}|${step3}`, at2.x, at2.y, box, (c) => whole4(c, turn));
      return;
    }
    ctx2.save();
    ctx2.translate(at2.x, at2.y);
    whole4(ctx2, ang);
    ctx2.restore();
  }
  function drawFlash(ctx2, key, at2, ang, size) {
    const { l, w } = WAGON[key];
    ctx2.save();
    ctx2.translate(at2.x, at2.y);
    ctx2.rotate(ang);
    ctx2.fillStyle = "rgba(255,248,226,0.72)";
    ctx2.beginPath();
    ctx2.roundRect(-l / 2 * size, -w / 2 * size, l * size, w * size, 4);
    ctx2.fill();
    ctx2.restore();
  }
  function drawHealth(ctx2, at2, share, scale = 0, from = share) {
    if (scale > 0) {
      const part2 = Math.max(1, Math.ceil(share * 30));
      stamp(ctx2, scale, `bar|${part2}`, at2.x, at2.y, { x: -16, y: -23, w: 32, h: 6 }, (c) => drawHealth(c, { x: 0, y: 0 }, part2 / 30));
      if (from * 30 > part2) {
        ctx2.fillStyle = "#FFF8E2";
        ctx2.fillRect(at2.x - 15 + part2, at2.y - 22, from * 30 - part2, 4);
      }
      return;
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
  function drawLamp(c, p) {
    const [x, y] = [p.x + 17, p.y - 17];
    c.fillStyle = C.navy;
    c.beginPath();
    c.arc(x, y, 8.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#FFD877";
    c.beginPath();
    c.arc(x, y, 5.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#FFF6DC";
    c.beginPath();
    c.arc(x - 1.2, y - 1.2, 2.2, 0, Math.PI * 2);
    c.fill();
  }
  function drawMachineBase(c, m, p) {
    drawSlate(c, m, p);
    drawFittings(c, m, p);
  }
  function drawSlate(c, m, p) {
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
  }
  function drawFittings(c, m, p) {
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
  function drawMachineTop(c, m, p, aim, scale = 0, push = 0, sway2 = 0) {
    const look = m.spec ?? m.key;
    if (m.key === "crane") return drawCrane(c, m.spec, p, aim, JIB, 1);
    const box = TOP_BOX[look];
    if (!box) return;
    const plunger = look === "charge";
    const turn = plunger ? 0 : aim + sway2;
    const x = p.x + (plunger ? 0 : Math.cos(turn) * push);
    const y = p.y + PIVOT + (plunger ? 1 + push * 0.6 : Math.sin(turn) * push);
    if (scale > 0) {
      const [step3, at2] = nearest(turn);
      const far = Math.hypot(Math.max(-box.x, box.x + box.w), Math.max(-box.y, box.y + box.h));
      return stamp(c, scale, `top|${look}|${step3}`, x, y, { x: -far, y: -far, w: 2 * far, h: 2 * far, loose: true }, (k) => {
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
  function drawBrakeRods(c, spec, p, grip) {
    const big = spec === "clasp";
    const far = (big ? 13 : 11) + 6 * grip;
    const y = p.y + PIVOT;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const [w, h] = dx ? [5, 12] : [12, 5];
      c.fillStyle = C.navy;
      c.fillRect(p.x + dx * far - w / 2 - 1, y + dy * far - h / 2 - 1, w + 2, h + 2);
      c.fillStyle = big ? C.red : C.cream;
      c.fillRect(p.x + dx * far - w / 2, y + dy * far - h / 2, w, h);
    }
    disc(c, p.x - 1, y - 1, (big ? 4 : 3) + 2.5 * grip, grip > 0.5 ? C.brass : C.navy);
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
      const [step3, at3] = nearest(aim);
      return stamp(c, scale, `crane|${spec}|${step3}`, p.x, p.y, { x: -50, y: -50, w: 114, h: 114, loose: true }, (k) => drawCrane(k, spec, { x: 0, y: 0 }, at3, JIB, 1));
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
      const line3 = () => {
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
      line3();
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
      const [step3, turn] = nearest(ang);
      return stamp(c, scale, `cap|${step3}`, at2.x, at2.y, { x: -12, y: -12, w: 24, h: 24 }, (k) => drawCap(k, { x: 0, y: 0 }, turn));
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
  var POP_FONT = '700 20px "Barlow Condensed", "Arial Narrow", sans-serif';
  var POP_INK = "#14252D";
  var POP_CREAM = "#FFF6DC";
  var POP_LOSS_IN = "#d96a5a";
  var POP_LOSS_OUT = "#FF5A3C";
  function drawPop(ctx2, p) {
    ctx2.globalAlpha = Math.min(1, p.life * 3);
    ctx2.font = POP_FONT;
    ctx2.textAlign = "center";
    ctx2.lineJoin = "round";
    ctx2.lineWidth = p.name ? 6 : 4;
    ctx2.strokeStyle = POP_INK;
    ctx2.strokeText(p.text, p.x, p.y);
    ctx2.fillStyle = p.colour === POP_LOSS_IN ? POP_LOSS_OUT : p.name ? p.colour : POP_CREAM;
    ctx2.fillText(p.text, p.x, p.y);
    ctx2.globalAlpha = 1;
  }
  function drawLink(c, a, b, strong) {
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    const half = strong ? 11 : 7;
    c.save();
    c.translate(mid.x, mid.y);
    c.rotate(ang);
    c.lineCap = "round";
    for (const [colour, more] of [["#0b161b", 4], [strong ? C.brass : C.cream, 0]]) {
      c.strokeStyle = colour;
      c.fillStyle = colour;
      c.lineWidth = (strong ? 5 : 3) + more;
      c.beginPath();
      c.moveTo(-half, 0);
      c.lineTo(half, 0);
      c.stroke();
      if (strong) for (const x of [-half, half]) {
        c.beginPath();
        c.arc(x, 0, 4 + more / 2, 0, Math.PI * 2);
        c.fill();
      }
    }
    c.restore();
  }
  function drawStripe(c, p) {
    for (const [colour, width] of [["#0b161b", 8], [C.brass, 4]]) {
      c.strokeStyle = colour;
      c.lineWidth = width;
      c.beginPath();
      c.arc(p.x, p.y, 23, Math.PI * 0.22, Math.PI * 0.78);
      c.stroke();
    }
  }

  // src/fx.ts
  var spread = (m) => m.kind === "bang" ? m.r + 8 : m.kind === "halt" ? 190 : m.kind === "wreck" ? m.wagon === "loco" ? 104 : 92 : 56;
  var out = (age, len) => 1 - (1 - Math.min(1, age / len)) ** 2.4;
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
  function shower(c, at2, age, n, far, len, way, wide, tones, seed2) {
    if (age > len) return;
    const t = out(age, len);
    c.lineCap = "round";
    for (const [colour, more] of [[tones[0], 1.8], [tones[1], 0]]) {
      c.strokeStyle = colour;
      c.lineWidth = 2.6 * (1 - t) + 0.7 + more * (1 - t);
      c.beginPath();
      for (let i = 0; i < n; i += 1) {
        const a = way + wide * (2 * hash(seed2 + i, 3) - 1);
        const r = far * (0.45 + 0.55 * hash(seed2 + i, 4));
        c.moveTo(at2.x + Math.cos(a) * r * t * 0.55, at2.y + Math.sin(a) * r * t * 0.55);
        c.lineTo(at2.x + Math.cos(a) * r * t, at2.y + Math.sin(a) * r * t);
      }
      c.stroke();
    }
  }
  function flash(c, at2, age, r, len = 0.07) {
    if (age > len) return;
    c.fillStyle = "#FFF8E2";
    c.beginPath();
    for (let i = 0; i < 12; i += 1) {
      const a = i * Math.PI / 6;
      const far = i % 2 ? r * 0.5 : r;
      c.lineTo(at2.x + Math.cos(a) * far, at2.y + Math.sin(a) * far);
    }
    c.fill();
  }
  function shards(c, at2, age, way, seed2) {
    const len = 0.45;
    if (age > len) return;
    const t = out(age, len);
    c.globalAlpha = Math.min(1, (len - age) * 7);
    for (let i = 0; i < 5; i += 1) {
      const a = way + 1.5 * (i / 2 - 1) + 0.5 * (hash(seed2, i) - 0.5);
      const far = 10 + (24 + 12 * hash(seed2 + 1, i)) * t;
      c.save();
      c.translate(at2.x + Math.cos(a) * far, at2.y + Math.sin(a) * far);
      c.rotate(a + t * 6 * (hash(seed2 + 2, i) - 0.5));
      c.fillStyle = C.navy;
      c.fillRect(-5, -3.5, 10, 7);
      c.fillStyle = i % 2 ? "#C3CED3" : "#F2F6F7";
      c.fillRect(-4, -2.5, 8, 5);
      c.restore();
    }
    c.globalAlpha = 1;
  }
  function chevron(c, at2, way, size) {
    c.lineCap = "round";
    c.lineJoin = "round";
    for (const [colour, width] of [["#14252D", 8], ["#F2B632", 4.5]]) {
      c.strokeStyle = colour;
      c.lineWidth = width;
      c.beginPath();
      for (const [x, y] of [[-size * 0.6, -size], [size * 0.5, 0], [-size * 0.6, size]]) {
        c.lineTo(at2.x + Math.cos(way) * x - Math.sin(way) * y, at2.y + Math.sin(way) * x + Math.cos(way) * y);
      }
      c.stroke();
    }
  }
  function drawJaws(c, at2, half, ang, open2) {
    c.save();
    c.translate(at2.x, at2.y);
    c.rotate(ang);
    c.lineCap = "square";
    c.lineJoin = "miter";
    for (const [colour, width] of [["#14252D", 7], [C.red, 4]]) {
      c.strokeStyle = colour;
      c.lineWidth = width;
      c.beginPath();
      for (const side of [-1, 1]) {
        const x = side * (half + 5 + 12 * open2);
        c.moveTo(x - side * 7, -13);
        c.lineTo(x, -13);
        c.lineTo(x, 13);
        c.lineTo(x - side * 7, 13);
      }
      c.stroke();
    }
    c.restore();
  }
  function star(c, at2, r) {
    c.beginPath();
    for (let i = 0; i < 16; i++) {
      const far = i % 4 === 0 ? r : i % 2 === 0 ? r * 0.72 : r * 0.36;
      const a = i * Math.PI / 8 - Math.PI / 2;
      c.lineTo(at2.x + Math.cos(a) * far, at2.y + Math.sin(a) * far);
    }
    c.closePath();
    c.lineJoin = "round";
    c.strokeStyle = "#14252D";
    c.lineWidth = 4;
    c.stroke();
    c.fillStyle = C.brass;
    c.fill();
  }
  function drawHurry(c, p, beat) {
    const x = p.x + 22;
    const lift = beat === 0 ? 0 : 3 * Math.abs(Math.sin(beat * 5));
    c.lineCap = "round";
    c.lineJoin = "round";
    for (const [colour, width] of [["#14252D", 7], [C.brass, 3.5]]) {
      c.strokeStyle = colour;
      c.lineWidth = width;
      c.beginPath();
      for (const y of [p.y - 12 - lift, p.y - 4 - lift]) {
        c.moveTo(x - 5, y + 5);
        c.lineTo(x, y);
        c.lineTo(x + 5, y + 5);
      }
      c.stroke();
    }
  }
  function stillMark(c, at2, m, way) {
    if (m.kind === "boost") {
      if (m.age < 0.3) star(c, at2, 20);
      return;
    }
    if (m.age > 0.2 || m.kind === "lay") return;
    const { power, glance } = hardest(m);
    c.fillStyle = m.kind === "bang" ? "rgba(245,233,207,0.45)" : "rgba(245,233,207,0.75)";
    if (glance && m.kind !== "bang") return c.fillRect(at2.x - 7, at2.y - 2, 14, 4);
    const r = m.hits.length > 0 ? 6 + 9 * power : 10;
    if (m.kind === "derail") return chevron(c, at2, way, 9);
    if (m.kind === "thud" || m.kind === "set") return c.fillRect(at2.x - r, at2.y - r, 2 * r, 2 * r);
    c.beginPath();
    c.arc(at2.x, at2.y, m.kind === "bang" ? m.r : r, 0, Math.PI * 2);
    c.fill();
    if (m.kind === "bang") ring(c, at2, m.r, 3, C.red);
  }
  function drawHeat(c, at2, half, ang, flicker) {
    c.save();
    c.translate(at2.x, at2.y);
    c.rotate(ang);
    for (const [x, y, k] of [[-half * 0.6, -13, 0], [half * 0.6, -13, 1], [-half * 0.6, 13, 2], [half * 0.6, 13, 3]]) {
      const r = 4.4 + 1.6 * Math.sin(flicker * 13 + k * 1.9);
      c.fillStyle = "#D2452F";
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
      c.fillStyle = "#FFD36B";
      c.beginPath();
      c.arc(x, y, r * 0.5, 0, 7);
      c.fill();
    }
    c.restore();
  }
  function drawStop(c, at2, alpha) {
    c.globalAlpha = alpha;
    c.fillStyle = C.red;
    c.beginPath();
    for (let i = 0; i < 8; i += 1) c.lineTo(at2.x + 13 * Math.cos(Math.PI / 8 + i * Math.PI / 4), at2.y + 13 * Math.sin(Math.PI / 8 + i * Math.PI / 4));
    c.fill();
    c.fillStyle = C.cream;
    c.fillRect(at2.x - 7.5, at2.y - 2.5, 15, 5);
    c.globalAlpha = 1;
  }
  function strikeMark(c, at2, m, way, room2, seed2) {
    const { age } = m;
    const { power, glance, cracked } = hardest(m);
    if (glance) {
      shower(c, at2, age, 3, 26, 0.2, way + (seed2 % 2 ? 1.1 : -1.1), 0.25, ["#5B6A72", "#F2F6F7"], seed2);
    } else if (m.look === "clasp") {
      for (const side of [-1, 1]) shower(c, at2, age, Math.round(5 * room2), 22 + 10 * power, 0.24, way + side * (Math.PI / 2), 0.5, ["#A53323", "#FFE7A3"], seed2 + side);
    } else {
      const p = m.hits.length > 0 ? power : 0.15;
      flash(c, at2, age, 9 + 15 * p);
      shower(c, at2, age, Math.round((5 + 10 * p) * room2), 24 + 28 * p, 0.2 + 0.14 * p, way, 0.85, ["#B9551F", "#FFF0B8"], seed2);
      if (p > 0.6 && age < 0.2) {
        c.globalAlpha = 1 - age / 0.2;
        ring(c, at2, 10 + 24 * out(age, 0.2), 3, "#FFF8E2");
        c.globalAlpha = 1;
      }
    }
    if (cracked) shards(c, at2, age, way, seed2);
  }
  function weightMark(c, at2, m, scene, room2, seed2) {
    const { age } = m;
    const { power, glance, cracked } = hardest(m);
    const ball = m.look === "ball";
    if (m.look === "grab") {
      if (age < 0.36) {
        const t = out(age, 0.36);
        const rail = scene.rail ?? 0;
        c.fillStyle = "#F3E3C0";
        c.globalAlpha = 0.85 * (1 - age / 0.36);
        for (const side of [-1, 1]) for (const off of [-1, 1]) for (let i = 1; i < 4; i += 1) {
          const [x, y] = [side * (14 + 9 * i * t), off * (12 + 3 * t)];
          c.beginPath();
          c.arc(at2.x + Math.cos(rail) * x - Math.sin(rail) * y, at2.y + Math.sin(rail) * x + Math.cos(rail) * y, (6 - i) * (0.5 + 0.5 * t), 0, Math.PI * 2);
          c.fill();
        }
        c.globalAlpha = 1;
      }
      return;
    }
    const p = glance ? 0 : m.hits.length > 0 ? power : 0.3;
    const len = 0.24 + 0.12 * p;
    const far = glance ? 20 : (ball ? 34 : 26) + 12 * p;
    if (!glance) puffs(c, at2, age, 0.45, Math.round((ball ? 9 : 7) * room2), far - 6, 6 + 4 * p, "#F3E3C0", seed2);
    if (age < len) {
      c.globalAlpha = 1 - (age / len) ** 2;
      const r = 11 + (far - 11) * out(age, len);
      ring(c, at2, r, (glance ? 2.5 : (ball ? 7 : 5) + 2 * p) * (1 - 0.6 * (age / len)), C.navy);
      ring(c, at2, r, (glance ? 1.2 : (ball ? 4.5 : 3) + 1.5 * p) * (1 - 0.6 * (age / len)), "#FFF8E2");
      c.globalAlpha = 1;
    }
    if (cracked) shards(c, at2, age, 0.4, seed2);
  }
  function bangMark(c, at2, m, room2, seed2) {
    const { age } = m;
    const big = m.look === "charge";
    const { power } = hardest(m);
    const quick = big ? 0.2 : 0.13;
    const grow = out(age, quick);
    const fade2 = age < quick ? 1 : Math.max(0, 1 - (age - quick) / 0.28);
    if (fade2 > 0) {
      c.globalAlpha = fade2 * (0.3 + 0.2 * power);
      c.fillStyle = age < 0.07 ? "#FFFFFF" : "#FFD98A";
      c.beginPath();
      c.arc(at2.x, at2.y, m.r * grow, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = fade2;
      ring(c, at2, m.r * grow, big ? 5 : 3, C.red);
      if (big) ring(c, at2, m.r * 0.62 * out(Math.max(0, age - 0.05), quick), 4, "#FFF8E2");
      c.globalAlpha = 1;
    }
    flash(c, at2, age, (big ? 30 : 17) * (0.7 + 0.5 * power), big ? 0.12 : 0.08);
    shower(c, at2, age, Math.round((big ? 14 : 8) * room2), m.r * 0.95, 0.24, 0, Math.PI, [C.redDim, "#FFF0B8"], seed2);
    if (big) puffs(c, at2, Math.max(0, age - 0.08), 0.5, Math.round(8 * room2), m.r * 0.62, m.r * 0.2, C.cream, seed2);
    else puffs(c, at2, Math.max(0, age - 0.05), 0.36, Math.round(5 * room2), m.r * 0.5, m.r * 0.16, C.cream, seed2);
  }
  function drawMark(c, at2, m, reduced2, scene = {}) {
    const way = scene.way ?? -0.7;
    const room2 = scene.room ?? 1;
    if (reduced2) return stillMark(c, at2, m, way);
    const { age } = m;
    if (m.kind === "stop") return drawStop(c, { x: at2.x, y: at2.y - 24 - 6 * out(age, 0.2) }, age < 0.45 ? 1 : Math.max(0, 1 - (age - 0.45) / 0.25));
    if (m.kind === "halt") {
      c.globalAlpha = Math.max(0, 1 - age / 0.7);
      ring(c, at2, 30 + 150 * out(age, 0.7), 6, C.red);
      c.globalAlpha = 1;
      return;
    }
    if (m.kind === "boost") {
      if (age < 0.4) {
        c.globalAlpha = Math.min(1, (0.4 - age) / 0.15);
        star(c, at2, 12 + 14 * out(age, 0.14));
        c.globalAlpha = 1;
      }
      return;
    }
    const seed2 = Math.round(m.x * 3 + m.y * 7);
    if (m.kind === "spark") strikeMark(c, at2, m, way, room2, seed2);
    if (m.kind === "derail") {
      strikeMark(c, at2, m, way, room2, seed2);
      if (age < 0.3 && !hardest(m).glance) chevron(c, { x: at2.x + Math.cos(way) * 26 * out(age, 0.12), y: at2.y + Math.sin(way) * 26 * out(age, 0.12) }, way, 9);
    }
    if (m.kind === "thud" || m.kind === "set") weightMark(c, at2, m, scene, room2, seed2);
    if (m.kind === "lay" && age < 0.14) ring(c, at2, 20 - 12 * (age / 0.14), 2.5, C.red);
    if (m.kind === "build") puffs(c, at2, age, 0.4, 9, 32, 6, "#EBD9B4", seed2);
    if (m.kind === "bang") bangMark(c, at2, m, room2, seed2);
    if (m.kind === "wreck") {
      flash(c, at2, age, 30, 0.08);
      if (age < 0.26) {
        c.globalAlpha = 1 - age / 0.26;
        ring(c, at2, 14 + 42 * out(age, 0.26), 4, "#FFF8E2");
        c.globalAlpha = 1;
      }
      puffs(c, at2, age, 0.4, 5, 24, 13, C.cream, seed2);
      const on = m.wagon === "loco" ? 30 * out(age, 0.5) : 20 * out(age, 0.4);
      pieces(c, scene.rolling ? { x: at2.x + scene.rolling.x * on, y: at2.y + scene.rolling.y * on } : at2, age, m, seed2);
    }
  }

  // src/works.ts
  var WORK_ROOM = 48;
  var SLATE = 0.12;
  var FITTED = 0.25;
  var WORKING = 0.38;
  var DUST = "#EBD9B4";
  function lifted(c, p, size, alpha, draw) {
    if (alpha <= 0) return;
    c.save();
    c.globalAlpha *= alpha;
    c.translate(p.x, p.y);
    c.scale(size, size);
    c.translate(-p.x, -p.y);
    draw();
    c.restore();
  }
  function shade(c, p, half, up) {
    c.fillStyle = C.shadow;
    c.globalAlpha = 0.5 * (1 - 0.5 * up);
    c.beginPath();
    c.roundRect(p.x - half + 14 * up, p.y - half + 14 * up, half * 2, half * 2, 6);
    c.fill();
    c.globalAlpha = 1;
  }
  function working(c, m, p, aim, k) {
    if (m.key === "crane") return drawCrane(c, m.spec, p, aim - 1.5 * (1 - easeOut(k)), 6 + (JIB - 6) * easeOut(k), k < 0.9 ? null : 1);
    if (m.key === "brake") {
      if (m.spec !== "sand" && k > 0 && k < 1) drawBrakeRods(c, m.spec, p, Math.sin(k * Math.PI));
      return;
    }
    const look = m.spec ?? m.key;
    if (look === "shoe" || look === "twin" || look === "derail") {
      const back = 24 * (1 - falling(k));
      lifted(c, p, 1, Math.min(1, k * 4), () => drawMachineTop(c, m, { x: p.x - Math.cos(aim) * back, y: p.y - Math.sin(aim) * back }, aim));
      return;
    }
    lifted(c, { x: p.x, y: p.y + PIVOT }, 1.6 - 0.6 * falling(k), Math.min(1, k * 4), () => drawMachineTop(c, m, p, aim + (look === "charge" ? 0 : 4.5 * (1 - easeOut(k)))));
  }
  function bolts(c, p, t) {
    for (const [i, [x, y]] of [[-17, -17], [17, 17], [17, -17], [-17, 17]].entries()) {
      const k = part(t, i * 0.03, i * 0.03 + 0.09);
      if (k <= 0 || k >= 1) continue;
      c.fillStyle = k < 0.5 ? C.cream : C.brass;
      c.beginPath();
      c.arc(p.x + x, p.y + y, 4.5 * (1 - k) + 1, 0, Math.PI * 2);
      c.fill();
    }
  }
  function bar(c, m, p, t) {
    const k = part(t, 0, 0.16);
    if (k >= 1) return;
    const x = p.x - 12 + (m.level - 1) * 8;
    const grow = 1 + 1.3 * (1 - easeOut(k));
    c.fillStyle = k < 0.45 ? "#FFF8E2" : C.brass;
    c.fillRect(x - 3 * grow, p.y + 17 - 1.5 * grow, 6 * grow, 3 * grow);
  }
  var extras = (c, m, p, veteran) => {
    if (m.aim) drawBadge(c, m.aim, p);
    if (veteran) drawStripe(c, p);
  };
  function drawWorkBase(c, w, p, veteran) {
    const { age: t, m } = w;
    if (w.kind === "raise") {
      const down = falling(t / SLATE);
      if (down < 1) shade(c, p, 21, 1 - down);
      if (t > SLATE) puffs(c, p, t - SLATE, 0.3, 9, 31, 6, DUST, m.id * 7);
      lifted(c, p, 1.34 - 0.34 * down - 0.05 * settling(t - SLATE), 0.55 + 0.45 * down, () => drawSlate(c, m, p));
      const k2 = part(t, 0.1, FITTED);
      lifted(c, p, 1.5 - 0.5 * falling(k2) - 0.07 * settling(t - FITTED), Math.min(1, k2 * 3), () => drawFittings(c, m, p));
      if (t > WORKING) extras(c, m, p, veteran);
      return;
    }
    if (w.kind === "better") {
      if (t > 0.16) puffs(c, p, t - 0.16, 0.2, 7, 29, 5, DUST, m.id * 7 + m.level);
      lifted(c, p, 1 - 0.05 * settling(t - 0.16), 1, () => drawSlate(c, t < 0.16 && w.was ? w.was : m, p));
      lifted(c, p, hop(t), 1, () => drawFittings(c, m, p));
      if (t > 0.16) bar(c, m, p, t - 0.16);
      return extras(c, m, p, veteran);
    }
    if (w.kind === "turn") {
      const old = w.was;
      const after = t > 0.16;
      lifted(c, p, 1 - 0.06 * settling(t - 0.3), 1, () => drawSlate(c, after ? m : old, p));
      if (after) {
        const k2 = part(t, 0.16, 0.3);
        lifted(c, p, 1.55 - 0.55 * falling(k2), Math.min(1, k2 * 3), () => drawFittings(c, m, p));
        if (t > 0.3) puffs(c, p, t - 0.3, 0.2, 9, 32, 6, DUST, m.id * 7 + 3);
      }
      return extras(c, m, p, veteran);
    }
    const k = part(t, 0.1, WORK_SECONDS.gone);
    if (t > 0.1) puffs(c, p, t - 0.1, 0.24, 7, 26, 5, DUST, m.id * 7 + 5);
    lifted(c, p, 1 - 0.35 * easeOut(k), 1 - k, () => drawSlate(c, m, p));
  }
  var hop = (t) => t < 0.16 ? 1 + 0.2 * Math.sin((t / 0.16) ** 0.7 * Math.PI) : 1 - 0.08 * settling(t - 0.16);
  function drawWorkTop(c, w, p, aim) {
    const { age: t, m } = w;
    if (w.kind === "raise") {
      if (t > 0.18) working(c, m, p, aim, m.key === "brake" ? part(t, 0.2, BUILD - 0.06) : part(t, 0.18, WORKING));
      if (t > WORKING && t < WORKING + 0.1 && m.key !== "brake") ring(c, p, 16 + 12 * part(t, WORKING, WORKING + 0.1), 2, "rgba(255,248,226,0.6)");
      return bolts(c, p, t - 0.33);
    }
    if (w.kind === "better") {
      lifted(c, p, hop(t), 1, () => working(c, m, p, aim, 1));
      if (t > 0.16 && t < 0.28) ring(c, p, 20 + 12 * part(t, 0.16, 0.28), 3 * (1 - part(t, 0.16, 0.28)) + 0.5, C.brass);
      return;
    }
    if (w.kind === "turn") {
      const up2 = part(t, 0, 0.2);
      if (up2 < 1) lifted(c, p, 1 + 0.55 * easeOut(up2), 1 - up2, () => {
        drawFittings(c, w.was, p);
        working(c, w.was, p, aim, 1);
      });
      if (t > 0.24) working(c, m, p, aim, part(t, 0.24, 0.4));
      if (t > 0.3 && t < 0.46) {
        c.globalAlpha = 1 - part(t, 0.3, 0.46);
        ring(c, p, 24 + 16 * easeOut(part(t, 0.3, 0.46)), 4, C.brass);
        c.globalAlpha = 1;
      }
      return bolts(c, p, t - 0.32);
    }
    const up = part(t, 0, 0.2);
    if (up < 1) lifted(c, p, 1 + 0.5 * easeOut(up), 1 - up, () => {
      drawFittings(c, m, p);
      working(c, m, p, aim, 1);
    });
    for (let i = 0; i < 3; i += 1) {
      const k = part(t, 0.06 + i * 0.04, 0.26 + i * 0.04);
      if (k <= 0 || k >= 1) continue;
      c.globalAlpha = 1 - falling(k);
      c.fillStyle = C.brass;
      c.beginPath();
      c.arc(p.x - 9 + i * 9, p.y - 26 * easeOut(k), 4, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = 1;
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
  var MOST_SHOVED = 3;
  var MOST_STOPS = 3;
  var STUNNED = 2;
  var SWING_REACH = 0.95;
  var SKIP_REACH = 1.8;
  var CHAIN_REACH = 1.25;
  var ECHO_AFTER = 0.55;
  var BURN = 0.45;
  var FLASH_AT = 0.05;
  var FLASH_REACH = 1;
  var SMOKE_SPEED = 0.6;
  var DRAG_SPEED = 0.65;
  var BELL_HOLD = 1;
  var SIGNAL_AT = 3.5;
  var LOCO_LESSON = 14;
  var BRAKE_LESSON = 0.45;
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
    const { leg } = state2;
    const grade = wave + (leg?.grade ?? 0);
    const hp = Math.round(spec.hp * hpMulForWave(grade) * fieldOf(state2.yard).yard.hp * (golden ? 3 : 1) * (leg?.hp ?? ENDLESS_HP));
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
      sheltered: false,
      heldUntil: 0,
      heldBy: [],
      lifts: 0,
      lift: null,
      by: 0,
      dealt: {},
      heat: 0,
      pressed: false,
      dragUntil: 0,
      shoved: 0,
      last: null,
      bounty: 1,
      squeezed: false,
      stops: 0,
      bangedAt: -Infinity
    };
    state2.nextId += 1;
    state2.wagons.push(w);
    return w;
  }
  function introduce(state2, key) {
    if (state2.seen.includes(key)) return;
    state2.seen.push(key);
    state2.told = `${WAGONS[key].name}: ${WAGONS[key].brief}`;
    state2.waiting.wagon = state2.told;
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
    const r = reachOf(state2, m) * TILE;
    return state2.wagons.filter((w) => open(state2, w) && apart(p, spot(state2, w)) <= r).sort((a, b) => toGo(state2, a) - toGo(state2, b));
  }
  var engineAlone = (state2) => state2.phase === "wave" && allSent(state2) && state2.sinceOut !== null && state2.shots.length === 0 && state2.wagons.length > 0 && state2.wagons.every((w) => w.key === "loco") && state2.machines.every((m) => inReach(state2, m).length === 0);
  var VANS = { mail: 4, powder: 3, shop: 2, oil: 1 };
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
        return by((w) => VANS[w.key] ?? 0);
      case "crowd": {
        const r = (statsOf(m, state2.rules).splash ?? 0) * TILE;
        const standing2 = state2.wagons.filter((w) => open(state2, w)).map((w) => spot(state2, w));
        const score = new Map(near.map((w) => [w, standing2.filter((q) => apart(q, spot(state2, w)) <= r).length]));
        return by((w) => score.get(w) ?? 0);
      }
      default:
        return near;
    }
  }
  function pickTargets(state2, m) {
    const stats = statsOf(m, state2.rules);
    let near = inReach(state2, m);
    if (stats.haul) near = near.filter((w) => canLift(state2, m, w));
    if (stats.hold) near = near.filter((w) => w.key !== "mail" && (!w.oiled || state2.rules.grip === 1) && (w.key !== "loco" || state2.rules.vice) && !w.heldBy.includes(m.id));
    return sortByAim(state2, m, near).slice(0, stats.targets ?? 1);
  }
  function wear(state2, w, amount, by) {
    if (w.hp <= 0) return 0;
    const done = Math.min(w.hp, amount);
    w.hp -= done;
    w.by = by;
    const m = machineById(state2, by);
    if (!m) return 0;
    m.work += done;
    w.dealt[m.key] = (w.dealt[m.key] ?? 0) + done;
    return done;
  }
  var caught = (state2, w) => w.slow < 0.95 || state2.elapsed < w.heldUntil;
  var GLANCE = 0.35;
  var HARD = 0.34;
  function note(m, w, before2, weight2, cracked = false) {
    const lost = before2 - w.hp;
    if (before2 <= 0) return;
    const glance = w.hp > 0 && lost < GLANCE * weight2 && lost < 0.2 * w.maxHp;
    m.hits.push({ id: w.id, power: w.hp <= 0 ? 1 : Math.min(1, Math.sqrt(lost / w.maxHp / HARD)), glance, cracked });
  }
  var made = (state2, by) => {
    const m = machineById(state2, by);
    return m ? { by, look: m.spec ?? m.key, from: machinePoint(m) } : { by };
  };
  function hurt(state2, w, amount, by) {
    let hit = Math.max(1, amount);
    if (w.sheltered) hit *= SHELTERED;
    if (w.key === "ghost" && !caught(state2, w)) hit *= GHOSTLY;
    if (w.key === "straw") hit = Math.min(hit, w.maxHp / STRAW_HITS);
    return wear(state2, w, hit, by);
  }
  var beside = (state2, m) => state2.machines.filter((o) => o !== m && Math.abs(o.cell.col - m.cell.col) <= 1 && Math.abs(o.cell.row - m.cell.row) <= 1);
  var holds = (state2, brake, w) => (statsOf(brake, state2.rules).slow ? w.slow < 0.95 : state2.elapsed < w.heldUntil && w.heldBy.includes(brake.id)) && apart(machinePoint(brake), spot(state2, w)) <= reachOf(state2, brake) * TILE;
  function commonest(state2) {
    let best2 = null;
    for (const m of state2.machines) {
      const n = state2.machines.filter((o) => o.key === m.key).length;
      if (!best2 || n > best2.n) best2 = { key: m.key, n };
    }
    return best2;
  }
  function hurries(state2, m) {
    const { rules } = state2;
    const list = [];
    if (rules.rush > 0 && state2.elapsed < state2.rushUntil) list.push(["rush", rules.rush]);
    if (rules.head > 0 && state2.head > 0) list.push(["head", rules.head * state2.head]);
    if (rules.elbow > 0 || rules.alone > 0 || rules.coupled > 0) {
      const near = beside(state2, m);
      if (rules.elbow > 0 && near.length > 0) list.push(["elbow", rules.elbow * Math.min(5, near.length)]);
      if (rules.alone > 0 && near.length === 0) list.push(["alone", rules.alone]);
      if (rules.coupled > 0 && near.some((o) => o.key !== m.key)) list.push(["coupled", rules.coupled]);
    }
    if (rules.hold > 0 && m.key === "crane") {
      const brake = partner(state2, m, "hold");
      if (brake && state2.wagons.some((w) => open(state2, w) && holds(state2, brake, w))) list.push(["hold", rules.hold]);
    }
    return list;
  }
  function weights(state2, w, m, how) {
    const { rules } = state2;
    const list = [];
    if (rules.veteran > 0 && m.wrecks >= VETERAN) list.push(["veteran", rules.veteran]);
    if (rules.across > 0 && linksOf(state2).across.has(m.id)) list.push(["across", rules.across]);
    if (rules.weight > 0 && how === "crane" && state2.elapsed - w.bangedAt <= STUNNED && partner(state2, m, "weight")) list.push(["weight", rules.weight]);
    if (rules.sanded > 0 && m.key === "shoe" && how === "blow") {
      const brake = partner(state2, m, "sanded");
      if (brake && holds(state2, brake, w)) list.push(["sanded", rules.sanded]);
    }
    return list;
  }
  function pace(state2, m) {
    const { rules } = state2;
    if (rules === PLAIN) return 1;
    let more = 0;
    if (rules.rack > 0 && m.key === "shoe") more += rules.rack * beside(state2, m).filter((o) => o.key === "shoe").length;
    if (rules.mixed > 0 && MACHINE_ORDER.every((key) => state2.machines.some((o) => o.key === key))) more += rules.mixed;
    if (rules.lamp > 0 && !lit(state2, m.cell)) more -= rules.lamp;
    return hurries(state2, m).reduce((sum, [, share]) => sum + share, 1 + more);
  }
  function force(state2, w, m, how, helped) {
    const { rules } = state2;
    let more = 0;
    if (w.slow < 0.95) more += rules.squeal + (how === "bang" ? rules.packed : 0);
    if (w.pressed) more += rules.jam;
    if (w.hp >= w.maxHp) more += rules.opening;
    if (w.hp < w.maxHp / 2) more += rules.closing;
    for (const [, share] of helped) more += share;
    if (rules.small > 0 && state2.machines.length <= rules.smallMax) more += rules.small;
    if (rules.trade > 0) {
      const top = commonest(state2);
      if (top && m) more += m.key === top.key ? rules.trade * top.n : -0.15;
    }
    return 1 + more;
  }
  function thank(state2, m, w, done, helped, all, from) {
    if (Object.keys(state2.rules.thrown).length === 0) return;
    const p = machinePoint(m);
    if (from) return credit(state2, from, done, p);
    creditOwn(state2, m, done, p);
    creditBlow(state2, done, p, helped, all);
    const quick = hurries(state2, m);
    if (quick.length > 0) creditBlow(state2, done, p, quick, pace(state2, m));
    const q = spot(state2, w);
    const { fullSet } = state2.rules;
    if (fullSet > 0 && linksOf(state2).full.has(m.id) && apart(p, q) > (reachOf(state2, m) - fullSet) * TILE) credit(state2, "fullset", done, p);
    if (helped.some(([rule]) => rule === "weight" || rule === "sanded")) mark(state2, "boost", q.x, q.y);
  }
  function blow(state2, w, dmg, by, how = "blow", pierce = 0, from) {
    if (w.hp <= 0) return;
    const { rules } = state2;
    if (rules === PLAIN) {
      hurt(state2, w, dmg - w.armor, by);
      return;
    }
    const m = machineById(state2, by);
    const helped = m ? weights(state2, w, m, how) : [];
    const all = force(state2, w, m, how, helped);
    const done = hurt(state2, w, dmg * all - Math.max(0, w.armor - pierce), by);
    if (m) thank(state2, m, w, done, helped, all, from);
    w.last = how === "blow" ? null : how;
    if (rules.rust > 0) w.armor = Math.max(0, w.armor - rules.rust);
    if (rules.flash && w.heat >= FLASH_AT * w.maxHp) flash2(state2, w, by);
  }
  function flash2(state2, w, by) {
    const dmg = w.heat * 1.5;
    w.heat = 0;
    bang(state2, spot(state2, w), { range: 0, rate: 0, dmg, splash: FLASH_REACH }, by, w.id, true);
  }
  function shove(state2, w, by) {
    if (by <= 0 || w.hp <= 0 || w.lift || w.key === "loco" || w.shoved + by > MOST_SHOVED || w.dist - by < 0.5) return;
    const behind2 = state2.wagons.filter((o) => o !== w && o.hp > 0 && o.route === w.route && o.dist < w.dist).sort((a, b) => b.dist - a.dist);
    const moved = /* @__PURE__ */ new Map([[w, w.dist - by]]);
    let last2 = w;
    for (const o of behind2) {
      const most = moved.get(last2) - room(last2.key, o.key);
      if (stands(o).dist <= most) break;
      if (o.lift || o.key === "loco") return;
      moved.set(o, most);
      last2 = o;
    }
    const field = fieldOf(state2.yard);
    if (field.routes.length > 1) {
      for (const [o, dist] of moved) {
        const blocked = state2.wagons.some((q) => {
          if (moved.has(q) || q.hp <= 0) return false;
          const d = field.onto(stands(q), o.route, POINTS_SLACK);
          return d !== null && Math.abs(d - dist) < room(o.key, q.key);
        });
        if (blocked) return;
      }
    }
    for (const [o, dist] of moved) o.dist = dist;
    w.shoved += by;
  }
  function bang(state2, at2, stats, by, under, again = false) {
    const { rules } = state2;
    const r = (stats.splash ?? 0) * TILE;
    const boom = mark(state2, "bang", at2.x, at2.y, { r, ...again ? { by } : made(state2, by), from: at2 });
    const inTurn = rules.shove > 0 ? [...state2.wagons].sort((a, b) => a.dist - b.dist) : [...state2.wagons];
    for (const w of inTurn) {
      if (!open(state2, w)) continue;
      const full = w.id === under;
      if (!full && apart(at2, spot(state2, w)) > r) continue;
      w.bangedAt = state2.elapsed;
      const before2 = w.hp;
      const weight2 = stats.dmg * (full ? 1 : rules.spread);
      blow(state2, w, weight2, by, "bang", 0, stats.from);
      note(boom, w, before2, weight2);
      if (again) continue;
      shove(state2, w, rules.shove);
      if (rules.smoke > 0) w.dragUntil = Math.max(w.dragUntil, state2.elapsed + rules.smoke);
    }
    if (rules.echo > 0 && !again) state2.echoes.push({ at: state2.elapsed + ECHO_AFTER, x: at2.x, y: at2.y, by, stats: { ...stats, dmg: stats.dmg * rules.echo } });
  }
  function tickEchoes(state2) {
    if (state2.echoes.length === 0) return;
    const due = state2.echoes.filter((e) => e.at <= state2.elapsed);
    if (due.length === 0) return;
    state2.echoes = state2.echoes.filter((e) => e.at > state2.elapsed);
    for (const e of due) bang(state2, e, e.stats, e.by, 0, true);
  }
  function land(state2, s) {
    const { stats } = s;
    if (stats.splash) return bang(state2, { x: s.tx, y: s.ty }, stats, s.by, s.targetId);
    const kind = s.kind === "crane" ? "thud" : stats.bite ? "derail" : "spark";
    const hit = mark(state2, kind, s.tx, s.ty, { ...made(state2, s.by), look: s.spec ?? s.kind, ...s.skipped ? { from: { x: s.x, y: s.y } } : {} });
    const w = state2.wagons.find((o) => o.id === s.targetId);
    if (!w || !open(state2, w)) return;
    const plate2 = w.armor;
    if (stats.crack) w.armor = Math.max(0, w.armor - stats.crack);
    if (s.kind === "crane") craneLands(state2, w, stats, s.by, hit, w.armor < plate2);
    else shoeLands(state2, w, s, hit);
  }
  var grips = (state2, w) => state2.leg ? 1 : heavyFor(w.wave);
  var shareOfWhole = (state2, w, share, by) => hurt(state2, w, w.maxHp * share * grips(state2, w) * (w.key === "loco" ? LOCO_BITE : 1), by);
  function shoeLands(state2, w, s, hit) {
    const { rules } = state2;
    const { stats, by } = s;
    if (rules.heat > 0) w.heat += stats.dmg * rules.heat;
    const before2 = w.hp;
    blow(state2, w, stats.dmg, by, "blow", rules.pierce);
    if (stats.bite) shareOfWhole(state2, w, stats.bite, by);
    note(hit, w, before2, stats.dmg);
    if (s.fourth && !s.skipped) {
      if (rules.tip > 0) {
        shareOfWhole(state2, w, rules.tip, by);
        mark(state2, "derail", s.tx, s.ty);
      }
      if (rules.chock > 0 && w.stops < MOST_STOPS && w.key !== "loco") {
        w.stops += 1;
        w.heldUntil = Math.max(w.heldUntil, state2.elapsed + rules.chock);
        mark(state2, "stop", s.tx, s.ty);
      }
    }
    if (s.cap && !s.skipped) bang(state2, spot(state2, w), s.cap, by, w.id, true);
    if (rules.skip === 0 || s.skipped) return;
    const here = spot(state2, w);
    const [next2] = state2.wagons.filter((o) => o !== w && open(state2, o)).map((o) => ({ o, d: apart(here, spot(state2, o)) })).filter(({ d }) => d <= SKIP_REACH * TILE).sort((a, b) => a.d - b.d);
    if (!next2) return;
    const q = spot(state2, next2.o);
    const less = { ...stats, dmg: stats.dmg * rules.skip, bite: stats.bite ? stats.bite * rules.skip : void 0 };
    state2.shots.push({ ...s, x: here.x, y: here.y, tx: q.x, ty: q.y, targetId: next2.o.id, stats: less, skipped: true });
  }
  function craneLands(state2, w, stats, by, hit, cracked = false) {
    const { rules } = state2;
    const at2 = spot(state2, w);
    const struck = (o, weight2, broke2 = false) => {
      const before2 = o.hp;
      blow(state2, o, weight2, by, "crane");
      note(hit, o, before2, weight2, broke2);
    };
    struck(w, stats.dmg, cracked);
    if (rules.swing > 0) {
      for (const o of state2.wagons) if (o !== w && open(state2, o) && apart(at2, spot(state2, o)) <= SWING_REACH * TILE) struck(o, stats.dmg * rules.swing);
    }
    if (rules.finish > 0) {
      for (const o of state2.wagons) {
        if (o.last !== "crane" || o.by !== by || o.hp <= 0 || o.hp >= rules.finish * o.maxHp || o.key === "loco") continue;
        hurt(state2, o, o.hp, by);
        o.bounty = 1.5;
      }
    }
    shove(state2, w, rules.haulBack);
    const m = machineById(state2, by);
    if (rules.follow && w.hp <= 0 && m) m.cooldown = 0;
  }
  var fits = (state2, w, at2) => state2.wagons.every((o) => {
    if (o === w || o.hp <= 0) return true;
    const d = fieldOf(state2.yard).onto(stands(o), at2.route, POINTS_SLACK);
    return d === null || Math.abs(d - at2.dist) >= room(o.key, w.key);
  });
  function haulTo(state2, m, w, from) {
    const stats = statsOf(m, state2.rules);
    const back = fieldOf(state2.yard).covered(m.cell, reachOf(state2, m)).find((q) => q.route === w.route && q.dist <= from - LEAST_HAUL && q.dist >= from - (stats.haul ?? 0) && fits(state2, w, q));
    return back ? back.dist : from;
  }
  var canLift = (state2, m, w) => w.key !== "loco" && w.lifts < MAX_LIFTS && haulTo(state2, m, w, w.dist) < w.dist;
  function capOf(state2, caps) {
    const stats = statsOf(caps, state2.rules);
    return { range: 0, rate: 0, dmg: stats.dmg * state2.rules.capped, splash: stats.splash, from: "capped" };
  }
  function strike(state2, m, target) {
    const stats = statsOf(m, state2.rules);
    const fourth = m.turns % 4 === 0;
    if (stats.haul) {
      target.lift = { by: m.id, from: target.dist, to: haulTo(state2, m, target, target.dist), t: 0 };
      target.lifts += 1;
      return;
    }
    const p = machinePoint(m);
    const q = spot(state2, target);
    const caps = state2.rules.capped > 0 && m.key === "shoe" && m.turns % 3 === 0 ? partner(state2, m, "capped") : void 0;
    if (stats.hold) {
      target.heldUntil = state2.elapsed + stats.hold * grips(state2, target);
      target.heldBy.push(m.id);
      const before2 = target.hp;
      blow(state2, target, stats.dmg, m.id);
      note(mark(state2, "spark", q.x, q.y, made(state2, m.id)), target, before2, stats.dmg);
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
      fall: m.key === "crane" ? FALL_SECONDS : 0,
      fourth,
      ...caps ? { cap: capOf(state2, caps) } : {}
    });
  }
  function layCap(state2, m, stats) {
    if (state2.caps.filter((c) => c.by === m.id).length >= (stats.lay ?? 0)) return false;
    const field = fieldOf(state2.yard);
    const free = field.covered(m.cell, reachOf(state2, m)).find((q) => state2.caps.every((c) => {
      const d = field.onto(c, q.route);
      return d === null || Math.abs(d - q.dist) >= CAP_SPACING;
    }));
    if (!free) return false;
    state2.caps.push({ id: state2.nextId, route: free.route, dist: free.dist, by: m.id, stats });
    const p = field.pointAt(free);
    mark(state2, "lay", p.x, p.y, made(state2, m.id));
    state2.nextId += 1;
    return true;
  }
  function act(state2, m, stats) {
    if (stats.lay) return layCap(state2, m, stats);
    const targets = pickTargets(state2, m);
    if (targets.length > 0) m.turns += 1;
    for (const w of targets) strike(state2, m, w);
    return targets.length > 0;
  }
  function brakeWagons(state2, m, stats, dt) {
    const { rules } = state2;
    const near = inReach(state2, m);
    if (rules.thrown.sprags) {
      const p = machinePoint(m);
      const was = (reachOf(state2, m) - rules.kind.brake.reach + rules.without("sprags").kind.brake.reach) * TILE;
      if (near.some((w) => apart(p, spot(state2, w)) > was)) credit(state2, "sprags", dt, p);
    }
    for (const w of near) {
      if (w.key === "mail") continue;
      const grip = (w.oiled && m.spec !== "sand" ? rules.grip : 1) * grips(state2, w);
      if (grip === 0) continue;
      const full = 1 - (1 - (stats.slow ?? 1)) * grip;
      const slow = w.key === "loco" && !rules.vice ? (1 + full) / 2 : full;
      w.slow = rules.stack ? Math.max(0.2, w.slow * slow) : Math.min(w.slow, slow);
      w.squeezed = true;
      if (rules === PLAIN) continue;
      if (rules.drag > 0) w.dragUntil = Math.max(w.dragUntil, state2.elapsed + rules.drag);
      if (rules.grind > 0) wear(state2, w, rules.grind * m.level * hpMulForWave(w.wave + (state2.leg?.grade ?? 0)) * dt, m.id);
      if (rules.oilFire && w.key === "oil") w.heat += 0.08 * w.maxHp * dt;
    }
    if (rules.bell === 0) return;
    m.bell = Math.max(0, m.bell - dt);
    const first = near.find((w) => w.key !== "mail" && (w.key !== "loco" || rules.vice) && !w.heldBy.includes(-m.id));
    if (m.bell > 0 || !first) return;
    m.bell = rules.bell;
    first.heldBy.push(-m.id);
    first.heldUntil = Math.max(first.heldUntil, state2.elapsed + BELL_HOLD);
    const q = spot(state2, first);
    mark(state2, "stop", q.x, q.y);
  }
  function tickMachines(state2, dt) {
    const { rules } = state2;
    for (const w of state2.wagons) w.slow = state2.elapsed < w.dragUntil ? rules.smoke > 0 ? SMOKE_SPEED : DRAG_SPEED : 1;
    for (const m of state2.machines) {
      const stats = statsOf(m, rules);
      if (stats.slow) brakeWagons(state2, m, stats, dt);
      m.cooldown = Math.max(0, m.cooldown - dt);
      if (stats.rate > 0 && m.cooldown === 0 && act(state2, m, stats)) m.cooldown = 1 / (stats.rate * pace(state2, m));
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
    const helpers = state2.wagons.filter((w) => (w.key === "oil" || w.key === "shop" || w.key === "plough") && w.hp > 0 && !w.lift);
    for (const w of state2.wagons) {
      const close2 = (key, reach) => helpers.some((o) => {
        if (o.key !== key) return false;
        const d = field.onto(o, w.route);
        return d !== null && Math.abs(d - w.dist) <= reach && (key === "oil" || o !== w) && (key !== "plough" || d > w.dist);
      });
      w.oiled = close2("oil", OIL_REACH);
      w.sheltered = w.key !== "loco" && w.key !== "plough" && close2("plough", SHELTER_REACH);
      if (w.hp > 0 && w.hp < w.maxHp && close2("shop", MEND_REACH)) w.hp = Math.min(w.maxHp, w.hp + w.maxHp * MEND_RATE * dt);
    }
  }
  function teach(state2, w) {
    const worth = w.key === "loco" ? LOCO_LESSON : POINTS[w.key];
    const { learned } = state2.tally;
    const all = Object.values(w.dealt).reduce((a, b) => a + b, 0);
    if (all > 0) for (const key of Object.keys(w.dealt)) learned[key] += worth * (w.dealt[key] ?? 0) / all;
    if (w.squeezed) learned.brake += worth * BRAKE_LESSON;
  }
  function wreck(state2, w) {
    const spec = WAGONS[w.key];
    const { rules } = state2;
    const at2 = spot(state2, w);
    const brass = Math.round(spec.reward * (w.golden ? 8 : 1) * w.bounty * (w.last === "crane" ? 1 + rules.salvage : 1));
    state2.brass += brass;
    state2.tally.wrecked += 1;
    const m = machineById(state2, w.by);
    if (m) {
      m.wrecks += 1;
      if (rules.veteran > 0 && m.wrecks === VETERAN) {
        const p = machinePoint(m);
        mark(state2, "build", p.x, p.y);
        news(state2, `Old hands: this ${wordsOf(m).name.toLowerCase()} has wrecked ${VETERAN} wagons and does more damage until the yard ends.`);
      }
    }
    teach(state2, w);
    mark(state2, "wreck", at2.x, at2.y, { wagon: w.key, golden: w.golden });
    pop(state2, at2, `+${brass}`, w.golden ? "#f2c14e" : "#f0e3a8");
    for (let i = 0; i < spec.carries; i += 1) roll(state2, "skate", w.wave, { route: w.route, dist: w.dist + 0.36 - i * 0.72 }, false);
    if (rules.chain > 0 && w.last === "bang") bang(state2, at2, { range: 0, rate: 0, dmg: w.maxHp * rules.chain, splash: CHAIN_REACH }, w.by, 0, true);
    if (w.key === "powder") bang(state2, at2, { range: 0, rate: 0, dmg: w.maxHp * POWDER_SHARE * grips(state2, w), splash: POWDER_REACH }, w.by, 0, true);
    if (w.golden) news(state2, `Brass skate wrecked: ${brass} brass.`);
  }
  function leak(state2, w) {
    if (state2.buffers > 0 && w.key !== "loco") {
      state2.buffers -= 1;
      const p = spot(state2, w);
      mark(state2, "stop", p.x, p.y);
      news(state2, `The buffers stopped a ${WAGONS[w.key].name.toLowerCase()}.`);
      return wreck(state2, { ...w, dist: w.dist - 1 });
    }
    const spec = WAGONS[w.key];
    const bite = biteOf(w.key, state2.rules.padding);
    state2.condition = Math.max(0, state2.condition - bite);
    state2.tally.through[w.key] = (state2.tally.through[w.key] ?? 0) + 1;
    const at2 = spot(state2, w);
    const lost = state2.trains.reduce((sum, t) => sum + t.stake, 0);
    if (lost > 0) {
      for (const t of state2.trains) t.stake = 0;
      news(state2, `${/^[aeiou]/i.test(spec.name) ? "An" : "A"} ${spec.name.toLowerCase()} got through, and with it the ${lost} brass still to come for sending early.`, "loss");
    }
    credit(state2, "sandbags", biteOf(w.key, state2.rules.without("sandbags").padding) - bite, at2);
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
    const down = mark(state2, "set", at2.x, at2.y, made(state2, lift.by));
    if (m) craneLands(state2, w, statsOf(m, state2.rules), m.id, down);
  }
  function advance(state2, w, front, dt) {
    const from = w.dist;
    let free = Infinity;
    for (const o of front) {
      const d = ahead(state2, w, o);
      if (d === null) continue;
      const gap = d - room(o.key, w.key);
      if (gap < 0.05) o.pressed = w.pressed = true;
      free = Math.min(free, gap);
    }
    w.dist += Math.max(0, Math.min(WAGONS[w.key].speed * state2.rules.speed * w.slow * dt, free));
    tripCaps(state2, w, from);
  }
  function burn(state2, w, dt) {
    const lost = Math.min(w.heat, Math.max(w.heat * BURN, 1) * dt);
    w.heat -= lost;
    if (w.heat < 0.5) w.heat = 0;
    wear(state2, w, lost, w.by);
  }
  function redSignal(state2) {
    state2.signal = false;
    state2.haltUntil = state2.elapsed + state2.rules.signal;
    const { sheds } = fieldOf(state2.yard);
    credit(state2, "redlight", state2.rules.signal - state2.rules.without("redlight").signal, sheds);
    mark(state2, "halt", sheds.x, sheds.y);
    news(state2, "Red light: all wagons stand still.", "other", "");
  }
  function tickWagons(state2, dt) {
    tickCompany(state2, dt);
    const halted = state2.elapsed < state2.haltUntil;
    for (const w of state2.wagons) {
      w.pressed = false;
      if (w.heat > 0) burn(state2, w, dt);
    }
    const order = [...state2.wagons].sort((a, b) => toGo(state2, stands(a)) - toGo(state2, stands(b)));
    const single = fieldOf(state2.yard).routes.length === 1;
    const first = order.find((w) => w.hp > 0 && !w.lift);
    if (first && !halted && state2.rules.thrown.slow) credit(state2, "slow", dt * (1 - state2.rules.speed / state2.rules.without("slow").speed), spot(state2, first));
    let front = [];
    for (const w of order) {
      if (w.lift) {
        tickLift(state2, w, dt);
        front = [w];
        continue;
      }
      if (w.hp <= 0) continue;
      if (!halted && state2.elapsed >= w.heldUntil) advance(state2, w, single ? front : state2.wagons, dt);
      front = [w];
    }
    if (state2.signal && state2.wagons.some((w) => w.hp > 0 && !w.lift && toGo(state2, w) < SIGNAL_AT)) redSignal(state2);
    const gone = state2.wagons.filter((w) => w.hp <= 0 || !w.lift && toGo(state2, w) <= 1e-6);
    if (gone.length === 0) return;
    state2.wagons = state2.wagons.filter((w) => !gone.includes(w));
    for (const w of gone) (w.hp <= 0 ? wreck : leak)(state2, w);
  }
  function tickTrace(state2, dt) {
    for (const p of state2.pops) {
      p.life -= dt;
      if (!p.name) p.y -= 22 * dt;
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
      const { rules, leg } = state2;
      const bonus = Math.floor((WAVE_BONUS_BASE + WAVE_BONUS_PER * (train.n + (leg?.grade ?? 0)) + (leg ? 0 : WAVE_BONUS_SINGLE)) * (rules.halfPay ? 0.5 : 1)) + rules.wavePay + Math.min(rules.interestMax, Math.floor(state2.brass * rules.interest));
      state2.brass += bonus + train.stake;
      state2.tally.early += train.stake;
      state2.tally.cleared = train.n;
      credit(state2, "whistle", train.stake, fieldOf(state2.yard).sheds);
      if (rules.mend > 0) mendSheds(state2, "mend", "nightshift");
      if (leg && train.n >= leg.waves) return hold(state2);
      if (!leg && train.n > state2.best) {
        state2.best = train.n;
        state2.tally.record = true;
      }
      const said2 = `Wave ${train.n} cleared${bonus > 0 ? `: ${bonus} brass` : ""}.${train.stake > 0 ? ` Nothing got through: ${train.stake} more for sending it early.` : ""}`;
      news(state2, `${said2}${state2.trains.length === 0 ? " The next one is on its way." : ""}`, "other", said2);
    }
    state2.wave += 1;
    state2.phase = "rest";
    state2.emptyAt = state2.sinceOut;
    state2.shots = [];
  }
  function hold(state2) {
    state2.tally.held = true;
    close(state2);
    state2.hint = "You defended the yard.";
  }
  function close(state2) {
    state2.phase = "over";
    state2.waiting = {};
    state2.shots = [];
    state2.echoes = [];
    state2.inspecting = null;
    state2.selected = null;
    state2.placing = null;
    state2.reading = null;
    for (const m of state2.machines) noteTop(state2, m);
  }
  function overrun(state2) {
    if (state2.condition > 0) return false;
    close(state2);
    const n = state2.tally.cleared;
    state2.hint = `The sheds are lost. ${n} ${n === 1 ? "wave" : "waves"} cleared.`;
    return true;
  }
  function step(state2, dt) {
    if (state2.paused) return;
    if (state2.phase === "over") return tickTrace(state2, dt);
    state2.elapsed += dt;
    if (state2.sinceOut !== null) state2.sinceOut += dt;
    else if (state2.phase === "rest" && state2.opens) state2.opens.left -= dt;
    if (state2.phase === "wave") {
      for (const t of state2.trains) release(state2, t, dt);
      const newest = state2.trains[state2.trains.length - 1];
      if (state2.sinceOut === null && newest.next >= newest.spawns.length) state2.sinceOut = 0;
    }
    tickMachines(state2, dt);
    if (state2.phase === "wave") {
      const flying = state2.shots;
      state2.shots = [];
      const still3 = flying.filter((s) => advanceShot(state2, s, dt));
      state2.shots = [...still3, ...state2.shots];
      tickEchoes(state2);
      tickWagons(state2, dt);
      if (!overrun(state2)) clearWaves(state2);
    }
    if (canSend(state2) && untilNext(state2) === 0) sendWave(state2, true);
    sayWaiting(state2);
    tickNames(state2);
    tickTrace(state2, dt);
  }

  // src/render.ts
  var FLEETING = /* @__PURE__ */ new Set(["rush", "head", "hold"]);
  var TURN_RATE = 8;
  var poses = /* @__PURE__ */ new Map();
  var losses = /* @__PURE__ */ new Map();
  var works = new Works();
  var rings = new Glide();
  var seen = /* @__PURE__ */ new Map();
  var arriving = [];
  var heading = /* @__PURE__ */ new WeakMap();
  var wall = 0;
  var clock = 0;
  var lastRun = "";
  var ground = null;
  var still = null;
  var groundKey = "";
  var stillKey = "";
  var before = null;
  var fade = 1;
  var patches = new Patches(1, 1);
  function sheet(old, w, h, frame2) {
    const canvas2 = old ?? document.createElement("canvas");
    canvas2.width = w;
    canvas2.height = h;
    const c = canvas2.getContext("2d", { alpha: false });
    c.setTransform(w / frame2.lw, 0, 0, h / frame2.lh, 0, 0);
    return [canvas2, c];
  }
  var centre = (cell, wide) => place2(cellCentre(cell.col, cell.row), wide);
  var runs = /* @__PURE__ */ new Map();
  function stretches(state2, cell, range, wide) {
    const field = fieldOf(state2.yard);
    const key = `${state2.yard}|${cell.col},${cell.row}|${range}|${wide}`;
    const known2 = runs.get(key);
    if (known2) return known2;
    const out2 = [];
    let last2 = null;
    for (const q of field.covered(cell, range)) {
      if (!last2 || q.route !== last2.route || q.dist - last2.dist > 0.15) out2.push({ at: [], line: [] });
      const run = out2[out2.length - 1];
      run.at.push(q);
      run.line.push(place2(railPoint(field.routes[q.route].points, q.dist), wide));
      last2 = q;
    }
    runs.set(key, out2);
    return out2;
  }
  var BRIDGE = 0.8;
  function paintBridges(c, field, wide) {
    for (const b of field.bridges()) paintTrack(c, [{ points: field.routes[b.route].points, from: b.dist - BRIDGE, to: b.dist + BRIDGE }], wide, true);
  }
  var doors = (field, wide) => field.ends().map((e) => place2(e, wide));
  function paintYard(c, field, wide, lw, lh) {
    paintGround(c, lw, lh);
    c.save();
    c.translate(BLEED, BLEED);
    for (const cell of field.plots()) paintPlot(c, centre(cell, wide), false);
    paintTrack(c, field.routes.map((r) => ({ points: r.points, from: 0, to: r.length })), wide);
    paintBridges(c, field, wide);
    const mouths = field.mouths().map((m) => ({ at: place2(m.at, wide), across: place2(m.along, wide).x !== 0 }));
    for (const box of hillBoxes(field)) paintHill(c, place2(box.a, wide), place2(box.b, wide), mouths);
    paintSheds(c, place2(field.sheds, wide), wide, doors(field, wide));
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
      const [a, b] = [place2(box.a, wide), place2(box.b, wide)];
      c.rect(a.x, a.y, b.x - a.x, b.y - a.y);
    }
    c.clip("evenodd");
    draw();
    c.restore();
  }
  var buried = (p, rx, ry, a, b) => p.x - rx > a.x && p.x + rx < b.x && p.y - ry > a.y && p.y + ry < b.y;
  function hide(ctx2, over2, wide, p, rx, ry = rx) {
    for (const box of over2) {
      const [a, b] = [place2(box.a, wide), place2(box.b, wide)];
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
      const line3 = (r) => Array.from({ length: Math.floor(r.length * 8) }, (_, k) => place2(railPoint(r.points, k / 8), wide));
      const own = line3(field.routes[route]);
      pts = field.routes.flatMap((r, i) => i === route ? [] : line3(r).filter((p) => own.every((q) => Math.hypot(p.x - q.x, p.y - q.y) > 5)));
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
    if (sent.key !== key) sent = { key, routes: planWave(dealFor(state2, nextWave(state2)), fieldOf(state2.yard).routes.length).map((s) => s.route) };
    return sent.routes[0];
  }
  function lightBox(cell, wide) {
    const a = place2({ x: (cell.col - LAMP_REACH) * TILE, y: (cell.row - LAMP_REACH) * TILE }, wide);
    const b = place2({ x: (cell.col + LAMP_REACH + 1) * TILE, y: (cell.row + LAMP_REACH + 1) * TILE }, wide);
    return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) };
  }
  function paintNight(c, state2, frame2) {
    const lamp = lampBearer(state2);
    c.fillStyle = "rgba(16,28,58,0.46)";
    c.beginPath();
    c.rect(-BLEED, -BLEED, frame2.lw, frame2.lh);
    if (lamp) {
      const box2 = lightBox(lamp.cell, frame2.wide);
      c.roundRect(box2.x, box2.y, box2.w, box2.h, 14);
    }
    c.fill("evenodd");
    if (!lamp) return;
    const p = centre(lamp.cell, frame2.wide);
    const glow = c.createRadialGradient(p.x, p.y, 8, p.x, p.y, (LAMP_REACH + 0.5) * TILE);
    glow.addColorStop(0, "rgba(255,206,110,0.42)");
    glow.addColorStop(1, "rgba(255,206,110,0.06)");
    const box = lightBox(lamp.cell, frame2.wide);
    c.fillStyle = glow;
    c.beginPath();
    c.roundRect(box.x, box.y, box.w, box.h, 14);
    c.fill();
  }
  var armed = (state2) => state2.placing !== null && state2.brass >= costOf(state2, state2.placing);
  var isVeteran = (state2, m) => state2.rules.veteran > 0 && m.wrecks >= VETERAN;
  function paintOnRails(c, state2, field, m, wide, k, mark2) {
    if (m.key !== "brake" || k <= 0) return;
    for (const s of stretches(state2, m.cell, reachOf(state2, m), wide)) {
      const cut = Math.round(s.line.length / 2 * (1 - k));
      const line3 = cut > 0 ? s.line.slice(cut, s.line.length - cut) : s.line;
      if (line3.length < 2) continue;
      mark2?.(line3);
      beneath(c, coverAt(field, s.at[0]), wide, () => m.spec === "sand" ? drawSand(c, line3) : drawBeams(c, line3, 15.5, m.spec === "clasp", otherRails(field, s.at[0].route, wide)));
    }
  }
  function keepStill(w, h) {
    const old = still;
    if (!before || before.width !== w || before.height !== h) {
      before = document.createElement("canvas");
      before.width = w;
      before.height = h;
      fade = 1;
    }
    const c = before.getContext("2d", { alpha: false });
    c.globalAlpha = easeOut(fade);
    c.drawImage(old, 0, 0);
    c.globalAlpha = 1;
    fade = 0;
  }
  function readyStill(state2, frame2, w, h, soft) {
    const { wide } = frame2;
    const field = fieldOf(state2.yard);
    const size = `${state2.yard}|${wide}|${w}|${h}`;
    const lit2 = armed(state2) ? "all" : state2.selected ? `${state2.selected.col},${state2.selected.row}` : "";
    const lamp = lampFor(state2.condition / SHED_CONDITION);
    const ready = state2.machines.filter((m) => !works.busy(m.id));
    const built = `${size}|${lit2}|${lamp}|${state2.machines.map((m) => `${m.spec ?? m.key}${m.cell.col},${m.cell.row}:${m.level}${m.aim}${works.busy(m.id)}`).join(" ")}|${state2.rules.lamp > 0}`;
    if (built === stillKey) return false;
    if (soft && still && size === groundKey) keepStill(w, h);
    else fade = 1;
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
      const picked2 = state2.selected && state2.selected.col === cell.col && state2.selected.row === cell.row;
      if ((lit2 === "all" || picked2) && !machineAt(state2, cell)) paintPlot(c, centre(cell, wide), true);
    }
    if (state2.rules.lamp > 0) paintNight(c, state2, frame2);
    const raised = (cell) => works.going.some((k) => k.kind === "raise" && k.m.cell.col === cell.col && k.m.cell.row === cell.row);
    for (const sand of [true, false]) for (const m of state2.machines) if (m.spec === "sand" === sand && !raised(m.cell)) paintOnRails(c, state2, field, m, wide, 1);
    for (const m of ready) {
      drawMachineBase(c, m, centre(m.cell, wide));
      if (m.aim) drawBadge(c, m.aim, centre(m.cell, wide));
      if (isVeteran(state2, m)) drawStripe(c, centre(m.cell, wide));
    }
    for (const l of standing(state2)) if (!raised(l.a) && !raised(l.b)) drawLink(c, centre(l.a, wide), centre(l.b, wide), l.strong);
    paintShedLamp(c, place2(field.sheds, wide), wide, lamp, doors(field, wide));
    patches = new Patches(w, h);
    stillKey = built;
    return true;
  }
  var bearing = (p, q) => Math.atan2(q.y - p.y, q.x - p.x);
  var onRails = (state2, at2, wide) => place2(railPoint(fieldOf(state2.yard).routes[at2.route].points, at2.dist), wide);
  function placedAim(state2, m, wide) {
    const [target] = pickTargets(state2, m);
    return target ? bearing(centre(m.cell, wide), onRails(state2, target, wide)) : null;
  }
  function turnTowards(from, to, max) {
    let step3 = (to - from) % (Math.PI * 2);
    if (step3 > Math.PI) step3 -= Math.PI * 2;
    if (step3 < -Math.PI) step3 += Math.PI * 2;
    return from + Math.max(-max, Math.min(max, step3));
  }
  var atRest = (p) => Math.abs(p.reach - JIB) < 0.4 && p.h > 0.98 && p.grips.every((g) => g.shut === 0);
  var poseOf = (m) => {
    let pose = poses.get(m.id);
    if (!pose) poses.set(m.id, pose = { aim: m.key === "crane" ? -0.6 : 0, reach: JIB, h: 1, grips: [] });
    return pose;
  };
  var starts = /* @__PURE__ */ new WeakMap();
  var ease = (t) => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  var hold2 = (v, most) => Math.max(18, Math.min(most - 18, v));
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
      at: { x: hold2(p.x + Math.cos(ang) * far, wide ? H : W), y: hold2(p.y + Math.sin(ang) * far, wide ? W : H) },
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
        const to = w ? onRails(state2, w, wide) : place2({ x: drop.tx, y: drop.ty }, wide);
        const k = ease(t / 0.55);
        pose.aim = from.aim + (turnTowards(from.aim, bearing(pivot, to), Infinity) - from.aim) * k;
        pose.reach = from.reach + (Math.hypot(to.x - pivot.x, to.y - pivot.y) - from.reach) * k;
        pose.h = t < 0.55 ? 1 : 1 - ((t - 0.55) / 0.45) ** 2;
        return pose;
      }
      if (dt !== Infinity && state2.marks.some((k) => k.by === m.id && k.kind === "thud" && k.age < (m.spec === "ball" ? 0.14 : 0.08))) return Object.assign(pose, { h: 0 });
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
  var pickedMachine = (state2) => state2.inspecting === null ? void 0 : machineById(state2, state2.inspecting);
  function ghostCell(state2, frame2) {
    const cell = frame2.hover ?? state2.selected;
    return shown(state2) && cell && fieldOf(state2.yard).canPlant(cell.col, cell.row) && !machineAt(state2, cell) ? cell : null;
  }
  function reaches(state2, frame2) {
    const want = /* @__PURE__ */ new Map();
    const on = (kind, cell2, range) => want.set(`${kind},${cell2.col},${cell2.row}`, range);
    if (state2.showRanges) for (const m of state2.machines) on("all", m.cell, reachOf(state2, m));
    const picked2 = pickedMachine(state2);
    if (picked2) on("all", picked2.cell, reachOf(state2, picked2));
    if (picked2 && frame2.nextRange) on("next", picked2.cell, frame2.nextRange);
    const cell = ghostCell(state2, frame2);
    const key = shown(state2);
    if (cell && key) on("all", cell, statsOf({ key, spec: null, level: 1 }, state2.rules).range);
    return want;
  }
  function paintReach(c, state2, cell, ring2, range, wide, at2, show2, solid) {
    const r = ring2 * TILE * (0.8 + 0.2 * show2);
    const p = at2(centre(cell, wide), Math.max(r, solid ? 0 : range * TILE) + 6);
    c.globalAlpha = show2;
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
    c.globalAlpha = 0.7 * show2;
    if (solid) return void (c.globalAlpha = 1);
    c.strokeStyle = C.brass;
    c.lineWidth = 5;
    c.lineCap = c.lineJoin = "round";
    for (const { line: line3 } of stretches(state2, cell, range, wide)) {
      c.beginPath();
      line3.forEach((q, i) => i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y));
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  function paintGhost(c, state2, frame2, at2) {
    const cell = ghostCell(state2, frame2);
    const key = shown(state2);
    if (!key || !cell) return;
    const ghost = { key, spec: null, level: 1 };
    if (state2.rules.lamp > 0 && state2.machines.length === 0) {
      const box = lightBox(cell, frame2.wide);
      at2({ x: box.x + box.w / 2, y: box.y + box.h / 2 }, box.w / 2 + 2, box.h / 2 + 2);
      c.fillStyle = "rgba(255,206,110,0.2)";
      c.beginPath();
      c.roundRect(box.x, box.y, box.w, box.h, 14);
      c.fill();
    }
    for (const l of linksAt(state2, cell, key)) {
      const [a, b] = [centre(l.a, frame2.wide), centre(l.b, frame2.wide)];
      at2({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, 22);
      drawLink(c, a, b, l.strong);
    }
    const p = at2(centre(cell, frame2.wide), 56);
    c.globalAlpha = 0.6;
    drawMachineBase(c, ghost, p);
    drawMachineTop(c, ghost, p, -0.6);
    c.globalAlpha = 1;
  }
  function paintMoving(ctx2, state2, reduced2, frame2, dt, passed, scale) {
    var _a;
    const { wide } = frame2;
    const field = fieldOf(state2.yard);
    onStamp((x0, y0, x1, y1) => patches.mark(x0, y0, x1, y1));
    const at2 = (p, rx, ry = rx) => {
      const x = (p.x + BLEED) * scale;
      const y = (p.y + BLEED) * scale;
      patches.mark(x - rx * scale - 1, y - ry * scale - 1, x + rx * scale + 1, y + ry * scale + 1);
      return p;
    };
    const along = (line3, r) => {
      for (let i = 1; i < line3.length; i += 1) {
        const [a, b] = [line3[i - 1], line3[i]];
        const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 14));
        for (let k = 0; k <= n; k += 1) at2({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n }, r);
      }
    };
    const round = (p, r) => {
      for (let y = -r + 5; y < r; y += 10) at2({ x: p.x, y: p.y + y }, Math.sqrt(Math.max(0, r * r - Math.max(0, Math.abs(y) - 5) ** 2)), 5);
      return p;
    };
    const busy = /* @__PURE__ */ new Map();
    for (const k of works.going) {
      if (k.kind !== "gone") busy.set(k.id, k);
      const p = at2(centre(k.m.cell, wide), WORK_ROOM);
      if (k.kind === "raise") paintOnRails(ctx2, state2, field, k.m, wide, easeOut(part(k.age, 0.22, 0.44)), (line3) => along(line3.filter((_, i) => i % 2 === 0 || i === line3.length - 1), 20));
      drawWorkBase(ctx2, k, p, isVeteran(state2, k.m));
      if (k.kind === "raise" && k.age > WORKING) for (const l of standing(state2)) {
        if (![l.a, l.b].some((c) => c.col === k.m.cell.col && c.row === k.m.cell.row)) continue;
        const [a, b] = [centre(l.a, wide), centre(l.b, wide)];
        at2({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, 22);
        drawLink(ctx2, a, b, l.strong);
      }
    }
    const struck = reduced2 ? /* @__PURE__ */ new Map() : knocks(state2.marks);
    let spare = 6;
    const live = state2.marks.filter((m) => m.age < 0.4).length;
    const room2 = live > 24 ? 0.35 : live > 12 ? 0.55 : 1;
    for (const m of state2.machines) {
      if (m.key !== "brake" || m.spec === "sand" || busy.get(m.id)?.kind === "raise") continue;
      const inside = state2.phase === "wave" ? inReach(state2, m).filter((w) => !w.oiled && w.key !== "mail") : [];
      const pose = poseOf(m);
      for (const [i, s] of stretches(state2, m.cell, reachOf(state2, m), wide).entries()) {
        const [a, b] = [s.at[0], s.at[s.at.length - 1]];
        const ids = inside.filter((w) => w.route === a.route && w.dist >= a.dist - 0.2 && w.dist <= b.dist + 0.2).map((w) => w.id);
        const grip = (_a = pose.grips)[i] ?? (_a[i] = { shut: 0, nip: 0, ids: [] });
        grip.nip = ids.some((id) => !grip.ids.includes(id)) && !reduced2 ? 1 : Math.max(0, grip.nip - dt / 0.2);
        grip.ids = ids;
        grip.shut = ids.length > 0 ? Math.min(1, grip.shut + dt / 0.09) : Math.max(0, grip.shut - dt / 0.16);
        if (grip.shut === 0) continue;
        along(s.line.filter((_, i2) => i2 % 2 === 0 || i2 === s.line.length - 1), 19);
        beneath(ctx2, coverAt(field, a), wide, () => drawBeams(ctx2, s.line, 15.5 - 3 * grip.shut - 2.2 * grip.nip, m.spec === "clasp", otherRails(field, a.route, wide)));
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
    const spot2 = /* @__PURE__ */ new Map();
    const angles = /* @__PURE__ */ new Map();
    const dragged = [];
    const beamed = new Set(state2.machines.flatMap((m) => m.key === "brake" ? poseOf(m).grips.flatMap((g) => g.ids) : []));
    const rolling = state2.wagons.filter((w) => !w.lift).sort((a, b) => a.dist - b.dist);
    for (const w of rolling) {
      const p = onRails(state2, w, wide);
      spot2.set(w.id, p);
      let ang = bearing(p, onRails(state2, { route: w.route, dist: w.dist + 0.1 }, wide));
      const half = halfLength(w.key);
      const nose = { x: Math.cos(ang) * half, y: Math.sin(ang) * half };
      const over2 = coverAt(field, w);
      if (over2.some((box) => buried(p, Math.abs(nose.x) + 26, Math.abs(nose.y) + 26, place2(box.a, wide), place2(box.b, wide)))) continue;
      const rail = ang;
      angles.set(w.id, rail);
      const q = { ...p };
      let size = 1;
      let lit2 = false;
      const blow2 = struck.get(w.id);
      if (blow2) {
        const { mark: m, hit } = blow2;
        const how = hit.glance ? 0.1 : 0.35 + 0.65 * hit.power;
        const back = knock(m.age) * how * (w.key === "loco" ? 0.6 : 1);
        if (m.kind === "thud" || m.kind === "set") size -= 0.17 * how * press(m.age);
        else if (m.from) {
          const way = m.kind === "bang" && Math.hypot(m.x - field.pointAt(w).x, m.y - field.pointAt(w).y) < 6 ? rail + (w.id % 2 ? 1.57 : -1.57) : bearing(place2(m.from, wide), p);
          q.x += Math.cos(way) * 7 * back;
          q.y += Math.sin(way) * 7 * back;
          if (m.kind === "bang") size += (m.look === "charge" ? 0.2 : 0.11) * how * press(m.age);
        }
        if (m.kind === "derail" && !hit.glance) ang += (0.2 + 0.2 * hit.power) * Math.sin(Math.min(1, m.age / 0.34) * Math.PI);
        else if (hit.power > 0.5) ang += (w.id % 2 ? 0.16 : -0.16) * back;
        lit2 = m.age < 0.07 && (hit.cracked || hit.power > 0.55);
      }
      const held2 = state2.elapsed < w.heldUntil || state2.elapsed < state2.haltUntil;
      const last2 = seen.get(w.id);
      const stopped = held2 ? last2?.held ? last2.stopped + dt : 0 : 9;
      if (held2 && !reduced2 && stopped < 0.4) {
        const run = (w.key === "loco" ? 4 : 6) * Math.exp(-8 * stopped) * Math.sin(stopped * 24);
        q.x += Math.cos(rail) * run;
        q.y += Math.sin(rail) * run;
      }
      seen.set(w.id, { w, p, ang: rail, held: held2, stopped });
      const special = (Math.abs(size - 1) > 0.015 || lit2) && spare > 0;
      if (special) spare -= 1;
      if (!reduced2 && w.slow < 0.97 && dragged.length < 10 && !(state2.elapsed < w.heldUntil)) dragged.push({ p, rail, half, much: 1 - w.slow, id: w.id, sand: !beamed.has(w.id) });
      if (w.key === "ghost" && !caught(state2, w)) ctx2.globalAlpha = 0.5;
      if (special) {
        at2(q, half * size + 16);
        ctx2.save();
        ctx2.translate(q.x, q.y);
        ctx2.scale(size, size);
        drawWagon(ctx2, w.key, { x: 0, y: 0 }, ang, w.golden);
        ctx2.restore();
        if (lit2) drawFlash(ctx2, w.key, q, ang, size);
      } else drawWagon(ctx2, w.key, q, ang, w.golden, scale);
      ctx2.globalAlpha = 1;
      if (state2.elapsed < w.heldUntil) {
        const shut = reduced2 ? void 0 : state2.marks.find((m) => m.look === "clasp" && m.age < 0.1 && m.hits.some((h) => h.id === w.id));
        drawJaws(ctx2, at2(p, half + 24), half, rail, shut ? 1 - shut.age / 0.1 : 0);
      }
      if (w.heat > 0.01 * w.maxHp) drawHeat(ctx2, at2(p, half + 12), half, ang, reduced2 ? 0 : state2.elapsed + w.id);
      hide(ctx2, over2, wide, p, Math.abs(nose.x) + 30, Math.abs(nose.y) + 30);
    }
    for (const a of arriving) {
      const k = part(a.age, 0, MOVE);
      const on = 26 * easeOut(k);
      const p = at2({ x: a.p.x + Math.cos(a.ang) * on, y: a.p.y + Math.sin(a.ang) * on }, halfLength(a.w.key) + 16);
      if (k < 1) {
        ctx2.save();
        ctx2.globalAlpha = 1 - falling(k);
        ctx2.translate(p.x, p.y);
        ctx2.scale(1 - 0.3 * k, 1 - 0.3 * k);
        drawWagon(ctx2, a.w.key, { x: 0, y: 0 }, a.ang, a.w.golden);
        ctx2.restore();
      }
      if (a.age > 0.1) puffs(ctx2, at2(a.p, 44), a.age - 0.1, 0.32, 7, 30, a.w.key === "loco" ? 10 : 7, "#EBD9B4", a.w.id);
    }
    if (dragged.length > 0) {
      ctx2.lineCap = "round";
      for (const [colour, width, sand] of [["rgba(20,37,45,0.55)", 4, false], ["#FFF0B8", 2, false], ["rgba(96,70,38,0.4)", 9, true], ["#F3E2B6", 6, true]]) {
        ctx2.strokeStyle = colour;
        ctx2.lineWidth = width;
        ctx2.beginPath();
        for (const { p, rail, half, much, id, sand: ploughs } of dragged) {
          if (ploughs !== sand) continue;
          const [cx, sy] = [Math.cos(rail), Math.sin(rail)];
          if (colour[0] === "r") at2(p, half + 30);
          for (const side of [-9, 9]) {
            const beat = (state2.elapsed * 7 + id * 0.37 + (side > 0 ? 0.5 : 0)) % 1;
            const from = -half - 2 - 6 * beat;
            const to = from - (4 + 18 * much) * (1 - beat);
            ctx2.moveTo(p.x + cx * from - sy * side, p.y + sy * from + cx * side);
            ctx2.lineTo(p.x + cx * to - sy * side, p.y + sy * to + cx * side);
          }
        }
        ctx2.stroke();
      }
    }
    const cranes = [];
    for (const m of state2.machines) {
      const pose = settle(state2, m, wide, dt);
      if (busy.has(m.id)) continue;
      if (m.key === "crane") {
        cranes.push({ m, pose });
        continue;
      }
      const stats = statsOf(m, state2.rules);
      if (m.key === "brake") {
        const tight = pose.grips.reduce((most, g) => Math.max(most, g.shut - 0.35 * g.nip), 0);
        if (m.spec !== "sand" && tight > 0) drawBrakeRods(ctx2, m.spec, at2(centre(m.cell, wide), 25), tight);
        continue;
      }
      const push = reduced2 || stats.rate === 0 ? 0 : stroke(m.cooldown, 1 / (stats.rate * pace(state2, m)));
      const sway2 = m.spec === "twin" && push > 0 ? (m.turns % 2 ? 0.3 : -0.3) * push / DRIVE : 0;
      drawMachineTop(ctx2, m, centre(m.cell, wide), pose.aim, scale, push, sway2);
    }
    for (const k of works.going) if (k.m.key !== "crane") drawWorkTop(ctx2, k, centre(k.m.cell, wide), poses.get(k.id)?.aim ?? -0.6);
    for (const id of losses.keys()) if (!state2.wagons.some((w) => w.id === id)) losses.delete(id);
    for (const w of state2.wagons) {
      const share = Math.max(0, w.hp / w.maxHp);
      const was = losses.get(w.id) ?? { from: share, held: 0 };
      losses.set(w.id, bleed(was, share, was.held > 0 ? passed : dt));
    }
    const hills = hillBoxes(field);
    const hurt2 = rolling.filter((w) => w.hp > 0 && w.hp < w.maxHp && !hills.some((box) => within(field.pointAt(w), box))).sort((a, b) => b.dist - a.dist);
    const lifts = stackBars(hurt2.map((w) => spot2.get(w.id)));
    hurt2.forEach((w, i) => {
      const p = spot2.get(w.id);
      const y = p.y - lifts[i];
      drawHealth(ctx2, { x: p.x, y }, w.hp / w.maxHp, scale, losses.get(w.id)?.from);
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
    for (const k of works.going) if (k.m.key === "crane") drawWorkTop(ctx2, k, centre(k.m.cell, wide), poses.get(k.id)?.aim ?? -0.6);
    if (state2.phase === "wave") for (const m of state2.machines) {
      if (m.key !== "brake" && hurries(state2, m).some(([rule]) => FLEETING.has(rule))) drawHurry(ctx2, at2(centre(m.cell, wide), 34), reduced2 ? 0 : state2.elapsed + m.id);
    }
    const bearer = state2.rules.lamp > 0 ? lampBearer(state2) : void 0;
    if (bearer) {
      const p = centre(bearer.cell, wide);
      at2({ x: p.x + 17, y: p.y - 17 }, 9);
      drawLamp(ctx2, p);
    }
    const picked2 = pickedMachine(state2);
    if (picked2) {
      const p = at2(centre(picked2.cell, wide), 30);
      ctx2.strokeStyle = C.cream;
      ctx2.lineWidth = 2.5;
      ctx2.beginPath();
      ctx2.roundRect(p.x - 26, p.y - 26, 52, 52, 9);
      ctx2.stroke();
    }
    for (const { key, v, to, show: show2 } of rings.all()) {
      const [kind, col, row] = key.split(",");
      paintReach(ctx2, state2, { col: +col, row: +row }, v, to, wide, at2, show2, kind === "next");
    }
    paintGhost(ctx2, state2, frame2, at2);
    for (const s of state2.shots) {
      if (s.kind === "crane") continue;
      const to = place2({ x: s.tx, y: s.ty }, wide);
      drawShot(ctx2, { ...s, ...at2(place2(s, wide), 18), tx: to.x, ty: to.y });
    }
    for (const s of state2.shots) if (s.kind === "crane" && !machineById(state2, s.by)) drawLoad(ctx2, s.spec, at2(place2({ x: s.tx, y: s.ty }, wide), 40), s.fall / FALL_SECONDS);
    for (const m of state2.marks) {
      if (m.kind === "leak" || m.age > 0.6) continue;
      const p = place2(m, wide);
      if (m.kind === "build" && works.going.some((k) => Math.hypot(centre(k.m.cell, wide).x - p.x, centre(k.m.cell, wide).y - p.y) < 4)) continue;
      const way = m.from && Math.hypot(m.from.x - m.x, m.from.y - m.y) > 1 ? bearing(place2(m.from, wide), p) : void 0;
      drawMark(ctx2, round(p, spread(m)), m, reduced2, { way, rail: m.hits[0] && angles.get(m.hits[0].id), room: room2, rolling: heading.get(m) ?? void 0 });
    }
    if (state2.marks.some((m) => m.kind === "leak" && m.age < 0.14)) {
      const shed = at2(place2(field.sheds, wide), 32);
      ctx2.fillStyle = "rgba(255,246,220,0.65)";
      ctx2.fillRect(shed.x - 30, shed.y - 30, 60, 60);
    }
    if (state2.elapsed < state2.haltUntil) for (const [, p] of spot2) drawStop(ctx2, at2({ x: p.x, y: p.y - 24 }, 16), 1);
    for (const p of state2.pops) {
      if (p.name) {
        ctx2.font = POP_FONT;
        const half = ctx2.measureText(p.text).width / 2 + 6;
        const q = place2(p, wide);
        drawPop(ctx2, { ...p, ...at2({ x: Math.max(half - BLEED, Math.min((wide ? H : W) + BLEED - half, q.x)), y: Math.max(16, q.y - 30) }, half, 18) });
        continue;
      }
      const risen = 22 * (1.1 - p.life);
      const from = place2({ x: p.x, y: p.y + risen }, wide);
      drawPop(ctx2, { ...p, ...at2({ x: from.x, y: from.y - risen }, 30, 18) });
    }
  }
  var restKey = (state2, frame2) => [
    state2.wave,
    state2.inspecting,
    state2.machines.map((m) => m.aim).join(),
    shown(state2),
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
  var whole2 = false;
  function followWagons(state2, wide, reduced2, passed) {
    for (let i = arriving.length - 1; i >= 0; i -= 1) if ((arriving[i].age += passed) > 0.45) arriving.splice(i, 1);
    for (const m of state2.marks) {
      if (m.kind !== "wreck" || reduced2 || heading.has(m)) continue;
      const p = place2(m, wide);
      const was = [...seen.values()].find((s) => s.w.key === m.wagon && Math.hypot(s.p.x - p.x, s.p.y - p.y) < 20 && !state2.wagons.includes(s.w));
      heading.set(m, was && !was.held ? { x: Math.cos(was.ang), y: Math.sin(was.ang) } : null);
    }
    const routes = fieldOf(state2.yard).routes;
    const through = state2.marks.some((m) => m.kind === "leak" && m.age < 0.12);
    for (const [id, s] of seen) {
      if (state2.wagons.some((w) => w.id === id)) continue;
      seen.delete(id);
      if (!reduced2 && through && s.w.hp > 0 && s.w.dist >= routes[s.w.route].length - 0.3 && arriving.length < 6) arriving.push({ ...s, age: 0 });
    }
  }
  function render(ctx2, state2, reduced2, frame2, now = performance.now()) {
    const passed = Math.max(0, Math.min(0.1, state2.elapsed - clock));
    const dt = reduced2 ? Infinity : passed;
    clock = state2.elapsed;
    const tick = Math.max(0, Math.min(0.05, (now - wall) / 1e3));
    wall = now;
    const run = `${state2.yard}|${state2.run}`;
    const plans = state2.machines.map((m) => ({ id: m.id, look: m.spec ?? m.key, level: m.level, m }));
    const other = run !== lastRun;
    if (other) {
      poses.clear();
      losses.clear();
      seen.clear();
      arriving.length = 0;
      rings.clear();
    }
    lastRun = run;
    if (other || reduced2) works.adopt(plans);
    else works.follow(plans, tick);
    rings.step(reaches(state2, frame2), reduced2 ? Infinity : tick);
    followWagons(state2, frame2.wide, reduced2, passed);
    const { width: w, height: h } = ctx2.canvas;
    fade = Math.min(1, fade + tick / MOVE);
    const joins = works.done && fade === 1;
    if (joins) works.clear();
    const fresh2 = readyStill(state2, frame2, w, h, !joins && !other && !reduced2);
    const moving = state2.phase === "wave" || state2.pops.length > 0 || state2.marks.length > 0 || works.going.length > 0 || arriving.length > 0 || fade < 1 || !rings.still || [...poses.values()].some((p) => !atRest(p));
    const rest = moving ? "" : restKey(state2, frame2);
    if (!fresh2 && !moving && rest === lastRest) return;
    lastRest = rest;
    const picture2 = still;
    ctx2.setTransform(1, 0, 0, 1, 0, 0);
    ctx2.imageSmoothingEnabled = false;
    if (fade < 1) {
      ctx2.drawImage(before, 0, 0);
      ctx2.globalAlpha = easeOut(fade);
      ctx2.drawImage(picture2, 0, 0);
      ctx2.globalAlpha = 1;
      whole2 = true;
    } else if (fresh2 || whole2) {
      ctx2.drawImage(picture2, 0, 0);
      patches = new Patches(w, h);
      whole2 = false;
    } else patches.drain((x, y, pw, ph) => ctx2.drawImage(picture2, x, y, pw, ph, x, y, pw, ph));
    ctx2.imageSmoothingEnabled = true;
    const scale = w / frame2.lw;
    ctx2.setTransform(scale, 0, 0, h / frame2.lh, BLEED * scale, BLEED * scale);
    paintMoving(ctx2, state2, reduced2, frame2, dt, passed, scale);
  }

  // src/endless.ts
  var ENDLESS_KEY = "switchyard.endless";
  function readOpen(saved2, before2) {
    if (saved2 === "") return before2 ? [...YARD_ORDER] : [];
    const kept4 = saved2.split(",");
    return YARD_ORDER.filter((key) => kept4.includes(key));
  }
  var writeOpen = (open2) => open2.join(",") || "none";

  // src/page.ts
  function preview(state2) {
    const n = nextWave(state2);
    const deal2 = dealFor(state2, n);
    const { seed: seed2, grade, turn } = deal2;
    const groups = waveCounts(deal2).map((g) => ({ ...g, golden: false })).sort((a, b) => WAGONS[a.key].speed - WAGONS[b.key].speed);
    if (deal2.golden) groups.push({ key: "skate", count: 1, golden: true });
    const side = sideFor(seed2, grade, turn);
    return { n, name: `${themeFor(seed2, grade, turn).name}${side ? ` + ${side.name.toLowerCase()}` : ""}`, groups };
  }
  var TOLD2 = [
    ["damage", (s) => s.dmg ? String(Math.round(s.dmg)) : null],
    ["wagons at once", (s) => s.targets ? String(s.targets) : null],
    ["share of its strength", (s) => s.bite ? `${Math.round(s.bite * 100)}%` : null],
    ["slows to", (s) => s.slow ? `${Math.round(s.slow * 100)}%` : null],
    ["holds", (s) => s.hold ? `${s.hold} s` : null],
    ["caps waiting", (s) => s.lay ? String(s.lay) : null],
    ["armour broken", (s) => s.crack ? String(s.crack) : null],
    ["hits a minute", (s) => s.rate ? String(Math.round(s.rate * 60)) : null],
    ["reach", (s) => s.range.toFixed(1)]
  ];
  var lampSay = (state2, m) => state2.rules.lamp === 0 ? "" : lampBearer(state2) === m ? "Carries the lamp" : lit(state2, m.cell) ? "" : m.key === "brake" && m.spec !== "clasp" ? "In the dark, but works as well" : "In the dark: 20% slower";
  function gains(from, to) {
    const said2 = TOLD2.flatMap(([name2, read]) => {
      const [a, b] = [read(from), read(to)];
      return b !== null && a !== null && a !== b ? [`${name2} ${a} \u2192 ${b}`.replace(/ /g, "\xA0")] : [];
    });
    const line3 = said2.slice(0, 3).join(", ");
    return line3 && line3[0].toUpperCase() + line3.slice(1);
  }
  function nextStats(m, spec, rules = PLAIN) {
    if (canEvolve(m)) return spec ? statsOf({ key: m.key, spec, level: m.level + 1 }, rules) : null;
    return m.level < MAX_LEVEL ? statsOf({ ...m, level: m.level + 1 }, rules) : null;
  }
  function outlook(m, spec, rules = PLAIN) {
    if (canEvolve(m)) return spec ? EVOLUTIONS[spec].brief : "Choose what it becomes. It stays that for good.";
    const next2 = nextStats(m, spec, rules);
    return next2 ? gains(statsOf(m, rules), next2) : "As good as it gets.";
  }
  function broke(state2) {
    const { through } = state2.tally;
    const kinds = Object.keys(through).map((key) => ({ ...WAGONS[key], n: through[key] ?? 0, cost: (through[key] ?? 0) * biteOf(key, state2.rules.padding) })).sort((a, b) => b.cost - a.cost);
    if (kinds.length === 0) return [];
    const said2 = kinds.slice(0, 3).map((k, i) => `${k.n} ${k.name.toLowerCase()}${k.n === 1 ? "" : "s"} (${i === 0 ? `${k.cost} of the sheds` : k.cost})`);
    const rest = kinds.slice(3).reduce((sum, k) => sum + k.n, 0);
    if (rest > 0) said2.push(`${rest} more`);
    const last2 = said2.pop();
    const [worst] = kinds;
    return [
      `Lost on wave ${state2.wave}${state2.leg ? ` of ${state2.leg.waves}` : ""}. Through in ${state2.leg ? "this yard" : "all"}: ${said2.length > 0 ? `${said2.join(", ")} and ` : ""}${last2}.`,
      worst.answer
    ];
  }
  var record = (m) => m.work > 0 ? `${Math.round(m.work).toLocaleString("en-GB")} damage, ${m.wrecks} wrecked` : m.key === "brake" ? "Slows what passes" : "Nothing done yet";

  // src/pictures.ts
  var EDGE2 = { shoe: "#F2B632", crane: "#4C8FC9", brake: "#DE7A35", caps: "#D2452F" };
  var logical = (wide) => ({ w: (wide ? 660 : 420) + 2 * BLEED, h: (wide ? 420 : 660) + 2 * BLEED });
  function sheet2(cls, w, h) {
    const pic = document.createElement("canvas");
    pic.width = Math.round(w);
    pic.height = Math.round(h);
    pic.className = cls;
    pic.setAttribute("aria-hidden", "true");
    return [pic, pic.getContext("2d")];
  }
  var sharp = () => Math.max(2, Math.min(3, window.devicePixelRatio || 1));
  function picture(css, units, paint2) {
    const px = Math.round(css * sharp());
    const [pic, c] = sheet2("pic", px, px);
    c.scale(px / units, px / units);
    paint2(c);
    return pic;
  }
  var machinePicture = (key, css, spec = null, level = 1) => picture(css, 62, (c) => drawMachine(c, { key, spec, level }, { x: 24, y: 33 }));
  var wagonPicture = (key, css, golden = false) => picture(css, key === "loco" ? 80 : 60, (c) => drawWagon(c, key, key === "loco" ? { x: 38, y: 38 } : { x: 28, y: 28 }, 0, golden));
  var aimPicture = (aim) => picture(14, 12, (c) => drawAim(c, aim, 6, 6));
  function yardMap(yard2, wide = isWide(), k = 0.55) {
    const { w, h } = logical(wide);
    const [pic, c] = sheet2("map", w * k, h * k);
    c.scale(k, k);
    paintYard(c, fieldOf(yard2), wide, w, h);
    return pic;
  }
  var RAIL = 86;
  var UP = 34;
  var S = {
    skip: { m: [["shoe", 40]], w: [["box", 118], ["box", 184]], go: [[62, 44, 108, 66], [124, 62, 176, 62]], hit: [["spark", 118, 80]] },
    hotbox: { m: [["shoe", 44]], w: [["plate", 142, "hot"]], go: [[66, 46, 118, 70]] },
    racks: { m: [["shoe", 46], ["shoe", 106], ["shoe", 166]], w: [["skate", 70], ["skate", 190]], go: [[130, 50, 176, 72]] },
    shortline: { m: [["shoe", 58]], w: [["skate", 128], ["skate", 180]], go: [[82, 32, 124, 56], [82, 44, 116, 66], [76, 54, 106, 74]] },
    fourth: { m: [["shoe", 40]], w: [["box", 128]], stop: [128], say: [["4th", 184, 44, 30]] },
    bulk: { m: [["shoe", 34], ["shoe", 88], ["shoe", 142], ["shoe", 196]], w: [["skate", 60], ["skate", 116]] },
    swing: { m: [["crane", 120, null, 2]], w: [["skate", 76], ["box", 124], ["skate", 174]], hit: [["thud", 124, 84], ["spark", 76, 82], ["spark", 174, 82]] },
    deadweight: { m: [["crane", 44, "ball", 3]], w: [["box", 156]], hit: [["thud", 156, 84], ["spark", 156, 80]] },
    dragback: { m: [["crane", 178]], w: [["box", 100], ["box", 160, "dim"]], go: [[158, 60, 96, 60]] },
    finish: { m: [["crane", 46]], w: [["box", 150, "dim"]], hit: [["wreck", 150, 84]], coins: [[200, 40], [212, 34]] },
    longjib: { m: [["crane", 36]], w: [["box", 200]], go: [[62, 36, 192, 62]] },
    secondhook: { m: [["crane", 118, "grab", 3]], w: [["box", 54], ["box", 186]], go: [[96, 44, 62, 66], [144, 44, 178, 66]] },
    grinding: { m: [["brake", 118]], w: [["box", 118]], hit: [["spark", 92, 100], ["spark", 142, 100], ["spark", 118, 72]] },
    squeal: { m: [["brake", 90], ["shoe", 200]], w: [["box", 92]], hit: [["spark", 98, 82]], say: [["+30%", 145, 40, 24]] },
    stacked: { m: [["brake", 88], ["brake", 150]], w: [["box", 118]] },
    bell: { m: [["brake", 66]], w: [["box", 128]], stop: [128], lamp: [196, "red"] },
    longbeams: { m: [["brake", 120]], w: [["skate", 52], ["skate", 188]], go: [[96, 44, 50, 60], [144, 44, 190, 60]] },
    drysand: { m: [["brake", 70, "sand", 3]], w: [["oil", 146, "hot"]] },
    chain: { w: [["box", 72], ["box", 126], ["box", 180, "dim"]], hit: [["bang", 72, 84, 34], ["bang", 126, 84, 34]], go: [[84, 40, 118, 40], [138, 40, 172, 40]] },
    echo: { m: [["caps", 36]], hit: [["bang", 116, 84, 34], ["bang", 188, 84, 24]], go: [[130, 40, 176, 40]], w: [["box", 116]] },
    shaped: { m: [["caps", 44]], w: [["plate", 150]], hit: [["bang", 150, 84, 22], ["spark", 150, 84]] },
    loose: { m: [["caps", 32]], w: [["skate", 104], ["box", 144], ["skate", 186]], hit: [["bang", 144, 82, 56]] },
    shove: { m: [["caps", 206]], w: [["box", 72], ["box", 122]], hit: [["bang", 164, 86, 28]], go: [[126, 52, 62, 52]] },
    flashpoint: { w: [["oil", 74, "hot"], ["box", 166, "hot"]], hit: [["bang", 122, 84, 34]], go: [[60, 30, 74, 62]] },
    packed: { m: [["caps", 48], ["brake", 146]], w: [["box", 146]], hit: [["bang", 146, 86, 32]] },
    jam: { w: [["box", 66], ["skate", 112], ["box", 158]], hit: [["spark", 90, 86], ["spark", 134, 86]], say: [["+35%", 112, 36, 30]] },
    opening: { m: [["crane", 40]], w: [["box", 142]], hit: [["thud", 142, 84]], say: [["+90%", 172, 36, 30]] },
    closing: { m: [["shoe", 40]], w: [["box", 140, "dim"]], hit: [["wreck", 140, 84]] },
    rust: { m: [["shoe", 40]], w: [["plate", 134]], hit: [["spark", 134, 80]], say: [["\u22122", 194, 44, 34]] },
    smallcrew: { m: [["crane", 70, "ball", 4], ["caps", 160, "charge", 4]], w: [["plate", 118]] },
    bigcrew: { m: [["shoe", 30], ["caps", 78], ["crane", 124], ["brake", 172], ["shoe", 216]], w: [["skate", 100], ["skate", 150]] },
    elbow: { m: [["shoe", 66], ["crane", 120], ["caps", 174]], go: [[84, 14, 104, 14], [156, 14, 136, 14]], w: [["box", 120]] },
    mixed: { m: [["shoe", 34], ["crane", 90], ["brake", 148], ["caps", 206]], w: [["box", 120]] },
    trade: { m: [["caps", 34], ["caps", 90], ["caps", 146], ["caps", 202]], w: [["box", 80], ["box", 160]] },
    apprentice: { m: [["shoe", 60, null, 2], ["crane", 166, null, 2]], w: [["skate", 116]] },
    signalbox: { m: [["crane", 118]], lamp: [204, "green"], w: [["box", 40]], go: [[94, 36, 46, 60]] },
    dealer: { m: [["shoe", 50]], go: [[78, 34, 128, 34]], coins: [[156, 40], [174, 32], [192, 40], [174, 48]] },
    overtime: { w: [["box", 44], ["skate", 88], ["box", 158], ["skate", 202]], coins: [[104, 34], [122, 34], [140, 34]] },
    strongbox: { coins: [[78, 50], [98, 50], [118, 50], [138, 50], [88, 34], [108, 34], [128, 34], [98, 18], [118, 18]], w: [["skate", 190, "gold"]] },
    advance: { coins: [[52, 30], [70, 30], [88, 30], [61, 44], [79, 44]], shed: true, w: [["box", 90]] },
    fitters: { shed: true, w: [["shop", 100]], say: [["+8", 60, 36, 34]] },
    buffers: { shed: true, w: [["box", 118]], stop: [118] },
    specials: { w: [["skate", 60, "gold"], ["skate", 120, "gold"], ["skate", 180, "gold"]], coins: [[104, 34], [122, 28], [140, 34]] },
    quick: { m: [["shoe", 52, null, 2]], w: [["box", 160]], go: [[76, 30, 146, 58], [74, 44, 130, 68]] },
    iron: { m: [["shoe", 44]], w: [["plate", 138]], hit: [["spark", 138, 78], ["spark", 130, 92]] },
    tipper: { m: [["shoe", 44, "derail", 3]], w: [["plate", 148]], hit: [["derail", 148, 84]] },
    armful: { m: [["shoe", 118, "twin", 4]], w: [["skate", 48], ["skate", 118], ["skate", 188]], go: [[96, 46, 56, 66], [140, 46, 180, 66]] },
    winch: { m: [["crane", 56, null, 2]], w: [["box", 160]], hit: [["thud", 160, 84]], go: [[96, 20, 150, 20]] },
    steady: { m: [["crane", 44]], w: [["box", 188]], go: [[70, 38, 178, 64]] },
    follow: { m: [["crane", 118, "ball", 3]], w: [["box", 60, "dim"], ["box", 180]], hit: [["wreck", 60, 84]], go: [[74, 60, 164, 60]] },
    breakers: { m: [["crane", 46]], hit: [["wreck", 132, 84]], coins: [[174, 40], [192, 34], [210, 42], [190, 52]] },
    squeeze: { m: [["brake", 118, null, 2]], w: [["box", 118]] },
    warm: { m: [["brake", 118]], w: [["box", 118, "hot"]], hit: [["spark", 118, 74]] },
    dragging: { m: [["brake", 56]], w: [["box", 160]], go: [[104, 52, 134, 52]], hit: [["spark", 142, 100]] },
    vice: { m: [["brake", 118, "clasp", 4]], w: [["loco", 118]] },
    wide: { m: [["caps", 36]], w: [["skate", 118], ["skate", 160]], hit: [["bang", 139, 84, 46]] },
    short: { m: [["caps", 56, null, 2]], caps: [118, 148, 178], go: [[84, 40, 170, 62]] },
    even: { w: [["box", 72], ["box", 120], ["box", 168]], hit: [["bang", 120, 84, 62], ["spark", 72, 80], ["spark", 168, 80]] },
    smoke: { w: [["box", 90], ["skate", 150]], hit: [["build", 90, 80], ["build", 124, 86], ["build", 150, 78]], m: [["caps", 34]] }
  };
  var AGE = { spark: 0.08, derail: 0.08, thud: 0.12, bang: 0.12, wreck: 0.14, build: 0.12 };
  var BY = { spark: "shoe", derail: "derail", thud: "crane", bang: "caps" };
  var still2 = (kind, x, y, r = 0) => ({
    kind,
    x,
    y,
    r,
    wagon: kind === "wreck" ? "box" : null,
    golden: false,
    age: AGE[kind] ?? 0.1,
    by: 0,
    look: BY[kind] ?? null,
    from: null,
    hits: [{ id: 0, power: 0.6, glance: false, cracked: false }]
  });
  function arrow(c, [x0, y0, x1, y1]) {
    const a = Math.atan2(y1 - y0, x1 - x0);
    const mid = { x: x1 - Math.cos(a) * 9, y: y1 - Math.sin(a) * 9 };
    c.strokeStyle = c.fillStyle = C.navy;
    c.lineWidth = 4;
    c.lineCap = "butt";
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(mid.x, mid.y);
    c.stroke();
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(mid.x + Math.sin(a) * 8, mid.y - Math.cos(a) * 8);
    c.lineTo(mid.x - Math.sin(a) * 8, mid.y + Math.cos(a) * 8);
    c.fill();
  }
  function coin(c, x, y) {
    for (const [dx, fill] of [[2.5, C.shadow], [0, C.brass]]) {
      c.fillStyle = fill;
      c.beginPath();
      c.arc(x + dx, y + dx, 8, 0, 7);
      c.fill();
    }
    c.strokeStyle = "#A56A00";
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(x, y, 4.6, 0, 7);
    c.stroke();
  }
  function paintScene(c, s) {
    c.fillStyle = C.ground;
    c.fillRect(0, 0, 240, 120);
    c.fillStyle = C.groundLit;
    c.beginPath();
    c.ellipse(60, 30, 90, 18, -0.2, 0, 7);
    c.ellipse(210, 14, 70, 14, -0.2, 0, 7);
    c.fill();
    paintTrack(c, [{ points: [{ x: -60, y: RAIL }, { x: 420, y: RAIL }], from: 0, to: 8 }], false);
    if (s.shed) {
      c.fillStyle = C.shadow;
      c.fillRect(178, 52, 80, 78);
      c.fillStyle = C.red;
      c.fillRect(170, 44, 80, 80);
      c.fillStyle = C.redDim;
      for (let y = 44; y < 124; y += 10) c.fillRect(170, y, 80, 3);
    }
    for (const x of s.caps ?? []) drawCap(c, { x, y: RAIL }, 0);
    for (const [w, x, how] of s.w ?? []) {
      c.globalAlpha = how === "dim" ? 0.5 : 1;
      drawWagon(c, w, { x, y: RAIL }, 0, how === "gold");
      c.globalAlpha = 1;
      if (how === "hot") drawHeat(c, { x, y: RAIL }, 24, 0, 0.3);
    }
    for (const [m, x, spec, level] of s.m ?? []) drawMachine(c, { key: m, spec: spec ?? null, level: level ?? 1 }, { x, y: UP }, 0.9);
    for (const [kind, x, y, r] of s.hit ?? []) {
      drawMark(c, { x, y }, still2(kind, x, y, r), false);
    }
    for (const x of s.stop ?? []) drawStop(c, { x, y: RAIL - 40 }, 1);
    if (s.lamp) {
      const [x, col] = s.lamp;
      c.fillStyle = C.navy;
      c.fillRect(x - 2.5, 20, 5, 46);
      c.fillRect(x - 11, 8, 22, 24);
      c.fillStyle = col === "red" ? "#FF5A3C" : "#6FCF7C";
      c.beginPath();
      c.arc(x, 20, 7.5, 0, 7);
      c.fill();
    }
    for (const [x, y] of s.coins ?? []) coin(c, x, y);
    for (const a of s.go ?? []) arrow(c, a);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = C.navy;
    for (const [text, x, y, size] of s.say ?? []) {
      c.font = `700 ${size ?? 28}px "Barlow Condensed", "Arial Narrow", sans-serif`;
      c.fillText(text, x, y);
    }
  }
  var SCENES = Object.keys(S);
  function scenePicture(key, css = 240) {
    const k = css / 240 * sharp();
    const [pic, c] = sheet2("scene", 240 * k, 120 * k);
    c.scale(k, k);
    paintScene(c, S[key] ?? {});
    return pic;
  }
  var LOW = 58;
  var TOP = 23;
  var line = (c, colour, width, ...points) => {
    c.strokeStyle = colour;
    c.lineWidth = width;
    c.beginPath();
    points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.stroke();
  };
  var disc2 = (c, x, y, r, fill) => {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  };
  function lampPost(c, x, colour) {
    c.fillStyle = C.navy;
    c.fillRect(x - 2.5, 24, 5, 24);
    c.fillRect(x - 11, 4, 22, 24);
    disc2(c, x, 16, 8, colour);
  }
  function clock2(c, x, y, r) {
    disc2(c, x + 2, y + 2, r, C.shadow);
    disc2(c, x, y, r, C.navy);
    disc2(c, x, y, r - 4, C.cream);
    c.fillStyle = C.brass;
    c.beginPath();
    c.moveTo(x, y);
    c.arc(x, y, r - 4, -Math.PI / 2, Math.PI * 0.75);
    c.fill();
    line(c, C.navy, 3, [x, y - r + 8], [x, y], [x - 6, y + 6]);
  }
  function ticket(c, x, y, turn, fill) {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.fillStyle = C.shadow;
    c.fillRect(-14, -19, 32, 42);
    c.fillStyle = C.navy;
    c.fillRect(-17, -22, 34, 44);
    c.fillStyle = fill;
    c.fillRect(-14, -19, 28, 38);
    c.fillStyle = C.navy;
    c.fillRect(-9, 4, 18, 3);
    c.fillRect(-9, 10, 12, 3);
    c.restore();
  }
  var L = {
    float: { coins: [[26, 26], [42, 26], [58, 26], [34, 14], [50, 14], [92, 26], [108, 26], [100, 14]], w: [["box", 75]] },
    timbers: { shed: true, own: (c) => {
      for (const x of [98, 118, 138]) {
        line(c, C.navy, 10, [x, 75], [x - 16, 6]);
        line(c, C.orange, 6, [x, 75], [x - 16, 6]);
      }
    }, w: [["box", 40]] },
    second: { bare: true, own: (c) => {
      ticket(c, 34, 40, -0.2, C.sand);
      ticket(c, 116, 40, 0.2, C.cream);
      arrow(c, [58, 28, 92, 28]);
      arrow(c, [92, 50, 58, 50]);
    } },
    whistle: { w: [["loco", 62]], go: [[62, 24, 98, 24]], coins: [[114, 24], [132, 24]], own: (c) => {
      disc2(c, 44, 32, 7, C.cream);
      disc2(c, 32, 21, 10, C.cream);
      disc2(c, 14, 14, 12, C.cream);
    } },
    steam: { m: [["crane", 96, TOP]], fast: [[66, 14], [60, 24], [66, 34]], w: [["box", 118]], own: (c) => {
      disc2(c, 14, 50, 11, C.cream);
      disc2(c, 28, 60, 12, C.cream);
      disc2(c, 10, 66, 12, C.cream);
    } },
    swept: { shed: true, own: (c) => {
      line(c, C.navy, 7, [22, 4], [62, 48]);
      line(c, C.brass, 3, [22, 4], [62, 48]);
      c.fillStyle = C.navy;
      c.beginPath();
      c.moveTo(54, 50);
      c.lineTo(68, 38);
      c.lineTo(92, 58);
      c.lineTo(70, 74);
      c.fill();
      c.fillStyle = C.orange;
      c.beginPath();
      c.moveTo(60, 52);
      c.lineTo(68, 45);
      c.lineTo(86, 59);
      c.lineTo(71, 70);
      c.fill();
    } },
    latefare: { w: [["loco", 110]], own: (c) => clock2(c, 34, 34, 28) },
    head: { w: [["skate", 18], ["box", 58], ["loco", 110]], go: [[14, 36, 34, 30], [52, 32, 80, 22], [94, 28, 138, 10]] },
    nonstop: { w: [["loco", 104]], go: [[108, 24, 142, 24]], fast: [[106, 12], [96, 24], [106, 36]], own: (c) => {
      lampPost(c, 26, "#6FCF7C");
    } },
    tools: { m: [["shoe", 40, 30, 2]], own: (c) => {
      c.save();
      c.translate(104, 36);
      c.rotate(0.8);
      for (const [colour, more] of [[C.navy, 3], [C.cream, 0]]) {
        c.fillStyle = colour;
        c.fillRect(-5 - more, -22 - more, 10 + 2 * more, 46 + 2 * more);
        disc2(c, 0, -24, 12 + more, colour);
        disc2(c, 0, 26, 9 + more, colour);
      }
      c.fillStyle = C.navy;
      c.fillRect(-5, -40, 10, 16);
      disc2(c, 0, 26, 4, C.navy);
      c.restore();
    } },
    corner: { m: [["crane", 75, TOP]], empty: [[22, TOP], [128, TOP]], w: [["skate", 98]] },
    oldiron: { m: [["caps", 42, TOP, 4]], go: [[122, 8, 122, 44]], coins: [[92, 12], [92, 28], [92, 44]] },
    masterwork: { m: [["crane", 32, TOP, 4, "ball"]], w: [["plate", 104]], hit: [["thud", 104, 56], ["spark", 104, 50], ["spark", 90, 62], ["spark", 118, 60]] },
    oldhands: { m: [["shoe", 42, TOP + 2, 3]], stripe: [42, TOP + 2], hit: [["wreck", 112, 56]], own: (c) => {
      for (let i = 0; i < 5; i++) line(c, C.navy, 4, [84 + i * 9, 8], [84 + i * 9, 26]);
      line(c, C.navy, 4, [78, 23], [126, 11]);
    } },
    five: { m: [["crane", 34, 34, 4, "ball"]], own: (c) => {
      disc2(c, 105, 38, 31, C.red);
      disc2(c, 105, 38, 24, C.cream);
      c.font = '700 42px "Barlow Condensed", "Arial Narrow", sans-serif';
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = C.navy;
      c.fillText("5", 105, 40);
    }, bare: true },
    spares: { m: [["shoe", 30, 38]], bare: true, own: (c) => {
      line(c, C.navy, 5, [66, 38], [82, 38]);
      line(c, C.navy, 5, [74, 30], [74, 46]);
      for (const [x, y] of [[104, 22], [132, 50]]) {
        c.fillStyle = C.navy;
        for (let i = 0; i < 4; i++) {
          c.save();
          c.translate(x, y);
          c.rotate(i * Math.PI / 4);
          c.fillRect(-4, -19, 8, 38);
          c.restore();
        }
        disc2(c, x, y, 14, C.navy);
        disc2(c, x, y, 11, C.brass);
        disc2(c, x, y, 5, C.navy);
      }
    } },
    shoulder: { m: [["shoe", 28, TOP], ["crane", 75, TOP], ["shoe", 122, TOP]], link: [[28, TOP, 75, TOP], [75, TOP, 122, TOP]], w: [["skate", 100]] },
    daylabour: { m: [["shoe", 26, 42], ["shoe", 75, 42], ["shoe", 124, 42]], coins: [[26, 11], [75, 11], [124, 11]], bare: true },
    rough: { m: [["shoe", 28, TOP], ["caps", 74, TOP]], w: [["box", 120]], hit: [["spark", 112, 50], ["spark", 126, 64], ["spark", 104, 62]] },
    across: { far: 0.62, m: [["shoe", 75, -2], ["crane", 75, 76]], own: (c) => {
      paintTrack(c, [{ points: [{ x: -80, y: 37 }, { x: 300, y: 37 }], from: 0, to: 8 }], false);
      drawWagon(c, "box", { x: 128, y: 37 }, 0, false);
    }, bare: true },
    allhands: { far: 0.7, m: [["shoe", 0, 12], ["crane", 50, 12], ["caps", 100, 12], ["shoe", 150, 12], ["brake", 0, 62], ["shoe", 50, 62], ["crane", 100, 62], ["brake", 150, 62]], bare: true },
    sandbags: { shed: true, w: [["box", 28]], own: (c) => {
      for (const [x, y] of [[74, 68], [74, 52], [74, 36], [92, 60], [92, 44]]) {
        c.fillStyle = C.navy;
        c.beginPath();
        c.ellipse(x, y, 14, 9, 0, 0, 7);
        c.fill();
        c.fillStyle = C.sand;
        c.beginPath();
        c.ellipse(x, y, 11, 6.5, 0, 0, 7);
        c.fill();
      }
    } },
    sprags: { m: [["brake", 75, TOP]], go: [[50, 20, 10, 44], [100, 20, 140, 44]], w: [["skate", 75]] },
    nightshift: { shed: true, own: (c) => {
      c.fillStyle = "rgba(12,20,40,0.62)";
      c.fillRect(0, 0, 150, 75);
      disc2(c, 30, 22, 14, C.cream);
      disc2(c, 37, 17, 13, "#4b4a4c");
      line(c, "#6FCF7C", 9, [72, 14], [72, 46]);
      line(c, "#6FCF7C", 9, [56, 30], [88, 30]);
    } },
    redlight: { w: [["box", 46], ["box", 92]], own: (c) => lampPost(c, 126, "#FF5A3C"), hit: [] },
    slow: { w: [["box", 104]], own: (c) => {
      c.save();
      c.translate(38, 32);
      c.rotate(Math.PI / 4);
      c.fillStyle = C.navy;
      c.fillRect(-22, -22, 44, 44);
      c.fillStyle = C.brass;
      c.fillRect(-18, -18, 36, 36);
      c.restore();
      c.font = '700 15px "Barlow Condensed", "Arial Narrow", sans-serif';
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = C.navy;
      c.fillText("SLOW", 38, 33);
    } },
    coupled: { m: [["shoe", 44, 34], ["crane", 106, 34]], link: [[44, 34, 106, 34]], bare: true },
    sanded: { m: [["shoe", 34, TOP], ["brake", 92, TOP]], link: [[34, TOP, 92, TOP]], w: [["box", 92]], hit: [["spark", 74, 54], ["spark", 70, 64]] },
    hold: { m: [["crane", 34, TOP], ["brake", 92, TOP]], link: [[34, TOP, 92, TOP]], w: [["box", 92]], own: (c) => {
      c.fillStyle = C.red;
      c.fillRect(116, 48, 7, 22);
      c.fillRect(61, 48, 7, 22);
    } },
    weight: { m: [["crane", 34, TOP], ["caps", 92, TOP]], link: [[34, TOP, 92, TOP]], hit: [["bang", 116, 58, 24], ["thud", 116, 56]], w: [["plate", 116]] },
    capped: { m: [["shoe", 34, TOP], ["caps", 92, TOP]], link: [[34, TOP, 92, TOP]], hit: [["bang", 42, 60, 22]], w: [["skate", 42]] },
    fullset: { far: 0.68, m: [["shoe", 49, 10], ["crane", 101, 10], ["brake", 49, 62], ["caps", 101, 62]], link: [[49, 10, 101, 10], [49, 62, 101, 62], [49, 10, 49, 62], [101, 10, 101, 62]], bare: true }
  };
  var PLATES = Object.keys(L);
  function paintPlate(c, p) {
    c.fillStyle = C.ground;
    c.fillRect(0, 0, 150, 75);
    c.fillStyle = C.groundLit;
    c.beginPath();
    c.ellipse(40, 16, 70, 13, -0.2, 0, 7);
    c.fill();
    if (p.far) {
      c.translate(75, 37.5);
      c.scale(p.far, p.far);
      c.translate(-75, -37.5);
    }
    if (!p.bare) paintTrack(c, [{ points: [{ x: -60, y: LOW }, { x: 330, y: LOW }], from: 0, to: 8 }], false);
    if (p.shed) {
      c.fillStyle = C.shadow;
      c.fillRect(110, 14, 60, 80);
      c.fillStyle = C.red;
      c.fillRect(104, 6, 60, 80);
      c.fillStyle = C.redDim;
      for (let y = 6; y < 80; y += 10) c.fillRect(104, y, 60, 3);
    }
    for (const [x, y] of p.empty ?? []) {
      c.setLineDash([7, 5]);
      c.lineWidth = 3;
      c.strokeStyle = C.navy;
      c.strokeRect(x - 17, y - 17, 34, 34);
      c.setLineDash([]);
    }
    for (const [x, y] of p.fast ?? []) line(c, C.navy, 4, [x - 24, y], [x, y]);
    for (const [w, x, how] of p.w ?? []) drawWagon(c, w, { x, y: LOW }, 0, how === "gold");
    for (const [key, x, y, level, spec] of p.m ?? []) drawMachine(c, { key, spec: spec ?? null, level: level ?? 1 }, { x, y }, 0.9);
    if (p.stripe) drawStripe(c, { x: p.stripe[0], y: p.stripe[1] });
    for (const [x0, y0, x1, y1] of p.link ?? []) drawLink(c, { x: x0, y: y0 }, { x: x1, y: y1 }, true);
    for (const [kind, x, y, r] of p.hit ?? []) drawMark(c, { x, y }, still2(kind, x, y, r), false);
    for (const [x, y] of p.coins ?? []) coin(c, x, y);
    for (const a of p.go ?? []) arrow(c, a);
    p.own?.(c);
  }
  function platePicture(key, css = 168) {
    const k = css / 150 * sharp();
    const [pic, c] = sheet2("plate", 150 * k, 75 * k);
    c.scale(k, k);
    paintPlate(c, L[key] ?? {});
    return pic;
  }

  // src/grades.ts
  var MENDED = 1 / 3;
  var GRADES = [
    { name: "Day shift", rule: "", short: "" },
    {
      name: "Late shift",
      rule: "Between two yards the sheds get back only a third of the strength they lost.",
      short: "sheds get only a third back between yards"
    },
    {
      name: "Night shift",
      rule: "Your first machine in a yard carries the lamp. Machines more than two squares from it work 20% slower.",
      short: "machines far from the lamp are slower",
      apply: (r) => {
        r.lamp = 0.2;
      }
    },
    {
      name: "Frost shift",
      rule: "A cleared wave pays half the brass. Tickets, wrecked wagons and sending early still pay in full.",
      short: "half the brass for a cleared wave",
      apply: (r) => {
        r.halfPay = true;
      }
    }
  ];
  var TOP_GRADE = GRADES.length - 1;
  var asGrade = (v) => typeof v === "number" && Number.isInteger(v) && v > 0 ? Math.min(v, TOP_GRADE) : 0;
  var rulesOf = (grade) => GRADES.slice(1, grade + 1);
  var shortOf = (grade) => rulesOf(grade).map((g) => g.short).join("; ");

  // src/crews.ts
  var RANKS = ["Hands", "Fitters", "Foremen", "Masters"];
  var RANK_AT = [0, 90, 250, 500];
  var FOREMAN = 2;
  var rankOf = (learned) => RANK_AT.filter((at2) => learned >= at2).length - 1;
  function progress(learned) {
    const rank = rankOf(learned);
    if (rank === RANKS.length - 1) return 1;
    return (learned - RANK_AT[rank]) / (RANK_AT[rank + 1] - RANK_AT[rank]);
  }
  var LIST2 = [
    { key: "quick", kind: "shoe", rank: 1, name: "Quick hands", text: "Drag shoes work 20% faster.", apply: (r) => {
      r.kind.shoe.rate += 0.2;
    } },
    { key: "iron", kind: "shoe", rank: 1, name: "Heavy iron", text: "Drag shoes do 12% more damage and ignore 5 armour.", apply: (r) => {
      r.kind.shoe.dmg += 0.12;
      r.pierce += 5;
    } },
    { key: "tipper", kind: "shoe", rank: 3, name: "Tippers", text: "Every fourth shoe also takes 6% of the wagon\u2019s full strength, whatever its armour.", apply: (r) => {
      r.tip = 0.06;
    } },
    { key: "armful", kind: "shoe", rank: 3, name: "An armful", text: "Drag shoes hit one more wagon each time.", apply: (r) => {
      r.kind.shoe.targets += 1;
    } },
    { key: "winch", kind: "crane", rank: 1, name: "Fast winch", text: "Cranes work 18% faster.", apply: (r) => {
      r.kind.crane.rate += 0.18;
    } },
    { key: "steady", kind: "crane", rank: 1, name: "Steady hand", text: "Cranes reach 0.3 squares further and do 10% more damage.", apply: (r) => {
      r.kind.crane.reach += 0.3;
      r.kind.crane.dmg += 0.1;
    } },
    { key: "follow", kind: "crane", rank: 3, name: "Follow through", text: "A crane that wrecks a wagon can hit again at once.", apply: (r) => {
      r.follow = true;
    } },
    { key: "breakers", kind: "crane", rank: 3, name: "Breakers\u2019 yard", text: "Wagons wrecked by a crane pay 60% more brass.", apply: (r) => {
      r.salvage += 0.6;
    } },
    { key: "squeeze", kind: "brake", rank: 1, name: "Hard squeeze", text: "Brakes slow wagons a little more.", apply: (r) => {
      r.squeeze -= 0.07;
    } },
    { key: "warm", kind: "brake", rank: 1, name: "Warm blocks", text: "Brakes also damage the wagons they slow: 4 a second for each level of the brake. The damage grows in later waves.", apply: (r) => {
      r.grind += 4;
    } },
    { key: "dragging", kind: "brake", rank: 3, name: "Dragging brakes", text: "Wagons stay slow for 1.5 seconds after they leave the brakes.", apply: (r) => {
      r.drag = 1.5;
    } },
    { key: "vice", kind: "brake", rank: 3, name: "The vice", text: "Brakes slow engines as much as other wagons. Every wagon in a brake takes 12% more damage.", apply: (r) => {
      r.vice = true;
      r.squeal += 0.12;
    } },
    { key: "wide", kind: "caps", rank: 1, name: "Wide powder", text: "Blasts are 18% wider.", apply: (r) => {
      r.kind.caps.splash += 0.18;
    } },
    { key: "short", kind: "caps", rank: 1, name: "Short fuse", text: "Caps are laid 18% faster.", apply: (r) => {
      r.kind.caps.rate += 0.18;
    } },
    { key: "even", kind: "caps", rank: 3, name: "Even bang", text: "A blast does full damage to every wagon it reaches, not only to the one on top of it.", apply: (r) => {
      r.spread = 1;
    } },
    { key: "smoke", kind: "caps", rank: 3, name: "Powder smoke", text: "A blast slows every wagon it hits for 1.2 seconds.", apply: (r) => {
      r.smoke = 1.2;
    } }
  ];
  var CREW_HABITS = Object.fromEntries(LIST2.map((h) => [h.key, h]));
  var habitsFor = (kind, rank) => LIST2.filter((h) => h.kind === kind && h.rank === rank);

  // src/upgrades.ts
  var LIST3 = [
    // ---- drag shoes
    {
      key: "skip",
      name: "Skipping shoe",
      class: 2,
      kind: "shoe",
      pairs: ["hotbox", "fourth", "rust", "shortline"],
      text: "Every shoe skips on to one more wagon close by, with 60% of its damage.",
      apply: (r) => {
        r.skip = 0.6;
      }
    },
    {
      key: "hotbox",
      name: "Hot boxes",
      class: 2,
      kind: "shoe",
      pairs: ["flashpoint", "skip", "shortline"],
      text: "Shoes also burn the wagon: 50% of the damage of each hit again, as heat. Armour does not stop heat.",
      apply: (r) => {
        r.heat += 0.5;
      }
    },
    {
      key: "racks",
      name: "Shared racks",
      class: 3,
      kind: "shoe",
      pairs: ["bulk", "bigcrew", "trade"],
      text: "A drag shoe works 22% faster for each other drag shoe right next to it.",
      apply: (r) => {
        r.rack += 0.22;
      }
    },
    {
      key: "shortline",
      name: "Short throw",
      class: 3,
      kind: "shoe",
      pairs: ["hotbox", "skip", "rust"],
      text: "Drag shoes work 50% faster.",
      but: "Their reach is 0.3 squares shorter.",
      apply: (r) => {
        r.kind.shoe.rate += 0.5;
        r.kind.shoe.reach -= 0.3;
      }
    },
    {
      key: "fourth",
      name: "Fourth shoe",
      class: 2,
      kind: "shoe",
      pairs: ["jam", "skip", "shortline"],
      text: "Every fourth shoe jams a wheel and stops the wagon for a second. This works three times on each wagon.",
      apply: (r) => {
        r.chock = 1;
      }
    },
    {
      key: "bulk",
      name: "Shoes by the crate",
      class: 3,
      kind: "shoe",
      pairs: ["racks", "trade", "bigcrew"],
      text: "Drag shoes cost half as much to build, and reach 0.15 squares further.",
      apply: (r) => {
        r.kind.shoe.cost -= 0.5;
        r.kind.shoe.reach += 0.15;
      }
    },
    // ---- cranes
    {
      key: "swing",
      name: "Swing through",
      class: 2,
      kind: "crane",
      pairs: ["jam", "finish", "secondhook"],
      text: "When a crane drops its load, the wagons beside the target are hit too, for half the damage.",
      apply: (r) => {
        r.swing += 0.5;
      }
    },
    {
      key: "deadweight",
      name: "Dead weight",
      class: 3,
      kind: "crane",
      pairs: ["finish", "opening"],
      text: "Cranes do 55% more damage.",
      but: "They work 15% slower.",
      apply: (r) => {
        r.kind.crane.dmg += 0.55;
        r.kind.crane.rate -= 0.15;
      }
    },
    {
      key: "dragback",
      name: "Drag chain",
      class: 2,
      kind: "crane",
      pairs: ["jam", "secondhook", "packed"],
      text: "Every hit from a crane drags the wagon back 0.7 squares.",
      apply: (r) => {
        r.haulBack += 0.7;
      }
    },
    {
      key: "finish",
      name: "Breaker\u2019s hook",
      class: 1,
      kind: "crane",
      pairs: ["swing", "secondhook", "hotbox"],
      text: "A crane hit that leaves a wagon under 25% strength wrecks it, for 50% more brass. Not engines.",
      apply: (r) => {
        r.finish = 0.25;
      }
    },
    {
      key: "longjib",
      name: "Long jib",
      class: 3,
      kind: "crane",
      pairs: ["secondhook", "smallcrew"],
      text: "Cranes reach 0.7 squares further.",
      but: "They cost 15% more to build.",
      apply: (r) => {
        r.kind.crane.reach += 0.7;
        r.kind.crane.cost += 0.15;
      }
    },
    {
      key: "secondhook",
      name: "Second hook",
      class: 1,
      kind: "crane",
      pairs: ["swing", "finish", "dragback"],
      text: "Every crane hits two wagons at once.",
      but: "Cranes work 35% slower.",
      apply: (r) => {
        r.kind.crane.targets += 1;
        r.kind.crane.rate -= 0.35;
      }
    },
    // ---- brakes
    {
      key: "grinding",
      name: "Grinding blocks",
      class: 3,
      kind: "brake",
      pairs: ["stacked", "longbeams", "drysand"],
      text: "Brakes also damage the wagons they slow: 5 a second for each level of the brake. It grows in later waves.",
      apply: (r) => {
        r.grind += 5;
      }
    },
    {
      key: "squeal",
      name: "Locked wheels",
      class: 2,
      kind: "brake",
      pairs: ["longbeams", "packed", "drysand"],
      text: "A wagon held in a brake takes 30% more damage from everything.",
      apply: (r) => {
        r.squeal += 0.3;
      }
    },
    {
      key: "stacked",
      name: "Double beams",
      class: 2,
      kind: "brake",
      pairs: ["grinding", "longbeams", "squeal"],
      text: "Every brake slows wagons a little more. A second brake on the same rail now slows them further.",
      apply: (r) => {
        r.stack = true;
        r.squeeze -= 0.05;
      }
    },
    {
      key: "bell",
      name: "Dead man\u2019s handle",
      class: 1,
      kind: "brake",
      pairs: ["jam", "squeal", "stacked"],
      text: "Every 4 seconds, each brake stops one wagon completely for a second. A brake can do this once to each wagon.",
      apply: (r) => {
        r.bell = 4;
      }
    },
    {
      key: "longbeams",
      name: "Long beams",
      class: 3,
      kind: "brake",
      pairs: ["squeal", "grinding", "packed"],
      text: "Brakes reach 0.6 squares further along the rails.",
      but: "They cost 15% more to build.",
      apply: (r) => {
        r.kind.brake.reach += 0.6;
        r.kind.brake.cost += 0.15;
      }
    },
    {
      key: "drysand",
      name: "Dry sand",
      class: 3,
      kind: "brake",
      pairs: ["squeal", "flashpoint", "grinding"],
      text: "Oil no longer makes your brakes slip. An oil tank held in a brake catches fire.",
      apply: (r) => {
        r.grip = 1;
        r.oilFire = true;
        r.squeeze -= 0.04;
      }
    },
    // ---- caps
    {
      key: "chain",
      name: "Daisy chain",
      class: 1,
      kind: "caps",
      pairs: ["shove", "jam", "loose", "flashpoint"],
      text: "A wagon wrecked by a blast explodes too, with 40% of its full strength as damage.",
      apply: (r) => {
        r.chain = 0.4;
      }
    },
    {
      key: "echo",
      name: "Second fuse",
      class: 2,
      kind: "caps",
      pairs: ["loose", "chain", "packed"],
      text: "Every blast goes off again half a second later, for 45% of the damage.",
      apply: (r) => {
        r.echo = 0.45;
      }
    },
    {
      key: "shaped",
      name: "Shaped charge",
      class: 3,
      kind: "caps",
      pairs: ["packed", "opening"],
      not: ["loose"],
      text: "Blasts do 60% more damage.",
      but: "They are 25% narrower.",
      apply: (r) => {
        r.kind.caps.dmg += 0.6;
        r.kind.caps.splash -= 0.25;
      }
    },
    {
      key: "loose",
      name: "Loose powder",
      class: 3,
      kind: "caps",
      pairs: ["chain", "echo", "jam"],
      not: ["shaped"],
      text: "Blasts are 45% wider.",
      apply: (r) => {
        r.kind.caps.splash += 0.45;
      }
    },
    {
      key: "shove",
      name: "Back blast",
      class: 2,
      kind: "caps",
      pairs: ["chain", "jam", "packed"],
      text: "A blast pushes every wagon it hits back 0.6 squares.",
      apply: (r) => {
        r.shove = 0.6;
      }
    },
    {
      key: "flashpoint",
      name: "Flash point",
      class: 1,
      kind: null,
      pairs: ["hotbox", "drysand", "chain"],
      needs: ["hotbox", "drysand"],
      text: "Hit a burning wagon, and its heat goes off as a blast. That blast can set off the next burning wagon.",
      apply: (r) => {
        r.flash = true;
        r.heat += 0.15;
      }
    },
    {
      key: "packed",
      name: "Ballast tamped",
      class: 2,
      kind: "caps",
      pairs: ["squeal", "longbeams", "shaped"],
      text: "Blasts do 70% more damage to a wagon held in a brake.",
      apply: (r) => {
        r.packed = 0.7;
      }
    },
    // ---- the whole yard
    {
      key: "jam",
      name: "Buffer to buffer",
      class: 2,
      kind: null,
      pairs: ["bell", "fourth", "shove", "swing"],
      text: "A wagon pressed against another wagon takes 35% more damage.",
      apply: (r) => {
        r.jam += 0.35;
      }
    },
    {
      key: "opening",
      name: "Flying start",
      class: 3,
      kind: null,
      pairs: ["deadweight", "shaped", "echo"],
      text: "The first hit on an undamaged wagon does 90% more damage.",
      apply: (r) => {
        r.opening += 0.9;
      }
    },
    {
      key: "closing",
      name: "Rotten planks",
      class: 3,
      kind: null,
      pairs: ["hotbox", "finish", "skip"],
      text: "Wagons under half their strength take 25% more damage.",
      apply: (r) => {
        r.closing += 0.25;
      }
    },
    {
      key: "rust",
      name: "Rust",
      class: 3,
      kind: null,
      pairs: ["skip", "shortline", "echo"],
      text: "Every hit takes 2 off a wagon\u2019s armour for good. All machines do 6% more damage.",
      apply: (r) => {
        r.rust += 2;
        everyKind(r, (k) => {
          k.dmg += 0.06;
        });
      }
    },
    {
      key: "smallcrew",
      name: "Small crew",
      class: 1,
      kind: null,
      pairs: ["longjib", "deadweight", "apprentice"],
      not: ["bigcrew", "mixed"],
      text: "While you have no more than 6 machines, every one does 40% more damage.",
      apply: (r) => {
        r.small = 0.4;
        r.smallMax = 6;
      }
    },
    {
      key: "bigcrew",
      name: "Big crew",
      class: 2,
      kind: null,
      pairs: ["racks", "bulk", "trade", "elbow"],
      not: ["smallcrew"],
      text: "Normally each extra machine of the same kind costs more. Now the price stays the same.",
      but: "Every level costs 10% more.",
      apply: (r) => {
        r.crowding = 0;
        r.markCost += 0.1;
      }
    },
    {
      key: "elbow",
      name: "Side by side",
      class: 3,
      kind: null,
      pairs: ["racks", "bigcrew"],
      text: "Machines work 6% faster for each machine right next to them, five at most. Brakes that only slow gain nothing.",
      apply: (r) => {
        r.elbow += 0.06;
      }
    },
    {
      key: "mixed",
      name: "All trades",
      class: 2,
      kind: null,
      pairs: ["elbow", "squeal"],
      not: ["trade", "smallcrew"],
      text: "With all four kinds of machine in the yard, every one works 22% faster. Brakes that only slow gain nothing.",
      apply: (r) => {
        r.mixed = 0.22;
      }
    },
    {
      key: "trade",
      name: "One trade",
      class: 2,
      kind: null,
      pairs: ["bulk", "racks", "bigcrew"],
      not: ["mixed"],
      text: "Your most common kind of machine does 10% more damage for each one you have.",
      but: "All other kinds do 15% less.",
      apply: (r) => {
        r.trade = 0.1;
      }
    },
    {
      key: "apprentice",
      name: "Ready made",
      class: 2,
      kind: null,
      pairs: ["smallcrew", "advance"],
      text: "Machines are built at level 2, for less: a drag shoe costs 37 instead of 45.",
      but: "You cannot build at level 1, for 25.",
      apply: (r) => {
        r.apprentice = true;
      }
    },
    {
      key: "signalbox",
      name: "New signal box",
      class: 2,
      kind: null,
      pairs: ["shortline", "secondhook", "longbeams"],
      text: "Every machine reaches 0.25 squares further.",
      apply: (r) => {
        everyKind(r, (k) => {
          k.reach += 0.25;
        });
      }
    },
    // ---- brass and sheds
    {
      key: "dealer",
      name: "Scrap dealer",
      class: 3,
      kind: null,
      pairs: ["advance", "apprentice"],
      text: "When you sell a machine you get all its brass back. Each cleared wave pays 4 brass more.",
      apply: (r) => {
        r.refund = 1;
        r.wavePay += 4;
      }
    },
    {
      key: "overtime",
      name: "Overtime",
      class: 3,
      kind: null,
      pairs: ["strongbox", "fitters"],
      text: "Sending a wave early pays twice as much. The countdown and the bonus last 8 seconds longer.",
      apply: (r) => {
        r.early += 1;
        r.earlySeconds += 8;
      }
    },
    {
      key: "strongbox",
      name: "Strongbox",
      class: 2,
      kind: null,
      pairs: ["overtime", "dealer"],
      text: "Each cleared wave pays you 8% of the brass you have, 30 at most, plus 3 more.",
      apply: (r) => {
        r.interest = 0.08;
        r.interestMax = 30;
        r.wavePay += 3;
      }
    },
    {
      key: "advance",
      name: "Wages in advance",
      class: 3,
      kind: null,
      pairs: ["apprentice", "dealer", "fitters"],
      text: "You start every yard with 90 more brass.",
      but: "The sheds start with 15 less strength.",
      apply: (r) => {
        r.brass += 90;
        r.sheds -= 15;
      }
    },
    {
      key: "fitters",
      name: "Shed fitters",
      class: 3,
      kind: null,
      pairs: ["advance", "overtime"],
      text: "The sheds get 4 strength back after every cleared wave.",
      apply: (r) => {
        r.mend += 4;
      }
    },
    {
      key: "buffers",
      name: "New buffer stops",
      class: 2,
      kind: null,
      pairs: ["advance", "overtime"],
      text: "In each wave, the first two wagons to reach the sheds are wrecked and do no harm. Engines still get through.",
      apply: (r) => {
        r.buffers += 2;
      }
    },
    {
      key: "specials",
      name: "Brass specials",
      class: 3,
      kind: null,
      pairs: ["strongbox", "dealer"],
      text: "The brass skate, a wagon that pays well, comes in every second wave instead of every fifth.",
      apply: (r) => {
        r.goldenEvery = 2;
      }
    }
  ];
  var UPGRADES = Object.fromEntries(LIST3.map((u) => [u.key, u]));
  var UPGRADE_ORDER = LIST3.map((u) => u.key);
  var CLASS_NAMES = { 3: "Third class", 2: "Second class", 1: "First class" };

  // src/shift.ts
  var SHAPE = [0.75, 0.8, 0.85, 1.25, 0.65, 0.9, 1, 1.2, 0.7, 1, 1.15, 1];
  var TEST_AT = 4;
  var TURN_AT = 8;
  var LEGS = [
    { waves: 12, grade: 0, hp: 0.9, engines: 1, brass: 180, shape: SHAPE, turn: { name: "Well wagons", at: TURN_AT } },
    { waves: 12, grade: 1, hp: 1.13, engines: 1, brass: 240, shape: SHAPE, turn: { name: "Oil", at: TURN_AT } },
    { waves: 12, grade: 2, hp: 1.55, engines: 1, brass: 300, shape: SHAPE, turn: { name: "Workshops", at: TURN_AT }, rareAt: [10] },
    { waves: 12, grade: 3, hp: 1.98, engines: 2, brass: 370, shape: SHAPE, turn: { name: "All sorts", at: TURN_AT }, rareAt: [9, 10] }
  ];
  var ALL_WAVES = LEGS.reduce((n, leg) => n + leg.waves, 0);
  function engineStrength(leg, yard2) {
    const { waves, grade, hp } = LEGS[leg];
    return Math.round(WAGONS.loco.hp * hpMulForWave(waves + grade) * YARDS[yard2].hp * hp);
  }
  var DERAIL_FROM = 3800;
  function engineWord(leg, yard2, full = true) {
    const { engines, waves } = LEGS[leg];
    if (engines === 0) return "";
    const crane = engineStrength(leg, yard2) < DERAIL_FROM;
    const best2 = full ? `Best: a ${crane ? "Yard crane, or one upgraded to a Drop ball" : "Drag shoe upgraded to Derail, or a Yard crane to Drop ball"}.` : `A ${crane ? "Yard crane" : "Derail"} or Drop ball works best.`;
    return ` Wave ${waves} has ${engines === 1 ? "an engine" : "two engines"}. ${best2}`;
  }
  var TURNS2 = {
    "Well wagons": { what: "Well wagons", tip: "Wreck them early: each one drops two skates." },
    Oil: { what: "Oil tanks", tip: "Brakes slip near them." },
    Workshops: { what: "Workshop vans", tip: "They repair other wagons. Set a machine to aim at Vans." },
    "All sorts": { what: "All kinds of wagon", tip: "Fast, heavy and armoured ones come together." }
  };
  function turnWord(leg) {
    const { turn } = LEGS[leg];
    return turn ? ` ${TURNS2[turn.name].what} come from wave ${turn.at}.` : "";
  }
  function raresOf(seed2, leg) {
    const before2 = LEGS.slice(0, leg).reduce((n, l) => n + (l.rareAt?.length ?? 0), 0);
    const order = rareOrder(seed2);
    return Object.fromEntries((LEGS[leg].rareAt ?? []).map((at2, i) => [at2, order[before2 + i]]));
  }
  function signsOf(leg, yard2, rare = {}) {
    const { turn, waves } = LEGS[leg];
    const signs = { [TEST_AT - 1]: `Wave ${TEST_AT} is the first big one. Get ready for it now.` };
    if (turn) signs[turn.at - 1] = `${TURNS2[turn.name].what} come from wave ${turn.at}. ${TURNS2[turn.name].tip}`;
    for (const [at2, key] of Object.entries(rare)) signs[Number(at2) - 1] = `Wave ${at2} has a ${WAGONS[key].name.toLowerCase()}: ${WAGONS[key].brief}`;
    const engine2 = engineWord(leg, yard2, false).trim();
    if (engine2) signs[waves - 2] = engine2;
    return signs;
  }
  var CLEAN = 90;
  var OFFERED = 3;
  var REROLLS = 1;
  var TICKETS = 2;
  function newShift(seed2, first = false, levers = [], grade = 0) {
    const rng = makeRng(`${seed2}|order`);
    const rest = YARD_ORDER.slice(1);
    if (!first) {
      for (let i = rest.length - 1; i > 0; i -= 1) {
        const j = Math.floor(rng() * (i + 1));
        [rest[i], rest[j]] = [rest[j], rest[i]];
      }
    }
    return {
      seed: seed2,
      levers: [...levers],
      grade,
      order: [YARD_ORDER[0], ...rest].slice(0, LEGS.length),
      leg: 0,
      stage: "yard",
      picks: [],
      learned: { shoe: 0, crane: 0, brake: 0, caps: 0 },
      habits: [],
      used: [],
      offer: [],
      more: 0,
      rerolls: 0,
      passed: [],
      paid: 0,
      waves: 0,
      clean: 0,
      worn: 0
    };
  }
  function rulesFor(shift2) {
    const r = plainRules();
    r.earlySeconds = LEG_SECONDS;
    for (const g of GRADES.slice(0, shift2.grade + 1)) g.apply?.(r);
    for (const key of shift2.levers) {
      const lever = LEVERS[key];
      if (!lever) continue;
      lever.apply(r);
      r.thrown[lever.base] = lever.row;
    }
    for (const key of shift2.picks) UPGRADES[key]?.apply(r);
    for (const key of shift2.habits) CREW_HABITS[key]?.apply(r);
    for (const kind of MACHINE_ORDER) if (rankOf(shift2.learned[kind]) >= FOREMAN) r.kind[kind].headStart = true;
    const { grade, levers, picks, habits, learned } = shift2;
    const was = { grade, levers: [...levers], picks: [...picks], habits: [...habits], learned: { ...learned } };
    const kept4 = /* @__PURE__ */ new Map();
    r.without = (base) => {
      const known2 = kept4.get(base) ?? rulesFor({ ...was, levers: was.levers.filter((k) => LEVERS[k]?.base !== base) });
      kept4.set(base, known2);
      return known2;
    };
    return r;
  }
  var shedsAt = (shift2, rules = rulesFor(shift2)) => Math.max(1, rules.sheds - shift2.worn);
  function openLeg(shift2, carried2 = {}) {
    const { brass, rareAt: _at, ...leg } = LEGS[shift2.leg];
    const rare = raresOf(shift2.seed, shift2.leg);
    const rules = rulesFor(shift2);
    const state2 = newGame(`${shift2.seed}|${shift2.leg}`, carried2.run ?? 0, {
      seen: carried2.seen ?? [],
      habits: carried2.habits ?? {},
      yard: shift2.order[shift2.leg],
      leg: { ...leg, rare, signs: signsOf(shift2.leg, shift2.order[shift2.leg], rare) },
      rules,
      brass: brass + rules.brass
    });
    state2.condition = shedsAt(shift2, rules);
    if (shift2.leg > 0) state2.opens = { left: OPEN_SECONDS, of: OPEN_SECONDS };
    return state2;
  }
  var isClean = (state2) => state2.condition >= CLEAN;
  var paidFor = (state2) => state2.tally.held ? { held: PAYS.held, lost: 0 } : { held: 0, lost: state2.tally.cleared >= PAYS.lostAfter ? PAYS.lost : 0 };
  function closeLeg(shift2, state2) {
    if (shift2.stage !== "yard") return;
    for (const kind of MACHINE_ORDER) shift2.learned[kind] += state2.tally.learned[kind];
    shift2.waves += state2.tally.cleared;
    if (!state2.tally.held) {
      shift2.stage = "lost";
      return;
    }
    shift2.paid += 1;
    if (isClean(state2)) shift2.clean += 1;
    if (shift2.leg === LEGS.length - 1) {
      shift2.stage = "won";
      return;
    }
    if (shift2.grade > 0) {
      const short = Math.max(0, state2.rules.sheds - state2.condition);
      shift2.worn = short - Math.floor(short * MENDED + 1e-9);
    }
    shift2.used = [...state2.built];
    shift2.leg += 1;
    shift2.stage = "choose";
    shift2.rerolls = REROLLS + rulesFor(shift2).deals;
    shift2.passed = [];
    shift2.more = TICKETS - 1;
    shift2.offer = deal(shift2);
  }
  function promotions(shift2) {
    return MACHINE_ORDER.flatMap((kind) => [1, 3].flatMap((rank) => {
      if (rankOf(shift2.learned[kind]) < rank) return [];
      const options = habitsFor(kind, rank);
      return options.some((h) => shift2.habits.includes(h.key)) ? [] : [{ kind, rank, options }];
    }));
  }
  function promote(shift2, key) {
    if (shift2.stage !== "choose" || !promotions(shift2).some((p) => p.options.some((h) => h.key === key))) return false;
    shift2.habits.push(key);
    return true;
  }
  function heldBack(shift2, thrown, key, tallies) {
    const why = lockedBy(thrown, key, tallies);
    const clash = shift2?.picks.find((p) => LEVERS[key].bars?.includes(p));
    return why ?? (clash ? `Your ticket ${UPGRADES[clash].name} does not go with it, so you cannot buy it in this shift.` : null);
  }
  var joined = (shift2, frame2) => LEVER_ORDER.reduce((have, k) => !frame2.includes(k) || have.includes(k) || heldBack(shift2, have, k, Infinity) ? have : [...have, k], shift2.levers);
  function bring(shift2, frame2) {
    const levers = joined(shift2, frame2);
    if (levers.length === shift2.levers.length) return false;
    const before2 = rulesFor(shift2).deals;
    shift2.levers = levers;
    if (shift2.stage !== "choose") return true;
    shift2.rerolls += rulesFor(shift2).deals - before2;
    const good = shift2.offer.filter((k) => mayOffer(shift2, k));
    if (good.length < shift2.offer.length) shift2.offer = deal(shift2, good);
    return true;
  }
  var CHANCE = { 3: { at: 60, per: -9 }, 2: { at: 32, per: 3 }, 1: { at: 8, per: 6 } };
  function mayOffer(shift2, key) {
    const u = UPGRADES[key];
    if (!u || shift2.picks.includes(key)) return false;
    if (u.not?.some((k) => shift2.picks.includes(k))) return false;
    if (shift2.levers.some((k) => LEVERS[k].bars?.includes(key))) return false;
    return !u.needs || u.needs.some((k) => shift2.picks.includes(k));
  }
  var suits = (shift2, key) => {
    const { kind } = UPGRADES[key];
    return kind === null || shift2.used.includes(kind);
  };
  function deal(shift2, keep = []) {
    const seen2 = shift2.passed;
    const rng = makeRng(`${shift2.seed}|offer|${shift2.leg}|${shift2.picks.length}|${seen2.length}`);
    const out2 = [...keep];
    while (out2.length < OFFERED) {
      const strange = out2.some((k) => !suits(shift2, k));
      const open2 = UPGRADE_ORDER.filter((k) => mayOffer(shift2, k) && !out2.includes(k) && !seen2.includes(k) && (!strange || suits(shift2, k)));
      if (open2.length === 0) break;
      const weights2 = open2.map((k) => {
        const c = CHANCE[UPGRADES[k].class];
        const goes = shift2.picks.some((p) => UPGRADES[p].pairs.includes(k) || UPGRADES[k].pairs.includes(p));
        const alike2 = open2.filter((o) => UPGRADES[o].class === UPGRADES[k].class).length;
        return (c.at + c.per * shift2.leg) / alike2 * (goes ? 1.8 : 1);
      });
      let at2 = rng() * weights2.reduce((a, b) => a + b, 0);
      let i = 0;
      while (i < open2.length - 1 && at2 >= weights2[i]) {
        at2 -= weights2[i];
        i += 1;
      }
      out2.push(open2[i]);
    }
    return out2;
  }
  function reroll(shift2) {
    if (shift2.stage !== "choose" || shift2.rerolls <= 0) return false;
    shift2.rerolls -= 1;
    shift2.passed.push(...shift2.offer);
    shift2.offer = deal(shift2);
    return true;
  }
  function take(shift2, key) {
    if (shift2.stage !== "choose" || !shift2.offer.includes(key) || promotions(shift2).length > 0) return false;
    shift2.picks.push(key);
    if (shift2.more > 0) {
      shift2.more -= 1;
      shift2.passed.push(...shift2.offer.filter((k) => k !== key));
      shift2.offer = deal(shift2);
      if (shift2.offer.length > 0) return true;
    }
    shift2.offer = [];
    shift2.stage = "yard";
    return true;
  }
  var goesWith = (shift2, key) => shift2.picks.filter((p) => UPGRADES[p].pairs.includes(key) || UPGRADES[key].pairs.includes(p));

  // src/save.ts
  var SHIFT_KEY = "switchyard.shift";
  var CAREER_KEY = "switchyard.career";
  var VERSION = 1;
  var WORST = 1e3;
  var OLD_YARDS = 6;
  function parse(text) {
    try {
      const got = JSON.parse(text ?? "");
      return got !== null && typeof got === "object" && !Array.isArray(got) ? got : null;
    } catch {
      return null;
    }
  }
  var count = (v, most = 1e6) => typeof v === "number" && Number.isInteger(v) && v >= 0 ? Math.min(v, most) : 0;
  var words = (v) => Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string"))] : [];
  var known = (table, key) => Object.prototype.hasOwnProperty.call(table, key);
  var openedBy = (career2) => Math.max(career2.opened ?? 0, career2.wins > 0 ? 1 : 0);
  var purse = (career2) => career2.tallies + PAYS.firstWin * career2.firsts.length;
  function bank(career2, n) {
    const got = Math.max(0, Math.min(n, FRAME.yards - career2.tallies));
    career2.tallies += got;
    return got;
  }
  function payYard(career2, state2) {
    const { held: held2, lost } = paidFor(state2);
    if (state2.tally.held) career2.yards += 1;
    return { held: bank(career2, held2), lost: bank(career2, lost) };
  }
  function payOwed(career2, shift2) {
    const owed = shift2.leg - shift2.paid;
    if (owed <= 0) return false;
    career2.yards += owed;
    career2.tallies = Math.max(career2.tallies, oldTallies(career2.yards) - PAYS.firstWin * career2.firsts.length);
    shift2.paid = shift2.leg;
    return true;
  }
  function payWin(career2, grade) {
    if (career2.firsts.includes(grade)) return 0;
    career2.firsts = [...career2.firsts, grade];
    return PAYS.firstWin;
  }
  function noLess(saved2, mine) {
    const most = (key) => Math.max(saved2[key], mine[key]);
    const opened2 = Math.max(saved2.opened ?? 0, mine.opened ?? 0);
    return {
      ...saved2,
      shifts: most("shifts"),
      wins: most("wins"),
      furthest: most("furthest"),
      yards: most("yards"),
      tallies: most("tallies"),
      firsts: [.../* @__PURE__ */ new Set([...saved2.firsts, ...mine.firsts])],
      ...opened2 > 0 ? { opened: opened2 } : {}
    };
  }
  var leversIn = (got) => got.notches === true ? words(got.levers) : inNotches(words(got.levers));
  function readCareer(text) {
    const got = parse(text) ?? {};
    const shifts = count(got.shifts);
    const yards = count(got.yards, (shifts + 1) * Math.max(OLD_YARDS, LEGS.length));
    const wins = Math.min(shifts, count(got.wins));
    const opened2 = Math.min(asGrade(got.opened), wins);
    const firsts = Array.isArray(got.firsts) ? [...new Set(got.firsts.filter((g) => typeof g === "number" && Number.isInteger(g) && g >= 0 && asGrade(g) === g))].slice(0, wins) : Array.from({ length: Math.max(opened2, wins > 0 ? 1 : 0) }, (_, g) => g);
    const wanted = trueLevers(leversIn(got), Infinity);
    const tallies = typeof got.tallies === "number" && Number.isInteger(got.tallies) && got.tallies >= 0 ? Math.min(got.tallies, FRAME.old) : Math.min(FRAME.old, Math.max(oldTallies(yards), spent(wanted)) - PAYS.firstWin * firsts.length);
    const levers = trueLevers(wanted, purse({ tallies, firsts }));
    const newest = words(got.newest).filter((k) => levers.includes(k));
    return {
      shifts,
      wins,
      furthest: count(got.furthest, ALL_WAVES),
      yards,
      tallies,
      firsts,
      levers,
      ...opened2 > 0 ? { opened: opened2 } : {},
      ...newest.length > 0 ? { newest, told: got.told === true } : {}
    };
  }
  function throwFor(career2, key) {
    const levers = throwLever(career2.levers, key, purse(career2));
    return levers === career2.levers ? career2 : { ...career2, levers, newest: [...career2.told ? [] : career2.newest ?? [], key], told: false };
  }
  function throwNow(career2, going, key) {
    if (career2.levers.includes(key) || heldBack(going, career2.levers, key, purse(career2))) return null;
    const next2 = throwFor(career2, key);
    if (going) bring(going, next2.levers);
    return next2;
  }
  var keepOnly = (career2, levers) => ({ ...career2, levers, ...career2.newest ? { newest: career2.newest.filter((k) => levers.includes(k)) } : {} });
  function toldOf(career2, ran) {
    if (!career2.newest || career2.told) return;
    const left = career2.newest.filter((k) => !ran(k));
    if (left.length === career2.newest.length) return;
    career2.told = left.length === 0;
    if (left.length > 0) career2.newest = left;
  }
  var writeCareer = (career2) => JSON.stringify({ v: VERSION, notches: true, ...career2 });
  function readShift(text) {
    const got = parse(text);
    if (!got || got.v !== VERSION || typeof got.seed !== "string" || got.seed.length > 80) return null;
    if (got.stage !== "yard" && got.stage !== "choose") return null;
    const had = words(got.order).filter((k) => YARD_ORDER.includes(k));
    const at2 = count(got.leg);
    if (had.length !== LEGS.length && had.length !== OLD_YARDS || at2 >= had.length) return null;
    const leg = Math.min(at2, LEGS.length - 1);
    const order = [...had.slice(0, leg), had[at2], ...had.slice(at2 + 1)].slice(0, LEGS.length);
    const learnedIn = got.learned && typeof got.learned === "object" ? got.learned : {};
    const amount = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.min(v, 1e5) : 0;
    const shift2 = {
      seed: got.seed,
      levers: trueLevers(leversIn(got), Infinity),
      grade: asGrade(got.grade),
      order,
      leg,
      stage: got.stage,
      picks: words(got.picks).filter((k) => known(UPGRADES, k)),
      learned: { shoe: amount(learnedIn.shoe), crane: amount(learnedIn.crane), brake: amount(learnedIn.brake), caps: amount(learnedIn.caps) },
      habits: words(got.habits).filter((k) => known(CREW_HABITS, k)),
      used: MACHINE_ORDER.filter((k) => words(got.used).includes(k)),
      offer: [],
      rerolls: count(got.rerolls, REROLLS + 1),
      more: got.more === void 0 && got.stage === "choose" ? TICKETS - 1 : count(got.more, TICKETS - 1),
      paid: leg - at2 + count(got.paid, at2),
      passed: words(got.passed).filter((k) => known(UPGRADES, k)),
      waves: count(got.waves, 1e3),
      clean: count(got.clean, LEGS.length),
      worn: 0
    };
    shift2.rerolls = Math.min(shift2.rerolls, REROLLS + rulesFor(shift2).deals);
    if (shift2.grade > 0) shift2.worn = count(got.worn, WORST);
    shift2.offer = words(got.offer).filter((k) => mayOffer(shift2, k)).slice(0, OFFERED);
    if (shift2.stage === "choose" && (shift2.offer.length === 0 || leg === 0)) return null;
    return shift2.picks.length > shift2.leg * TICKETS ? null : shift2;
  }
  var writeShift = (shift2) => JSON.stringify({ v: VERSION, notches: true, ...shift2 });

  // src/frame.ts
  var plural = (n, one) => `${n} ${n === 1 ? one : one.replace(/y$/, "ie") + "s"}`;
  var lineOf = (key) => LINES.find((l) => l.key === key);
  function leverPicture(thrown) {
    return svg(
      "svg",
      { viewBox: "0 0 24 24", width: 24, height: 24, "aria-hidden": "true", class: `handle${thrown ? " is-thrown" : ""}` },
      svg("path", { class: "handle__arm", d: "M12 19V5" }),
      svg("circle", { class: "handle__knob", cx: 12, cy: 5, r: 3 }),
      svg("path", { class: "handle__foot", d: "M5 20h14" })
    );
  }
  var wordsOn = (l) => l.but ? `${l.text} ${l.but}` : l.text;
  function leverList(keys) {
    return node("ul", "levers", "", ...WHOLE.filter((l) => keys.includes(l.key)).map((l) => {
      const all = notchesOf(l.key);
      const on = all.filter((o) => keys.includes(o.key));
      return node("li", "", "", leverPicture(true), node("b", "", `${l.name}${all.length > 1 ? `, ${on.length} of ${all.length}` : ""}`), node("span", "", wordsOn(on[on.length - 1])));
    }));
  }
  var shape = (cls, ...d) => svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", class: cls }, ...d.map((path) => svg("path", { d: path })));
  function plate(l, levers, state2, css) {
    const all = notchesOf(l.key);
    const n = all.filter((o) => levers.includes(o.key)).length;
    const next2 = nextNotch(levers, l.key);
    const mark2 = n === all.length ? shape("lever__mark lever__mark--tick", "M5 12.5l5 5L19.5 7") : state2 === "locked" ? shape("lever__mark lever__mark--lock", "M8 11V8a4 4 0 0 1 8 0v3", "M6 11h12v8H6z") : node("span", `lever__mark lever__mark--${state2 === "free" ? "free" : "short"}`, String(next2.cost));
    const b = node(
      "button",
      `lever is-${state2}${n > 0 ? " has-notch" : ""}${l.but ? " lever--end" : ""}`,
      "",
      node("span", "lever__art", "", platePicture(l.key, css)),
      ...all.length > 1 ? [pips(n, all.length)] : [],
      mark2,
      node("span", "lever__name", l.name)
    );
    b.type = "button";
    b.dataset.key = l.key;
    const how = state2 === "free" ? "can be bought" : state2 === "short" ? "not enough tokens yet" : state2 === "locked" ? "locked" : "bought";
    b.setAttribute("aria-label", `${l.name}, ${all.length > 1 && n > 0 ? `${n} of ${all.length} steps bought${n < all.length ? `, the next ${how}` : ""}` : how}${n < all.length ? `, costs ${next2.cost}` : ""}`);
    return b;
  }
  var pips = (n, of) => node("span", "pips", "", ...Array.from({ length: of }, (_, i) => node("i", i < n ? "is-on" : "")));
  var FIRST = ["tools", "spares", "sandbags"];
  var inHand = ({ levers, purse: purse2 }) => purse2 - spent(levers);
  var byLine = (levers) => {
    const begun2 = (key) => levers.filter((k) => LEVERS[k].line === key).length + (key === "office" ? -0.5 : 0);
    return [...LINES].sort((a, b) => begun2(b.key) - begun2(a.key)).map((l) => l.key);
  };
  function suggested({ levers, purse: purse2, going }, most = 3) {
    if (levers.length === 0) return FIRST.map((k) => LEVERS[k]).filter((l) => !heldBack(going, levers, l.key, purse2)).slice(0, most);
    return byLine(levers).flatMap((line3) => leversOf(line3).filter((l) => !levers.includes(l.key) && !heldBack(going, levers, l.key, purse2)).sort((a, b) => b.cost - a.cost).slice(0, 1)).slice(0, most);
  }
  function saveFor(page) {
    const { levers, purse: purse2, going } = page;
    if (purse2 === 0) return null;
    const short = byLine(levers).flatMap((line3) => leversOf(line3)).filter((l) => !levers.includes(l.key) && heldBack(going, levers, l.key, purse2) && !heldBack(going, levers, l.key, Infinity));
    return short.sort((a, b) => a.cost - b.cost)[0] ?? null;
  }
  var discs = (n, more = 0) => {
    const row = node("span", "discs", "", ...Array.from({ length: Math.min(n, 12) + more }, (_, i) => node("i", i < Math.min(n, 12) ? "is-on" : "")));
    row.setAttribute("aria-hidden", "true");
    return row;
  };
  function toldOf2(did2) {
    const say2 = (g, more = "") => node("span", `paid__gift${g.idle ? " is-idle" : ""}`, "", node("b", "", g.name), ` ${g.told}`, ...more ? [" ", node("span", "paid__more", more)] : []);
    if (did2.length === 1) return [node("p", "paid__did", "", say2(did2[0]))];
    const rest = node("p", "paid__did paid__rest", "", ...did2.slice(1).map((g) => say2(g)));
    rest.id = "paid-rest";
    rest.hidden = true;
    const b = node("button", "paid__did paid__tell", "", say2(did2[0], `${did2.length - 1} more`));
    b.type = "button";
    b.setAttribute("aria-expanded", "false");
    b.addEventListener("click", () => {
      rest.hidden = !rest.hidden;
      b.setAttribute("aria-expanded", String(!rest.hidden));
      b.querySelector(".paid__more").textContent = rest.hidden ? `${did2.length - 1} more` : "Less";
    });
    return [b, rest];
  }
  function paintPaid(box, page, paid2, gifts2, open2) {
    const { levers, purse: purse2, tallies } = page;
    const free = inHand(page);
    const got = paid2 ? paid2.held + paid2.lost + paid2.win : 0;
    const parts = paid2 ? [paid2.held && `${paid2.held} for defending the yard`, paid2.lost && `${paid2.lost} for the waves you cleared`, paid2.win && `${paid2.win} for your first win at this difficulty`].filter(Boolean) : [];
    const full = tallies >= FRAME.yards;
    const short = levers.length === 0 ? null : saveFor(page);
    const list = suggested(page, short ? 2 : 3);
    const why = got > 0 ? `${parts.join(", ")}.` : paid2 ? full ? "You have earned all the tokens there are." : `Clear ${PAYS.lostAfter} waves in a yard and it pays a token, even if you lose.` : "";
    const say2 = levers.length === 0 && free > 0 ? "Tokens buy levers. A lever helps you in every shift from then on." : free > 0 ? "" : purse2 > 0 ? "All your tokens are spent." : "";
    const all = node("button", `act paid__all${list.length > 0 ? " has-free" : ""}`, "All levers");
    all.type = "button";
    all.addEventListener("click", () => open2());
    const did2 = paid2 ? gifts2 : [];
    const words3 = [(got > 0 || did2.length === 0) && why && why[0].toUpperCase() + why.slice(1), say2].filter(Boolean).join(" ");
    const head = node(
      "div",
      "paid__head",
      "",
      node("p", "paid__got", "", node("b", "paid__sum", got > 0 ? `+${plural(got, "token")}` : `${plural(free, "token")} to spend`), ...free > 0 ? [node("span", "paid__have", "", discs(free), ...got > 0 ? [`${free} to spend`] : [])] : []),
      all,
      ...words3 ? [node("p", "paid__why", words3)] : []
    );
    const one = (l, state2) => {
      const b = plate(LEVERS[l.base], levers, state2, 124);
      if (state2 === "short") b.append(node("span", "lever__short", "", discs(free, l.cost - free), `${l.cost - free} more`));
      b.addEventListener("click", () => open2(l.key));
      return b;
    };
    if (did2.length > 0) head.append(...toldOf2(did2));
    else if (paid2 && levers.length > 0) head.append(node("p", "paid__did", "Your levers did nothing in this yard."));
    const row = node("div", "paid__list", "", ...list.map((l) => one(l, "free")), ...short ? [one(short, "short")] : []);
    row.hidden = row.childElementCount === 0;
    box.replaceChildren(head, row);
  }
  var purseSay = ({ levers, purse: purse2, going }) => {
    const free = purse2 - spent(levers);
    const can = suggested({ levers, purse: purse2, tallies: 0, going }).length > 0;
    return { free: can, text: can ? `${plural(free, "token")} to spend` : levers.length > 0 ? `${WHOLE.filter((l) => levers.includes(l.key)).length} bought` : "Grows after every yard you defend" };
  };
  var looking = "whistle";
  var line2 = "express";
  function lookAt(key) {
    looking = LEVERS[key].base;
    line2 = LEVERS[key].line;
  }
  function noteFor(page) {
    const { levers, purse: purse2, tallies, going } = page;
    if (purse2 === 0) return "Defend a yard to earn your first tokens.";
    const free = inHand(page);
    const pay2 = tallies >= FRAME.yards ? going ? "Yards pay no more." : "Yards pay no more, but you can swap levers." : `Every yard you defend pays ${PAYS.held}.`;
    return `${free > 0 ? `${free} to spend.` : levers.length > 0 ? "All spent." : ""} ${pay2}`.trim();
  }
  var SIGN = {
    office: ["M4 20V10l8-6 8 6v10z", "M9 20v-6h6v6"],
    express: ["M3 8h11v8H3z", "M16 7l5 5-5 5"],
    skeleton: ["M7 7h10v10H7z"],
    gang: ["M3 3h8v8H3z", "M13 3h8v8h-8z", "M8 13h8v8H8z"],
    signals: ["M8 2h8v11H8z", "M12 13v9", "M11 7h2"],
    couplings: ["M2 8h7v8H2z", "M15 8h7v8h-7z", "M9 12h6"]
  };
  var across = (row, l) => row.length > 1 ? row.indexOf(l) === 0 ? 25 : 75 : 50;
  function stretch(d, how, fresh2) {
    const g = svg("g", { class: `track track--${how}${fresh2 ? " is-fresh" : ""}` });
    for (const part2 of how === "bed" ? ["sleepers"] : how === "laid" ? ["sleepers", "rails", "between"] : ["sleepers", "rails", "between", "brass"]) {
      g.append(svg("path", { d, class: `track__${part2}`, "vector-effect": "non-scaling-stroke", pathLength: 100 }));
    }
    return g;
  }
  function tracks(shown2, levers, fresh2) {
    const rows = [...new Set(shown2.map((l) => l.at))].map((at2) => shown2.filter((l) => l.at === at2));
    const box = (from, to, ...of) => {
      const pic = svg("svg", { viewBox: "0 0 100 100", preserveAspectRatio: "none", "aria-hidden": "true" }, ...of);
      const cell = node("span", "frame__track", "", pic);
      cell.style.gridRow = `${from} / ${to}`;
      return cell;
    };
    const how = (from, to) => !levers.includes(from.key) ? "bed" : levers.includes(to.key) ? "run" : "laid";
    const order = ["bed", "laid", "run"];
    return shown2.flatMap((to) => (to.needs ?? []).map((k) => LEVERS[k]).filter((from) => from.at < to.at).map((from) => ({ from, to, on: how(from, to) }))).sort((a, b) => order.indexOf(a.on) - order.indexOf(b.on)).flatMap(({ from, to, on }) => {
      const [x0, x1] = [across(rows[from.at], from), across(rows[to.at], to)];
      const last2 = 2 * to.at + 1;
      const isNew = from.key === fresh2 || to.key === fresh2;
      const bend = (a, b) => `M${a} 0C${a} 55 ${b} 45 ${b} 100`;
      if (to.at - from.at === 1) return [box(last2 - 1, last2, stretch(bend(x0, x1), on, isNew))];
      if (x0 !== 50) return [];
      return [box(2 * from.at + 2, last2 - 1, stretch("M50 0V100", on, isNew)), box(last2 - 1, last2, stretch(bend(50, x1), on, isNew))];
    });
  }
  var fresh = null;
  function paintLines(page, change) {
    const { levers, purse: purse2, going } = page;
    el("#frame-note").textContent = noteFor(page);
    el("#frame-how").hidden = levers.length > 0 || purse2 > 0;
    const lockOf = (l) => heldBack(going, levers, l.key, purse2);
    const facing = (l) => nextNotch(levers, l.key);
    const stateOf = (l) => {
      const next2 = facing(l);
      return levers.includes(next2.key) ? "thrown" : !lockOf(next2) ? "free" : met(next2, levers) && !heldBack(going, levers, next2.key, Infinity) ? "short" : "locked";
    };
    const cells = [];
    const chips = [];
    const sections = [];
    const add = () => {
      const l = facing(LEVERS[looking]);
      if (!levers.includes(l.key) && !lockOf(l)) change.add(l.key);
    };
    const paintWords = () => {
      const l = facing(LEVERS[looking]);
      const all = notchesOf(l.key);
      const on = levers.includes(l.key);
      const lock = on ? null : lockOf(l);
      const top = [...all].reverse().find((o) => levers.includes(o.key));
      for (const c of cells) {
        const here = c.dataset.key === l.base;
        c.toggleAttribute("data-looking", here);
        c.tabIndex = here ? 0 : -1;
      }
      for (const c of chips) c.setAttribute("aria-pressed", String(c.dataset.line === line2));
      for (const s of sections) s.classList.toggle("is-open", s.dataset.line === line2);
      const words3 = el("#frame-words");
      const sum = node("span", "frame__sum", "", ...top && top !== l ? [node("s", "", top.sum), shape("frame__to", "M3 12h16", "M13 6l6 6-6 6")] : [], l.sum);
      words3.replaceChildren(
        node("span", "frame__name", "", node("b", "", l.name), ...all.length > 1 ? [pips(all.filter((o) => levers.includes(o.key)).length, all.length)] : [], sum),
        node("span", "frame__text", "", ...top && top !== l ? [node("i", "", "Next step: ")] : [], l.text)
      );
      if (l.but) words3.append(node("span", "frame__but", "", node("i", "", "But"), ` ${l.but}`));
      if (l.bars) words3.append(node("span", "frame__lock", `While you have it, these tickets cannot come up: ${l.bars.map((k) => UPGRADES[k].name).join(", ")}.`));
      if (l.base === "daylabour" && going?.picks.includes("bigcrew")) words3.append(node("span", "frame__lock", `Your ticket ${UPGRADES.bigcrew.name} already keeps the price the same in this shift.`));
      if (lock) words3.append(node("span", "frame__lock", lock));
      else if (!on && going) words3.append(node("span", "frame__lock", joined(going, [...levers, l.key]).includes(l.key) ? "It works from the next yard." : "This shift has other levers, so it works from the next shift."));
      const back = el("#frame-back");
      back.hidden = !top || going !== null;
      if (top) {
        const after = putBack(levers, top.key);
        const along = [...new Set(levers.filter((k) => k !== top.key && !after.includes(k)).map((k) => LEVERS[k].name))];
        if (!back.hidden && along.length > 0) words3.append(node("span", "frame__lock", `A refund takes ${along.length > 1 ? `${along.slice(0, -1).join(", ")} and ` : ""}${along[along.length - 1]} with it.`));
        back.textContent = "Refund";
        back.setAttribute("aria-label", all.length > 1 ? "Refund one step" : "Refund this lever");
        back.onclick = () => change.back(after);
      }
      const button = el("#frame-throw");
      button.textContent = on ? "Bought" : `Buy \xB7 ${plural(l.cost, "token")}`;
      button.disabled = on || lock !== null;
      button.onclick = add;
    };
    const look = (key) => {
      lookAt(LEVERS[key].base);
      paintWords();
      cells.find((c) => c.dataset.key === looking)?.scrollIntoView({ block: "nearest" });
    };
    el("#frame-chips").replaceChildren(...LINES.map((l) => {
      const whole4 = WHOLE.filter((o) => o.line === l.key);
      const n = whole4.filter((o) => levers.includes(o.key)).length;
      const can = whole4.some((o) => stateOf(o) === "free");
      const chip = node("button", `chip${can ? " has-free" : ""}`, "", shape("chip__sign", ...SIGN[l.key]), pips(n, whole4.length));
      chip.type = "button";
      chip.dataset.line = l.key;
      chip.setAttribute("aria-label", `${l.name}, ${n} of ${whole4.length} bought${can ? ", something to buy" : ""}`);
      chip.addEventListener("click", () => look((whole4.find((o) => stateOf(o) === "free") ?? whole4[0]).key));
      chips.push(chip);
      return chip;
    }));
    el("#frame-lines").replaceChildren(...LINES.map((of) => {
      const shown2 = WHOLE.filter((l) => l.line === of.key);
      const grid = node("div", "frame__grid", "", ...tracks(shown2, levers, fresh && nextNotch(levers, fresh).notch <= 2 ? fresh : null), ...shown2.map((l) => {
        const cell = plate(l, levers, stateOf(l), 168);
        const row = shown2.filter((o) => o.at === l.at);
        if (row.length > 1) cell.classList.add("lever--half", row[0] === l ? "lever--left" : "lever--right");
        if (l.key === fresh) cell.classList.add("is-swung");
        cell.style.gridRow = String(2 * l.at + 1);
        cell.addEventListener("click", () => look(l.key));
        cells.push(cell);
        return cell;
      }));
      const box = node("section", `frame__line frame__line--${of.key}`, "", node("h3", "frame__h", of.name), node("p", "frame__idea", of.idea), grid);
      box.dataset.line = of.key;
      sections.push(box);
      return box;
    }));
    fresh = null;
    el("#frame-lines").onkeydown = (event) => {
      const by = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[event.key];
      if (!by) return;
      event.preventDefault();
      const to = step2(looking, by[0], by[1]);
      look(to);
      cells.find((c) => c.dataset.key === to)?.focus();
    };
    const clear = el("#frame-clear");
    clear.hidden = going !== null || levers.length === 0;
    clear.onclick = () => change.back([]);
    paintWords();
  }
  function step2(from, dx, dy) {
    const here = LEVERS[LEVERS[from].base];
    const row = (key, at2) => WHOLE.filter((l) => l.line === key && l.at === at2);
    if (dy !== 0) return row(here.line, here.at + dy)[0]?.key ?? here.key;
    const mates = row(here.line, here.at);
    const mate = mates[mates.indexOf(here) + dx];
    if (mate) return mate.key;
    const next2 = LINES[(LINES.indexOf(lineOf(here.line)) + dx + LINES.length) % LINES.length].key;
    const depth = Math.max(...leversOf(next2).map((l) => l.at));
    const there = row(next2, Math.min(here.at, depth));
    return there[dx > 0 ? 0 : there.length - 1].key;
  }
  function swipeLines(box, narrow) {
    let from = null;
    box.addEventListener("touchstart", (e) => {
      from = e.touches.length === 1 ? e.touches[0] : null;
    }, { passive: true });
    box.addEventListener("touchend", (e) => {
      const to = e.changedTouches[0];
      if (!from || !narrow()) return;
      const [dx, dy] = [to.clientX - from.clientX, to.clientY - from.clientY];
      if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) * 0.6) return;
      const at2 = LINES.indexOf(lineOf(line2)) + (dx < 0 ? 1 : -1);
      const next2 = LINES[at2];
      if (next2) el(`#frame-chips [data-line='${next2.key}']`).click();
    }, { passive: true });
  }
  function swing(key) {
    fresh = LEVERS[key].base;
  }

  // src/screens.ts
  var el = (sel) => document.querySelector(sel);
  function node(tag, cls = "", text = "", ...children) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    n.append(...children);
    return n;
  }
  var SVG = "http://www.w3.org/2000/svg";
  function svg(tag, attrs, ...children) {
    const n = document.createElementNS(SVG, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
    n.append(...children);
    return n;
  }
  var CREW = { shoe: "Drag shoes", crane: "Cranes", brake: "Brakes", caps: "Rail caps" };
  function lineMap(shift2, lost = false) {
    const n = LEGS.length;
    const held2 = !shift2 ? 0 : shift2.stage === "won" ? n : shift2.leg;
    const box = node("ol", "line");
    const said2 = !shift2 ? `${n} yards` : shift2.stage === "won" ? `All ${n} yards defended` : `${held2} of ${n} yards defended`;
    box.setAttribute("aria-label", said2);
    for (let i = 0; i < n; i += 1) {
      const here = shift2 !== null && i === held2;
      const stop = node("li", `line__stop${i < held2 ? " is-held" : ""}${here ? lost ? " is-lost" : " is-here" : ""}`);
      const name2 = shift2 ? YARDS[shift2.order[i]].name : "";
      stop.append(node("span", "line__lamp", i < held2 ? "\u2713" : lost && here ? "\xD7" : String(i + 1)), node("span", "line__name", name2));
      stop.setAttribute("aria-label", `Yard ${i + 1}${name2 ? `, ${name2}` : ""}${i < held2 ? ", defended" : here ? lost ? ", lost" : ", next" : ""}`);
      if (here) stop.setAttribute("aria-current", "step");
      box.append(stop);
    }
    return box;
  }
  var upgradeTicket = (shift2, key) => {
    const u = UPGRADES[key];
    const goes = goesWith(shift2, key).map((k) => UPGRADES[k].name);
    return {
      key,
      head: [CLASS_NAMES[u.class], u.kind ? MACHINES[u.kind].name : "Whole yard"],
      tone: `class-${u.class}`,
      name: u.name,
      text: u.text,
      but: u.but,
      with: goes.length > 0 ? `Goes with ${goes.slice(0, 2).join(" and ")}` : void 0
    };
  };
  var habitTicket = (p, key) => {
    const h = CREW_HABITS[key];
    return { key, head: [RANKS[p.rank], MACHINES[p.kind].name], tone: `crew-${p.kind}`, name: h.name, text: h.text };
  };
  var picked = null;
  function ticket2(t, choose2, take2) {
    const button = node("button", `ticket ticket--${t.tone}`);
    button.type = "button";
    button.dataset.key = t.key;
    button.setAttribute("role", "radio");
    const card = node("span", "ticket__card");
    const head = node("span", "ticket__head", "", node("span", "", t.head[0]), node("span", "", t.head[1]));
    const words3 = node("span", "ticket__words", "", node("b", "ticket__name", t.name), node("span", "ticket__text", t.text));
    if (t.but) words3.append(node("span", "ticket__but", t.but));
    if (t.with) words3.append(node("span", "ticket__with", t.with));
    card.append(head, scenePicture(t.key), words3);
    button.append(card);
    button.addEventListener("click", () => choose2(t.key));
    button.addEventListener("dblclick", take2);
    return button;
  }
  var opensSay = (fresh2) => fresh2 ? ` ${YARDS[fresh2].name} is now open in Endless.` : "";
  function paintChoices(shift2, behind2, fresh2, on) {
    const [promotion] = promotions(shift2);
    const hard = shift2.grade > 0;
    const next2 = YARDS[shift2.order[shift2.leg]];
    const last2 = YARDS[shift2.order[shift2.leg - 1]];
    picked = null;
    el("#between-title").textContent = `Yard ${shift2.leg} defended`;
    const mended = !behind2 || behind2.sheds >= behind2.full ? "" : hard ? ` They get back a third of what they lost, and start the next yard at ${shedsAt(shift2)}.` : shedsAt(shift2) >= SHED_CONDITION ? " They are fully repaired for the next one." : ` They are repaired to ${shedsAt(shift2)} for the next one.`;
    el("#between-note").textContent = !behind2 ? "" : `${last2.name}, with ${behind2.sheds >= behind2.full ? "the sheds untouched" : `the sheds at ${behind2.sheds} of ${behind2.full}`}.${mended}${opensSay(fresh2)}`;
    el("#between-line").replaceChildren(lineMap(shift2));
    const more = promotions(shift2).length;
    el("#between-ask").textContent = promotion ? `Your ${CREW[promotion.kind].toLowerCase()} crew are ${RANKS[promotion.rank].toLowerCase()} now` : `Choose ticket ${TICKETS - shift2.more} of ${TICKETS} for the whole shift`;
    const aside = document.createElement("span");
    aside.className = "between__idea";
    aside.textContent = promotion ? "" : ` ${next2.idea}`;
    const turn = node("span", "between__turn", promotion ? "" : turnWord(shift2.leg));
    el("#between-step").replaceChildren(promotion ? `Choose what they are good at${more > 1 ? `. ${more - 1} more to come` : ""}` : `Next: ${next2.name}.`, turn, promotion ? "" : `${engineWord(shift2.leg, shift2.order[shift2.leg])}${hard ? ` Sheds start at ${shedsAt(shift2)}.` : ""}`, aside);
    const list = promotion ? promotion.options.map((h) => habitTicket(promotion, h.key)) : shift2.offer.map((k) => upgradeTicket(shift2, k));
    const take2 = el("#between-take");
    const reroll2 = el("#between-reroll");
    const go = () => {
      if (!picked) return;
      if (promotion) on.promote(picked);
      else on.take(picked);
    };
    const paint2 = () => {
      for (const b of tickets) {
        const sel = b.dataset.key === picked;
        b.setAttribute("aria-checked", String(sel));
        b.tabIndex = sel || !picked && b === tickets[0] ? 0 : -1;
      }
      take2.disabled = !picked;
      const name2 = picked ? promotion ? CREW_HABITS[picked].name : UPGRADES[picked].name : "";
      take2.textContent = !picked ? promotion ? "Choose one of the two" : "Choose a ticket" : promotion || shift2.more > 0 ? `Take ${name2}` : `Take it to ${next2.name}`;
    };
    const tickets = list.map((t) => ticket2(t, (key) => {
      picked = key;
      paint2();
    }, go));
    const row = el("#between-tickets");
    row.replaceChildren(...tickets);
    row.classList.toggle("tickets--two", list.length === 2);
    row.setAttribute("aria-labelledby", "between-ask");
    row.onkeydown = (event) => {
      const at2 = tickets.indexOf(document.activeElement);
      const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (by && at2 >= 0) {
        event.preventDefault();
        const to = tickets[(at2 + by + tickets.length) % tickets.length];
        picked = to.dataset.key ?? null;
        paint2();
        to.focus();
      } else if (event.key === "Enter" && at2 >= 0 && picked === tickets[at2].dataset.key) {
        event.preventDefault();
        go();
      }
    };
    el("#between-ask").onkeydown = (event) => {
      if (!event.key.startsWith("Arrow")) return;
      event.preventDefault();
      picked = tickets[0].dataset.key ?? null;
      paint2();
      tickets[0].focus();
    };
    reroll2.hidden = Boolean(promotion);
    reroll2.disabled = shift2.rerolls === 0;
    reroll2.textContent = shift2.rerolls === 0 ? "No more swaps" : shift2.rerolls > 1 ? `Swap tickets \xB7 ${shift2.rerolls}` : "Swap tickets, once";
    reroll2.onclick = on.reroll;
    take2.onclick = go;
    paint2();
    el("#between-ask").focus({ preventScroll: true });
  }
  function kitList(shift2) {
    const list = node("ul", "kit");
    for (const key of [...shift2.picks, ...shift2.habits]) {
      const u = UPGRADES[key] ?? CREW_HABITS[key];
      if (!u) continue;
      const item = node("li", "kit__item", "", scenePicture(key, 96));
      item.append(node("b", "", u.name), node("span", "", "but" in u && u.but ? `${u.text} ${u.but}` : u.text));
      list.append(item);
    }
    return list;
  }
  function crewList(shift2, learned = shift2.learned) {
    const list = node("ul", "crews");
    for (const kind of MACHINE_ORDER) {
      const rank = rankOf(learned[kind]);
      const bar2 = node("span", "crews__bar");
      const fill = node("span", "crews__fill");
      fill.style.transform = `scaleX(${progress(learned[kind]).toFixed(3)})`;
      fill.style.background = EDGE2[kind];
      bar2.append(fill);
      const item = node("li", "crews__one", "", machinePicture(kind, 44), node("b", "", CREW[kind]), node("span", "crews__rank", RANKS[rank]), bar2);
      list.append(item);
    }
    const both = document.createDocumentFragment();
    both.append(list, node("p", "crews__how", "Each kind of machine has a crew, and the crew learns from the wagons it helps to wreck. It has four ranks: hands, fitters, foremen and masters. The small bars on a machine's card show the rank. When a crew becomes fitters or masters, you choose a skill for it. From foremen on, their first machine in each new yard starts at level 2."));
    return both;
  }
  function gradeSay(grade) {
    const rules = rulesOf(grade);
    if (rules.length === 0) return [node("p", "", "", node("b", "", GRADES[grade].name), ". No extra rules. The sheds are fully repaired before every yard.")];
    if (rules.length === 1) return [node("p", "", "", node("b", "", GRADES[grade].name), `. ${rules[0].rule}`)];
    return [node("p", "", "", node("b", "", GRADES[grade].name), ", which asks:"), node("ul", "", "", ...rules.map((g) => node("li", "", g.rule)))];
  }
  function gradeList(grade) {
    return node("div", "grades__say", "", ...gradeSay(grade));
  }
  function paintEnd({ shift: shift2, record: record2, yard: yard2, worker, lost, opened: opened2, next: next2 }) {
    const won = shift2.stage === "won";
    const here = YARDS[shift2.order[shift2.leg]].name;
    el("#end").classList.toggle("is-won", won);
    el("#end-title").textContent = won ? "You defended all the yards" : `Lost at ${here}`;
    const waves = `${shift2.waves} ${shift2.waves === 1 ? "wave" : "waves"} cleared`;
    const yards = won ? `All ${LEGS.length} yards defended` : `${shift2.leg} of ${LEGS.length} yards defended`;
    const { name: name2 } = GRADES[shift2.grade];
    el("#end-note").textContent = `${name2}. ${yards}, ${waves}.${record2 ? " Your furthest yet." : ""}${opensSay(yard2)}`;
    const why = el("#end-why");
    why.hidden = won;
    why.replaceChildren(...lost.map((line3) => node("p", "", line3)));
    el("#end-grade").replaceChildren(...opened2 !== null ? [node("p", "", "", node("b", "", `You opened the ${GRADES[opened2].name}.`), ` It adds one rule. ${GRADES[opened2].rule}`)] : won && shift2.grade === TOP_GRADE ? [node("p", "", "", node("b", "", `The ${name2} is the hardest there is,`), " and you won it.")] : shift2.grade > 0 ? gradeSay(shift2.grade) : []);
    el("#end-again").textContent = next2 > 0 || shift2.grade > 0 ? `Start a ${GRADES[next2].name}` : "Start a new shift";
    el("#end-line").replaceChildren(lineMap(shift2, !won));
    el("#end-crews").replaceChildren(crewList(shift2));
    const kit = kitList(shift2);
    el("#end-kit").replaceChildren(
      shift2.picks.length + shift2.habits.length > 0 ? kit : node("p", "panel__p", "No tickets yet. You get the first when you have defended a yard."),
      ...shift2.levers.length > 0 ? [node("h3", "panel__h", "Your levers"), leverList(shift2.levers)] : []
    );
    const work = el("#end-worker");
    work.hidden = el("#end-worker-h").hidden = !worker;
    if (worker) work.replaceChildren(worker.pic, node("b", "", worker.name), node("span", "", worker.text));
  }
  function gradeChoice(i, name2, open2, on, choose2) {
    const input = Object.assign(document.createElement("input"), { type: "radio", name: "grade", value: String(i), checked: on, disabled: !open2 });
    input.addEventListener("change", () => choose2(i));
    return node("label", "grade", "", input, node("span", "", name2, ...open2 ? [] : [node("small", "", `Win a ${GRADES[i - 1].name}`)]));
  }
  function paintDepot({ shift: shift2, shifts, wins, furthest, purse: purse2, busy, opened: opened2, grade, choose: choose2, at: at2 }) {
    const yard2 = shift2 ? shift2.order[shift2.leg] : "hairpin";
    const hero = yardMap(yard2, true, 1.3);
    hero.className = "depot__view";
    el("#depot-view").replaceChildren(hero);
    el("#depot-line").replaceChildren(lineMap(shift2));
    el("#depot-go").textContent = shift2 ? `Carry on in yard ${shift2.leg + 1}` : opened2 > 0 ? `Start a ${GRADES[grade].name}` : shifts > 0 ? "Start a new shift" : "Start your first shift";
    el("#depot-say").textContent = shift2 && at2 !== null ? `You are in ${YARDS[yard2].name}, at wave ${at2} of ${LEGS[shift2.leg].waves}. The yard is saved as you left it.` : shift2 ? `Next is ${YARDS[yard2].name}. ${shift2.stage === "choose" ? "You have tickets to choose first." : ""}`.trim() : `Defend ${LEGS.length} yards in a row, ${LEGS[0].waves} waves in each. After every yard you choose ${TICKETS} tickets that help you, and your crews get better as they work.`;
    const picker = el("#depot-grades");
    picker.hidden = Boolean(shift2) || opened2 === 0;
    picker.querySelectorAll("label").forEach((n) => n.remove());
    if (!picker.hidden) picker.append(...GRADES.map(({ name: name2 }, i) => gradeChoice(i, name2, i <= opened2, i === grade, choose2)));
    el("#depot-rules").replaceChildren(...opened2 > 0 || shift2 && shift2.grade > 0 ? gradeSay(shift2 ? shift2.grade : grade) : []);
    el("#depot-drop").hidden = !shift2;
    const { text, free } = purseSay(purse2);
    el("#depot-levers").textContent = text;
    el("#depot-frame").classList.toggle("has-free", free);
    const best2 = shifts === 0 ? "" : `${shifts} ${shifts === 1 ? "shift" : "shifts"}, ${wins} won. Furthest: ${furthest} of ${ALL_WAVES} waves.${opened2 === 0 ? ` Win one to open the ${GRADES[1].name}, which is harder.` : ""}`;
    el("#depot-best").textContent = best2;
    el("#depot-note").textContent = busy ? "Going to another yard ends the one you are in." : "One yard, and the waves go on until you lose the sheds. No tickets or levers. Each yard keeps its own best.";
  }

  // src/yardsave.ts
  var YARD_KEY = "switchyard.yard-now";
  var VERSION2 = 1;
  var NEVER = -1e9;
  var worthKeeping = (state2) => state2.leg !== null && state2.phase !== "over" && (state2.machines.length > 0 || state2.wave > 1 || state2.phase === "wave");
  function writeYard(state2, openedWith2) {
    const { rules: _rules, leg: _leg, ...rest } = state2;
    return JSON.stringify({ v: VERSION2, levers: openedWith2, state: rest }, (_, v) => v === -Infinity ? NEVER : v);
  }
  var isLoose = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  var alike = (a, b) => typeof a === typeof b && Array.isArray(a) === Array.isArray(b) && a === null === (b === null);
  var MAYBE = { sinceOut: "number", emptyAt: "number", opens: "object" };
  function whole3(got, fresh2) {
    for (const key of Object.keys(fresh2)) {
      if (key === "rules" || key === "leg" || key === "selected" || key === "placing" || key === "reading" || key === "inspecting") continue;
      const kind = MAYBE[key];
      if (kind ? got[key] !== null && typeof got[key] !== kind : !alike(got[key], fresh2[key])) return false;
    }
    return true;
  }
  function readYard(text, shift2) {
    if (!text || shift2.stage !== "yard") return null;
    try {
      const got = JSON.parse(text);
      if (!isLoose(got) || got.v !== VERSION2 || !isLoose(got.state) || !Array.isArray(got.levers)) return null;
      const levers = trueLevers(got.levers.filter((k) => typeof k === "string" && shift2.levers.includes(k)), Infinity);
      const fresh2 = openLeg({ ...shift2, levers });
      const was = got.state;
      if (!whole3(was, fresh2) || was.seed !== fresh2.seed || was.yard !== fresh2.yard) return null;
      const marks = was.marks.filter((m) => isLoose(m) && Array.isArray(m.hits));
      const state2 = { ...fresh2, ...was, marks, rules: fresh2.rules, leg: fresh2.leg, paused: true, selected: null, placing: null, reading: null, inspecting: null };
      if (!sound(state2)) return null;
      const trial = structuredClone({ ...state2, rules: null });
      const running = { ...trial, rules: fresh2.rules, paused: false };
      for (let i = 0; i < 20 && running.phase !== "over"; i += 1) step(running, 0.05);
      const ended = running.phase === "over" && Number.isFinite(running.brass) && Number.isFinite(running.condition);
      return ended || sound(running) ? { state: state2, openedWith: levers } : null;
    } catch {
      return null;
    }
  }
  function sound(state2) {
    const { waves } = state2.leg;
    const cells = new Set(fieldOf(state2.yard).plots().map(({ col, row }) => `${col},${row}`));
    const stands2 = state2.machines.map(({ cell }) => `${cell.col},${cell.row}`);
    return (state2.phase === "wave" || state2.phase === "rest") && Number.isInteger(state2.wave) && state2.wave >= 1 && state2.wave <= waves && Number.isFinite(state2.brass) && state2.brass >= 0 && state2.condition > 0 && state2.condition <= state2.rules.sheds && state2.elapsed >= 0 && state2.phase === "wave" === state2.trains.length > 0 && state2.trains.every((t) => t.n >= 1 && t.n <= waves && Array.isArray(t.spawns) && t.spawns.every((s) => s.key in WAGONS)) && state2.machines.every((m) => m.key in MACHINES && m.level >= 1 && m.level <= MAX_LEVEL) && new Set(stands2).size === stands2.length && stands2.every((s) => cells.has(s)) && state2.wagons.every((w) => w.key in WAGONS && Number.isFinite(w.hp) && Number.isFinite(w.dist) && Array.isArray(w.heldBy));
  }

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
    // A long iron lever going home in its frame.
    lever: {
      parts: [
        { wave: "triangle", hz: 240, to: 150, gain: 0.13, fall: 0.1 },
        { wave: "triangle", hz: 520, to: 500, gain: 0.06, fall: 0.22, at: 0.09 },
        { wave: "sine", hz: 1310, gain: 0.03, fall: 0.16, at: 0.09 }
      ],
      grain: { gain: 0.09, fall: 0.07, band: [1800, 700] },
      span: 0.34,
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
    loco: 0.62,
    mail: 1.26,
    straw: 0.92,
    powder: 0.78,
    plough: 0.72,
    ghost: 1.12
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
    set: "set",
    stop: "clank",
    halt: "early",
    // The blow it goes with is heard already.
    boost: null,
    lay: null
  };
  var weight = (m) => {
    if (m.hits.length === 0) return 1;
    if (m.hits.every((h) => h.glance)) return 1.22;
    return 1.06 - 0.2 * Math.max(...m.hits.map((h) => h.power));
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
      const seen2 = /* @__PURE__ */ new Set();
      for (const m of state2.marks) {
        seen2.add(m);
        if (this.marks.has(m)) continue;
        const key = LANDING[m.kind];
        if (key) cues.push({ key, pitch: m.wagon ? WAGON_PITCH[m.wagon] : weight(m) });
      }
      this.marks = seen2;
    }
    /** A fresh shot is a machine letting go of whatever it throws. */
    firing(state2, cues) {
      const seen2 = /* @__PURE__ */ new Set();
      for (const s of state2.shots) {
        seen2.add(s);
        if (!this.shots.has(s)) cues.push({ key: s.kind, pitch: s.spec ? SPEC_PITCH[s.spec] : 1 });
      }
      this.shots = seen2;
    }
    /** A machine going in, a mark better, or a machine made into its own kind. */
    building(state2, cues) {
      for (const m of state2.machines) {
        const before2 = this.machines.get(m.id);
        if (!before2) cues.push({ key: "build", pitch: 1 });
        else if (m.spec !== before2.spec) cues.push({ key: "evolve", pitch: 1 });
        else if (m.level > before2.level) cues.push({ key: "upgrade", pitch: 1 });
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
        const before2 = this.wagons.get(w.id);
        const rolling = w.hp > 0 && !w.lift && state2.elapsed >= w.heldUntil;
        if (rolling && w.slow < BRAKED) {
          braking.add(w.id);
          if (!this.braking.has(w.id)) cues.push({ key: "brake", pitch: WAGON_PITCH[w.key] });
        }
        const want = WAGONS[w.key].speed * w.slow * dt;
        const held2 = before2 !== void 0 && rolling && want > STILL && w.dist - before2 < want * TOUCHED;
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
        cues.push({ key: this.trains > 0 && state2.trains[state2.trains.length - 1].sent ? "early" : "wave", pitch: 1 });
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
      for (const part2 of recipe.parts) this.part(at2, part2, play, pitch);
      if (recipe.grain) this.grain(at2, recipe.grain, play, pitch);
    }
    /** One oscillator with a short fall: the tone of a sound. */
    part(at2, part2, play, pitch) {
      const mul = pitch * play.pitch;
      const start = at2 + (part2.at ?? 0);
      const fall = part2.fall / Math.max(0.7, mul);
      const osc = this.ctx.createOscillator();
      osc.type = part2.wave;
      osc.frequency.setValueAtTime(Math.max(30, part2.hz * mul), start);
      if (part2.to) osc.frequency.exponentialRampToValueAtTime(Math.max(30, part2.to * mul), start + fall);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(1e-4, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(2e-4, part2.gain * play.gain), start + 6e-3);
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
    ask(now, key, span, weight2 = "plain") {
      this.live = this.live.filter((v) => v.until > now);
      if (weight2 === "minor" && this.live.length >= BUSY) return null;
      if (weight2 === "key") {
        if (this.live.length >= CROWDED && !this.yield()) return null;
      } else {
        if (this.live.length >= VOICES) return null;
        const gap = weight2 === "minor" ? GAP * 3 : GAP;
        if (this.live.some((v) => v.key === key && now - v.at < gap)) return null;
      }
      const pitch = 0.94 + this.rnd() * 0.12;
      const gain = 0.62 + this.rnd() * 0.38;
      const held2 = span * (0.86 + this.rnd() * 0.28);
      this.live.push({ key, at: now, until: now + held2, weight: weight2 });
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
  var canvas = el("#stage");
  var yard = el(".yard");
  var ctx = canvas.getContext("2d", { alpha: false });
  var hud = { best: el("#hud-best"), bestLabel: el("#hud-best-label"), wave: el("#hud-wave"), brass: el("#hud-brass"), sheds: el("#hud-sheds") };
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
  var news2 = el("#news");
  var sheetNotes = document.querySelectorAll(".panel__wait");
  var speedBtn = el("#speed");
  var soundBtn = el("#sound");
  var sendBtn = el("#send");
  var sendText = el("#send-text");
  var sendSub = el("#send-sub");
  var sendFill = el("#send-fill");
  var ledger = el("#ledger");
  var over = el("#over");
  var depot = el("#depot");
  var between = el("#between");
  var end = el("#end");
  var frames = el("#frame");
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
    if (last.has(key)) note2(key);
  }
  var last = /* @__PURE__ */ new Map();
  var note2 = (key) => {
    const text = readStore(key, "");
    last.set(key, text);
    return text;
  };
  var elsewhere = (key) => {
    const now = readStore(key, "\0");
    return now !== "\0" && now !== last.get(key);
  };
  var seed = new URLSearchParams(location.search).get("seed") ?? "switchyard";
  var bestKey = (yard2) => `switchyard.best2.${yard2}`;
  var PLAYED = [CAREER_KEY, SHIFT_KEY, "switchyard.toured", "switchyard.yard", "switchyard.best", ...YARD_ORDER.map(bestKey)];
  var saved = (key) => {
    const n = Number(readStore(key, "0"));
    return Number.isInteger(n) && n > 0 && n < 1e3 ? n : 0;
  };
  var bestOf = (yard2) => saved(bestKey(yard2));
  var openYards = readOpen(readStore(ENDLESS_KEY, ""), PLAYED.some((key) => readStore(key, "") !== ""));
  writeStore(ENDLESS_KEY, writeOpen(openYards));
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
  var shift = readShift(note2(SHIFT_KEY));
  var career = readCareer(note2(CAREER_KEY));
  if (shift && payOwed(career, shift)) {
    writeStore(CAREER_KEY, writeCareer(career));
    writeStore(SHIFT_KEY, writeShift(shift));
  }
  note2(YARD_KEY);
  var shiftLeg = 0;
  var settled = false;
  var behind = null;
  var furthestYet = false;
  var newYard = null;
  var wished = null;
  var newGrade = null;
  var gradeNow = () => wished ?? openedBy(career);
  var paid = null;
  var did = [];
  var frameFrom = null;
  var slip = { text: "", until: 0 };
  var met2 = 0;
  var begun = false;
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
  function view() {
    const rect = canvas.getBoundingClientRect();
    const wide = isWide();
    const { w, h } = logical(wide);
    const scale = Math.min(rect.width / w, rect.height / h);
    return { ox: (rect.width - w * scale) / 2, oy: (rect.height - h * scale) / 2, scale, wide };
  }
  function say(node2, text) {
    if (node2.textContent !== text) node2.textContent = text;
  }
  function flag(node2, name2, on) {
    if (node2.classList.contains(name2) !== on) node2.classList.toggle(name2, on);
  }
  var counts = { brass: new Count(), sheds: new Count() };
  var countedIn = -1;
  var wavesIn = 0;
  var words2 = (text) => text.replace(/\d+/g, "");
  function soften(node2, from) {
    if (!reduced) node2.animate([from, {}], { duration: 1e3 * MOVE, easing: EASE });
  }
  function paintHud() {
    say(hud.bestLabel, state.leg ? "Yard" : "Best");
    say(hud.best, state.leg && shift ? `${Math.min(shiftLeg + 1, LEGS.length)}/${LEGS.length}` : String(state.best));
    say(hud.wave, state.leg ? `${Math.min(state.wave, state.leg.waves)}/${state.leg.waves}` : String(state.wave));
    const now = performance.now();
    const same2 = countedIn === state.run && !reduced;
    countedIn = state.run;
    if (hud.brass.dataset.is !== String(state.brass)) hud.brass.dataset.is = String(state.brass);
    say(hud.brass, String(counts.brass.show(state.brass, now, same2)));
    say(hud.sheds, String(counts.sheds.show(state.condition, now, same2)));
    if (same2 && wavesIn !== state.wave) soften(hud.wave, { transform: "scale(1.25)" });
    wavesIn = state.wave;
    flag(hud.sheds, "is-low", state.condition <= 35);
    flag(hud.sheds, "is-hit", state.marks.some((m) => m.kind === "leak" && m.age < 0.4));
    reread(state);
    if (words2(hint.textContent ?? "") !== words2(state.hint)) soften(hint, { opacity: 0 });
    say(hint, state.hint);
  }
  function able(node2, on) {
    if (node2.getAttribute("aria-disabled") !== String(!on)) node2.setAttribute("aria-disabled", String(!on));
  }
  function paintPalette() {
    for (const [key, { button, tag, rank }] of cards) {
      const cost = costOf(state, key);
      const at2 = state.leg ? rankOf(learnedNow(key)) : -1;
      if (rank.dataset.rank !== String(at2)) rank.dataset.rank = String(at2);
      const short = state.brass < cost || noRoom(state) !== null;
      say(tag, String(cost));
      flag(button, "card--arms", shown(state) === key);
      if (button.getAttribute("aria-pressed") !== String(shown(state) === key)) button.setAttribute("aria-pressed", String(shown(state) === key));
      flag(button, "card--short", short);
      able(button, !short);
      const label = `${MACHINES[key].name}, ${cost} brass${at2 > 0 ? `, crew of ${RANKS[at2].toLowerCase()}` : ""}. ${MACHINES[key].role}`;
      if (button.getAttribute("aria-label") !== label) button.setAttribute("aria-label", label);
    }
  }
  var SLIP = 9e3;
  function tell2(text) {
    slip = { text, until: performance.now() + SLIP };
  }
  function paintNews() {
    if (state.seen.length > met2 && state.phase === "wave") tell2(state.told);
    met2 = state.seen.length;
    if (state.paused && slip.text) slip.until = Math.max(slip.until, performance.now() + 1e3);
    say(news2, !panel.hidden && performance.now() < slip.until ? slip.text : "");
  }
  function show(node2, key, make2) {
    if (node2.dataset.shows === key) return;
    node2.dataset.shows = key;
    node2.replaceChildren(make2());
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
    say(panelMark, `Level ${m.level}`);
    const lamp = lampSay(state, m);
    say(panelRecord, record(m));
    say(panelText, `${lamp ? `${lamp}. ` : ""}${outlook(m, pick2?.spec ?? null, state.rules)}`);
    aimRow.hidden = wordsOf(m).aims.length === 0;
    for (const [aim, button] of aimButtons) {
      button.hidden = !wordsOf(m).aims.includes(aim);
      if (button.getAttribute("aria-pressed") !== String(m.aim === aim)) button.setAttribute("aria-pressed", String(m.aim === aim));
    }
    upgradeBtn.hidden = choosing;
    const cost = upgradeCostFor(m, state.rules);
    say(upgradeBtn, cost === null ? "Top level" : `Level ${m.level + 1} \xB7 ${cost}`);
    const off = cost === null || state.brass < cost;
    if (upgradeBtn.disabled !== off) upgradeBtn.disabled = off;
    MACHINES[m.key].specs.forEach((spec, i) => {
      const c = choices[i];
      c.button.hidden = !choosing;
      if (!choosing) return;
      const { name: name2, brief } = EVOLUTIONS[spec];
      const price = evolveCost(spec, state.rules);
      const picked2 = pick2?.spec === spec;
      c.button.dataset.spec = spec;
      show(c.pic, spec, () => machinePicture(m.key, 56, spec, 3));
      say(c.name, name2);
      say(c.brief, brief);
      say(c.cost, picked2 ? state.brass < price ? `Need ${price - state.brass} more` : `Buy \xB7 ${price}` : String(price));
      flag(c.button, "choice--picked", picked2);
      flag(c.button, "choice--short", state.brass < price);
      if (c.button.getAttribute("aria-pressed") !== String(picked2)) c.button.setAttribute("aria-pressed", String(picked2));
    });
    say(scrapBtn, `Sell +${scrapValue(m, state.rules)}`);
  }
  function sendSay(bonus) {
    const stake = stakeOf(state, bonus);
    if (stake > 0) return roomy ? `Send now: +${bonus - stake}, +${stake} if none get through` : `+${bonus - stake}, +${stake} if clean`;
    return bonus > 0 ? `Send now: +${bonus}${roomy ? " brass" : ""}` : "Send now";
  }
  function paintSend() {
    const can = canSend(state) && !state.paused;
    const ready = can && !settling2();
    const left = wagonsLeft(state);
    const bonus = earlyBonus(state);
    if (sendBtn.disabled !== !can) sendBtn.disabled = !can;
    able(sendBtn, ready);
    const until = untilNext(state);
    const comes = until === null ? `${allSent(state) ? "Wave" : "Send wave"} ${can || state.paused ? nextWave(state) : state.wave}` : `Wave ${nextWave(state)} ${sureOfNext(state) ? `in ${Math.ceil(until)} s` : "next"}`;
    say(sendText, state.paused ? "Paused" : comes);
    say(sendSub, state.paused ? until === null ? "Resume to go on" : comes : !can ? `${left} left` : until === null ? roomy ? "It waits for your first machine" : "Build first" : sendSay(bonus));
    flag(sendBtn, "send--early", state.phase === "wave" && ready);
    const share = until === null || !canSend(state) ? 0 : state.sinceOut === null ? Math.min(1, until / (state.opens?.of ?? until)) : earlyShare(state);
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
    for (const note3 of sheetNotes) say(note3, wait);
  }
  var heldBySheet = false;
  function openSheet(sheet3) {
    if (!state.paused && state.phase !== "over") {
      setPaused(true);
      heldBySheet = true;
    }
    sheet3.hidden = false;
    seal();
    paint();
  }
  function closeSheet(sheet3) {
    sheet3.hidden = true;
    seal();
    if (heldBySheet) setPaused(false);
  }
  function togglePause() {
    if (ledger.hidden) return setPaused(!state.paused);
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
    for (const node2 of [nextName, nextList]) soften(node2, { opacity: 0, transform: "translateX(12px)" });
    if (allSent(state)) {
      say(nextName, "No more waves here. This was the last.");
      nextList.replaceChildren();
      return;
    }
    const { n, name: name2, groups } = preview(state);
    say(nextName, `${n}: ${name2}`);
    flag(next, "next--many", groups.length > 5);
    flag(next, "next--most", groups.length > 7);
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
    const done = state.phase === "over" && !state.leg;
    if (over.hidden !== done) return;
    over.hidden = !done;
    seal();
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
    el("#over-why").replaceChildren(...broke(state).map((line3) => node("p", "", line3)));
    el("#over-worker").hidden = !top;
    if (top) {
      el("#over-pic").replaceChildren(machinePicture(top.key, 72, top.spec, top.level));
      say(el("#over-name"), `${wordsOf(top).name}, level ${top.level}`);
      say(el("#over-work"), record(top));
    }
    say(el("#over-rest"), `${wrecked} ${wrecked === 1 ? "wagon" : "wagons"} wrecked in all.${early > 0 ? ` ${early} brass earned by sending early.` : ""}`);
    el("#again").focus();
  }
  function nextRange() {
    const m = state.inspecting === null ? void 0 : machineById(state, state.inspecting);
    if (!m) return null;
    const spec = eyed && eyed !== "up" ? eyed : pick2?.spec ?? null;
    const next2 = canEvolve(m) ? nextStats(m, spec, state.rules) : eyed === "up" ? nextStats(m, null, state.rules) : null;
    return next2 ? next2.range + reachOf(state, m) - statsOf(m, state.rules).range : null;
  }
  function paint() {
    paintHud();
    paintPalette();
    paintPanel();
    paintNews();
    paintSend();
    paintPause();
    paintNext();
    paintOver();
    settle2();
    if (state.best > best) {
      best = state.best = Math.max(state.best, bestOf(state.yard));
      writeStore(bestKey(state.yard), String(best));
    }
  }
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
      button.innerHTML = `<span class="card__label">${spec.name}<i class="card__rank" aria-hidden="true"></i></span><span class="card__tag"></span><span class="card__brief">${spec.brief}</span>`;
      button.prepend(machinePicture(key, 80));
      button.addEventListener("click", () => {
        const terse = getComputedStyle(button.querySelector(".card__brief")).display === "none";
        const spot2 = state.selected;
        choose(state, key, window.matchMedia("(pointer: coarse)").matches, terse);
        if (state.placing) hover ?? (hover = spot2);
        paint();
      });
      cards.set(key, { button, tag: button.querySelector(".card__tag"), rank: button.querySelector(".card__rank") });
      palette.append(button);
    }
  }
  function buildAims() {
    for (const aim of Object.keys(AIMS)) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "aim";
      button.append(aimPicture(aim), AIMS[aim].label);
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
    const part2 = (cls) => {
      const span = document.createElement("span");
      span.className = `choice__${cls}`;
      button.append(span);
      return span;
    };
    const parts = { button, pic: part2("pic"), name: part2("name"), cost: part2("cost"), brief: part2("brief") };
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
    const heading2 = (text2) => {
      const h = document.createElement("h2");
      h.className = "panel__h";
      h.textContent = text2;
      return h;
    };
    const text = (words3) => {
      const p = document.createElement("p");
      p.className = "panel__p";
      p.textContent = words3;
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
    const rows = (keys) => keys.map((key) => {
      const spec = WAGONS[key];
      const plate2 = spec.armor > 0 ? ` \xB7 armour ${spec.armor}` : "";
      return { pic: wagonPicture(key, 56), name: spec.name, tag: `${spec.hp} hp${plate2}`, role: spec.role };
    });
    const rare = new Set(RARE);
    const wagons = rows(Object.keys(WAGONS).filter((key) => !rare.has(key)));
    wagons.splice(1, 0, { pic: wagonPicture("skate", 56, true), name: "Brass skate", tag: `${WAGONS.skate.hp * 3} hp`, role: "One comes with every fifth wave. It is three times as strong as a skate, and pays eight times as much brass." });
    const old = oldBest > 0 ? [heading2("Before the rework"), text(`Your best was ${oldBest} waves. The rules are new, so Best counts from the start again.`)] : [];
    const mine = document.createElement("div");
    mine.id = "ledger-shift";
    el("#ledger-body").append(
      mine,
      heading2("How the yard works"),
      text(`Every machine can be raised to level 2. At level 3 you choose one of two forms for it, and it keeps that form. Level ${MAX_LEVEL} is the top. Each extra machine of the same kind costs more than the one before.`),
      text("Wagons cannot pass each other, so fast ones get stuck behind slow ones. A second brake on the same rail does not slow a wagon further."),
      text("Waves come by themselves. When the last wagon of a wave is on the rails, the countdown to the next wave starts. It runs faster when the rails are empty. If you send the wave before that, you get extra brass: the sooner, the more."),
      heading2("Machines you build"),
      ledgerRows(machines),
      heading2("What rolls down the rails"),
      ledgerRows(wagons),
      heading2("Rare wagons"),
      text(`You meet these from wave ${RARE_FROM} in Endless, and near the end of a shift. More of them come the longer you last.`),
      ledgerRows(rows(RARE)),
      heading2("Late in Endless"),
      text(HEAVY_SAY),
      ...old
    );
  }
  var TOUR = [
    { text: "Runaway wagons roll down the rails to your sheds. Each one that gets there damages the sheds. At 0 you have lost.", target: "#hud-sheds" },
    { text: "Tap a square beside the rails, then a machine. Hold a finger on the yard to see what every machine reaches.", target: "#palette" },
    { text: "Brass is your money. You get it for wrecking wagons and clearing waves. Tap a machine to raise its level. At level 3 you choose what it becomes.", target: "#hud-brass" },
    { text: "You can also tell most machines which wagon to aim at. Tap a machine to choose. Try the weakest wagon for a drag shoe, and the heaviest for a crane.", target: ".yard" },
    { text: "Waves come by themselves, and this says when. The first one waits for your first machine. Tap to send a wave sooner: from the second on, that pays extra.", target: "#send" },
    { text: "The depot is where a shift starts and where you find Endless. Your shift is saved as you play, so you can leave at any time.", target: "#yards-btn" }
  ];
  var pageUp = () => !depot.hidden || !between.hidden || !end.hidden || !frames.hidden;
  var pausedBefore = false;
  var turnTimer = 0;
  var opened = -Infinity;
  var DOUBLE_TAP = 600;
  var settling2 = () => performance.now() - opened < DOUBLE_TAP;
  var tap = { x: 0, y: 0, at: -Infinity };
  var TAP_REACH = 48;
  var landed2 = -Infinity;
  var LANDED = 500;
  function dropSecondTap(event) {
    if (event.target.closest("[hidden], .is-away")) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (event.detail === 0) return;
    const now = performance.now();
    if (now - landed2 < LANDED) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (settling2() && now - tap.at < DOUBLE_TAP && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) <= TAP_REACH) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    tap = { x: event.clientX, y: event.clientY, at: now };
  }
  function seal() {
    const top = pageUp() ? "page" : !ledger.hidden ? ledger : !over.hidden ? over : null;
    document.querySelectorAll(".hud, .yard, .hint, .side, .tour, .over, .ledger").forEach((n) => {
      n.inert = top !== null && n !== top && !(top === over && n === tour);
    });
  }
  function turnTo(page) {
    window.clearTimeout(turnTimer);
    turnTimer = 0;
    if (page && !pageUp()) {
      pausedBefore = state.paused;
      setPaused(true);
    }
    for (const p of [depot, between, end, frames]) p.hidden = p !== page;
    seal();
    document.body.classList.toggle("is-paged", page !== null);
    if (page) page.scrollTop = 0;
    else {
      opened = performance.now();
      if (!pausedBefore) setPaused(false);
    }
  }
  function keepShift() {
    const going = shift && (shift.stage === "yard" || shift.stage === "choose") ? shift : null;
    writeStore(SHIFT_KEY, going ? writeShift(going) : "");
    if (going?.stage !== "yard") writeStore(YARD_KEY, "");
  }
  var openedWith = [];
  var KEEP_EVERY = 3e3;
  var kept3 = 0;
  function keepYard() {
    kept3 = performance.now();
    if (catchUp()) return;
    if (begun && !settled && shift?.stage === "yard" && worthKeeping(state)) writeStore(YARD_KEY, writeYard(state, openedWith));
  }
  var leftYard = () => shift ? readYard(note2(YARD_KEY), shift) : null;
  function takeIn() {
    if (elsewhere(CAREER_KEY)) career = noLess(readCareer(note2(CAREER_KEY)), career);
    openYards = readOpen(writeOpen([...openYards, ...readOpen(readStore(ENDLESS_KEY, "none"), false)]), false);
  }
  function catchUp() {
    takeIn();
    const playing = begun && state.leg !== null && !settled;
    if (!elsewhere(SHIFT_KEY) && !(playing && elsewhere(YARD_KEY))) return false;
    shift = readShift(note2(SHIFT_KEY));
    note2(YARD_KEY);
    if (shift && payOwed(career, shift)) {
      writeStore(CAREER_KEY, writeCareer(career));
      writeStore(SHIFT_KEY, writeShift(shift));
    }
    if (!state.leg && depot.hidden) return true;
    if (state.leg) {
      begun = false;
      settled = true;
      setPaused(true);
    }
    openDepot();
    el("#depot-moved").hidden = false;
    return true;
  }
  var learnedNow = (key) => (shift?.learned[key] ?? 0) + (settled ? 0 : state.tally.learned[key]);
  function startShift() {
    const given = new URLSearchParams(location.search).get("seed");
    shift = newShift(given ? `${given}|${career.shifts}` : Date.now().toString(36), career.shifts === 0, career.levers, gradeNow());
    writeStore(YARD_KEY, "");
    enterYard();
  }
  function listen() {
    mixer.clear();
    if (!wantsSound || !engine) return;
    watch = new Watch();
    engine.open();
  }
  function opening({ grade, leg }) {
    const { name: name2, idea } = YARDS[state.yard];
    if (grade > 0 && leg === 0) return `${GRADES[grade].name}: ${shortOf(grade)}.`;
    return `${name2}. ${state.rules.lamp > 0 ? "Your first machine here carries the lamp." : idea}`;
  }
  function enterYard() {
    if (!shift) return;
    shiftLeg = shift.leg;
    settled = false;
    const left = leftYard();
    const run = state.run + 1;
    openedWith = left ? left.openedWith : [...shift.levers];
    if (left) Object.assign(state, left.state, { habits: state.habits, run, hint: `You are back at wave ${left.state.wave}. Press play when you are ready.` });
    else {
      Object.assign(state, openLeg(shift, { seen: state.seen, habits: state.habits, run }));
      state.hint = opening(shift);
    }
    pausedBefore = left !== null;
    listen();
    keepShift();
    turnTo(null);
    paint();
    sendBtn.focus({ preventScroll: true });
    welcome();
  }
  function settle2() {
    if (!state.leg || !shift || settled || state.phase !== "over" || catchUp()) return;
    settled = true;
    behind = { sheds: state.condition, full: state.rules.sheds };
    paid = { ...payYard(career, state), win: 0 };
    did = report(state, career.newest ?? []);
    toldOf(career, (key) => ranWith(state, key));
    newYard = state.tally.held && !openYards.includes(state.yard) ? state.yard : null;
    if (newYard) {
      openYards = [...openYards, newYard];
      writeStore(ENDLESS_KEY, writeOpen(openYards));
    }
    closeLeg(shift, state);
    if (shift.stage === "won") paid.win = payWin(career, shift.grade);
    if (shift.stage === "choose") writeStore(CAREER_KEY, writeCareer(career));
    else endShift();
    keepShift();
    turnTimer = window.setTimeout(() => {
      turnTimer = 0;
      if (!ledger.hidden) return;
      showShift();
      landed2 = performance.now();
    }, 1200);
  }
  function endShift() {
    if (!shift) return;
    furthestYet = shift.waves > career.furthest;
    const before2 = openedBy(career);
    career = { ...career, shifts: career.shifts + 1, wins: career.wins + Number(shift.stage === "won"), furthest: Math.max(career.furthest, shift.waves) };
    const { grade } = shift;
    if (shift.stage === "won") career.opened = Math.max(before2, Math.min(grade + 1, TOP_GRADE));
    newGrade = openedBy(career) > before2 ? openedBy(career) : null;
    wished = newGrade === null ? grade : null;
    writeStore(CAREER_KEY, writeCareer(career));
  }
  function showShift() {
    if (!shift || !state.leg || !settled || !depot.hidden) return;
    if (shift.stage === "choose") return showChoices();
    const { top } = state.tally;
    paintEnd({
      shift,
      lost: shift.stage === "lost" ? lossOf(shift) : [],
      record: furthestYet,
      yard: newYard,
      opened: newGrade,
      next: gradeNow(),
      worker: top && top.work > 0 ? { name: `${wordsOf(top).name}, level ${top.level}`, text: record(top), pic: machinePicture(top.key, 72, top.spec, top.level) } : null
    });
    paintPaid(el("#end-paid"), purseNow(), paid, did, (key) => openFrame(end, key));
    turnTo(end);
    el("#end-again").focus();
  }
  function lossOf(going) {
    const had = shedsAt(going, state.rules);
    const { sheds } = state.rules;
    return [...broke(state), ...had < sheds ? [`You came in with ${had} of ${sheds} sheds.`] : []];
  }
  function showChoices() {
    if (!shift) return;
    const going = shift;
    turnTo(between);
    paintPaid(el("#between-paid"), purseNow(), paid, did, (key) => openFrame(between, key));
    paintChoices(going, behind, newYard, {
      promote: (key) => {
        if (catchUp() || !promote(going, key)) return;
        chime("evolve");
        keepShift();
        showChoices();
      },
      take: (key) => {
        if (catchUp() || !take(going, key)) return;
        chime("upgrade");
        if (going.stage === "yard") return enterYard();
        keepShift();
        showChoices();
        el("#between-ask").focus({ preventScroll: true });
      },
      reroll: () => {
        if (catchUp() || !reroll(going)) return;
        chime("clank");
        keepShift();
        showChoices();
      }
    });
  }
  function chime(key) {
    if (!wantsSound || !engine) return;
    engine.open();
    const play = mixer.ask(engine.now(), key, RECIPES[key].span, "key");
    if (play) engine.play(key, play, 1);
  }
  function openDepot() {
    el("#depot-moved").hidden = true;
    const going = shift && (shift.stage === "yard" || shift.stage === "choose") ? shift : null;
    const busy = state.phase !== "over" && (state.wave > 1 || state.phase === "wave" || state.machines.length > 0);
    const page = () => paintDepot({
      shift: going,
      ...career,
      purse: purseNow(),
      opened: openedBy(career),
      grade: gradeNow(),
      busy: busy && begun && !state.leg,
      at: going?.stage !== "yard" ? null : begun && state.leg && !settled ? busy ? state.wave : null : leftYard()?.state.wave ?? null,
      choose: (grade) => {
        wished = grade;
        page();
        el(`.grade input[value='${grade}']`).focus({ preventScroll: true });
      }
    });
    page();
    el("#yards-list").replaceChildren(...YARD_ORDER.map((key) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "plan";
      const here = begun && !state.leg && key === state.yard;
      if (!openYards.includes(key)) {
        button.disabled = true;
        button.innerHTML = `<span class="plan__name">${YARDS[key].name}</span><span class="plan__idea">Defend it in a shift to open it.</span>`;
        button.prepend(yardMap(key));
        return button;
      }
      button.innerHTML = `<span class="plan__name">${YARDS[key].name}</span><span class="plan__best">${here ? "You are here \xB7 " : ""}Best ${key === state.yard && !state.leg ? state.best : bestOf(key)}</span><span class="plan__idea">${YARDS[key].idea}</span>`;
      if (here) button.setAttribute("aria-current", "true");
      button.prepend(yardMap(key));
      button.addEventListener("click", () => goTo(key));
      return button;
    }));
    el("#depot-close").hidden = !begun;
    el("#depot-drop").textContent = "Give it up";
    turnTo(depot);
    el("#depot-go").focus({ preventScroll: true });
  }
  function closeDepot() {
    if (depot.hidden || !begun) return;
    turnTo(null);
    if (state.leg && settled) showShift();
    else if (!over.hidden) el("#over-yards").focus({ preventScroll: true });
    else el("#yards-btn").focus();
  }
  function goShift() {
    if (catchUp()) return;
    begun = true;
    if (!shift || shift.stage !== "yard" && shift.stage !== "choose") return startShift();
    if (shift.stage === "choose") return showChoices();
    if (state.leg && !settled) return closeDepot();
    enterYard();
  }
  var goingNow = () => shift && (shift.stage === "yard" || shift.stage === "choose") ? shift : null;
  var purseNow = () => ({ levers: career.levers, purse: purse(career), tallies: career.tallies, going: goingNow() });
  function openFrame(from, key) {
    frameFrom = from;
    const at2 = key ?? suggested(purseNow(), 1)[0]?.key;
    if (at2) lookAt(at2);
    paintLevers();
    turnTo(frames);
    el("#frame-close").focus({ preventScroll: true });
  }
  function paintLevers() {
    const save = (next2) => {
      career = next2;
      writeStore(CAREER_KEY, writeCareer(career));
      paintLevers();
    };
    paintLines(purseNow(), {
      add: (key) => {
        if (catchUp()) return;
        const going = goingNow();
        const next2 = throwNow(career, going, key);
        if (!next2) return;
        if (going) keepShift();
        swing(key);
        save(next2);
        chime("lever");
        el("#frame-lines [data-looking]").focus({ preventScroll: true });
      },
      back: (levers) => {
        if (catchUp()) return;
        chime("clank");
        save(keepOnly(career, levers));
        el("#frame-lines [data-looking]").focus({ preventScroll: true });
      }
    });
  }
  function closeFrame() {
    if (frames.hidden) return;
    if (frameFrom === end || frameFrom === between) {
      if (frameFrom === end) showShift();
      else showChoices();
      frameFrom.querySelector(".paid__all").focus({ preventScroll: true });
    } else {
      openDepot();
      el("#depot-frame").focus({ preventScroll: true });
    }
  }
  function dropShift() {
    if (catchUp()) return;
    const button = el("#depot-drop");
    if (button.textContent === "Give it up") {
      button.textContent = "Really? Tap again";
      return;
    }
    if (!shift) return;
    shift.stage = "lost";
    endShift();
    shift = null;
    keepShift();
    if (state.leg) {
      begun = false;
      settled = true;
    }
    openDepot();
  }
  function goTo(key) {
    const same2 = begun && !state.leg && key === state.yard;
    keepYard();
    begun = true;
    if (!same2) {
      best = bestOf(key);
      state.seed = seed;
      openYard(state, key, best);
      writeStore("switchyard.yard", key);
      state.hint = YARDS[key].idea;
      pausedBefore = false;
      listen();
    } else if (state.phase === "over") nextRun(state);
    turnTo(null);
    paint();
    el("#yards-btn").focus({ preventScroll: true });
    welcome();
  }
  function welcome() {
    if (readStore("switchyard.toured", "") === "" && tour.hidden) openTour();
  }
  var tourAt = -1;
  function tourStep(at2) {
    document.querySelectorAll(".touring").forEach((node2) => node2.classList.remove("touring"));
    if (at2 >= TOUR.length) return closeTour();
    tourAt = at2;
    tourText.textContent = TOUR[at2].text;
    tourNext.textContent = at2 === TOUR.length - 1 ? "Start" : "Next";
    if (TOUR[at2].target) document.querySelector(TOUR[at2].target)?.classList.add("touring");
  }
  function closeTour() {
    document.querySelectorAll(".touring").forEach((node2) => node2.classList.remove("touring"));
    tour.hidden = true;
    tourAt = -1;
    writeStore("switchyard.toured", "1");
  }
  function openTour() {
    tour.hidden = false;
    tourStep(0);
  }
  function openLedger() {
    const mine = el("#ledger-shift");
    mine.hidden = !state.leg || !shift;
    if (state.leg && shift) {
      const now = Object.fromEntries(MACHINE_ORDER.map((k) => [k, learnedNow(k)]));
      const h = (text) => Object.assign(document.createElement("h2"), { className: "panel__h", textContent: text });
      mine.replaceChildren(
        ...shift.grade > 0 ? [h("This shift"), gradeList(shift.grade)] : [],
        h("Your crews"),
        crewList(shift, now),
        ...shift.picks.length + shift.habits.length > 0 ? [h("What you carry"), kitList(shift)] : [],
        ...shift.levers.length > 0 ? [h("Your levers"), leverList(shift.levers)] : []
      );
    }
    openSheet(ledger);
    el("#ledger-close").focus();
  }
  function closeLedger() {
    if (ledger.hidden) return;
    closeSheet(ledger);
    if (state.leg && settled && turnTimer === 0) showShift();
    else el("#ledger-btn").focus();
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
  function hear(step3) {
    if (!engine || !watch) return;
    for (const cue of watch.hear(state, step3)) {
      const recipe = RECIPES[cue.key];
      if (!recipe) continue;
      const play = mixer.ask(engine.now(), cue.key, recipe.span, recipe.weight);
      if (play) engine.play(cue.key, play, cue.pitch);
    }
  }
  function wire() {
    document.addEventListener("click", dropSecondTap, true);
    tourNext.addEventListener("click", () => tourStep(tourAt + 1));
    el("#tour-skip").addEventListener("click", closeTour);
    el("#ledger-btn").addEventListener("click", openLedger);
    el("#ledger-close").addEventListener("click", closeLedger);
    ledger.addEventListener("click", (event) => {
      if (event.target === ledger) closeLedger();
    });
    pauseBtn.addEventListener("click", togglePause);
    document.addEventListener("keydown", (event) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || pageUp()) return;
      const space = event.key === " " && ledger.hidden && (event.target === canvas || event.target === document.body);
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
      if (!tour.hidden && ledger.hidden && !pageUp()) return closeTour();
      if (ledger.hidden && !pageUp()) letGo(state);
      closeLedger();
      if (!frames.hidden) closeFrame();
      else closeDepot();
    });
    el("#yards-btn").addEventListener("click", openDepot);
    el("#over-yards").addEventListener("click", openDepot);
    el("#depot-close").addEventListener("click", closeDepot);
    el("#depot-go").addEventListener("click", goShift);
    el("#depot-frame").addEventListener("click", () => openFrame(depot));
    swipeLines(el("#frame-lines"), () => getComputedStyle(el("#frame-chips")).display !== "none");
    el("#frame-close").addEventListener("click", closeFrame);
    el("#depot-drop").addEventListener("click", dropShift);
    el("#end-depot").addEventListener("click", openDepot);
    el("#end-again").addEventListener("click", startShift);
    el("#inspect-back").addEventListener("click", () => {
      letGo(state);
      paint();
    });
    el("#again").addEventListener("click", () => {
      nextRun(state);
      opened = performance.now();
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
    sendBtn.addEventListener("keydown", (event) => {
      if (event.repeat) event.preventDefault();
    });
    sendBtn.addEventListener("click", () => {
      if (settling2()) return;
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
        const picked2 = state.inspecting === null ? void 0 : machineById(state, state.inspecting);
        const to = nextCell(state, picked2?.cell ?? state.selected ?? hover, ...way, wide);
        if (state.placing) hover = to;
        else if (to && to !== picked2?.cell && to !== state.selected) tapCell(state, to, wide);
      } else if (event.key === "Enter" && shown(state)) {
        const on = state.selected ?? hover;
        if (on) tapCell(state, on, wide, event.shiftKey);
      }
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
    const hits = reduced ? [] : state.marks.filter((m) => (m.kind === "leak" || m.kind === "wreck" && m.wagon === "loco") && m.age < 0.22).map((m) => (m.kind === "leak" ? 1 : 0.5) * (1 - m.age / 0.22));
    const by = 4 * Math.max(0, ...hits);
    const to = by === 0 ? "" : `translate(${(Math.sin(state.elapsed * 48) * by).toFixed(1)}px, ${(Math.cos(state.elapsed * 41) * by).toFixed(1)}px)`;
    if (canvas.style.transform !== to) canvas.style.transform = to;
  }
  var QUICK2 = 4;
  var CALM = 2500;
  var touched = 0;
  var aloneSince = 0;
  var hurryTold = -1;
  function hurry(now) {
    if (state.paused || !engineAlone(state)) {
      aloneSince = now;
      return false;
    }
    if (hurryTold !== state.run) {
      hurryTold = state.run;
      const said2 = `Only the engine${state.wagons.length > 1 ? "s are" : " is"} left, so time runs quicker. A tap slows it. Build ahead: cranes and caps still hurt it.`;
      news(state, said2);
      tell2(said2);
    }
    return now - Math.max(aloneSince, touched) > CALM;
  }
  for (const type of ["pointerdown", "keydown"]) window.addEventListener(type, () => {
    touched = performance.now();
  }, true);
  function frame(now, last2 = { t: now }) {
    const dt = Math.min(0.05, (now - last2.t) / 1e3);
    last2.t = now;
    if (document.hidden) return void requestAnimationFrame((t) => frame(t, last2));
    let speed = fast ? 2 : 1;
    if (!tour.hidden && state.phase === "rest" && state.sinceOut === null) speed = 0;
    if (hurry(now)) speed = QUICK2;
    for (let i = 0; i < speed; i += 1) {
      step(state, dt);
      if (speed === QUICK2 && !engineAlone(state)) speed = i + 1;
    }
    if (wantsSound && !state.paused) hear(dt * speed);
    render(ctx, state, reduced, { ...board, hover, nextRange: nextRange() });
    sway();
    paint();
    if (now - kept3 > KEEP_EVERY) keepYard();
    requestAnimationFrame((t) => frame(t, last2));
  }
  var board = fit();
  new ResizeObserver(() => {
    board = fit();
  }).observe(yard);
  var feet = new ResizeObserver((all) => {
    for (const { target } of all) target.closest(".page").style.scrollPaddingBottom = `${target.offsetHeight + 8}px`;
  });
  document.querySelectorAll(".page__foot").forEach((foot) => feet.observe(foot));
  window.addEventListener("resize", () => {
    board = fit();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      keepYard();
      mixer.clear();
      watch = null;
      engine?.hush();
      if (state.phase === "wave" || untilNext(state) !== null) {
        heldBySheet = false;
        if (pageUp()) pausedBefore = true;
        setPaused(true);
      }
    } else if (catchUp() || state.paused) return;
    else if (wantsSound && !engine) startSound();
    else if (wantsSound) {
      watch = new Watch();
      engine?.open();
    }
  });
  window.addEventListener("pagehide", keepYard);
  window.addEventListener("storage", ({ key }) => {
    if (key === SHIFT_KEY || key === YARD_KEY || key === CAREER_KEY) catchUp();
  });
  window.addEventListener("pageshow", ({ persisted }) => {
    if (persisted) catchUp();
  });
  buildPalette();
  buildAims();
  buildLedger();
  wire();
  paint();
  openDepot();
  requestAnimationFrame((t) => frame(t));
})();
