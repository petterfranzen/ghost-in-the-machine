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
  function newGame(seed2, run = 0, best2 = 0, seen = []) {
    return {
      seed: seed2,
      rng: makeRng(`${seed2}|${run}|${best2}`),
      run,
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
  var isWide = () => window.matchMedia("(min-width: 900px)").matches;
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
  function roundRect(ctx2, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx2.beginPath();
    ctx2.moveTo(x + radius, y);
    ctx2.arcTo(x + w, y, x + w, y + h, radius);
    ctx2.arcTo(x + w, y + h, x, y + h, radius);
    ctx2.arcTo(x, y + h, x, y, radius);
    ctx2.arcTo(x, y, x + w, y, radius);
    ctx2.closePath();
  }

  // src/sprites.ts
  var WAGON = {
    skate: { l: 30, w: 16, h: 4, a: "#2E9C95", b: "#1F746F" },
    box: { l: 42, w: 22, h: 8, a: "#C0623A", b: "#94452A" },
    plate: { l: 44, w: 22, h: 9, a: "#C3CED3", b: "#8D9CA4" },
    bogie: { l: 54, w: 24, h: 11, a: "#4F7F55", b: "#355C3C" }
  };
  var GOLD = { a: "#F6C445", b: "#C98A14" };
  function drawWagon(ctx2, key2, at, ang, golden, hurt) {
    const s = WAGON[key2];
    const a = golden ? GOLD.a : s.a;
    const b = golden ? GOLD.b : s.b;
    const L = s.l;
    const W2 = s.w;
    ctx2.save();
    ctx2.translate(at.x + LIGHT.x * s.h, at.y + LIGHT.y * s.h);
    ctx2.rotate(ang);
    ctx2.fillStyle = C.shadow;
    ctx2.beginPath();
    ctx2.roundRect(-L / 2, -W2 / 2, L, W2, 3);
    ctx2.fill();
    ctx2.restore();
    ctx2.save();
    ctx2.translate(at.x, at.y);
    ctx2.rotate(ang);
    ctx2.fillStyle = C.navy;
    ctx2.fillRect(-L / 2 - 3, -W2 / 2 + 4, 3, 3);
    ctx2.fillRect(-L / 2 - 3, W2 / 2 - 7, 3, 3);
    ctx2.fillRect(L / 2, -W2 / 2 + 4, 3, 3);
    ctx2.fillRect(L / 2, W2 / 2 - 7, 3, 3);
    const lit = Math.sin(ang) * LIGHT.x - Math.cos(ang) * LIGHT.y < 0 ? -1 : 1;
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
    if (hurt > 0) {
      ctx2.globalAlpha = 0.75 * hurt;
      ctx2.fillStyle = "#FFF8E4";
      ctx2.beginPath();
      ctx2.roundRect(-L / 2, -W2 / 2, L, W2, 3);
      ctx2.fill();
      ctx2.globalAlpha = 1;
    }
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
  function drawMachine(ctx2, key2, at, level, aim, kick) {
    const p = at;
    cast(ctx2, 4, () => ctx2.roundRect(p.x - 21, p.y - 21, 42, 42, 6));
    ctx2.fillStyle = C.slate;
    ctx2.beginPath();
    ctx2.roundRect(p.x - 21, p.y - 21, 42, 42, 6);
    ctx2.fill();
    ctx2.fillStyle = "rgba(52,88,100,0.56)";
    ctx2.beginPath();
    ctx2.roundRect(p.x - 21, p.y - 21, 42, 3, [6, 6, 0, 0]);
    ctx2.fill();
    ctx2.save();
    ctx2.translate(p.x, p.y - 2);
    if (key2 === "chock") {
      cast(ctx2, 6, () => ctx2.arc(0, 0, 13, 0, Math.PI * 2));
      ctx2.rotate(aim);
      ctx2.fillStyle = C.navy;
      ctx2.beginPath();
      ctx2.arc(0, 0, 13, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.translate(-4 * kick, 0);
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
      const ex = Math.cos(aim) * 30;
      const ey = Math.sin(aim) * 30;
      ctx2.lineCap = "round";
      ctx2.strokeStyle = C.shadow;
      ctx2.lineWidth = 7;
      ctx2.beginPath();
      ctx2.moveTo(9, 9);
      ctx2.lineTo(ex + 9, ey + 9);
      ctx2.stroke();
      ctx2.fillStyle = C.blue;
      ctx2.beginPath();
      ctx2.arc(0, 0, 14, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.fillStyle = C.blueLit;
      ctx2.beginPath();
      ctx2.arc(-2, -2, 9, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.rotate(aim);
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
      ctx2.arc(30, 0, 8 + 2 * kick, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.fillStyle = C.cream;
      ctx2.beginPath();
      ctx2.arc(30, 0, 3.4, 0, Math.PI * 2);
      ctx2.fill();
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
      ctx2.fillStyle = "#D9B871";
      ctx2.beginPath();
      ctx2.arc(1, 1, 4 + kick * 2, 0, Math.PI * 2);
      ctx2.fill();
    }
    if (key2 === "fog") {
      cast(ctx2, 8, () => ctx2.arc(0, 0, 15, 0, Math.PI * 2));
      ctx2.fillStyle = C.redDim;
      ctx2.beginPath();
      ctx2.arc(0, 0, 15, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.fillStyle = C.red;
      ctx2.beginPath();
      ctx2.arc(-1, -1, 13, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.strokeStyle = C.cream;
      ctx2.lineWidth = 2.4;
      ctx2.beginPath();
      ctx2.arc(-1, -1, 9, 0, Math.PI * 2);
      ctx2.stroke();
      ctx2.fillStyle = C.navy;
      ctx2.beginPath();
      ctx2.arc(-1, -1, 5 + 3 * kick, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.rotate(aim);
      ctx2.fillStyle = C.brass;
      ctx2.fillRect(10, -4, 9, 8);
    }
    ctx2.restore();
    for (let i = 0; i < 4; i += 1) {
      ctx2.fillStyle = i < level ? C.brass : C.navy;
      ctx2.fillRect(p.x - 15 + i * 8, p.y + 16.5, 6, 3);
    }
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
  function drawBeam(ctx2, s) {
    const aim = Math.atan2(s.ty - s.y, s.tx - s.x);
    const tipX = s.x + Math.cos(aim) * 30;
    const tipY = s.y + Math.sin(aim) * 30;
    ctx2.lineCap = "round";
    ctx2.strokeStyle = "#4C8FC9";
    ctx2.globalAlpha = 0.5;
    ctx2.lineWidth = 7;
    ctx2.beginPath();
    ctx2.moveTo(tipX, tipY);
    ctx2.lineTo(s.tx, s.ty);
    ctx2.stroke();
    ctx2.globalAlpha = 1;
    ctx2.strokeStyle = "#CFE6F7";
    ctx2.lineWidth = 3;
    ctx2.beginPath();
    ctx2.moveTo(tipX, tipY);
    ctx2.lineTo(s.tx, s.ty);
    ctx2.stroke();
  }
  function drawShot(ctx2, s, t) {
    if (s.kind === "magnet") {
      drawBeam(ctx2, s);
      return;
    }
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
    ctx2.globalAlpha = Math.min(1, p.life);
    ctx2.font = '700 18px "Arial Narrow", sans-serif';
    ctx2.textAlign = "center";
    ctx2.lineJoin = "round";
    ctx2.lineWidth = 4;
    ctx2.strokeStyle = POP_INK;
    ctx2.strokeText(p.text, p.x, p.y);
    ctx2.fillStyle = p.colour === POP_LOSS_IN ? POP_LOSS_OUT : POP_CREAM;
    ctx2.fillText(p.text, p.x, p.y);
    ctx2.globalAlpha = 1;
  }

  // src/render.ts
  var layer = null;
  var layerKey = "";
  var TURN_RATE = 8;
  var aims = /* @__PURE__ */ new Map();
  var clock = 0;
  function paintStatic(c, wide, lw, lh) {
    paintGround(c, lw, lh);
    c.save();
    c.translate(BLEED, BLEED);
    for (const cell of plots()) paintPlot(c, place(cellCentre(cell.col, cell.row), wide), false);
    paintTrack(c, routePoints(), PATH_TILES, wide);
    paintSheds(c, place(shedsCentre, wide), wide);
    c.restore();
  }
  function layerFor(wide, lw, lh, w, h) {
    const canvas2 = layer ?? (layer = document.createElement("canvas"));
    canvas2.width = w;
    canvas2.height = h;
    const c = canvas2.getContext("2d");
    c.setTransform(w / lw, 0, 0, h / lh, 0, 0);
    c.clearRect(0, 0, lw, lh);
    paintStatic(c, wide, lw, lh);
    return canvas2;
  }
  var placeShot = (s, wide) => wide ? { ...s, x: s.y, y: s.x, tx: s.ty, ty: s.tx } : s;
  var placePop = (p, wide) => wide ? { ...p, y: p.x, x: p.y } : p;
  var reachOf = (m) => MACHINES[m.key].range * (1 + 0.12 * (m.level - 1)) * 60;
  function aimTarget(state2, m) {
    const p = cellCentre(m.cell.col, m.cell.row);
    const r = reachOf(m);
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
    const q = place(pointAt(target.dist), wide);
    return Math.atan2(q.y - p.y, q.x - p.x);
  }
  function turnTowards(from, to, max) {
    let step2 = (to - from) % (Math.PI * 2);
    if (step2 > Math.PI) step2 -= Math.PI * 2;
    if (step2 < -Math.PI) step2 += Math.PI * 2;
    return from + Math.max(-max, Math.min(max, step2));
  }
  function aimFor(state2, m, wide, dt) {
    const want = placedAim(state2, m, wide);
    const held2 = aims.get(m.id);
    if (want === null) return held2 ?? 0;
    if (held2 === void 0) {
      aims.set(m.id, want);
      return want;
    }
    const turn = turnTowards(held2, want, TURN_RATE * dt);
    aims.set(m.id, turn);
    return turn;
  }
  function paintRanges(ctx2, state2, wide) {
    for (const m of state2.machines) {
      const spec = MACHINES[m.key];
      if (spec.range <= 0) continue;
      const p = place(cellCentre(m.cell.col, m.cell.row), wide);
      ctx2.fillStyle = "rgba(95, 143, 190, 0.16)";
      ctx2.strokeStyle = "rgba(245, 233, 207, 0.65)";
      ctx2.lineWidth = 2;
      ctx2.setLineDash([7, 5]);
      ctx2.beginPath();
      ctx2.arc(p.x, p.y, spec.range * (1 + 0.12 * (m.level - 1)) * 60, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.stroke();
      ctx2.setLineDash([]);
    }
  }
  function paintSelected(ctx2, state2, wide) {
    if (!state2.selected) return;
    const p = place(cellCentre(state2.selected.col, state2.selected.row), wide);
    ctx2.strokeStyle = C.brass;
    ctx2.lineWidth = 3;
    roundRect(ctx2, p.x - 28, p.y - 28, 56, 56, 8);
    ctx2.stroke();
  }
  function paintDynamic(ctx2, state2, t, wide, dt) {
    ctx2.save();
    ctx2.translate(BLEED, BLEED);
    paintSelected(ctx2, state2, wide);
    if (state2.showRanges) paintRanges(ctx2, state2, wide);
    const route2 = routePoints();
    const rolling = [...state2.wagons].sort((a, b) => a.dist - b.dist);
    for (const w of rolling) {
      const at = place(railPoint(route2, w.dist), wide);
      const next = place(railPoint(route2, w.dist + 0.1), wide);
      drawWagon(ctx2, w.key, at, Math.atan2(next.y - at.y, next.x - at.x), w.golden, 0);
    }
    for (const m of state2.machines) {
      drawMachine(ctx2, m.key, place(cellCentre(m.cell.col, m.cell.row), wide), m.level, aimFor(state2, m, wide, dt), 0);
    }
    for (const w of rolling) {
      if (w.hp >= w.maxHp) continue;
      drawHealth(ctx2, place(railPoint(route2, w.dist), wide), Math.max(0, w.hp / w.maxHp));
    }
    for (const s of state2.shots) drawShot(ctx2, placeShot(s, wide), t);
    paintShedLamp(ctx2, place(shedsCentre, wide), wide, state2.condition / SHED_CONDITION);
    for (const p of state2.pops) drawPop(ctx2, placePop(p, wide));
    ctx2.restore();
  }
  function render(ctx2, state2, reduced2, frame2) {
    const t = reduced2 ? 0 : state2.elapsed;
    const dt = reduced2 ? Infinity : Math.max(0, Math.min(0.1, state2.elapsed - clock));
    clock = state2.elapsed;
    const w = Math.max(1, Math.round(frame2.lw * frame2.scale * frame2.dpr));
    const h = Math.max(1, Math.round(frame2.lh * frame2.scale * frame2.dpr));
    const key2 = `${frame2.wide}|${w}|${h}`;
    if (key2 !== layerKey) {
      layerFor(frame2.wide, frame2.lw, frame2.lh, w, h);
      layerKey = key2;
    }
    const dx = frame2.ox * frame2.dpr;
    const dy = frame2.oy * frame2.dpr;
    ctx2.setTransform(1, 0, 0, 1, 0, 0);
    ctx2.clearRect(0, 0, ctx2.canvas.width, ctx2.canvas.height);
    if (layer) ctx2.drawImage(layer, dx, dy, w, h);
    ctx2.setTransform(frame2.scale * frame2.dpr, 0, 0, frame2.scale * frame2.dpr, dx, dy);
    paintDynamic(ctx2, state2, t, frame2.wide, dt);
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
  function hit(state2, s) {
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
      hit(state2, s);
      return false;
    }
    s.x += (s.tx - s.x) / d * step2;
    s.y += (s.ty - s.y) / d * step2;
    return true;
  }
  function tickShots(state2, dt) {
    const live = [];
    for (const s of state2.shots) if (advanceShot(state2, s, dt)) live.push(s);
    state2.shots = live;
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
  function leak(state2, w) {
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
      if (w.dist >= PATH_TILES) leak(state2, w);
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
  var ctx = canvas.getContext("2d");
  var hud = { best: el("#hud-best"), wave: el("#hud-wave"), brass: el("#hud-brass"), sheds: el("#hud-sheds") };
  var hint = el("#hint");
  var palette = el("#palette");
  var actions = el("#inspect");
  var upgradeBtn = el("#upgrade");
  var scrapBtn = el("#scrap");
  var sendBtn = el("#send");
  var ledger = el("#ledger");
  var tour = el("#tour");
  var tourText = el("#tour-text");
  var tourNext = el("#tour-next");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
  var state = newGame(seed, 0, best);
  var held = false;
  var holdTimer = 0;
  var logical = (wide) => ({ w: (wide ? 660 : 420) + 2 * BLEED, h: (wide ? 420 : 660) + 2 * BLEED });
  function view() {
    const rect = canvas.getBoundingClientRect();
    const wide = isWide();
    const { w, h } = logical(wide);
    const scale = Math.min(rect.width / w, rect.height / h);
    return { ox: (rect.width - w * scale) / 2, oy: (rect.height - h * scale) / 2, scale, wide };
  }
  function paintHud() {
    hud.best.textContent = String(state.best);
    hud.wave.textContent = String(state.wave);
    hud.brass.textContent = String(state.brass);
    hud.sheds.textContent = String(state.condition);
    hud.sheds.dataset.low = state.condition <= 35 ? "yes" : "no";
    hint.textContent = state.hint;
  }
  function paintCard(button, key2) {
    const spec = MACHINES[key2];
    button.classList.toggle("card--arms", state.placing === key2);
    button.classList.toggle("card--short", state.brass < spec.cost);
    button.setAttribute("aria-disabled", String(state.brass < spec.cost));
  }
  function paintActions() {
    const machine = state.inspecting === null ? void 0 : machineById(state, state.inspecting);
    actions.hidden = !machine;
    if (!machine) return;
    const cost = upgradeCostFor(machine);
    upgradeBtn.textContent = machine.level >= 4 ? "Fully upgraded" : `Upgrade \xB7 ${cost}`;
    upgradeBtn.disabled = machine.level >= 4 || state.brass < cost;
    scrapBtn.textContent = `Scrap \xB7 +${scrapValue(machine)}`;
  }
  function paintPalette() {
    for (const button of palette.querySelectorAll("button")) {
      paintCard(button, button.dataset.key);
    }
  }
  function paintSend() {
    sendBtn.disabled = state.phase !== "rest";
    sendBtn.textContent = state.phase === "rest" ? `Send wave ${state.wave}` : `Wave ${state.wave} rolling`;
  }
  function paint() {
    paintHud();
    paintPalette();
    paintActions();
    paintSend();
    if (state.best > best) {
      best = state.best;
      writeStore("switchyard.best", String(best));
    }
  }
  function buildPalette() {
    for (const key2 of MACHINE_ORDER) {
      const spec = MACHINES[key2];
      const button = document.createElement("button");
      button.type = "button";
      button.className = "card";
      button.dataset.key = key2;
      button.innerHTML = `<span class="card__swatch" style="background:${spec.colour}"></span><span class="card__label">${spec.name}</span><span class="card__tag">${spec.cost}</span>`;
      button.setAttribute("aria-label", `${spec.name}, ${spec.cost} brass. ${spec.role}`);
      button.addEventListener("click", () => {
        choose(state, key2);
        paint();
      });
      button.addEventListener("mouseenter", () => {
        hint.textContent = `${spec.name} \u2014 ${spec.brief}`;
      });
      button.addEventListener("focus", () => {
        hint.textContent = `${spec.name} \u2014 ${spec.brief}`;
      });
      palette.append(button);
    }
  }
  function ledgerRow(name, tag, role, colour) {
    return `<li class="row"><span class="card__swatch" style="background:${colour}"></span><span class="row__name">${name}</span><span class="row__tag">${tag}</span><span class="row__role">${role}</span></li>`;
  }
  function buildLedger() {
    const machines = MACHINE_ORDER.map((key2) => ledgerRow(MACHINES[key2].name, `${MACHINES[key2].cost} brass`, MACHINES[key2].role, MACHINES[key2].colour)).join("");
    const wagons = Object.keys(WAGONS).map((key2) => {
      const spec = WAGONS[key2];
      const plate = spec.armor > 0 ? ` \xB7 armour ${spec.armor}` : "";
      return ledgerRow(spec.name, `${spec.hp} hp${plate}`, spec.role, spec.colour);
    }).join("");
    el("#ledger-body").innerHTML = `<h2 class="panel__h">Machines you build</h2><ul class="rows">${machines}</ul><h2 class="panel__h">What rolls down the rails</h2><ul class="rows">${wagons}</ul>`;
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
  function wire() {
    tourNext.addEventListener("click", () => tourStep(tourAt + 1));
    el("#tour-skip").addEventListener("click", closeTour);
    el("#ledger-btn").addEventListener("click", openLedger);
    el("#ledger-close").addEventListener("click", () => {
      ledger.hidden = true;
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
  function sizeCanvas() {
    const box = yard.getBoundingClientRect();
    const { w, h } = logical(isWide());
    const scale = Math.min(box.width / w, box.height / h);
    const cw = `${Math.max(1, Math.round(w * scale))}px`;
    const ch = `${Math.max(1, Math.round(h * scale))}px`;
    if (canvas.style.width !== cw || canvas.style.height !== ch) {
      canvas.style.width = cw;
      canvas.style.height = ch;
    }
  }
  function fit() {
    sizeCanvas();
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const v = view();
    const { w, h } = logical(v.wide);
    return { wide: v.wide, lw: w, lh: h, scale: v.scale, ox: v.ox, oy: v.oy, dpr };
  }
  function frame(now, last = { t: now }) {
    const dt = Math.min(0.05, (now - last.t) / 1e3);
    last.t = now;
    step(state, dt);
    render(ctx, state, reduced, fit());
    paint();
    requestAnimationFrame((t) => frame(t, last));
  }
  buildPalette();
  buildLedger();
  wire();
  paint();
  if (readStore("switchyard.toured", "") === "") openTour();
  fit();
  requestAnimationFrame((t) => frame(t));
})();
