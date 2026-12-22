"use strict";
(() => {
  // src/config.ts
  var GRID = { cols: 7, rows: 11, tile: 60 };
  var PATH_POINTS = [
    { col: 0, row: -1 },
    { col: 0, row: 0 },
    { col: 6, row: 0 },
    { col: 6, row: 2 },
    { col: 0, row: 2 },
    { col: 0, row: 4 },
    { col: 6, row: 4 },
    { col: 6, row: 6 },
    { col: 0, row: 6 },
    { col: 0, row: 8 },
    { col: 3, row: 8 },
    { col: 3, row: 10 }
  ];
  var SHEDS = { col: 3, row: 10 };
  var START_BRASS = 75;
  var SHED_CONDITION = 100;
  var MAX_LEVEL = 4;
  var SELL_REFUND = 0.6;
  var WAVE_BONUS_BASE = 16;
  var WAVE_BONUS_PER = 3;
  var MACHINES = {
    chock: {
      key: "chock",
      name: "Wheel chock",
      cost: 25,
      range: 2.4,
      rate: 0.75,
      dmg: 9,
      splash: 0,
      slow: 0,
      colour: "#e0a83c",
      brief: "Cheap, quick throws at the nearest wheel.",
      role: "Cheap and quick: throws a chock under the nearest wheel. Good for skates and box wagons, and it pays for itself early."
    },
    magnet: {
      key: "magnet",
      name: "Magnet crane",
      cost: 50,
      range: 4,
      rate: 1.5,
      dmg: 34,
      splash: 0,
      slow: 0,
      colour: "#5f8fbe",
      brief: "Long reach, heavy arcs \u2014 the answer to armour.",
      role: "Long reach, heavy arcs. Armour takes 3 off every hit, so a magnet still bites hard where a light throw is mostly wasted."
    },
    sander: {
      key: "sander",
      name: "Sand drag",
      cost: 40,
      range: 2.6,
      rate: 0.5,
      dmg: 0,
      splash: 0,
      slow: 0.5,
      colour: "#b0895a",
      brief: "No damage: everything crossing it crawls at half speed.",
      role: "No damage at all. Sands the rails so everything crossing it crawls at half speed \u2014 the reach of everything else doubles."
    },
    fog: {
      key: "fog",
      name: "Fog signal",
      cost: 65,
      range: 3,
      rate: 1.9,
      dmg: 16,
      splash: 1.4,
      slow: 0,
      colour: "#c2544a",
      brief: "Bursts across a cluster of wagons, but fires slowly.",
      role: "Drops a detonating cap that bursts across a cluster of wagons, but only fires slowly."
    }
  };
  var MACHINE_ORDER = ["chock", "magnet", "sander", "fog"];
  var WAGONS = {
    skate: {
      key: "skate",
      name: "Skate",
      hp: 34,
      speed: 1.35,
      reward: 6,
      armor: 0,
      leak: 4,
      colour: "#7d8b94",
      brief: "Fast, flimsy, and they come in packs.",
      role: "Fast and flimsy, and they come in packs."
    },
    box: {
      key: "box",
      name: "Box wagon",
      hp: 78,
      speed: 0.9,
      reward: 11,
      armor: 0,
      leak: 7,
      colour: "#8a6f52",
      brief: "Solid and unhurried; nothing special but the weight.",
      role: "Solid and unhurried. Nothing special about it except the weight."
    },
    plate: {
      key: "plate",
      name: "Plate wagon",
      hp: 120,
      speed: 0.75,
      reward: 19,
      armor: 3,
      leak: 11,
      colour: "#9aa3ab",
      brief: "Armour 3 \u2014 light hits are eaten by the plate; a magnet bites through.",
      role: "Armoured: 3 points come off every hit, so a chock throws 6 where it would throw 9. Heavy arcs lose the least to the plate."
    },
    bogie: {
      key: "bogie",
      name: "Bogie van",
      hp: 210,
      speed: 0.6,
      reward: 28,
      armor: 6,
      leak: 16,
      colour: "#6d7a6a",
      brief: "A slow wall of rivets, armour 6. Slow it and take your time.",
      role: "A slow wall of rivets, armour 6. Slow it and take your time."
    }
  };
  var WAVE_TYPES = [
    { key: "skate", from: 1, base: 5, grow: 0.9 },
    { key: "box", from: 3, base: 3, grow: 0.7 },
    { key: "plate", from: 5, base: 2, grow: 0.55 },
    { key: "bogie", from: 8, base: 2, grow: 0.45 }
  ];
  var hpMulForWave = (n) => 1 + 0.115 * (n - 1);
  var rewardMulForWave = (n) => 1 + 0.075 * (n - 1);
  var gapForWave = (n) => Math.max(0.3, 0.9 - 0.025 * n);
  var GOLDEN_EVERY = 5;
  var cellCentre = (col, row) => ({
    x: (col + 0.5) * GRID.tile,
    y: (row + 0.5) * GRID.tile
  });

  // src/field.ts
  var TILE = GRID.tile;
  var W = GRID.cols * TILE;
  var H = GRID.rows * TILE;
  var key = (col, row) => `${col},${row}`;
  function walkCells(from, to) {
    const out = [];
    let col = from.col;
    let row = from.row;
    while (col !== to.col || row !== to.row) {
      col += Math.sign(to.col - col);
      row += Math.sign(to.row - row);
      out.push({ col, row });
    }
    return out;
  }
  var pathSet = /* @__PURE__ */ new Set();
  var route = PATH_POINTS.map((c) => cellCentre(c.col, c.row));
  for (let i = 1; i < PATH_POINTS.length; i += 1) {
    for (const c of walkCells(PATH_POINTS[i - 1], PATH_POINTS[i])) pathSet.add(key(c.col, c.row));
  }
  var isPath = (col, row) => pathSet.has(key(col, row));
  var shedsCentre = cellCentre(SHEDS.col, SHEDS.row);
  function plots() {
    const out = [];
    for (let row = 0; row < GRID.rows; row += 1) {
      for (let col = 0; col < GRID.cols; col += 1) {
        if (!isPath(col, row)) out.push({ col, row });
      }
    }
    return out;
  }
  var canPlant = (col, row) => col >= 0 && row >= 0 && col < GRID.cols && row < GRID.rows && !isPath(col, row);
  var segmentLengths = route.slice(1).map((p, i) => Math.hypot(p.x - route[i].x, p.y - route[i].y));
  var PATH_TILES = segmentLengths.reduce((a, b) => a + b, 0) / TILE;
  function pointAt(dist) {
    if (dist <= 0) return { ...route[0] };
    let left = dist * TILE;
    for (let i = 1; i < route.length; i += 1) {
      const seg = segmentLengths[i - 1];
      if (left <= seg) {
        const t = left / seg;
        return { x: route[i - 1].x + (route[i].x - route[i - 1].x) * t, y: route[i - 1].y + (route[i].y - route[i - 1].y) * t };
      }
      left -= seg;
    }
    return { ...route[route.length - 1] };
  }
  var routePoints = () => route;
  var PATH_ORDER = PATH_POINTS.slice(1).flatMap((p, i) => walkCells(PATH_POINTS[i], p));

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

  // src/waves.ts
  function waveCounts(n) {
    return WAVE_TYPES.filter((t) => t.from <= n).map((t) => ({ key: t.key, count: Math.round(t.base + t.grow * (n - t.from)) }));
  }
  function interleave(groups, offset) {
    const left = groups.map((g) => ({ key: g.key, left: g.count }));
    const out = [];
    let i = offset;
    while (left.some((g) => g.left > 0)) {
      const g = left[i % left.length];
      if (g.left > 0) {
        out.push(g.key);
        g.left -= 1;
      }
      i += 1;
    }
    return out;
  }
  function planWave(n, rng) {
    const groups = waveCounts(n);
    const offset = Math.floor(rng() * Math.max(1, groups.length));
    const keys = interleave(groups, offset);
    const gap = gapForWave(n);
    const spawns = keys.map((key2, i) => ({ at: i * gap, key: key2, golden: false }));
    if (n % GOLDEN_EVERY === 0) spawns.push({ at: keys.length * gap + 1.5, key: "skate", golden: true });
    return spawns;
  }

  // src/state.ts
  var OPENING = "Build on the ballast beside the rails, then send the first wave.";
  function newGame(seed2, run2 = 0, best2 = 0, seen = []) {
    return {
      seed: seed2,
      rng: makeRng(`${seed2}|${run2}|${best2}`),
      run: run2,
      wave: 1,
      best: best2,
      brass: START_BRASS,
      condition: SHED_CONDITION,
      elapsed: 0,
      phase: "rest",
      waveTime: 0,
      spawns: [],
      spawnIndex: 0,
      wagons: [],
      machines: [],
      shots: [],
      pops: [],
      nextId: 1,
      selected: null,
      placing: null,
      inspecting: null,
      hint: OPENING,
      goldens: 0,
      showRanges: false,
      seen: [...seen]
    };
  }
  function resetRun(state2, message) {
    const carried = { run: state2.run + 1, best: state2.best, seen: state2.seen };
    Object.assign(state2, newGame(state2.seed, carried.run, carried.best, carried.seen));
    state2.hint = message;
  }
  var machineAt = (state2, cell) => state2.machines.find((m) => m.cell.col === cell.col && m.cell.row === cell.row);
  var machineById = (state2, id) => state2.machines.find((m) => m.id === id);
  var upgradeCostFor = (machine) => Math.round(MACHINES[machine.key].cost * 0.85 * machine.level);
  var scrapValue = (machine) => Math.round(machine.spent * SELL_REFUND);
  function build(state2, cell, key2) {
    const spec = MACHINES[key2];
    if (state2.brass < spec.cost || machineAt(state2, cell)) return false;
    state2.brass -= spec.cost;
    state2.machines.push({ id: state2.nextId, key: key2, cell, level: 1, cooldown: 0, spent: spec.cost });
    state2.nextId += 1;
    state2.hint = `${spec.name} in place. Tap it to upgrade or scrap it.`;
    return true;
  }
  function upgrade(state2, id) {
    const machine = machineById(state2, id);
    if (!machine || machine.level >= MAX_LEVEL) return false;
    const cost = upgradeCostFor(machine);
    if (state2.brass < cost) return false;
    state2.brass -= cost;
    machine.spent += cost;
    machine.level += 1;
    state2.hint = `${MACHINES[machine.key].name} is up to mk ${machine.level}.`;
    return true;
  }
  function scrap(state2, id) {
    const machine = machineById(state2, id);
    if (!machine) return false;
    const value = scrapValue(machine);
    state2.brass += value;
    state2.machines = state2.machines.filter((m) => m.id !== id);
    state2.inspecting = null;
    state2.selected = null;
    state2.hint = `Scrapped for ${value} brass.`;
    return true;
  }
  function sendWave(state2) {
    if (state2.phase !== "rest") return;
    state2.spawns = planWave(state2.wave, state2.rng);
    state2.spawnIndex = 0;
    state2.waveTime = 0;
    state2.phase = "wave";
    state2.hint = `Wave ${state2.wave}: ${state2.spawns.length} wagons on the incline.`;
  }

  // src/view.ts
  var TILE2 = 60;
  var BLEED = 16;
  var place = (v, wide) => wide ? { x: v.y, y: v.x } : v;
  var WIDE = "(min-width: 900px), (min-aspect-ratio: 3/2) and (max-height: 560px)";
  var isWide = () => window.matchMedia(WIDE).matches;
  function corner(route2, k, r, t) {
    const o = route2[k - 1];
    const q = route2[k];
    const n = route2[k + 1];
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
  function railPoint(route2, dist, r = 0.5) {
    const radius = r * TILE2;
    let left = dist * TILE2;
    for (let i = 1; i < route2.length; i += 1) {
      const a = route2[i - 1];
      const b = route2[i];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (left <= len || i === route2.length - 1) {
        if (i > 1 && left < radius) return corner(route2, i - 1, radius, 0.5 + left / (2 * radius));
        if (i < route2.length - 1 && left > len - radius) return corner(route2, i, radius, (left - (len - radius)) / (2 * radius));
        const d = Math.min(left, len);
        return { x: a.x + (b.x - a.x) / len * d, y: a.y + (b.y - a.y) / len * d };
      }
      left -= len;
    }
    return { ...route2[route2.length - 1] };
  }

  // src/input.ts
  function toLogical(view2, x, y) {
    const lx = (x - view2.ox) / view2.scale - BLEED;
    const ly = (y - view2.oy) / view2.scale - BLEED;
    return view2.wide ? { x: ly, y: lx } : { x: lx, y: ly };
  }
  function setRanges(state2, on) {
    state2.showRanges = on;
  }
  function tapField(state2, view2, x, y) {
    const p = toLogical(view2, x, y);
    const col = Math.floor(p.x / TILE);
    const row = Math.floor(p.y / TILE);
    const machine = machineAt(state2, { col, row });
    if (machine) {
      state2.inspecting = machine.id;
      state2.selected = null;
      state2.placing = null;
      state2.hint = `${MACHINES[machine.key].name}, mk ${machine.level}. ${MACHINES[machine.key].brief}`;
      return;
    }
    if (canPlant(col, row)) return pickCell(state2, { col, row }, view2.wide);
    state2.hint = "That is the running line \u2014 build on the ballast beside it.";
  }
  function pickCell(state2, cell, wide) {
    if (state2.placing) {
      build(state2, cell, state2.placing);
      return;
    }
    state2.selected = cell;
    state2.inspecting = null;
    state2.hint = wide ? "Ballast picked. Choose a machine on the right, or tap another square." : "Ballast picked. Choose a machine below, or tap another square.";
  }
  function choose(state2, key2) {
    const spec = MACHINES[key2];
    const spot = state2.selected;
    if (spot && state2.brass >= spec.cost && build(state2, spot, key2)) {
      state2.placing = key2;
      return;
    }
    state2.placing = state2.placing === key2 ? null : key2;
    state2.inspecting = null;
    const purse = state2.brass < spec.cost ? ` You have ${state2.brass} brass, so it will have to wait.` : "";
    state2.hint = `${spec.name} \u2014 ${spec.brief}${purse}`;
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
  function paintTrack(c, route2, tiles, wide) {
    const at = (d) => place(railPoint(route2, d), wide);
    const pts = [];
    for (let d = 0; d <= tiles; d += 0.05) pts.push(at(d));
    const line = (off) => {
      c.beginPath();
      pts.forEach((p, i) => {
        const q = pts[Math.min(i + 1, pts.length - 1)];
        const o = pts[Math.max(i - 1, 0)];
        const l = Math.hypot(q.x - o.x, q.y - o.y) || 1;
        const x = p.x - (q.y - o.y) / l * off;
        const y = p.y + (q.x - o.x) / l * off;
        if (i) c.lineTo(x, y);
        else c.moveTo(x, y);
      });
    };
    c.lineJoin = c.lineCap = "round";
    c.save();
    c.translate(2, 3);
    line(0);
    c.strokeStyle = "rgba(120,88,52,0.55)";
    c.lineWidth = 38;
    c.stroke();
    c.restore();
    line(0);
    c.strokeStyle = C.bed;
    c.lineWidth = 36;
    c.stroke();
    c.strokeStyle = C.bedLit;
    c.lineWidth = 28;
    c.stroke();
    c.strokeStyle = C.sleeper;
    c.lineWidth = 5;
    c.lineCap = "butt";
    for (let d = 0.1; d < tiles; d += 0.2) {
      const p = at(d);
      const q = at(Math.min(tiles, d + 0.02));
      const l = Math.hypot(q.x - p.x, q.y - p.y) || 1;
      const nx = -(q.y - p.y) / l * 12;
      const ny = (q.x - p.x) / l * 12;
      c.beginPath();
      c.moveTo(p.x - nx, p.y - ny);
      c.lineTo(p.x + nx, p.y + ny);
      c.stroke();
    }
    for (const off of [-7, 7]) {
      c.save();
      c.translate(1.5, 1.5);
      line(off);
      c.strokeStyle = C.railDark;
      c.lineWidth = 3;
      c.stroke();
      c.restore();
      line(off);
      c.strokeStyle = C.rail;
      c.lineWidth = 2.2;
      c.stroke();
    }
  }
  var shedBox = (p, wide) => {
    const w = wide ? 48 : 58;
    const h = wide ? 58 : 48;
    return { x: wide ? p.x - 20 : p.x - 29, y: wide ? p.y - 29 : p.y - 20, w, h };
  };
  function paintSheds(c, p, wide) {
    const { x, y, w, h } = shedBox(p, wide);
    cast(c, 12, () => c.rect(x, y, w, h));
    c.fillStyle = C.red;
    c.fillRect(x, y, w, h);
    for (let i = 0; i < 4; i += 1) {
      c.fillStyle = i % 2 ? C.redDim : "#E2603F";
      if (wide) c.fillRect(x + i * 12, y, 12, h);
      else c.fillRect(x, y + i * 12, w, 12);
      c.fillStyle = "rgba(245,233,207,0.85)";
      if (wide) c.fillRect(x + i * 12 + 2, y + 8, 3, h - 16);
      else c.fillRect(x + 8, y + i * 12 + 2, w - 16, 3);
    }
    c.fillStyle = C.navy;
    if (wide) c.fillRect(x - 4, p.y - 15, 6, 30);
    else c.fillRect(p.x - 15, y - 4, 30, 6);
  }
  function paintShedFlash(c, p, wide, alpha) {
    const { x, y, w, h } = shedBox(p, wide);
    c.globalAlpha = alpha;
    c.fillStyle = C.cream;
    c.fillRect(x, y, w, h);
    c.globalAlpha = 1;
  }
  function paintShedLamp(c, p, wide, health) {
    const { x, y } = shedBox(p, wide);
    const lamp = health > 0.6 ? "#6FCF7C" : health > 0.35 ? "#F2B632" : "#FF5A3C";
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
  function make(scale, want, paint2) {
    const img = document.createElement("canvas");
    img.width = Math.ceil(want.w * scale) + 2;
    img.height = Math.ceil(want.h * scale) + 2;
    const box = { x: want.x - 1 / scale, y: want.y - 1 / scale, w: img.width / scale, h: img.height / scale };
    const c = img.getContext("2d");
    c.setTransform(scale, 0, 0, scale, -box.x * scale, -box.y * scale);
    paint2(c);
    return { img, box };
  }
  function stamp(ctx2, scale, name, x, y, turn, box, paint2) {
    if (scale !== stampScale) {
      stamps.clear();
      stampScale = scale;
    }
    let s = stamps.get(name);
    if (!s) stamps.set(name, s = make(scale, box, paint2));
    if (turn === 0 && scale >= 1.75) {
      const m = ctx2.getTransform();
      ctx2.setTransform(1, 0, 0, 1, 0, 0);
      ctx2.drawImage(s.img, Math.round(m.e + (x + s.box.x) * scale), Math.round(m.f + (y + s.box.y) * scale));
      ctx2.setTransform(m);
      return;
    }
    ctx2.save();
    ctx2.translate(x, y);
    ctx2.rotate(turn);
    ctx2.drawImage(s.img, s.box.x, s.box.y, s.box.w, s.box.h);
    ctx2.restore();
  }
  var PATCH = 32;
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
    /** Hand every marked patch to `put` as long flat boxes, and unmark them. */
    drain(put) {
      for (let r = 0; r < this.rows; r += 1) {
        for (let c = 0; c < this.cols; c += 1) {
          if (!this.on[r * this.cols + c]) continue;
          const from = c;
          while (c < this.cols && this.on[r * this.cols + c]) c += 1;
          put(from * PATCH, r * PATCH, (c - from) * PATCH, PATCH);
        }
      }
      this.on.fill(0);
    }
  };

  // src/sprites.ts
  var WAGON = {
    skate: { l: 30, w: 16, h: 4, a: "#2E9C95", b: "#1F746F" },
    box: { l: 42, w: 22, h: 8, a: "#C0623A", b: "#94452A" },
    plate: { l: 44, w: 22, h: 9, a: "#C3CED3", b: "#8D9CA4" },
    bogie: { l: 54, w: 24, h: 11, a: "#4F7F55", b: "#355C3C" }
  };
  var GOLD = { a: "#F6C445", b: "#C98A14" };
  var wagonInk = (key2, golden = false) => golden ? GOLD : { a: WAGON[key2].a, b: WAGON[key2].b };
  var halfLength = (key2) => WAGON[key2].l / 2;
  function wagonShadow(ctx2, key2, at, ang) {
    const s = WAGON[key2];
    ctx2.save();
    ctx2.translate(at.x + LIGHT.x * s.h, at.y + LIGHT.y * s.h);
    ctx2.rotate(ang);
    ctx2.fillStyle = C.shadow;
    ctx2.beginPath();
    ctx2.roundRect(-s.l / 2, -s.w / 2, s.l, s.w, 3);
    ctx2.fill();
    ctx2.restore();
  }
  var litSide = (ang) => Math.sin(ang) * LIGHT.x - Math.cos(ang) * LIGHT.y < 0 ? -1 : 1;
  var EDGE = 1.6;
  function wagonBody(ctx2, key2, golden, lit) {
    const { l: L, w: W2, a, b } = golden ? { ...WAGON[key2], ...GOLD } : WAGON[key2];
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
    if (key2 === "skate") {
      ctx2.fillStyle = C.sleeper;
      for (let x = -L / 2 + 5; x < L / 2 - 2; x += 6) ctx2.fillRect(x, -W2 / 2, 1.4, W2);
      ctx2.fillStyle = C.sand;
      ctx2.fillRect(-7, -5, 9, 9);
      ctx2.fillStyle = "#C8A868";
      ctx2.fillRect(3, -3, 7, 7);
    }
    if (key2 === "box") {
      ctx2.fillStyle = "rgba(20,37,45,0.35)";
      for (let x = -14; x <= 14; x += 7) ctx2.fillRect(x - 0.6, -W2 / 2, 1.3, W2);
      ctx2.fillStyle = C.cream;
      ctx2.fillRect(-L / 2 + 3, -0.8, L - 6, 1.6);
    }
    if (key2 === "plate") {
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
    if (key2 === "bogie") {
      ctx2.fillStyle = C.navy;
      for (const x of [-15, 0, 15]) {
        ctx2.beginPath();
        ctx2.arc(x, 0, 5, 0, Math.PI * 2);
        ctx2.fill();
      }
      ctx2.fillStyle = "#8FB58B";
      for (const x of [-15, 0, 15]) {
        ctx2.beginPath();
        ctx2.arc(x, 0, 2.6, 0, Math.PI * 2);
        ctx2.fill();
      }
      ctx2.fillStyle = C.brass;
      ctx2.fillRect(-L / 2 + 2, -W2 / 2, 3, W2);
      ctx2.fillRect(L / 2 - 5, -W2 / 2, 3, W2);
    }
  }
  function drawWagon(ctx2, key2, at, ang, golden, scale = 0) {
    const lit = litSide(ang);
    const whole = (c, turn) => {
      wagonShadow(c, key2, { x: 0, y: 0 }, turn);
      c.rotate(turn);
      wagonBody(c, key2, golden, lit);
    };
    const { l, w, h } = WAGON[key2];
    const long = l / 2 + 3;
    const across = w / 2 + EDGE;
    const quarter = Math.round(ang / (Math.PI / 2));
    if (scale > 0 && Math.abs(ang - quarter * (Math.PI / 2)) < 2e-3) {
      const [hx, hy] = quarter % 2 === 0 ? [long, across] : [across, long];
      const box = { x: -hx, y: -hy, w: 2 * hx + LIGHT.x * h, h: 2 * hy + LIGHT.y * h };
      stamp(ctx2, scale, `${key2}|${golden}|${quarter}`, at.x, at.y, 0, box, (c) => whole(c, quarter * (Math.PI / 2)));
      return;
    }
    if (scale > 0) {
      wagonShadow(ctx2, key2, at, ang);
      const box = { x: -long, y: -across, w: 2 * long, h: 2 * across };
      stamp(ctx2, scale, `${key2}|${golden}|bend${lit}`, at.x, at.y, ang, box, (c) => wagonBody(c, key2, golden, lit));
      return;
    }
    ctx2.save();
    ctx2.translate(at.x, at.y);
    whole(ctx2, ang);
    ctx2.restore();
  }
  function drawWagonFlash(ctx2, key2, at, ang, alpha) {
    const { l, w } = WAGON[key2];
    ctx2.save();
    ctx2.translate(at.x, at.y);
    ctx2.rotate(ang);
    ctx2.globalAlpha = alpha;
    ctx2.fillStyle = C.cream;
    ctx2.beginPath();
    ctx2.roundRect(-l / 2, -w / 2, l, w, 3);
    ctx2.fill();
    ctx2.restore();
  }
  function drawHealth(ctx2, at, share) {
    ctx2.fillStyle = C.navy;
    ctx2.beginPath();
    ctx2.roundRect(at.x - 16, at.y - 23, 32, 6, 3);
    ctx2.fill();
    ctx2.fillStyle = share > 0.5 ? "#6FCF7C" : share > 0.25 ? "#F2B632" : "#FF5A3C";
    ctx2.beginPath();
    ctx2.roundRect(at.x - 15, at.y - 22, 30 * share, 4, 2);
    ctx2.fill();
  }
  function drawMachineBase(ctx2, key2, p, level) {
    cast(ctx2, 4, () => ctx2.roundRect(p.x - 21, p.y - 21, 42, 42, 6));
    ctx2.fillStyle = C.slate;
    ctx2.beginPath();
    ctx2.roundRect(p.x - 21, p.y - 21, 42, 42, 6);
    ctx2.fill();
    ctx2.fillStyle = "rgba(52,88,100,0.56)";
    ctx2.beginPath();
    ctx2.roundRect(p.x - 21, p.y - 21, 42, 3, [6, 6, 0, 0]);
    ctx2.fill();
    for (let i = 0; i < 4; i += 1) {
      ctx2.fillStyle = i < level ? C.brass : C.navy;
      ctx2.fillRect(p.x - 15 + i * 8, p.y + 16.5, 6, 3);
    }
    const disc = (x, y, r, colour) => {
      ctx2.fillStyle = colour;
      ctx2.beginPath();
      ctx2.arc(x, y, r, 0, Math.PI * 2);
      ctx2.fill();
    };
    ctx2.save();
    ctx2.translate(p.x, p.y + PIVOT);
    if (key2 === "chock") {
      cast(ctx2, 6, () => ctx2.arc(0, 0, 13, 0, Math.PI * 2));
      disc(0, 0, 13, C.navy);
    }
    if (key2 === "magnet") {
      disc(0, 0, 14, C.blue);
      disc(-2, -2, 9, C.blueLit);
    }
    if (key2 === "sander") {
      cast(ctx2, 8, () => ctx2.rect(-15, -15, 30, 30));
      const face = (col, pts) => {
        ctx2.fillStyle = col;
        ctx2.beginPath();
        pts.forEach(([x, y], i) => i ? ctx2.lineTo(x, y) : ctx2.moveTo(x, y));
        ctx2.fill();
      };
      face("#A9521D", [[-15, -15], [15, -15], [6, -6], [-6, -6]]);
      face("#A9521D", [[-15, -15], [-6, -6], [-6, 6], [-15, 15]]);
      face("#F09A52", [[15, -15], [15, 15], [6, 6], [6, -6]]);
      face(C.orange, [[-15, 15], [15, 15], [6, 6], [-6, 6]]);
      ctx2.fillStyle = C.sand;
      ctx2.beginPath();
      ctx2.roundRect(-9, -9, 18, 18, 5);
      ctx2.fill();
      disc(1, 1, 4, "#D9B871");
    }
    if (key2 === "fog") {
      cast(ctx2, 8, () => ctx2.arc(0, 0, 15, 0, Math.PI * 2));
      disc(0, 0, 15, C.redDim);
      disc(-1, -1, 13, C.red);
      ctx2.strokeStyle = C.cream;
      ctx2.lineWidth = 2.4;
      ctx2.beginPath();
      ctx2.arc(-1, -1, 9, 0, Math.PI * 2);
      ctx2.stroke();
      disc(-1, -1, 5, C.navy);
    }
    ctx2.restore();
  }
  var PIVOT = -2;
  var JIB = 30;
  var TOP_BOX = {
    chock: { x: -10, y: -11, w: 27, h: 22 },
    magnet: { x: -17, y: -8, w: JIB + 25, h: 16 },
    sander: { x: 0, y: 0, w: 1, h: 1 },
    fog: { x: 10, y: -4, w: 9, h: 8 }
  };
  function machineTop(ctx2, key2) {
    if (key2 === "chock") {
      ctx2.fillStyle = "#F2B632";
      ctx2.beginPath();
      ctx2.moveTo(-10, -11);
      ctx2.lineTo(6, -11);
      ctx2.lineTo(17, 0);
      ctx2.lineTo(6, 11);
      ctx2.lineTo(-10, 11);
      ctx2.closePath();
      ctx2.fill();
      ctx2.save();
      ctx2.clip();
      ctx2.fillStyle = C.navy;
      for (const x of [-9, -1, 7]) {
        ctx2.beginPath();
        ctx2.moveTo(x, -12);
        ctx2.lineTo(x + 4, -12);
        ctx2.lineTo(x + 10, 0);
        ctx2.lineTo(x + 4, 12);
        ctx2.lineTo(x, 12);
        ctx2.lineTo(x + 6, 0);
        ctx2.fill();
      }
      ctx2.restore();
    }
    if (key2 === "magnet") {
      ctx2.fillStyle = C.navy;
      ctx2.fillRect(-17, -7, 9, 14);
      ctx2.fillStyle = C.cream;
      ctx2.fillRect(-8, -4, 38, 2.4);
      ctx2.fillRect(-8, 1.6, 38, 2.4);
      ctx2.strokeStyle = C.cream;
      ctx2.lineWidth = 1.3;
      ctx2.beginPath();
      for (let x = -6; x < 28; x += 6) {
        ctx2.moveTo(x, -3);
        ctx2.lineTo(x + 6, 3);
      }
      ctx2.stroke();
      ctx2.fillStyle = C.red;
      ctx2.beginPath();
      ctx2.arc(JIB, 0, 8, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.fillStyle = C.cream;
      ctx2.beginPath();
      ctx2.arc(JIB, 0, 3.4, 0, Math.PI * 2);
      ctx2.fill();
    }
    if (key2 === "fog") {
      ctx2.fillStyle = C.brass;
      ctx2.fillRect(10, -4, 9, 8);
    }
  }
  function drawMachineTop(ctx2, key2, p, aim, scale = 0) {
    if (key2 === "sander") return;
    const y = p.y + PIVOT;
    if (key2 === "magnet") {
      ctx2.lineCap = "round";
      ctx2.strokeStyle = C.shadow;
      ctx2.lineWidth = 7;
      ctx2.beginPath();
      ctx2.moveTo(p.x + 9 + Math.cos(aim) * 8, y + 9 + Math.sin(aim) * 8);
      ctx2.lineTo(p.x + 9 + Math.cos(aim) * JIB, y + 9 + Math.sin(aim) * JIB);
      ctx2.stroke();
    }
    if (scale > 0) {
      stamp(ctx2, scale, `top|${key2}`, p.x, y, aim, TOP_BOX[key2], (c) => machineTop(c, key2));
      return;
    }
    ctx2.save();
    ctx2.translate(p.x, y);
    ctx2.rotate(aim);
    machineTop(ctx2, key2);
    ctx2.restore();
  }
  function drawMachine(ctx2, key2, at, level, aim) {
    drawMachineBase(ctx2, key2, at, level);
    drawMachineTop(ctx2, key2, at, aim);
  }
  function drawChock(ctx2, s, t) {
    ctx2.save();
    ctx2.translate(s.x, s.y);
    ctx2.rotate(t * 12);
    ctx2.fillStyle = "#F2B632";
    ctx2.beginPath();
    ctx2.moveTo(-5, 3.5);
    ctx2.lineTo(5, 3.5);
    ctx2.lineTo(2.5, -3.5);
    ctx2.lineTo(-2.5, -3.5);
    ctx2.closePath();
    ctx2.fill();
    ctx2.restore();
  }
  function drawBeam(ctx2, from, to) {
    ctx2.lineCap = "round";
    ctx2.beginPath();
    ctx2.moveTo(from.x, from.y);
    ctx2.lineTo(to.x, to.y);
    ctx2.strokeStyle = "rgba(76,143,201,0.5)";
    ctx2.lineWidth = 7;
    ctx2.stroke();
    ctx2.strokeStyle = "#CFE6F7";
    ctx2.lineWidth = 3;
    ctx2.stroke();
  }
  function drawShot(ctx2, s, t) {
    if (s.kind === "fog") {
      ctx2.fillStyle = "#D2452F";
      ctx2.beginPath();
      ctx2.arc(s.x, s.y, 5, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.strokeStyle = C.cream;
      ctx2.lineWidth = 2;
      ctx2.beginPath();
      ctx2.arc(s.x, s.y, 5, 0, Math.PI * 2);
      ctx2.stroke();
      return;
    }
    drawChock(ctx2, s, t);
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
  var TAU = Math.PI * 2;
  var POOL = 160;
  var SAND_GRAINS = 60;
  var GRAIN_EVERY = 0.08;
  var SPARK_INK = "#F2B632";
  var RING_INK = "#CFE6F7";
  var BURST_EDGE = "#D2452F";
  var PUFF_INK = "#F5E9CF";
  var GOLD_INK = "#F6C445";
  var SAND_INK = "#F1D9A0";
  var KICK_LIFE = 0.14;
  var HURT_LIFE = 0.12;
  var GROW_LIFE = 0.18;
  var SPARK_LIFE = 0.18;
  var RING_LIFE = 0.16;
  var BURST_GROW = 0.16;
  var BURST_FADE = 0.26;
  var WRECK_LIFE = 0.42;
  var PUFF_LIFE = 0.38;
  var DUST_LIFE = 0.3;
  var GRAIN_LIFE = 0.5;
  var SHAKE_LIFE = 0.22;
  var FLASH_LIFE = 0.12;
  var TINT_LIFE = 0.4;
  var SHAKE_PX = 4;
  var pool = Array.from({ length: POOL }, () => ({
    live: false,
    kind: "spark",
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    spin: 0,
    size: 2,
    grow: 2,
    life: 0,
    max: 1,
    ink: SPARK_INK
  }));
  var flares = Array.from({ length: 24 }, () => ({ live: false, kind: "ring", x: 0, y: 0, r: 4, life: 0, max: 1 }));
  var cursor = 0;
  var flareCursor = 0;
  var roll = 2463534242;
  var rnd = () => (roll = roll * 1664525 + 1013904223 >>> 0) / 4294967296;
  var run = -1;
  var reduced = false;
  var lastShots = [];
  var shake = 0;
  var flash = 0;
  var tint = 0;
  var linger = 0;
  var kicks = /* @__PURE__ */ new Map();
  var hurts = /* @__PURE__ */ new Map();
  var grows = /* @__PURE__ */ new Map();
  var levels = /* @__PURE__ */ new Map();
  var tracks = /* @__PURE__ */ new Map();
  var timers = /* @__PURE__ */ new Map();
  var sand = /* @__PURE__ */ new Map();
  function take() {
    const p = pool[cursor];
    cursor = (cursor + 1) % POOL;
    p.live = true;
    return p;
  }
  function flare(kind, x, y, r, life) {
    const f = flares[flareCursor];
    flareCursor = (flareCursor + 1) % flares.length;
    f.live = true;
    f.kind = kind;
    f.x = x;
    f.y = y;
    f.r = r;
    f.life = life;
    f.max = life;
  }
  function machineAt2(state2, x, y) {
    return state2.machines.find((m) => {
      const p = cellCentre(m.cell.col, m.cell.row);
      return Math.hypot(p.x - x, p.y - y) < 1.5;
    });
  }
  function fired(state2, s) {
    const m = machineAt2(state2, s.x, s.y);
    if (m) kicks.set(m.id, 1);
  }
  function landed(s) {
    if (s.kind === "chock") hit(s.tx, s.ty);
    else if (s.kind === "magnet") flare("ring", s.tx, s.ty, 18, RING_LIFE);
    else if (s.kind === "fog") flare("burst", s.tx, s.ty, s.splash > 0 ? s.splash : 84, BURST_GROW + BURST_FADE);
  }
  function hit(x, y) {
    for (let i = 0; i < 4; i += 1) {
      const p = take();
      const a = rnd() * TAU;
      const v = 90 + rnd() * 70;
      p.kind = "spark";
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * v;
      p.vy = Math.sin(a) * v;
      p.size = 2;
      p.grow = 2;
      p.angle = 0;
      p.spin = 0;
      p.life = SPARK_LIFE;
      p.max = SPARK_LIFE;
      p.ink = SPARK_INK;
    }
  }
  function wreck(t) {
    const q = pointAt(t.dist);
    const { a, b } = wagonInk(t.key, t.golden);
    const pieces = t.golden ? 14 : 7;
    for (let i = 0; i < pieces; i += 1) {
      const p = take();
      const ang = rnd() * TAU;
      const v = 60 + rnd() * 80;
      p.kind = "piece";
      p.x = q.x;
      p.y = q.y;
      p.vx = Math.cos(ang) * v;
      p.vy = Math.sin(ang) * v;
      p.size = 4 + rnd() * 5;
      p.grow = p.size;
      p.angle = rnd() * TAU;
      p.spin = (rnd() - 0.5) * 14;
      p.life = WRECK_LIFE;
      p.max = WRECK_LIFE;
      p.ink = t.golden ? GOLD_INK : i % 2 ? b : a;
    }
    for (let i = 0; i < 3; i += 1) {
      const p = take();
      p.kind = "puff";
      p.x = q.x + (rnd() - 0.5) * 12;
      p.y = q.y + (rnd() - 0.5) * 12;
      p.vx = (rnd() - 0.5) * 14;
      p.vy = (rnd() - 0.5) * 14;
      p.size = 4;
      p.grow = 14;
      p.angle = 0;
      p.spin = 0;
      p.life = PUFF_LIFE;
      p.max = PUFF_LIFE;
      p.ink = PUFF_INK;
    }
  }
  function dust(p) {
    for (let i = 0; i < 12; i += 1) {
      const g = take();
      const a = i / 12 * TAU + rnd() * 0.3;
      const v = 26 + rnd() * 16;
      g.kind = "dust";
      g.x = p.x;
      g.y = p.y;
      g.vx = Math.cos(a) * v;
      g.vy = Math.sin(a) * v;
      g.size = 2;
      g.grow = 2;
      g.angle = 0;
      g.spin = 0;
      g.life = DUST_LIFE;
      g.max = DUST_LIFE;
      g.ink = SAND_INK;
    }
  }
  function grit(x, y) {
    for (let i = 0; i < 2; i += 1) {
      const p = take();
      p.kind = "grain";
      p.x = x + (rnd() - 0.5) * 8;
      p.y = y + (rnd() - 0.5) * 8;
      p.vx = 0;
      p.vy = 0;
      p.size = 1.5;
      p.grow = 1.5;
      p.angle = 0;
      p.spin = 0;
      p.life = GRAIN_LIFE;
      p.max = GRAIN_LIFE;
      p.ink = SAND_INK;
    }
  }
  function leak() {
    flash = 1;
    tint = 1;
    if (!reduced) shake = 1;
  }
  var reachOf = (m) => MACHINES[m.key].range * (1 + 0.12 * (m.level - 1)) * 60;
  function underSand(state2, w) {
    const q = pointAt(w.dist);
    return state2.machines.some((m) => m.key === "sander" && Math.hypot(cellCentre(m.cell.col, m.cell.row).x - q.x, cellCentre(m.cell.col, m.cell.row).y - q.y) <= reachOf(m));
  }
  function watchShots(state2) {
    for (const s of state2.shots) if (!lastShots.includes(s)) fired(state2, s);
    for (const s of lastShots) if (!state2.shots.includes(s)) landed(s);
    lastShots = state2.shots;
  }
  function watchWagons(state2, dt) {
    for (const w of state2.wagons) {
      const held2 = tracks.get(w.id) ?? { hp: w.hp, dist: w.dist, key: w.key, golden: w.golden };
      if (w.hp < held2.hp && !reduced) hurts.set(w.id, 1);
      held2.hp = w.hp;
      held2.dist = w.dist;
      held2.key = w.key;
      held2.golden = w.golden;
      tracks.set(w.id, held2);
      if (reduced || !underSand(state2, w)) continue;
      const waited = (timers.get(w.id) ?? 0) + dt;
      if (waited >= GRAIN_EVERY) {
        const q = pointAt(w.dist);
        grit(q.x, q.y);
      }
      timers.set(w.id, waited >= GRAIN_EVERY ? waited - GRAIN_EVERY : waited);
    }
    for (const [id, held2] of tracks) {
      if (state2.wagons.some((w) => w.id === id)) continue;
      tracks.delete(id);
      timers.delete(id);
      hurts.delete(id);
      if (held2.hp <= 0) {
        if (!reduced) wreck(held2);
      } else leak();
    }
  }
  function watchMachines(state2, dt) {
    void dt;
    for (const m of state2.machines) {
      const level = levels.get(m.id);
      if (level === void 0 || m.level > level) {
        if (!reduced) {
          grows.set(m.id, 1);
          dust(cellCentre(m.cell.col, m.cell.row));
        }
      }
      levels.set(m.id, m.level);
    }
    for (const id of [...levels.keys()]) {
      if (state2.machines.some((m) => m.id === id)) continue;
      levels.delete(id);
      kicks.delete(id);
      grows.delete(id);
    }
  }
  function fall(map, by) {
    for (const [id, v] of map) {
      const next = v - by;
      if (next <= 0) map.delete(id);
      else map.set(id, next);
    }
  }
  function age(dt) {
    const drag = Math.exp(-3.2 * dt);
    for (const p of pool) {
      if (!p.live) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.live = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === "piece") {
        p.vx *= drag;
        p.vy *= drag;
      }
      p.angle += p.spin * dt;
    }
    for (const f of flares) {
      if (!f.live) continue;
      f.life -= dt;
      if (f.life <= 0) f.live = false;
    }
    shake = Math.max(0, shake - dt / SHAKE_LIFE);
    flash = Math.max(0, flash - dt / FLASH_LIFE);
    tint = Math.max(0, tint - dt / TINT_LIFE);
    fall(kicks, dt / KICK_LIFE);
    fall(hurts, dt / HURT_LIFE);
    fall(grows, dt / GROW_LIFE);
  }
  function live() {
    if (shake > 0 || flash > 0) return true;
    if (kicks.size || hurts.size || grows.size) return true;
    for (const p of pool) if (p.live) return true;
    for (const f of flares) if (f.live) return true;
    return false;
  }
  function update(state2, dt, soft) {
    reduced = soft;
    if (state2.run !== run) {
      run = state2.run;
      for (const p of pool) p.live = false;
      for (const f of flares) f.live = false;
      kicks.clear();
      hurts.clear();
      grows.clear();
      levels.clear();
      tracks.clear();
      timers.clear();
      sand.clear();
      lastShots = [];
      shake = 0;
      flash = 0;
      tint = 0;
    }
    age(dt);
    watchShots(state2);
    watchWagons(state2, dt);
    watchMachines(state2, dt);
    linger = live() ? 2 : Math.max(0, linger - 1);
  }
  var idle = () => linger === 0;
  var quake = () => reduced ? 0 : shake * SHAKE_PX;
  var stain = () => tint;
  var kick = (id) => kicks.get(id) ?? 0;
  var hurt = (id) => hurts.get(id) ?? 0;
  var grow = (id) => grows.get(id) ?? 0;
  function sandPoints(m) {
    const held2 = sand.get(m.id);
    if (held2 && held2.level === m.level) return held2.pts;
    const centre = cellCentre(m.cell.col, m.cell.row);
    const r = reachOf(m);
    const on = [];
    for (let d = 0; d <= PATH_TILES; d += 0.05) {
      const q = pointAt(d);
      if (Math.hypot(q.x - centre.x, q.y - centre.y) <= r) on.push(q);
    }
    const pts = [];
    const n = Math.max(1, on.length);
    for (let i = 0; i < SAND_GRAINS; i += 1) {
      const q = on[Math.min(on.length - 1, Math.floor(i * n / SAND_GRAINS))] ?? centre;
      pts.push({ x: q.x + (hash(m.id, i) - 0.5) * 22, y: q.y + (hash(m.id + 7, i) - 0.5) * 4 });
    }
    sand.set(m.id, { level: m.level, pts });
    return pts;
  }
  function dot(ctx2, pen, p, q) {
    const r = p.kind === "puff" ? p.size + (p.grow - p.size) * (1 - p.life / p.max) : p.size;
    pen.mark(q, r + 3);
    if (p.kind === "piece") {
      const w = p.size;
      const h = p.size * 0.62;
      ctx2.save();
      ctx2.translate(q.x, q.y);
      ctx2.rotate(p.angle);
      ctx2.fillStyle = C.shadow;
      ctx2.fillRect(-w / 2 + 2, -h / 2 + 2, w, h);
      ctx2.fillStyle = p.ink;
      ctx2.fillRect(-w / 2, -h / 2, w, h);
      ctx2.restore();
      return;
    }
    if (p.kind === "puff") {
      ctx2.globalAlpha = 0.5 * (p.life / p.max);
      ctx2.fillStyle = p.ink;
      ctx2.beginPath();
      ctx2.arc(q.x, q.y, r, 0, TAU);
      ctx2.fill();
      ctx2.globalAlpha = 1;
      return;
    }
    ctx2.globalAlpha = Math.min(1, p.life / (p.kind === "spark" ? p.max : 0.18));
    ctx2.fillStyle = p.ink;
    ctx2.fillRect(q.x - p.size / 2, q.y - p.size / 2, p.size, p.size);
    ctx2.globalAlpha = 1;
  }
  function shape(ctx2, pen, f) {
    const q = pen.place({ x: f.x, y: f.y });
    const age2 = f.max - f.life;
    if (f.kind === "ring") {
      const r2 = 4 + (f.r - 4) * (1 - f.life / f.max);
      pen.mark(q, r2 + 5);
      ctx2.globalAlpha = 1 - f.life / f.max;
      ctx2.strokeStyle = RING_INK;
      ctx2.lineWidth = 3 / pen.scale;
      ctx2.beginPath();
      ctx2.arc(q.x, q.y, r2, 0, TAU);
      ctx2.stroke();
      ctx2.globalAlpha = 1;
      return;
    }
    const r = f.r * Math.min(1, age2 / BURST_GROW);
    const fade = age2 <= BURST_GROW ? 1 : Math.max(0, 1 - (age2 - BURST_GROW) / BURST_FADE);
    pen.mark(q, r + 6);
    ctx2.beginPath();
    ctx2.arc(q.x, q.y, r, 0, TAU);
    ctx2.globalAlpha = 0.55 * fade;
    ctx2.fillStyle = "#F5E9CF";
    ctx2.fill();
    ctx2.globalAlpha = fade;
    ctx2.strokeStyle = BURST_EDGE;
    ctx2.lineWidth = 3 / pen.scale;
    ctx2.stroke();
    ctx2.globalAlpha = 1;
  }
  function draw(ctx2, pen, state2) {
    if (!reduced) {
      ctx2.fillStyle = SAND_INK;
      ctx2.globalAlpha = 0.8;
      for (const m of state2.machines) {
        if (m.key !== "sander") continue;
        for (const v of sandPoints(m)) {
          const q = pen.place(v);
          pen.mark(q, 3);
          ctx2.fillRect(q.x - 0.75, q.y - 0.75, 1.5, 1.5);
        }
      }
      ctx2.globalAlpha = 1;
      for (const p of pool) if (p.live) dot(ctx2, pen, p, pen.place({ x: p.x, y: p.y }));
      for (const f of flares) if (f.live) shape(ctx2, pen, f);
    }
    if (flash > 0) {
      const p = pen.place(shedsCentre);
      pen.mark(p, 40);
      paintShedFlash(ctx2, p, pen.wide, flash);
    }
  }

  // src/render.ts
  var TURN_RATE = 8;
  var KICK = 4;
  var BUILD = 0.25;
  var aims = /* @__PURE__ */ new Map();
  var clock = 0;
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
  function readyStill(state2, frame2, w, h) {
    const { wide } = frame2;
    const size = `${wide}|${w}|${h}`;
    const built = `${size}|${state2.machines.map((m) => `${m.key}${m.cell.col},${m.cell.row}:${m.level}`).join(" ")}`;
    if (built === stillKey) return false;
    if (size !== groundKey) {
      const [canvas3, c2] = sheet(ground, w, h, frame2);
      ground = canvas3;
      paintGround(c2, frame2.lw, frame2.lh);
      c2.translate(BLEED, BLEED);
      for (const cell of plots()) paintPlot(c2, place(cellCentre(cell.col, cell.row), wide), false);
      paintTrack(c2, routePoints(), PATH_TILES, wide);
      paintSheds(c2, place(shedsCentre, wide), wide);
      groundKey = size;
    }
    const [canvas2, c] = sheet(still, w, h, frame2);
    still = canvas2;
    c.drawImage(ground, 0, 0, frame2.lw, frame2.lh);
    c.translate(BLEED, BLEED);
    for (const m of state2.machines) drawMachineBase(c, m.key, place(cellCentre(m.cell.col, m.cell.row), wide), m.level);
    patches = new Patches(w, h);
    stillKey = built;
    return true;
  }
  var reachOf2 = (m) => MACHINES[m.key].range * (1 + 0.12 * (m.level - 1)) * 60;
  function aimTarget(state2, m) {
    const p = cellCentre(m.cell.col, m.cell.row);
    const r = reachOf2(m);
    let best2 = null;
    for (const w of state2.wagons) {
      if (w.hp <= 0) continue;
      const q = pointAt(w.dist);
      if (Math.hypot(q.x - p.x, q.y - p.y) > r) continue;
      if (!best2 || w.dist > best2.dist) best2 = w;
    }
    return best2;
  }
  function placedAim(state2, m, wide) {
    const target = aimTarget(state2, m);
    if (!target) return null;
    const p = place(cellCentre(m.cell.col, m.cell.row), wide);
    const q = place(railPoint(routePoints(), target.dist), wide);
    return Math.atan2(q.y - p.y, q.x - p.x);
  }
  function turnTowards(from, to, max) {
    let step2 = (to - from) % (Math.PI * 2);
    if (step2 > Math.PI) step2 -= Math.PI * 2;
    if (step2 < -Math.PI) step2 += Math.PI * 2;
    return from + Math.max(-max, Math.min(max, step2));
  }
  function aimFor(state2, m, wide, dt, beam) {
    const held2 = aims.get(m.id);
    const p = place(cellCentre(m.cell.col, m.cell.row), wide);
    const want = beam ? Math.atan2(beam.y - p.y - PIVOT, beam.x - p.x) : placedAim(state2, m, wide);
    if (want === null) return held2 ?? 0;
    const turn = held2 === void 0 || beam ? want : turnTowards(held2, want, TURN_RATE * dt);
    aims.set(m.id, turn);
    return turn;
  }
  var senders = /* @__PURE__ */ new WeakMap();
  function craneOf(state2, s) {
    const known = senders.get(s);
    if (known !== void 0) return state2.machines.find((m) => m.id === known);
    let best2;
    let near = Infinity;
    for (const m of state2.machines) {
      if (m.key !== "magnet") continue;
      const p = cellCentre(m.cell.col, m.cell.row);
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d < near) {
        near = d;
        best2 = m;
      }
    }
    senders.set(s, best2 ? best2.id : -1);
    return best2;
  }
  var jibTip = (at, aim) => ({ x: at.x + Math.cos(aim) * JIB, y: at.y + PIVOT + Math.sin(aim) * JIB });
  var MAX_LIFT = 5;
  function stackBars(at) {
    const set = [];
    return at.map((p) => {
      let lift = 0;
      const hits = (y) => set.some((q) => Math.abs(q.x - p.x) < 33 && Math.abs(q.y - y) < 7);
      while (lift < MAX_LIFT && hits(p.y - lift * 7)) lift += 1;
      set.push({ x: p.x, y: p.y - lift * 7 });
      return lift * 7;
    });
  }
  function paintMoving(ctx2, state2, t, wide, dt, scale) {
    const at = (p, rx, ry = rx) => {
      const x = (p.x + BLEED) * scale;
      const y = (p.y + BLEED) * scale;
      patches.mark(x - rx * scale - 1, y - ry * scale - 1, x + rx * scale + 1, y + ry * scale + 1);
      return p;
    };
    const along = (a, b, r) => {
      at({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, Math.abs(a.x - b.x) / 2 + r, Math.abs(a.y - b.y) / 2 + r);
    };
    const middle = (m) => place(cellCentre(m.cell.col, m.cell.row), wide);
    const route2 = routePoints();
    if (state2.selected) {
      const p = at(place(cellCentre(state2.selected.col, state2.selected.row), wide), 31);
      ctx2.strokeStyle = C.brass;
      ctx2.lineWidth = 3;
      rr(ctx2, p.x - 28, p.y - 28, 56, 56, 8);
      ctx2.stroke();
    }
    if (state2.showRanges) {
      ctx2.fillStyle = "rgba(95, 143, 190, 0.16)";
      ctx2.strokeStyle = "rgba(245, 233, 207, 0.65)";
      ctx2.lineWidth = 2;
      ctx2.setLineDash([7, 5]);
      for (const m of state2.machines) {
        const r = reachOf2(m);
        const p = at(middle(m), r + 2);
        ctx2.beginPath();
        ctx2.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx2.fill();
        ctx2.stroke();
      }
      ctx2.setLineDash([]);
    }
    const spot = /* @__PURE__ */ new Map();
    for (const w of state2.wagons) spot.set(w.id, place(railPoint(route2, w.dist), wide));
    const rolling = [...state2.wagons].sort((a, b) => halfLength(b.key) - halfLength(a.key) || a.dist - b.dist);
    for (const w of rolling) {
      const p = spot.get(w.id);
      const next = place(railPoint(route2, w.dist + 0.1), wide);
      const ang = Math.atan2(next.y - p.y, next.x - p.x);
      const nose = { x: Math.cos(ang) * halfLength(w.key), y: Math.sin(ang) * halfLength(w.key) };
      along({ x: p.x - nose.x, y: p.y - nose.y }, { x: p.x + nose.x, y: p.y + nose.y }, 21);
      drawWagon(ctx2, w.key, p, ang, w.golden, scale);
      const struck = hurt(w.id);
      if (struck > 0) drawWagonFlash(ctx2, w.key, p, ang, 0.6 * struck);
    }
    const shots = state2.phase === "wave" ? state2.shots : [];
    const beams = shots.filter((s) => s.kind === "magnet").map((s) => ({
      crane: craneOf(state2, s),
      from: place(s, wide),
      to: spot.get(s.targetId) ?? place({ x: s.tx, y: s.ty }, wide)
    }));
    for (const m of state2.machines) {
      const aim = aimFor(state2, m, wide, dt, beams.find((b) => b.crane === m)?.to);
      const p = middle(m);
      const built = grow(m.id);
      if (built > 0) {
        const k = 1 + BUILD * built;
        at(p, 32);
        ctx2.save();
        ctx2.translate(p.x, p.y);
        ctx2.scale(k, k);
        ctx2.translate(-p.x, -p.y);
        drawMachineBase(ctx2, m.key, p, m.level);
        drawMachineTop(ctx2, m.key, p, aim);
        ctx2.restore();
        continue;
      }
      const back = kick(m.id) * KICK;
      const q = back > 0 ? { x: p.x - Math.cos(aim) * back, y: p.y - Math.sin(aim) * back } : p;
      if (m.key === "magnet") along(q, jibTip(q, aim), 20);
      else at(q, 22);
      drawMachineTop(ctx2, m.key, q, aim, scale);
    }
    const hurt2 = rolling.filter((w) => w.hp > 0 && w.hp < w.maxHp).sort((a, b) => b.dist - a.dist);
    const lifts = stackBars(hurt2.map((w) => spot.get(w.id)));
    hurt2.forEach((w, i) => {
      const p = spot.get(w.id);
      const y = p.y - lifts[i];
      at({ x: p.x, y: y - 20 }, 18, 5);
      drawHealth(ctx2, { x: p.x, y }, w.hp / w.maxHp);
    });
    for (const b of beams) {
      const from = b.crane ? jibTip(middle(b.crane), aims.get(b.crane.id) ?? 0) : b.from;
      along(from, b.to, 5);
      drawBeam(ctx2, from, b.to);
    }
    for (const s of shots) {
      if (s.kind !== "magnet") drawShot(ctx2, { ...s, ...at(place(s, wide), 8) }, t);
    }
    paintShedLamp(ctx2, at(place(shedsCentre, wide), 36), wide, state2.condition / SHED_CONDITION);
    for (const p of state2.pops) {
      const risen = 22 * (1.1 - p.life);
      const from = place({ x: p.x, y: p.y + risen }, wide);
      const long = p.text.length > 6;
      drawPop(ctx2, { ...p, ...at({ x: from.x, y: from.y - risen - (long ? 20 : 0) }, long ? 60 : 26, 18) });
    }
    draw(ctx2, { place: (v) => place(v, wide), mark: (p, r) => void at(p, r), scale, wide }, state2);
  }
  var restKey = (state2) => `${state2.selected?.col},${state2.selected?.row}|${state2.showRanges}|${state2.condition}`;
  var lastRest = "";
  function render(ctx2, state2, reduced3, frame2) {
    const t = reduced3 ? 0 : state2.elapsed;
    const dt = reduced3 ? Infinity : Math.max(0, Math.min(0.1, state2.elapsed - clock));
    clock = state2.elapsed;
    const { width: w, height: h } = ctx2.canvas;
    const fresh = readyStill(state2, frame2, w, h);
    const quiet = state2.phase === "rest" && state2.pops.length === 0 && idle();
    const rest = quiet ? restKey(state2) : "";
    if (!fresh && quiet && rest === lastRest) return;
    lastRest = rest;
    const picture2 = still;
    ctx2.setTransform(1, 0, 0, 1, 0, 0);
    if (fresh) ctx2.drawImage(picture2, 0, 0);
    else patches.drain((x, y, pw, ph) => ctx2.drawImage(picture2, x, y, pw, ph, x, y, pw, ph));
    const scale = w / frame2.lw;
    ctx2.setTransform(scale, 0, 0, h / frame2.lh, BLEED * scale, BLEED * scale);
    paintMoving(ctx2, state2, t, frame2.wide, dt, scale);
  }

  // src/page.ts
  var waveLeft = (state2) => state2.spawns.length - state2.spawnIndex + state2.wagons.length;
  var sentences = (text) => text.replace(/ \u2014 (.)/g, (_, c) => `. ${c.toUpperCase()}`);
  function dueWagons(wave) {
    const out = waveCounts(wave).map(({ key: key2, count }) => ({ key: key2, count, golden: false }));
    if (wave % GOLDEN_EVERY === 0) out.push({ key: "skate", count: 1, golden: true });
    return out;
  }

  // src/update.ts
  var SHOT_SPEED = 380;
  var SLOW_TAIL = 0.3;
  var SHOT_COLOUR = {
    chock: "#f0c05a",
    magnet: "#8fc4ee",
    sander: "#c9a978",
    fog: "#f0a08e"
  };
  var levelMul = (level) => 1 + 0.5 * (level - 1);
  var rangeMul = (level) => 1 + 0.12 * (level - 1);
  var machinePoint = (m) => cellCentre(m.cell.col, m.cell.row);
  var inRange = (p, q, r) => Math.hypot(p.x - q.x, p.y - q.y) <= r;
  var reach = (m) => MACHINES[m.key].range * rangeMul(m.level) * 60;
  var wagonById = (state2, id) => state2.wagons.find((w) => w.id === id);
  var pop = (state2, at, text, colour) => {
    state2.pops.push({ x: at.x, y: at.y, text, colour, life: 1.1 });
  };
  function spawnWagon(state2, spawn) {
    const spec = WAGONS[spawn.key];
    const scale = hpMulForWave(state2.wave) * (spawn.golden ? 3 : 1);
    const hp = Math.round(spec.hp * scale);
    state2.wagons.push({ id: state2.nextId, key: spawn.key, dist: 0, hp, maxHp: hp, slowUntil: 0, slowMul: 1, golden: spawn.golden });
    state2.nextId += 1;
    introduce(state2, spawn.key);
  }
  function introduce(state2, key2) {
    if (state2.seen.includes(key2)) return;
    state2.seen.push(key2);
    const spec = WAGONS[key2];
    state2.hint = `New on the rails: ${spec.name}. ${spec.brief}`;
  }
  function releaseSpawns(state2) {
    while (state2.spawnIndex < state2.spawns.length && state2.spawns[state2.spawnIndex].at <= state2.waveTime) {
      spawnWagon(state2, state2.spawns[state2.spawnIndex]);
      state2.spawnIndex += 1;
    }
  }
  function pickTarget(state2, m) {
    const p = machinePoint(m);
    const r = reach(m);
    let best2;
    for (const w of state2.wagons) {
      if (w.hp <= 0 || !inRange(p, pointAt(w.dist), r)) continue;
      if (!best2 || w.dist > best2.dist) best2 = w;
    }
    return best2;
  }
  function fire(state2, m, target) {
    const spec = MACHINES[m.key];
    const p = machinePoint(m);
    const q = pointAt(target.dist);
    state2.shots.push({
      x: p.x,
      y: p.y,
      tx: q.x,
      ty: q.y,
      targetId: target.id,
      dmg: spec.dmg * levelMul(m.level),
      splash: spec.splash * 60,
      colour: SHOT_COLOUR[m.key],
      kind: m.key
    });
  }
  function readyFire(state2, m, dt) {
    const spec = MACHINES[m.key];
    if (spec.rate <= 0) return;
    m.cooldown -= dt;
    if (m.cooldown > 0) return;
    const target = pickTarget(state2, m);
    if (!target) return;
    fire(state2, m, target);
    m.cooldown = 1 / spec.rate;
  }
  function applySlow(state2, w, p, r, factor) {
    if (!inRange(p, pointAt(w.dist), r)) return;
    w.slowUntil = state2.elapsed + SLOW_TAIL;
    w.slowMul = Math.min(w.slowMul, factor);
  }
  function sandDragTick(state2, m) {
    const factor = Math.max(0.3, 1 - MACHINES[m.key].slow - 0.1 * (m.level - 1));
    const p = machinePoint(m);
    const r = reach(m);
    for (const w of state2.wagons) applySlow(state2, w, p, r, factor);
  }
  function tickMachines(state2, dt) {
    for (const m of state2.machines) {
      if (MACHINES[m.key].slow > 0) sandDragTick(state2, m);
      else readyFire(state2, m, dt);
    }
  }
  function applyDamage(w, amount) {
    if (w.hp <= 0) return;
    w.hp -= Math.max(1, amount - WAGONS[w.key].armor);
  }
  function hit2(state2, s) {
    for (const w of state2.wagons) {
      const q = pointAt(w.dist);
      if (w.id === s.targetId) applyDamage(w, s.dmg);
      else if (s.splash > 0 && inRange({ x: s.tx, y: s.ty }, q, s.splash)) applyDamage(w, s.dmg * 0.5);
    }
  }
  function advanceShot(state2, s, dt) {
    const target = wagonById(state2, s.targetId);
    if (target && target.hp > 0) {
      const q = pointAt(target.dist);
      s.tx = q.x;
      s.ty = q.y;
    }
    const d = Math.hypot(s.tx - s.x, s.ty - s.y);
    const step2 = SHOT_SPEED * dt;
    if (d <= step2 || d < 1) {
      hit2(state2, s);
      return false;
    }
    s.x += (s.tx - s.x) / d * step2;
    s.y += (s.ty - s.y) / d * step2;
    return true;
  }
  function tickShots(state2, dt) {
    const live2 = [];
    for (const s of state2.shots) if (advanceShot(state2, s, dt)) live2.push(s);
    state2.shots = live2;
  }
  function rewardKill(state2, w) {
    const spec = WAGONS[w.key];
    const bonus = w.golden ? 6 : 1;
    const at = pointAt(w.dist);
    state2.brass += Math.round(spec.reward * rewardMulForWave(state2.wave) * bonus);
    pop(state2, at, `+${Math.round(spec.reward * rewardMulForWave(state2.wave) * bonus)}`, w.golden ? "#f2c14e" : "#f0e3a8");
    if (!w.golden) return;
    state2.goldens += 1;
    pop(state2, at, "brass special!", "#f2c14e");
    state2.hint = "A brass special \u2014 six times the brass of anything else.";
  }
  function leak2(state2, w) {
    const spec = WAGONS[w.key];
    state2.condition = Math.max(0, state2.condition - spec.leak);
    pop(state2, pointAt(w.dist), `\u2212${spec.leak}`, "#d96a5a");
  }
  function tickWagons(state2, dt) {
    const survivors = [];
    for (const w of state2.wagons) {
      if (w.hp <= 0) {
        rewardKill(state2, w);
        continue;
      }
      const slow = state2.elapsed < w.slowUntil ? w.slowMul : 1;
      w.dist += WAGONS[w.key].speed * slow * dt;
      if (w.dist >= PATH_TILES) leak2(state2, w);
      else survivors.push(w);
    }
    state2.wagons = survivors;
  }
  function tickPops(state2, dt) {
    for (const p of state2.pops) {
      p.life -= dt;
      p.y -= 22 * dt;
    }
    state2.pops = state2.pops.filter((p) => p.life > 0);
  }
  function finishWave(state2) {
    const bonus = WAVE_BONUS_BASE + WAVE_BONUS_PER * state2.wave;
    state2.brass += bonus;
    state2.best = Math.max(state2.best, state2.wave);
    const cleared = state2.wave;
    state2.wave += 1;
    state2.phase = "rest";
    state2.hint = `Wave ${cleared} cleared (+${bonus} brass). Send when you are ready.`;
  }
  var waveCleared = (state2) => state2.spawnIndex >= state2.spawns.length && state2.wagons.length === 0;
  function checkSheds(state2) {
    if (state2.condition > 0) return;
    state2.best = Math.max(state2.best, state2.wave - 1);
    resetRun(state2, `The sheds are full. New run \u2014 best so far: ${state2.best} waves.`);
  }
  function step(state2, dt) {
    state2.elapsed += dt;
    if (state2.phase === "wave") {
      state2.waveTime += dt;
      releaseSpawns(state2);
      tickMachines(state2, dt);
      tickShots(state2, dt);
      tickWagons(state2, dt);
      if (waveCleared(state2)) finishWave(state2);
    }
    tickPops(state2, dt);
    checkSheds(state2);
  }

  // src/main.ts
  var el = (sel) => document.querySelector(sel);
  var canvas = el("#stage");
  var yard = el(".yard");
  var ctx = canvas.getContext("2d", { alpha: false });
  var hud = { best: el("#hud-best"), wave: el("#hud-wave"), brass: el("#hud-brass"), sheds: el("#hud-sheds") };
  var hintText = el("#hint-text");
  var preview = el("#hint-preview");
  var fastBtn = el("#fast");
  var palette = el("#palette");
  var actions = el("#inspect");
  var inspectName = el("#inspect-name");
  var inspectMark = el("#inspect-mark");
  var upgradeBtn = el("#upgrade");
  var scrapBtn = el("#scrap");
  var sendBtn = el("#send");
  var sendText = el("#send-text");
  var sendFill = el("#send-fill");
  var ledger = el("#ledger");
  var tour = el("#tour");
  var tourText = el("#tour-text");
  var tourNext = el("#tour-next");
  var reduced2 = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function readStore(key2, fallback) {
    try {
      return localStorage.getItem(key2) ?? fallback;
    } catch {
      return fallback;
    }
  }
  function writeStore(key2, value) {
    try {
      localStorage.setItem(key2, value);
    } catch {
    }
  }
  var seed = new URLSearchParams(location.search).get("seed") ?? "switchyard";
  var best = Number(readStore("switchyard.best", "0")) || 0;
  var fast = readStore("switchyard.fast", "0") === "1";
  var state = newGame(seed, 0, best);
  var held = false;
  var holdTimer = 0;
  var previewed = -1;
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
  function flag(node, name, on) {
    if (node.classList.contains(name) !== on) node.classList.toggle(name, on);
  }
  function paintHud() {
    say(hud.best, String(state.best));
    say(hud.wave, String(state.wave));
    say(hud.brass, String(state.brass));
    say(hud.sheds, String(state.condition));
    flag(hud.sheds, "is-low", state.condition <= 35);
    flag(hud.sheds, "is-hit", stain() > 0);
    say(hintText, state.hint);
  }
  function paintPreview() {
    const rest = state.phase === "rest";
    if (preview.hidden !== !rest) preview.hidden = !rest;
    if (!rest) return;
    const at = state.run * 1e3 + state.wave;
    if (previewed === at) return;
    previewed = at;
    preview.replaceChildren(...dueWagons(state.wave).map(dueItem));
  }
  function dueItem(due) {
    const span = document.createElement("span");
    span.className = "due";
    span.setAttribute("role", "img");
    span.setAttribute("aria-label", `${WAGONS[due.key].name}, ${due.count} due`);
    span.append(wagonPicture(due.key, 28, due.golden));
    const n = document.createElement("span");
    n.className = "due__n";
    n.setAttribute("aria-hidden", "true");
    n.textContent = String(due.count);
    span.append(n);
    return span;
  }
  function paintFast() {
    const on = String(fast);
    if (fastBtn.getAttribute("aria-checked") !== on) fastBtn.setAttribute("aria-checked", on);
  }
  function paintPalette() {
    for (const [key2, button] of cards) {
      const short = state.brass < MACHINES[key2].cost;
      flag(button, "card--arms", state.placing === key2);
      flag(button, "card--short", short);
      if (button.getAttribute("aria-disabled") !== String(short)) button.setAttribute("aria-disabled", String(short));
    }
  }
  function paintActions() {
    const machine = state.inspecting === null ? void 0 : machineById(state, state.inspecting);
    if (actions.hidden !== !machine) actions.hidden = !machine;
    if (!machine) return;
    flag(actions, "inspect--high", machine.cell.row >= LOW_ROW);
    const cost = upgradeCostFor(machine);
    const full = machine.level >= MAX_LEVEL;
    say(inspectName, MACHINES[machine.key].name);
    say(inspectMark, `Mark ${machine.level} of ${MAX_LEVEL}`);
    say(upgradeBtn, full ? "Top mark" : `Upgrade \xB7 ${cost}`);
    const off = full || state.brass < cost;
    if (upgradeBtn.disabled !== off) upgradeBtn.disabled = off;
    say(scrapBtn, `Scrap \xB7 +${scrapValue(machine)}`);
  }
  function paintSend() {
    const rest = state.phase === "rest";
    const left = waveLeft(state);
    if (sendBtn.disabled !== !rest) sendBtn.disabled = !rest;
    say(sendText, rest ? `Send wave ${state.wave}` : `Wave ${state.wave}: ${left} left`);
    const share = rest ? 0 : left / Math.max(1, state.spawns.length);
    const fill = `scaleX(${share.toFixed(3)})`;
    if (sendFill.style.transform !== fill) sendFill.style.transform = fill;
  }
  function paint() {
    paintHud();
    paintPreview();
    paintPalette();
    paintActions();
    paintSend();
    if (state.best > best) {
      best = state.best;
      writeStore("switchyard.best", String(best));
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
  var MACHINE_UNITS = 64;
  var machinePicture = (key2, css) => picture(css, MACHINE_UNITS, (c) => drawMachine(c, key2, { x: 24, y: 32 }, 1, -0.6));
  var wagonPicture = (key2, css, golden = false) => picture(css, 60, (c) => drawWagon(c, key2, { x: 28, y: 28 }, 0, golden));
  var EDGE2 = { chock: "#F2B632", magnet: "#4C8FC9", sander: "#DE7A35", fog: "#D2452F" };
  var LOW_ROW = 9;
  var cards = /* @__PURE__ */ new Map();
  function buildPalette() {
    for (const key2 of MACHINE_ORDER) {
      const spec = MACHINES[key2];
      const button = document.createElement("button");
      button.type = "button";
      button.className = "card";
      button.dataset.key = key2;
      button.style.setProperty("--edge", EDGE2[key2]);
      button.innerHTML = `<span class="card__label">${spec.name}</span><span class="card__tag">${spec.cost}</span><span class="card__brief">${sentences(spec.brief)}</span>`;
      button.prepend(machinePicture(key2, 64));
      button.setAttribute("aria-label", `${spec.name}, ${spec.cost} brass. ${spec.role}`);
      button.addEventListener("click", () => {
        choose(state, key2);
        paint();
      });
      cards.set(key2, button);
      palette.append(button);
    }
  }
  function ledgerRows(rows) {
    const list = document.createElement("ul");
    list.className = "rows";
    for (const { pic, name, tag, role } of rows) {
      const row = document.createElement("li");
      row.className = "row";
      row.innerHTML = `<span class="row__name">${name}</span><span class="row__tag">${tag}</span><span class="row__role">${sentences(role)}</span>`;
      row.prepend(pic);
      list.append(row);
    }
    return list;
  }
  function buildLedger() {
    const heading = (text) => {
      const h = document.createElement("h2");
      h.className = "panel__h";
      h.textContent = text;
      return h;
    };
    const machines = MACHINE_ORDER.map((key2) => ({ pic: machinePicture(key2, 56), name: MACHINES[key2].name, tag: `${MACHINES[key2].cost} brass`, role: MACHINES[key2].role }));
    const wagons = Object.keys(WAGONS).map((key2) => {
      const spec = WAGONS[key2];
      const plate = spec.armor > 0 ? ` \xB7 armour ${spec.armor}` : "";
      return { pic: wagonPicture(key2, 56), name: spec.name, tag: `${spec.hp} hp${plate}`, role: spec.role };
    });
    el("#ledger-body").append(heading("Machines you build"), ledgerRows(machines), heading("What rolls down the rails"), ledgerRows(wagons));
  }
  var TOUR = [
    { text: "This is the yard. Anything that gets past your machines takes a bite out of Sheds; when that is empty the sheds refill and the next run waits for you to send a wave, while Best keeps your high-water mark.", target: "#hud-sheds" },
    { text: "Brass is what you build with. It comes from wrecking wagons and from clearing waves \u2014 there is nothing to pick up off the ground.", target: "#hud-brass" },
    { text: "Tap a square of ballast, then a machine \u2014 or pick the machine first and tap squares after. Long press the yard to see every machine\u2019s reach.", target: "#palette" },
    { text: "Every wagon is different: some are armoured, some are fast, some are just heavy. The Ledger lists them, and the game names each one the first time it rolls on.", target: "#ledger-btn" },
    { text: "When you are ready, send the wave. The gap between waves is yours to spend.", target: "#send" }
  ];
  var tourAt = -1;
  function tourStep(at) {
    document.querySelectorAll(".touring").forEach((node) => node.classList.remove("touring"));
    if (at >= TOUR.length) return closeTour();
    tourAt = at;
    tourText.textContent = TOUR[at].text;
    tourNext.textContent = at === TOUR.length - 1 ? "Start" : "Next";
    if (TOUR[at].target) document.querySelector(TOUR[at].target)?.classList.add("touring");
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
    ledger.hidden = false;
    el("#ledger-close").focus();
  }
  function closeLedger() {
    if (ledger.hidden) return;
    ledger.hidden = true;
    el("#ledger-btn").focus();
  }
  function wire() {
    tourNext.addEventListener("click", () => tourStep(tourAt + 1));
    el("#tour-skip").addEventListener("click", closeTour);
    el("#ledger-btn").addEventListener("click", openLedger);
    fastBtn.addEventListener("click", () => {
      fast = !fast;
      writeStore("switchyard.fast", fast ? "1" : "0");
      paintFast();
    });
    el("#ledger-close").addEventListener("click", closeLedger);
    ledger.addEventListener("click", (event) => {
      if (event.target === ledger) closeLedger();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeLedger();
    });
    sendBtn.addEventListener("click", () => {
      sendWave(state);
      paint();
    });
    upgradeBtn.addEventListener("click", () => {
      if (state.inspecting !== null) upgrade(state, state.inspecting);
      paint();
    });
    scrapBtn.addEventListener("click", () => {
      if (state.inspecting !== null) scrap(state, state.inspecting);
      paint();
    });
    canvas.addEventListener("pointerdown", () => {
      held = false;
      holdTimer = window.setTimeout(() => {
        held = true;
        setRanges(state, true);
      }, 420);
    });
    canvas.addEventListener("pointerup", (event) => {
      window.clearTimeout(holdTimer);
      setRanges(state, false);
      if (held) return;
      const box = canvas.getBoundingClientRect();
      tapField(state, view(), event.clientX - box.left, event.clientY - box.top);
      paint();
    });
    canvas.addEventListener("pointerleave", () => {
      window.clearTimeout(holdTimer);
      setRanges(state, false);
    });
    canvas.addEventListener("contextmenu", (event) => event.preventDefault());
    canvas.addEventListener("touchstart", (event) => event.preventDefault(), { passive: false });
  }
  function fit() {
    const wide = isWide();
    const { w, h } = logical(wide);
    const room = yard.getBoundingClientRect();
    const scale = Math.max(0.1, Math.min(room.width / w, room.height / h));
    const cw = Math.round(w * scale);
    const ch = Math.round(h * scale);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.round(cw * dpr);
    const height = Math.round(ch * dpr);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = `${cw}px`;
      canvas.style.height = `${ch}px`;
    }
    return { wide, lw: w, lh: h };
  }
  function sway() {
    const shift = quake();
    const out = shift === 0 ? "" : `translate(${(Math.sin(state.elapsed * 48) * shift).toFixed(2)}px, ${(Math.cos(state.elapsed * 41) * shift).toFixed(2)}px)`;
    if (canvas.style.transform !== out) canvas.style.transform = out;
  }
  function frame(now, last = { t: now }) {
    const dt = Math.min(0.05, (now - last.t) / 1e3);
    last.t = now;
    step(state, dt);
    if (fast) step(state, dt);
    update(state, dt * (fast ? 2 : 1), reduced2);
    render(ctx, state, reduced2, board);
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
  buildPalette();
  buildLedger();
  wire();
  paintFast();
  paint();
  if (readStore("switchyard.toured", "") === "") openTour();
  requestAnimationFrame((t) => frame(t));
})();
