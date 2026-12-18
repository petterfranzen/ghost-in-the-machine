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

  // src/input.ts
  var toLogical = (view2, x, y) => ({
    x: (x - view2.ox) / view2.scale,
    y: (y - view2.oy) / view2.scale
  });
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
    if (canPlant(col, row)) return pickCell(state2, { col, row });
    state2.hint = "That is the running line \u2014 build on the ballast beside it.";
  }
  function pickCell(state2, cell) {
    if (state2.placing) {
      build(state2, cell, state2.placing);
      return;
    }
    state2.selected = cell;
    state2.inspecting = null;
    state2.hint = "Ballast picked. Choose a machine below, or tap another square.";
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
  var YARD = "#bdb7a8";
  var YARD_DARK = "#a8a293";
  var BALLAST = "#8f887a";
  var BALLAST_EDGE = "#767061";
  var RAIL = "#6b747f";
  var RAIL_LIGHT = "#8b959f";
  var SLEEPER = "#6f6250";
  var INK = "#2e3336";
  var BRASS = "#d9a03a";
  var RUST = "#a75632";
  var PAPER = "#f4f1e8";
  var centre = (col, row, tile) => ({
    x: (col + 0.5) * tile,
    y: (row + 0.5) * tile
  });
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
  var hash = (a, b) => (Math.sin(a * 12.9898 + b * 78.233) * 43758.5453 % 1 + 1) % 1;

  // src/sprites.ts
  var STEEL = "#57616a";
  var WHEEL = "#454d53";
  var WHEEL_HUB = "#8b959f";
  var wheel = (ctx2, x, y, r) => {
    ctx2.fillStyle = WHEEL;
    ctx2.beginPath();
    ctx2.arc(x, y, r, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.fillStyle = WHEEL_HUB;
    ctx2.beginPath();
    ctx2.arc(x, y, r * 0.35, 0, Math.PI * 2);
    ctx2.fill();
  };
  function wheels(ctx2, half, y, gap) {
    for (const side of [-1, 1]) {
      wheel(ctx2, side * half, y, 3.4);
      if (gap > 0) wheel(ctx2, side * (half - gap), y, 3.4);
    }
  }
  function pips(ctx2, m, p) {
    for (let i = 0; i < m.level; i += 1) {
      ctx2.fillStyle = BRASS;
      ctx2.beginPath();
      ctx2.arc(p.x - 9 + i * 6, p.y + 24, 2.2, 0, Math.PI * 2);
      ctx2.fill();
    }
  }
  function body(ctx2, w, h, y, colour) {
    ctx2.fillStyle = colour;
    roundRect(ctx2, -w / 2, y - h / 2, w, h, 3);
    ctx2.fill();
    ctx2.strokeStyle = INK;
    ctx2.lineWidth = 1.4;
    ctx2.stroke();
  }
  function drawChock(ctx2, m, p) {
    for (let i = 0; i < Math.min(m.level, 3); i += 1) {
      const y = p.y + 14 - i * 7;
      ctx2.fillStyle = i === 2 && m.level > 3 ? BRASS : MACHINES[m.key].colour;
      ctx2.beginPath();
      ctx2.moveTo(p.x - 13, y);
      ctx2.lineTo(p.x + 13, y);
      ctx2.lineTo(p.x + 4, y - 9);
      ctx2.lineTo(p.x - 4, y - 9);
      ctx2.closePath();
      ctx2.fill();
      ctx2.strokeStyle = INK;
      ctx2.lineWidth = 1.4;
      ctx2.stroke();
    }
  }
  function drawMagnet(ctx2, p, aim) {
    ctx2.save();
    ctx2.translate(p.x, p.y);
    ctx2.fillStyle = STEEL;
    roundRect(ctx2, -11, 0, 22, 24, 4);
    ctx2.fill();
    ctx2.strokeStyle = INK;
    ctx2.stroke();
    ctx2.rotate(aim);
    ctx2.fillStyle = "#5f8fbe";
    roundRect(ctx2, -4.5, -44, 9, 44, 4);
    ctx2.fill();
    ctx2.stroke();
    ctx2.fillStyle = "#c2544a";
    ctx2.beginPath();
    ctx2.arc(0, -46, 7, Math.PI, 0);
    ctx2.fill();
    ctx2.stroke();
    ctx2.fillStyle = BRASS;
    ctx2.fillRect(-3, -50, 6, 4);
    ctx2.restore();
  }
  function drawSand(ctx2, p, t, level) {
    ctx2.fillStyle = "#b0895a";
    ctx2.beginPath();
    ctx2.moveTo(p.x - 14, p.y - 6);
    ctx2.lineTo(p.x + 14, p.y - 6);
    ctx2.lineTo(p.x + 8, p.y - 22);
    ctx2.lineTo(p.x - 8, p.y - 22);
    ctx2.closePath();
    ctx2.fill();
    ctx2.strokeStyle = INK;
    ctx2.lineWidth = 1.4;
    ctx2.stroke();
    ctx2.fillStyle = "#d8c39a";
    for (let i = 0; i < 5 + level * 2; i += 1) {
      const drift = (t * 24 + hash(i, level) * 200) % 200 / 2 - 50;
      ctx2.beginPath();
      ctx2.arc(p.x + drift * 0.3, p.y + 4 + hash(i + 9, level) * 18, 1.6, 0, Math.PI * 2);
      ctx2.fill();
    }
  }
  function drawFog(ctx2, p, t) {
    ctx2.strokeStyle = INK;
    ctx2.lineWidth = 2;
    for (const lean of [-1, 0, 1]) {
      ctx2.beginPath();
      ctx2.moveTo(p.x, p.y + 18);
      ctx2.lineTo(p.x + lean * 11, p.y - 8);
      ctx2.stroke();
    }
    ctx2.fillStyle = "#c2544a";
    roundRect(ctx2, p.x - 7, p.y - 14, 14, 10, 3);
    ctx2.fill();
    ctx2.stroke();
    ctx2.globalAlpha = 0.5 + 0.3 * Math.sin(t * 3);
    ctx2.fillStyle = PAPER;
    ctx2.beginPath();
    ctx2.arc(p.x + 6, p.y - 20 - 3 * Math.sin(t * 2), 5, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.globalAlpha = 1;
  }
  function drawMachine(ctx2, m, aim, t) {
    const p = centre(m.cell.col, m.cell.row, 60);
    ctx2.save();
    if (m.key === "chock") drawChock(ctx2, m, p);
    if (m.key === "magnet") drawMagnet(ctx2, p, aim);
    if (m.key === "sander") drawSand(ctx2, p, t, m.level);
    if (m.key === "fog") drawFog(ctx2, p, t);
    pips(ctx2, m, p);
    ctx2.restore();
  }
  function wagonAngle(dist) {
    const a = pointAt(dist);
    const b = pointAt(dist + 0.25);
    return Math.atan2(b.y - a.y, b.x - a.x);
  }
  function drawWagonBody(ctx2, w, at) {
    const spec = WAGONS[w.key];
    const colour = w.golden ? BRASS : spec.colour;
    ctx2.save();
    ctx2.translate(at.x, at.y);
    ctx2.rotate(wagonAngle(w.dist));
    if (w.key === "skate") {
      body(ctx2, 30, 12, -4, colour);
      wheels(ctx2, 11, 4, 0);
    } else if (w.key === "box") {
      body(ctx2, 42, 22, -1, colour);
      ctx2.strokeStyle = INK;
      ctx2.lineWidth = 1.2;
      ctx2.beginPath();
      ctx2.moveTo(-6, -11);
      ctx2.lineTo(-6, 10);
      ctx2.stroke();
      wheels(ctx2, 15, 13, 6);
    } else if (w.key === "plate") {
      body(ctx2, 46, 9, 0, STEEL);
      ctx2.fillStyle = colour;
      roundRect(ctx2, -20, -16, 40, 14, 2);
      ctx2.fill();
      ctx2.stroke();
      wheels(ctx2, 16, 8, 7);
      ctx2.fillStyle = WHEEL_HUB;
      for (let i = 0; i < 4; i += 1) {
        ctx2.beginPath();
        ctx2.arc(-15 + i * 10, -13, 1.2, 0, Math.PI * 2);
        ctx2.fill();
      }
    } else {
      body(ctx2, 52, 24, -2, colour);
      ctx2.fillStyle = SLEEPER;
      ctx2.fillRect(-26, -14, 52, 3);
      wheels(ctx2, 18, 13, 10);
    }
    ctx2.restore();
  }
  function health(ctx2, w, at) {
    if (w.hp >= w.maxHp) return;
    const share = Math.max(0, w.hp / w.maxHp);
    ctx2.fillStyle = "rgba(46, 51, 54, 0.5)";
    ctx2.fillRect(at.x - 14, at.y - 26, 28, 4);
    ctx2.fillStyle = share > 0.4 ? "#7fae6b" : "#d96a5a";
    ctx2.fillRect(at.x - 14, at.y - 26, 28 * share, 4);
  }
  function drawWagon(ctx2, w, t) {
    const at = pointAt(w.dist);
    drawWagonBody(ctx2, w, at);
    health(ctx2, w, at);
    if (!w.golden) return;
    ctx2.globalAlpha = 0.5 + 0.4 * Math.sin(t * 5);
    ctx2.fillStyle = "#f2c14e";
    ctx2.beginPath();
    ctx2.arc(at.x, at.y - 20, 3.4, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.globalAlpha = 1;
  }
  function drawShoe(ctx2, s) {
    ctx2.save();
    ctx2.translate(s.x, s.y);
    ctx2.rotate(Math.atan2(s.ty - s.y, s.tx - s.x) + Math.PI / 2);
    ctx2.fillStyle = s.colour;
    ctx2.beginPath();
    ctx2.moveTo(-6, 5);
    ctx2.lineTo(6, 5);
    ctx2.lineTo(2, -4);
    ctx2.lineTo(-2, -4);
    ctx2.closePath();
    ctx2.fill();
    ctx2.restore();
  }
  function drawArc(ctx2, s) {
    const angle = Math.atan2(s.ty - s.y, s.tx - s.x);
    ctx2.strokeStyle = s.colour;
    ctx2.lineWidth = 2.4;
    ctx2.beginPath();
    ctx2.moveTo(s.x, s.y);
    for (let i = 1; i <= 3; i += 1) {
      const r = i * 5;
      const wobble = (hash(i, s.dmg) - 0.5) * 5;
      ctx2.lineTo(s.x + Math.cos(angle) * r - Math.sin(angle) * wobble, s.y + Math.sin(angle) * r + Math.cos(angle) * wobble);
    }
    ctx2.stroke();
  }
  function drawShot(ctx2, s, t) {
    if (s.kind === "magnet") return drawArc(ctx2, s);
    if (s.kind === "fog") {
      ctx2.globalAlpha = 0.55;
      ctx2.fillStyle = PAPER;
      ctx2.beginPath();
      ctx2.arc(s.x, s.y, 3.5 + Math.sin(t * 12), 0, Math.PI * 2);
      ctx2.fill();
      ctx2.globalAlpha = 1;
      ctx2.fillStyle = s.colour;
      ctx2.beginPath();
      ctx2.arc(s.x, s.y, 2.5, 0, Math.PI * 2);
      ctx2.fill();
      return;
    }
    drawShoe(ctx2, s);
  }
  function drawPop(ctx2, p) {
    ctx2.globalAlpha = Math.min(1, p.life);
    ctx2.fillStyle = p.colour;
    ctx2.font = "600 13px ui-sans-serif, system-ui, sans-serif";
    ctx2.textAlign = "center";
    ctx2.fillText(p.text, p.x, p.y);
    ctx2.globalAlpha = 1;
  }

  // src/render.ts
  function paintGround(ctx2) {
    ctx2.fillStyle = YARD;
    ctx2.fillRect(0, 0, W, H);
    ctx2.fillStyle = YARD_DARK;
    for (let row = 0; row < H; row += 30) {
      if (Math.round(row / 30) % 2 === 0) ctx2.fillRect(0, row, W, 15);
    }
    ctx2.fillStyle = "rgba(255, 255, 255, 0.18)";
    for (let i = 0; i < 40; i += 1) {
      ctx2.beginPath();
      ctx2.arc(hash(i, 3) * W, hash(i, 11) * H, 1.5 + hash(i, 5) * 1.5, 0, Math.PI * 2);
      ctx2.fill();
    }
  }
  function paintBallastCell(ctx2, col, row, faint) {
    const p = centre(col, row, 60);
    ctx2.fillStyle = faint ? "rgba(118, 112, 97, 0.25)" : BALLAST;
    roundRect(ctx2, p.x - 27, p.y - 27, 54, 54, 7);
    ctx2.fill();
    ctx2.strokeStyle = BALLAST_EDGE;
    ctx2.lineWidth = 1.6;
    ctx2.stroke();
    if (faint) return;
    ctx2.fillStyle = "rgba(46, 51, 54, 0.22)";
    for (let i = 0; i < 7; i += 1) {
      ctx2.beginPath();
      ctx2.arc(p.x - 20 + hash(col * 7 + i, row) * 40, p.y - 20 + hash(col, row * 5 + i) * 40, 1.5, 0, Math.PI * 2);
      ctx2.fill();
    }
  }
  function paintBallast(ctx2) {
    for (const cell of plots()) paintBallastCell(ctx2, cell.col, cell.row, false);
  }
  function sleepers(ctx2, a, b) {
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const nx = -(b.y - a.y) / length;
    const ny = (b.x - a.x) / length;
    ctx2.strokeStyle = SLEEPER;
    ctx2.lineWidth = 3;
    for (let d = 9; d < length; d += 13) {
      const x = a.x + (b.x - a.x) / length * d;
      const y = a.y + (b.y - a.y) / length * d;
      ctx2.beginPath();
      ctx2.moveTo(x - nx * 9, y - ny * 9);
      ctx2.lineTo(x + nx * 9, y + ny * 9);
      ctx2.stroke();
    }
  }
  function railLine(ctx2, a, b, offset) {
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const nx = -(b.y - a.y) / length * offset;
    const ny = (b.x - a.x) / length * offset;
    ctx2.strokeStyle = RAIL;
    ctx2.lineWidth = 5;
    ctx2.beginPath();
    ctx2.moveTo(a.x + nx, a.y + ny);
    ctx2.lineTo(b.x + nx, b.y + ny);
    ctx2.stroke();
    ctx2.strokeStyle = RAIL_LIGHT;
    ctx2.lineWidth = 1.4;
    ctx2.beginPath();
    ctx2.moveTo(a.x + nx - nx * 0.3, a.y + ny - ny * 0.3);
    ctx2.lineTo(b.x + nx - nx * 0.3, b.y + ny - ny * 0.3);
    ctx2.stroke();
  }
  function paintRails(ctx2) {
    const route2 = routePoints();
    for (let i = 1; i < route2.length; i += 1) sleepers(ctx2, route2[i - 1], route2[i]);
    for (let i = 1; i < route2.length; i += 1) {
      railLine(ctx2, route2[i - 1], route2[i], 6);
      railLine(ctx2, route2[i - 1], route2[i], -6);
    }
  }
  function paintIncline(ctx2) {
    const top = routePoints()[1];
    ctx2.fillStyle = RUST;
    ctx2.beginPath();
    ctx2.moveTo(top.x - 30, -4);
    ctx2.lineTo(top.x + 30, -4);
    ctx2.lineTo(top.x + 20, 26);
    ctx2.lineTo(top.x - 20, 26);
    ctx2.closePath();
    ctx2.fill();
    ctx2.strokeStyle = INK;
    ctx2.lineWidth = 1.5;
    ctx2.stroke();
    ctx2.fillStyle = BRASS;
    ctx2.beginPath();
    ctx2.arc(top.x, 6, 4, 0, Math.PI * 2);
    ctx2.fill();
  }
  function paintSheds(ctx2, state2) {
    const at = shedsCentre;
    const health2 = state2.condition / SHED_CONDITION;
    ctx2.fillStyle = "#5b6b52";
    roundRect(ctx2, at.x - 52, at.y - 26, 104, 52, 5);
    ctx2.fill();
    ctx2.strokeStyle = INK;
    ctx2.lineWidth = 2;
    ctx2.stroke();
    ctx2.fillStyle = "#43513c";
    for (const door of [-28, 28]) {
      roundRect(ctx2, at.x + door - 12, at.y - 12, 24, 38, 3);
      ctx2.fill();
      ctx2.stroke();
    }
    ctx2.fillStyle = health2 > 0.35 ? "#7fae6b" : "#d96a5a";
    ctx2.beginPath();
    ctx2.arc(at.x, at.y - 34, 5, 0, Math.PI * 2);
    ctx2.fill();
    ctx2.strokeStyle = INK;
    ctx2.lineWidth = 1.4;
    ctx2.stroke();
  }
  function paintRanges(ctx2, state2) {
    for (const m of state2.machines) {
      const spec = MACHINES[m.key];
      if (spec.range <= 0) continue;
      const p = cellCentre(m.cell.col, m.cell.row);
      ctx2.fillStyle = "rgba(95, 143, 190, 0.16)";
      ctx2.strokeStyle = "rgba(242, 239, 230, 0.65)";
      ctx2.lineWidth = 2;
      ctx2.setLineDash([7, 5]);
      ctx2.beginPath();
      ctx2.arc(p.x, p.y, spec.range * (1 + 0.12 * (m.level - 1)) * 60, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.stroke();
      ctx2.setLineDash([]);
    }
  }
  function paintSelected(ctx2, state2) {
    if (!state2.selected) return;
    const p = centre(state2.selected.col, state2.selected.row, 60);
    ctx2.strokeStyle = BRASS;
    ctx2.lineWidth = 3;
    roundRect(ctx2, p.x - 28, p.y - 28, 56, 56, 8);
    ctx2.stroke();
  }
  function aimFor(state2, m) {
    const p = cellCentre(m.cell.col, m.cell.row);
    let nearest = -1;
    let bestDist = Infinity;
    for (const w of state2.wagons) {
      const q2 = pointAt(w.dist);
      const d = Math.hypot(q2.x - p.x, q2.y - p.y);
      if (d < bestDist) {
        bestDist = d;
        nearest = w.dist;
      }
    }
    if (nearest < 0) return 0;
    const q = pointAt(nearest);
    return Math.atan2(q.y - p.y, q.x - p.x) - Math.PI / 2;
  }
  function render(ctx2, state2, reduced2) {
    const t = reduced2 ? 0 : state2.elapsed;
    paintGround(ctx2);
    paintBallast(ctx2);
    paintRails(ctx2);
    paintIncline(ctx2);
    paintSheds(ctx2, state2);
    paintSelected(ctx2, state2);
    if (state2.showRanges) paintRanges(ctx2, state2);
    for (const m of state2.machines) drawMachine(ctx2, m, aimFor(state2, m), t);
    for (const w of state2.wagons) drawWagon(ctx2, w, t);
    for (const s of state2.shots) drawShot(ctx2, s, t);
    for (const p of state2.pops) drawPop(ctx2, p);
    ctx2.strokeStyle = INK;
    ctx2.lineWidth = 2;
    ctx2.strokeRect(1, 1, W - 2, H - 2);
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
  function view() {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / W, rect.height / H);
    return { ox: (rect.width - W * scale) / 2, oy: (rect.height - H * scale) / 2, scale };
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
    const scale = Math.min((box.width - 2) / 420, (box.height - 2) / 660);
    const css = `${Math.max(120, Math.round(420 * scale))}px`;
    if (canvas.style.width !== css) {
      canvas.style.width = css;
      canvas.style.height = `${Math.max(190, Math.round(660 * scale))}px`;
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
    return view();
  }
  function frame(now, last = { t: now }) {
    const dt = Math.min(0.05, (now - last.t) / 1e3);
    last.t = now;
    step(state, dt);
    const seen = fit();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(seen.scale * dprOf(), 0, 0, seen.scale * dprOf(), seen.ox * dprOf(), seen.oy * dprOf());
    render(ctx, state, reduced);
    paint();
    requestAnimationFrame((t) => frame(t, last));
  }
  var dprOf = () => Math.min(2, window.devicePixelRatio || 1);
  buildPalette();
  buildLedger();
  wire();
  paint();
  if (readStore("switchyard.toured", "") === "") openTour();
  fit();
  requestAnimationFrame((t) => frame(t));
})();
