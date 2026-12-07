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
  var HEART = { col: 3, row: 10 };
  var START_NECTAR = 75;
  var HEART_VIGOR = 100;
  var MAX_LEVEL = 4;
  var SELL_REFUND = 0.6;
  var WAVE_BONUS_BASE = 16;
  var WAVE_BONUS_PER = 3;
  var TOWERS = {
    thorn: { key: "thorn", name: "Thorn", cost: 25, range: 2.4, rate: 1.5, dmg: 9, splash: 0, slow: 0, role: "Cheap, quick single shots for early aphids." },
    sundew: { key: "sundew", name: "Sundew", cost: 50, range: 3, rate: 0.4, dmg: 34, splash: 0, slow: 0, role: "Long reach, heavy bites \u2014 good against thick shells." },
    bramble: { key: "bramble", name: "Bramble", cost: 40, range: 2.1, rate: 0, dmg: 0, splash: 0, slow: 0.5, role: "No damage; everything it touches wades at half speed." },
    wasp: { key: "wasp", name: "Wasp nest", cost: 65, range: 2.6, rate: 0.9, dmg: 7, splash: 1.1, slow: 0, role: "Swarm darts that burst, clearing clusters." }
  };
  var TOWER_ORDER = ["thorn", "sundew", "bramble", "wasp"];
  var ENEMIES = {
    aphid: { key: "aphid", name: "Aphid", hp: 14, speed: 0.95, reward: 4, armor: 0, leak: 6, colour: "#8fbf4d" },
    caterpillar: { key: "caterpillar", name: "Caterpillar", hp: 34, speed: 0.55, reward: 7, armor: 0, leak: 10, colour: "#e0a24a" },
    beetle: { key: "beetle", name: "Beetle", hp: 70, speed: 0.45, reward: 12, armor: 3, leak: 16, colour: "#6b6f9c" },
    snail: { key: "snail", name: "Snail", hp: 150, speed: 0.3, reward: 26, armor: 6, leak: 24, colour: "#c88fb0" }
  };
  var WAVE_TYPES = [
    { key: "aphid", from: 1, base: 5, grow: 1.1 },
    { key: "caterpillar", from: 3, base: 2, grow: 0.7 },
    { key: "beetle", from: 5, base: 1, grow: 0.5 },
    { key: "snail", from: 8, base: 1, grow: 0.35 }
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
  var heartCentre = cellCentre(HEART.col, HEART.row);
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

  // src/pods.ts
  var POD_LIFE = 16;
  var POD_CHANCE = 0.5;
  var podValue = (wave) => 22 + 2 * wave;
  var free = (state2, cell) => !state2.towers.some((t) => t.cell.col === cell.col && t.cell.row === cell.row);
  function sprinklePod(state2) {
    if (state2.rng() > POD_CHANCE) return;
    const spots = plots().filter((c) => free(state2, c));
    if (!spots.length) return;
    const cell = spots[Math.floor(state2.rng() * spots.length) % spots.length];
    state2.pods.push({ id: state2.nextId, cell, life: POD_LIFE });
    state2.nextId += 1;
  }
  function tickPods(state2, dt) {
    for (const p of state2.pods) p.life -= dt;
    state2.pods = state2.pods.filter((p) => p.life > 0);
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
    if (n % GOLDEN_EVERY === 0) spawns.push({ at: keys.length * gap + 1.5, key: "aphid", golden: true });
    return spawns;
  }

  // src/state.ts
  function newGame(seed2, run2 = 0, best = 0) {
    return {
      seed: seed2,
      rng: makeRng(`${seed2}|${run2}|${best}`),
      wave: 1,
      best,
      nectar: START_NECTAR,
      vigor: HEART_VIGOR,
      elapsed: 0,
      phase: "rest",
      waveTime: 0,
      spawns: [],
      spawnIndex: 0,
      enemies: [],
      towers: [],
      shots: [],
      pods: [],
      pops: [],
      nextId: 1,
      selected: null,
      placing: null,
      inspecting: null,
      hint: "Plant a defender on the grass, then send the first wave.",
      goldens: 0,
      showRanges: false,
      events: []
    };
  }
  var towerAt = (state2, cell) => state2.towers.find((t) => t.cell.col === cell.col && t.cell.row === cell.row);
  var towerById = (state2, id) => state2.towers.find((t) => t.id === id);
  var upgradeCost = (state2, id) => {
    const t = towerById(state2, id);
    return t ? Math.round(TOWERS[t.key].cost * 0.85 * t.level) : 0;
  };
  var sellValue = (state2, id) => {
    const t = towerById(state2, id);
    return t ? Math.round(t.spent * SELL_REFUND) : 0;
  };
  function plant(state2, cell, key2) {
    const spec = TOWERS[key2];
    if (state2.nectar < spec.cost || towerAt(state2, cell)) return false;
    state2.nectar -= spec.cost;
    state2.towers.push({ id: state2.nextId, key: key2, cell, level: 1, cooldown: 0, spent: spec.cost });
    state2.nextId += 1;
    state2.hint = `${spec.name} planted. Tap it to grow or dig it up.`;
    state2.events.push("plant");
    return true;
  }
  function upgrade(state2, id) {
    const t = towerById(state2, id);
    if (!t || t.level >= MAX_LEVEL) return false;
    const cost = upgradeCost(state2, id);
    if (state2.nectar < cost) return false;
    state2.nectar -= cost;
    t.spent += cost;
    t.level += 1;
    state2.hint = `${TOWERS[t.key].name} grown to level ${t.level}.`;
    state2.events.push("grow");
    return true;
  }
  function sell(state2, id) {
    const t = towerById(state2, id);
    if (!t) return false;
    state2.nectar += sellValue(state2, id);
    state2.towers = state2.towers.filter((x) => x.id !== id);
    state2.inspecting = null;
    state2.selected = null;
    state2.hint = `Dug up for ${sellValue(state2, id)} nectar.`;
    state2.events.push("dig");
    return true;
  }
  function sendWave(state2) {
    if (state2.phase !== "rest") return;
    state2.spawns = planWave(state2.wave, state2.rng);
    state2.spawnIndex = 0;
    state2.waveTime = 0;
    state2.phase = "wave";
    state2.hint = `Wave ${state2.wave}: ${state2.spawns.length} intruders on the way.`;
    state2.events.push("send");
  }

  // src/input.ts
  var toLogical = (view2, x, y) => ({
    x: (x - view2.offX) / view2.scale,
    y: (y - view2.offY) / view2.scale
  });
  function cellAt(view2, x, y) {
    const p = toLogical(view2, x, y);
    const col = Math.floor(p.x / 60);
    const row = Math.floor(p.y / 60);
    if (col < 0 || row < 0 || col > 6 || row > 10) return null;
    return { col, row };
  }
  function selectPlot(state2, cell) {
    const tower = towerAt(state2, cell);
    if (!tower) {
      state2.selected = cell;
      state2.inspecting = null;
      state2.hint = state2.placing ? "Tap the glowing plot to plant there." : "Tap a defender below to plant it here.";
      return;
    }
    state2.selected = cell;
    state2.inspecting = state2.inspecting === tower.id ? null : tower.id;
    state2.hint = `${TOWERS[tower.key].name}, level ${tower.level}. Grow it or dig it up.`;
  }
  function collectPod(state2, index) {
    const gain = podValue(state2.wave);
    state2.nectar += gain;
    state2.pods.splice(index, 1);
    state2.hint = `Seeds gathered: +${gain} nectar.`;
    state2.events.push("pod");
  }
  function tapField(state2, view2, x, y) {
    if (state2.phase === "lost") return;
    const cell = cellAt(view2, x, y);
    if (!cell) return;
    const pod = state2.pods.findIndex((p) => p.cell.col === cell.col && p.cell.row === cell.row);
    if (pod >= 0) return collectPod(state2, pod);
    if (state2.placing && canPlant(cell.col, cell.row) && !towerAt(state2, cell)) {
      if (plant(state2, cell, state2.placing)) state2.selected = null;
      return;
    }
    selectPlot(state2, cell);
  }
  function choose(state2, key2) {
    const spec = TOWERS[key2];
    if (state2.phase === "lost") return;
    if (!state2.selected) {
      state2.placing = state2.placing === key2 ? null : key2;
      state2.hint = state2.placing ? `${spec.name} ready \u2014 tap a plot to plant it.` : "Pick a plot, then a defender.";
      return;
    }
    if (!plant(state2, state2.selected, key2)) {
      state2.hint = state2.nectar < spec.cost ? "Not enough nectar for that one." : "That plot is already taken.";
      return;
    }
    state2.selected = null;
    state2.placing = null;
  }
  function toggleRanges(state2) {
    state2.showRanges = !state2.showRanges;
    state2.hint = state2.showRanges ? "Showing every defender\u2019s reach. Press again to hide." : "Reach hidden.";
  }

  // src/paint.ts
  var GRASS = "#cfe1a5";
  var GRASS_DARK = "#bcd28e";
  var SOIL = "#a9805a";
  var PATH = "#ecd9ac";
  var PATH_EDGE = "#d9bf8d";
  var CREAM = "#f6e27a";
  function roundRect(ctx3, x, y, w, h, r) {
    ctx3.beginPath();
    ctx3.moveTo(x + r, y);
    ctx3.arcTo(x + w, y, x + w, y + h, r);
    ctx3.arcTo(x + w, y + h, x, y + h, r);
    ctx3.arcTo(x, y + h, x, y, r);
    ctx3.arcTo(x, y, x + w, y, r);
    ctx3.closePath();
  }
  var hash = (a, b) => (Math.sin(a * 12.9898 + b * 78.233) * 43758.5453 % 1 + 1) % 1;

  // src/sprites.ts
  function drawThorn(ctx3) {
    ctx3.fillStyle = "#6fae54";
    ctx3.beginPath();
    ctx3.arc(0, 0, 13, 0, Math.PI * 2);
    ctx3.fill();
    ctx3.strokeStyle = "#4e8a3c";
    ctx3.lineWidth = 3;
    for (let i = 0; i < 6; i += 1) {
      const a = i / 6 * Math.PI * 2;
      ctx3.beginPath();
      ctx3.moveTo(Math.cos(a) * 9, Math.sin(a) * 9);
      ctx3.lineTo(Math.cos(a) * 18, Math.sin(a) * 18);
      ctx3.stroke();
    }
    ctx3.fillStyle = CREAM;
    ctx3.beginPath();
    ctx3.arc(0, 0, 4, 0, Math.PI * 2);
    ctx3.fill();
  }
  function drawSundew(ctx3) {
    ctx3.strokeStyle = "#4e8a3c";
    ctx3.lineWidth = 3;
    ctx3.beginPath();
    ctx3.moveTo(0, 16);
    ctx3.lineTo(0, -2);
    ctx3.stroke();
    ctx3.fillStyle = "#c65f74";
    ctx3.beginPath();
    ctx3.arc(0, -8, 10, 0, Math.PI * 2);
    ctx3.fill();
    ctx3.fillStyle = "#ffd7e0";
    for (let i = 0; i < 5; i += 1) {
      const a = i / 5 * Math.PI * 2 - 0.6;
      ctx3.beginPath();
      ctx3.arc(Math.cos(a) * 11, -8 + Math.sin(a) * 11, 3.2, 0, Math.PI * 2);
      ctx3.fill();
    }
  }
  function drawBramble(ctx3) {
    ctx3.strokeStyle = "#7a6a3a";
    ctx3.lineWidth = 4;
    ctx3.lineCap = "round";
    for (let i = 0; i < 5; i += 1) {
      const a = i / 5 * Math.PI * 2;
      ctx3.beginPath();
      ctx3.moveTo(-Math.cos(a) * 12, -Math.sin(a) * 12);
      ctx3.quadraticCurveTo(0, 0, Math.cos(a) * 12, Math.sin(a) * 12);
      ctx3.stroke();
    }
    ctx3.fillStyle = "#9fd08a";
    ctx3.beginPath();
    ctx3.arc(0, 0, 6, 0, Math.PI * 2);
    ctx3.fill();
  }
  function drawWasp(ctx3) {
    ctx3.fillStyle = "#c9a86a";
    ctx3.beginPath();
    ctx3.ellipse(0, 0, 15, 12, 0, 0, Math.PI * 2);
    ctx3.fill();
    ctx3.fillStyle = "#8b6f42";
    ctx3.beginPath();
    ctx3.arc(0, 2, 5, 0, Math.PI * 2);
    ctx3.fill();
    ctx3.fillStyle = "#3c3a2a";
    ctx3.beginPath();
    ctx3.arc(9, -9, 2.5, 0, Math.PI * 2);
    ctx3.fill();
  }
  var GLYPHS = {
    thorn: drawThorn,
    sundew: drawSundew,
    bramble: drawBramble,
    wasp: drawWasp
  };
  function drawPips(ctx3, c, level) {
    for (let i = 0; i < level; i += 1) {
      ctx3.fillStyle = CREAM;
      ctx3.beginPath();
      ctx3.arc(c.x - 12 + i * 8, c.y + 20, 3, 0, Math.PI * 2);
      ctx3.fill();
    }
  }
  function drawTower(ctx3, state2, id, reduced2, showRange) {
    const t = state2.towers.find((x) => x.id === id);
    if (!t) return;
    const c = cellCentre(t.cell.col, t.cell.row);
    const bob = reduced2 ? 0 : Math.sin(state2.elapsed * 1.4 + t.id) * 1.2;
    if (state2.inspecting === t.id || showRange) {
      ctx3.fillStyle = "rgba(246,226,122,0.16)";
      ctx3.beginPath();
      ctx3.arc(c.x, c.y, TOWERS[t.key].range * (1 + 0.12 * (t.level - 1)) * GRID.tile, 0, Math.PI * 2);
      ctx3.fill();
    }
    ctx3.save();
    ctx3.translate(c.x, c.y + bob);
    GLYPHS[t.key](ctx3);
    ctx3.restore();
    drawPips(ctx3, c, t.level);
  }
  function drawHealth(ctx3, e, at) {
    const w = 22;
    const frac = Math.max(0, e.hp / e.maxHp);
    ctx3.fillStyle = "rgba(60,74,46,0.35)";
    ctx3.fillRect(at.x - w / 2, at.y - 15, w, 4);
    ctx3.fillStyle = frac > 0.4 ? "#7fc06a" : "#d96a5a";
    ctx3.fillRect(at.x - w / 2, at.y - 15, w * frac, 4);
  }
  function drawEnemy(ctx3, e, at, reduced2) {
    const spec = ENEMIES[e.key];
    const wob = reduced2 ? 0 : Math.sin(e.dist * 6) * 1.5;
    ctx3.save();
    ctx3.translate(at.x, at.y + wob);
    if (e.golden) {
      ctx3.fillStyle = "rgba(242,193,78,0.35)";
      ctx3.beginPath();
      ctx3.arc(0, 0, 15, 0, Math.PI * 2);
      ctx3.fill();
    }
    ctx3.fillStyle = e.golden ? "#f2c14e" : spec.colour;
    ctx3.beginPath();
    ctx3.ellipse(0, 0, 10, 7, 0, 0, Math.PI * 2);
    ctx3.fill();
    ctx3.strokeStyle = "#3c4a2e";
    ctx3.lineWidth = 2;
    for (const side of [-1, 1]) {
      ctx3.beginPath();
      ctx3.moveTo(0, 4);
      ctx3.lineTo(side * 8, 10);
      ctx3.stroke();
    }
    ctx3.restore();
    if (e.hp < e.maxHp) drawHealth(ctx3, e, at);
  }
  function drawShots(ctx3, state2) {
    for (const s of state2.shots) {
      ctx3.fillStyle = s.colour;
      ctx3.strokeStyle = "rgba(60,74,46,0.6)";
      ctx3.lineWidth = 1.5;
      ctx3.beginPath();
      ctx3.arc(s.x, s.y, 4.5, 0, Math.PI * 2);
      ctx3.fill();
      ctx3.stroke();
    }
  }
  function drawPods(ctx3, state2, reduced2) {
    for (const p of state2.pods) {
      const c = cellCentre(p.cell.col, p.cell.row);
      const bob = reduced2 ? 0 : Math.sin(state2.elapsed * 2 + p.id) * 2;
      ctx3.globalAlpha = Math.min(1, p.life / 2.5);
      ctx3.fillStyle = "#8b664a";
      ctx3.beginPath();
      ctx3.ellipse(c.x, c.y + bob, 7, 11, 0.3, 0, Math.PI * 2);
      ctx3.fill();
      ctx3.fillStyle = "#7fc06a";
      ctx3.beginPath();
      ctx3.ellipse(c.x + 5, c.y - 9 + bob, 6, 3, 0.9, 0, Math.PI * 2);
      ctx3.fill();
      ctx3.globalAlpha = 1;
    }
  }
  function drawPops(ctx3, state2) {
    ctx3.textAlign = "center";
    ctx3.font = "bold 15px system-ui, sans-serif";
    for (const p of state2.pops) {
      ctx3.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx3.fillStyle = p.colour;
      ctx3.fillText(p.text, p.x, p.y);
      ctx3.globalAlpha = 1;
    }
  }

  // src/render.ts
  function drawGround(ctx3) {
    ctx3.fillStyle = GRASS;
    ctx3.fillRect(0, 0, GRID.cols * GRID.tile, GRID.rows * GRID.tile);
    for (let col = 0; col < GRID.cols; col += 1) {
      for (let row = 0; row < GRID.rows; row += 1) drawTuft(ctx3, col, row);
    }
  }
  function drawTuft(ctx3, col, row) {
    const h = hash(col, row);
    if (h < 0.45) return;
    const c = cellCentre(col, row);
    ctx3.fillStyle = GRASS_DARK;
    ctx3.globalAlpha = 0.4;
    ctx3.beginPath();
    ctx3.arc(c.x + (h - 0.5) * 34, c.y + (h - 0.7) * 34, 2 + h * 3, 0, Math.PI * 2);
    ctx3.fill();
    ctx3.globalAlpha = 1;
  }
  function drawPath(ctx3) {
    const pts = routePoints();
    ctx3.lineCap = "round";
    ctx3.lineJoin = "round";
    const widths = [[GRID.tile * 0.88, PATH_EDGE], [GRID.tile * 0.68, PATH]];
    for (const [w, colour] of widths) {
      ctx3.strokeStyle = colour;
      ctx3.lineWidth = w;
      ctx3.beginPath();
      ctx3.moveTo(pts[0].x, pts[0].y);
      for (const p of pts.slice(1)) ctx3.lineTo(p.x, p.y);
      ctx3.stroke();
    }
  }
  function drawPlot(ctx3, cell, selected) {
    const c = cellCentre(cell.col, cell.row);
    const s = GRID.tile * 0.72;
    roundRect(ctx3, c.x - s / 2, c.y - s / 2, s, s, 9);
    ctx3.globalAlpha = selected ? 0.95 : 0.32;
    ctx3.fillStyle = selected ? SOIL : "#8b664a";
    ctx3.fill();
    ctx3.globalAlpha = selected ? 1 : 0.55;
    ctx3.lineWidth = selected ? 3 : 1.5;
    ctx3.strokeStyle = selected ? CREAM : "#7c5a40";
    ctx3.stroke();
    ctx3.globalAlpha = 1;
  }
  function drawPlots(ctx3, state2) {
    for (let col = 0; col < GRID.cols; col += 1) {
      for (let row = 0; row < GRID.rows; row += 1) {
        if (isPath(col, row)) continue;
        const selected = state2.selected?.col === col && state2.selected?.row === row;
        drawPlot(ctx3, { col, row }, selected);
      }
    }
  }
  function drawSprout(ctx3, c) {
    ctx3.strokeStyle = "#5f9a4c";
    ctx3.lineWidth = 3;
    ctx3.beginPath();
    ctx3.moveTo(c.x, c.y + 8);
    ctx3.lineTo(c.x, c.y - 6);
    ctx3.stroke();
    ctx3.fillStyle = "#7fc06a";
    for (const side of [-1, 1]) {
      ctx3.beginPath();
      ctx3.ellipse(c.x + side * 6, c.y - 7, 7, 4, side * 0.5, 0, Math.PI * 2);
      ctx3.fill();
    }
  }
  function drawHeart(ctx3, state2) {
    const c = cellCentre(HEART.col, HEART.row);
    const frac = Math.max(0, state2.vigor) / 100;
    ctx3.fillStyle = SOIL;
    ctx3.beginPath();
    ctx3.arc(c.x, c.y, 25, 0, Math.PI * 2);
    ctx3.fill();
    ctx3.lineWidth = 6;
    ctx3.strokeStyle = "#efe9cd";
    ctx3.beginPath();
    ctx3.arc(c.x, c.y, 23, 0, Math.PI * 2);
    ctx3.stroke();
    ctx3.strokeStyle = frac > 0.5 ? "#7fc06a" : frac > 0.25 ? "#e2b23e" : "#d96a5a";
    ctx3.beginPath();
    ctx3.arc(c.x, c.y, 23, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
    ctx3.stroke();
    drawSprout(ctx3, c);
  }
  function render(ctx3, state2, reduced2) {
    drawGround(ctx3);
    drawPath(ctx3);
    drawPlots(ctx3, state2);
    drawPods(ctx3, state2, reduced2);
    for (const t of state2.towers) drawTower(ctx3, state2, t.id, reduced2, state2.showRanges);
    for (const e of state2.enemies) drawEnemy(ctx3, e, pointAt(e.dist), reduced2);
    drawShots(ctx3, state2);
    drawHeart(ctx3, state2);
    drawPops(ctx3, state2);
  }

  // src/sound.ts
  var MASTER = 0.6;
  var KILL_GAP = 0.06;
  var ctx = null;
  var master = null;
  var bedGain = null;
  var noiseBuf = null;
  var on = false;
  var lastKill = 0;
  function build() {
    const Ctor = window.AudioContext;
    if (!Ctor) return;
    ctx = new Ctor();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 5;
    master = ctx.createGain();
    master.gain.value = MASTER;
    master.connect(comp);
    comp.connect(ctx.destination);
    bedGain = ctx.createGain();
    bedGain.gain.value = 0;
    bedGain.connect(master);
    noiseBuf = makeNoise(ctx);
  }
  function makeNoise(context) {
    const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }
  function bedLayer(type, hz, gain) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = hz;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(filter);
    filter.connect(g);
    g.connect(bedGain);
    src.start();
  }
  function padVoice(hz, gain, detune) {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = hz;
    osc.detune.value = detune;
    const g = ctx.createGain();
    g.gain.value = gain;
    osc.connect(g);
    g.connect(bedGain);
    osc.start();
  }
  function startBed() {
    if (!ctx || !bedGain) return;
    bedLayer("lowpass", 420, 0.05);
    bedLayer("bandpass", 1100, 0.02);
    padVoice(55, 0.05, 0);
    padVoice(82.5, 0.03, 6);
    bedGain.gain.setValueAtTime(1e-4, ctx.currentTime);
    bedGain.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.3);
  }
  function tone(from, to, dur, level, type, delay = 0) {
    if (!ctx || !master) return;
    const at = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + dur);
    g.gain.setValueAtTime(1e-4, at);
    g.gain.exponentialRampToValueAtTime(level, at + 0.02);
    g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }
  function hush(dur, level, hz, delay = 0) {
    if (!ctx || !master || !noiseBuf) return;
    const at = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = hz;
    const g = ctx.createGain();
    g.gain.setValueAtTime(level, at);
    g.gain.exponentialRampToValueAtTime(1e-4, at + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(at);
    src.stop(at + dur + 0.05);
  }
  var VOICES = {
    plant: () => {
      tone(240, 360, 0.22, 0.22, "triangle");
      hush(0.16, 0.1, 900);
    },
    grow: () => {
      tone(330, 330, 0.16, 0.18, "triangle");
      tone(495, 495, 0.22, 0.16, "triangle", 0.1);
    },
    dig: () => {
      tone(150, 80, 0.2, 0.22, "sine");
      hush(0.22, 0.14, 500);
    },
    pod: () => {
      [660, 880, 1320].forEach((hz, i) => tone(hz, hz, 0.16, 0.16, "sine", i * 0.06));
    },
    kill: () => hush(0.06, 0.14, 2600),
    leak: () => {
      tone(110, 70, 0.28, 0.26, "sine");
      hush(0.18, 0.12, 400);
    },
    clear: () => {
      [523, 659, 784].forEach((hz, i) => tone(hz, hz, 0.5, 0.16, "sine", i * 0.12));
    },
    send: () => {
      tone(110, 104, 0.5, 0.24, "sawtooth");
      tone(220, 208, 0.4, 0.1, "triangle", 0.02);
    },
    golden: () => {
      [784, 988, 1319, 1568].forEach((hz, i) => tone(hz, hz, 0.3, 0.14, "sine", i * 0.08));
    },
    wilt: () => {
      tone(220, 96, 1.4, 0.24, "triangle");
      tone(165, 72, 1.4, 0.16, "sine", 0.05);
    },
    chime: () => {
      tone(587, 587, 0.3, 0.2, "sine");
      tone(880, 880, 0.5, 0.18, "sine", 0.12);
    }
  };
  var soundOn = () => on;
  function enable() {
    try {
      if (!ctx) build();
      if (!ctx || !master) return;
      void ctx.resume();
      if (!on) {
        startBed();
        VOICES.chime();
      }
      on = true;
    } catch {
      on = false;
    }
  }
  function disable() {
    on = false;
    if (ctx && bedGain) {
      bedGain.gain.cancelScheduledValues(ctx.currentTime);
      bedGain.gain.setTargetAtTime(1e-4, ctx.currentTime, 0.12);
    }
  }
  function toggle() {
    if (on) disable();
    else enable();
    return on;
  }
  function resume() {
    if (on && ctx) void ctx.resume();
  }
  function effect(name) {
    if (!on || !ctx) return;
    if (name === "kill") {
      if (ctx.currentTime - lastKill < KILL_GAP) return;
      lastKill = ctx.currentTime;
    }
    try {
      VOICES[name]();
    } catch {
    }
  }
  function scene(wave, vigor, intruders) {
    if (!on || !ctx || !bedGain) return;
    const busy = Math.min(1, intruders / 8);
    const worry = vigor < 40 ? 0.12 : 0;
    const level = 0.5 + Math.min(0.5, wave / 40) + busy * 0.25 + worry;
    bedGain.gain.setTargetAtTime(level, ctx.currentTime, 0.6);
  }

  // src/update.ts
  var SHOT_SPEED = 380;
  var SLOW_TAIL = 0.3;
  var SHOT_COLOUR = { thorn: "#d7ef7a", sundew: "#ffd27a", bramble: "#9fd08a", wasp: "#ffd27a" };
  var levelMul = (level) => 1 + 0.5 * (level - 1);
  var rangeMul = (level) => 1 + 0.12 * (level - 1);
  var towerPoint = (t) => cellCentre(t.cell.col, t.cell.row);
  var inRange = (p, q, r) => Math.hypot(p.x - q.x, p.y - q.y) <= r;
  var reach = (t) => TOWERS[t.key].range * rangeMul(t.level) * 60;
  var enemyById = (state2, id) => state2.enemies.find((e) => e.id === id);
  var pop = (state2, at, text2, colour) => {
    state2.pops.push({ x: at.x, y: at.y, text: text2, colour, life: 1.1 });
  };
  function spawnEnemy(state2, spawn) {
    const spec = ENEMIES[spawn.key];
    const scale = hpMulForWave(state2.wave) * (spawn.golden ? 3 : 1);
    const hp = Math.round(spec.hp * scale);
    state2.enemies.push({ id: state2.nextId, key: spawn.key, dist: 0, hp, maxHp: hp, slowUntil: 0, slowMul: 1, golden: spawn.golden });
    state2.nextId += 1;
  }
  function releaseSpawns(state2) {
    while (state2.spawnIndex < state2.spawns.length && state2.spawns[state2.spawnIndex].at <= state2.waveTime) {
      spawnEnemy(state2, state2.spawns[state2.spawnIndex]);
      state2.spawnIndex += 1;
    }
  }
  function pickTarget(state2, t) {
    const p = towerPoint(t);
    const r = reach(t);
    let best;
    for (const e of state2.enemies) {
      if (e.hp <= 0 || !inRange(p, pointAt(e.dist), r)) continue;
      if (!best || e.dist > best.dist) best = e;
    }
    return best;
  }
  function fire(state2, t, target) {
    const spec = TOWERS[t.key];
    const p = towerPoint(t);
    const q = pointAt(target.dist);
    const shot = { x: p.x, y: p.y, tx: q.x, ty: q.y, targetId: target.id, dmg: spec.dmg * levelMul(t.level), splash: spec.splash * 60, colour: SHOT_COLOUR[t.key] };
    state2.shots.push(shot);
  }
  function readyFire(state2, t, dt) {
    const spec = TOWERS[t.key];
    if (spec.rate <= 0) return;
    t.cooldown -= dt;
    if (t.cooldown > 0) return;
    const target = pickTarget(state2, t);
    if (!target) return;
    fire(state2, t, target);
    t.cooldown = 1 / spec.rate;
  }
  function applySlow(state2, e, p, r, factor) {
    if (!inRange(p, pointAt(e.dist), r)) return;
    e.slowUntil = state2.elapsed + SLOW_TAIL;
    e.slowMul = Math.min(e.slowMul, factor);
  }
  function brambleTick(state2, t) {
    const spec = TOWERS[t.key];
    const factor = Math.max(0.3, 1 - spec.slow - 0.1 * (t.level - 1));
    const p = towerPoint(t);
    const r = reach(t);
    for (const e of state2.enemies) applySlow(state2, e, p, r, factor);
  }
  function tickBrambles(state2) {
    for (const t of state2.towers) if (TOWERS[t.key].slow > 0) brambleTick(state2, t);
  }
  function tickTowers(state2, dt) {
    for (const t of state2.towers) readyFire(state2, t, dt);
  }
  function applyDamage(e, amount) {
    if (e.hp <= 0) return;
    e.hp -= Math.max(1, amount - ENEMIES[e.key].armor);
  }
  function hit(state2, s) {
    for (const e of state2.enemies) {
      const q = pointAt(e.dist);
      if (e.id === s.targetId) applyDamage(e, s.dmg);
      else if (s.splash > 0 && inRange({ x: s.tx, y: s.ty }, q, s.splash)) applyDamage(e, s.dmg * 0.5);
    }
  }
  function advanceShot(state2, s, dt) {
    const target = enemyById(state2, s.targetId);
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
  function rewardKill(state2, e) {
    const spec = ENEMIES[e.key];
    const bonus = e.golden ? 6 : 1;
    state2.nectar += Math.round(spec.reward * rewardMulForWave(state2.wave) * bonus);
    const at = pointAt(e.dist);
    if (e.golden) {
      state2.goldens += 1;
      pop(state2, at, "golden!", "#f2c14e");
      state2.hint = "A golden ladybird \u2014 an extra helping of nectar.";
      state2.events.push("golden");
    } else {
      state2.events.push("kill");
    }
  }
  function leak(state2, e) {
    const spec = ENEMIES[e.key];
    state2.vigor = Math.max(0, state2.vigor - spec.leak);
    pop(state2, pointAt(e.dist), `\u2212${spec.leak}`, "#d96a5a");
    state2.events.push("leak");
  }
  function tickEnemies(state2, dt) {
    const survivors = [];
    for (const e of state2.enemies) {
      if (e.hp <= 0) {
        rewardKill(state2, e);
        continue;
      }
      const slow = state2.elapsed < e.slowUntil ? e.slowMul : 1;
      e.dist += ENEMIES[e.key].speed * slow * dt;
      if (e.dist >= PATH_TILES) leak(state2, e);
      else survivors.push(e);
    }
    state2.enemies = survivors;
  }
  function tickPops(state2, dt) {
    for (const p of state2.pops) {
      p.life -= dt;
      p.y -= 22 * dt;
    }
    state2.pops = state2.pops.filter((p) => p.life > 0);
  }
  function finishWave(state2) {
    state2.nectar += WAVE_BONUS_BASE + WAVE_BONUS_PER * state2.wave;
    state2.best = Math.max(state2.best, state2.wave);
    const cleared = state2.wave;
    state2.wave += 1;
    state2.phase = "rest";
    state2.hint = `Wave ${cleared} cleared (+${WAVE_BONUS_BASE + WAVE_BONUS_PER * cleared} nectar). Ready when you are.`;
    state2.events.push("clear");
    sprinklePod(state2);
  }
  var waveCleared = (state2) => state2.spawnIndex >= state2.spawns.length && state2.enemies.length === 0;
  function step(state2, dt) {
    state2.elapsed += dt;
    if (state2.phase === "wave") {
      state2.waveTime += dt;
      releaseSpawns(state2);
      tickBrambles(state2);
      tickTowers(state2, dt);
      tickShots(state2, dt);
      tickEnemies(state2, dt);
      if (waveCleared(state2)) finishWave(state2);
    }
    tickPods(state2, dt);
    tickPops(state2, dt);
    if (state2.vigor <= 0 && state2.phase !== "lost") {
      state2.phase = "lost";
      state2.events.push("wilt");
    }
  }

  // src/main.ts
  var $ = (sel) => document.querySelector(sel);
  var canvas = $("#stage");
  var ctx2 = canvas.getContext("2d");
  var dpr = Math.min(3, window.devicePixelRatio || 1);
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var seedParam = new URLSearchParams(location.search).get("seed");
  var seed = seedParam || "seedguard";
  function readBest() {
    try {
      return Number(localStorage.getItem("seedguard.best") || "0") || 0;
    } catch {
      return 0;
    }
  }
  function saveBest(value) {
    try {
      localStorage.setItem("seedguard.best", String(value));
    } catch {
    }
  }
  function readSound() {
    try {
      return localStorage.getItem("seedguard.sound") === "1";
    } catch {
      return false;
    }
  }
  function saveSound(value) {
    try {
      localStorage.setItem("seedguard.sound", value ? "1" : "0");
    } catch {
    }
  }
  var run = 0;
  var state = newGame(seed, run, readBest());
  var view = { scale: 1, offX: 0, offY: 0 };
  function layout() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    const scale = Math.min(rect.width / W, rect.height / H);
    view = { scale, offX: (rect.width - W * scale) / 2, offY: (rect.height - H * scale) / 2 };
  }
  function paint() {
    ctx2.setTransform(1, 0, 0, 1, 0, 0);
    ctx2.fillStyle = "#a9c47f";
    ctx2.fillRect(0, 0, canvas.width, canvas.height);
    ctx2.setTransform(dpr * view.scale, 0, 0, dpr * view.scale, dpr * view.offX, dpr * view.offY);
    render(ctx2, state, reduced);
  }
  var palette = $("#palette");
  var buttons = /* @__PURE__ */ new Map();
  for (const key2 of TOWER_ORDER) {
    const spec = TOWERS[key2];
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pal";
    button.dataset.key = key2;
    button.setAttribute("aria-label", `${spec.name}: ${spec.role} Costs ${spec.cost} nectar.`);
    button.innerHTML = `<span class="pal__name">${spec.name}</span><span class="pal__cost label">${spec.cost}</span>`;
    button.addEventListener("click", () => choose(state, key2));
    palette.append(button);
    buttons.set(key2, button);
  }
  var send = $("#send");
  var grow = $("#grow");
  var dig = $("#dig");
  var over = $("#over");
  var overTitle = $("#over-title");
  var overBody = $("#over-body");
  var hint = $("#hint");
  var soundBtn = $("#sound");
  function paintSound() {
    const on2 = soundOn();
    soundBtn.setAttribute("aria-pressed", on2 ? "true" : "false");
    soundBtn.setAttribute("aria-label", on2 ? "Sound: on. Tap to mute." : "Sound: off. Tap to hear the garden.");
  }
  soundBtn.addEventListener("click", () => {
    toggle();
    saveSound(soundOn());
    paintSound();
  });
  var wanted = readSound();
  window.addEventListener("pointerdown", () => {
    if (wanted && !soundOn()) {
      enable();
      paintSound();
    }
  }, { once: true });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) resume();
  });
  paintSound();
  send.addEventListener("click", () => sendWave(state));
  grow.addEventListener("click", () => {
    if (state.inspecting) upgrade(state, state.inspecting);
  });
  dig.addEventListener("click", () => {
    if (state.inspecting) sell(state, state.inspecting);
  });
  $("#again").addEventListener("click", restart);
  function restart() {
    const best = Math.max(state.best, readBest());
    saveBest(best);
    run += 1;
    state = newGame(seed, run, best);
    over.hidden = true;
  }
  var downAt = null;
  canvas.addEventListener("pointerdown", (e) => {
    downAt = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!downAt) return;
    const held = performance.now() - downAt.t;
    const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
    const rect = canvas.getBoundingClientRect();
    downAt = null;
    if (moved > 16) return;
    if (held >= 480) return toggleRanges(state);
    tapField(state, view, e.clientX - rect.left, e.clientY - rect.top);
  });
  canvas.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
  var text = (sel, value) => {
    $(sel).textContent = value;
  };
  function refreshPalette() {
    for (const [key2, button] of buttons) {
      const spec = TOWERS[key2];
      button.setAttribute("aria-disabled", state.nectar < spec.cost ? "true" : "false");
      button.classList.toggle("pal--ready", state.placing === key2);
    }
  }
  function refreshActions() {
    const tower = state.inspecting === null ? void 0 : towerById(state, state.inspecting);
    send.textContent = `Send wave ${state.wave}`;
    send.disabled = state.phase !== "rest";
    grow.hidden = !tower || tower.level >= 4;
    dig.hidden = !tower;
    if (tower) {
      grow.textContent = `Grow \xB7 ${upgradeCost(state, tower.id)}`;
      grow.disabled = state.nectar < upgradeCost(state, tower.id);
      dig.textContent = `Dig \xB7 +${sellValue(state, tower.id)}`;
    }
  }
  function refreshOver() {
    if (state.phase !== "lost") {
      over.hidden = true;
      return;
    }
    over.hidden = false;
    overTitle.textContent = `The meadow wilted at wave ${state.wave}`;
    overBody.textContent = `Waves cleared: ${state.best}. Best so far: ${Math.max(state.best, readBest())}. Plant a new hedge and hold the line.`;
    saveBest(Math.max(state.best, readBest()));
  }
  function refreshHud() {
    text("#hud-wave", String(state.wave));
    text("#hud-nectar", String(Math.floor(state.nectar)));
    text("#hud-vigor", String(Math.ceil(state.vigor)));
    hint.textContent = state.hint;
    refreshPalette();
    refreshActions();
    refreshOver();
  }
  var last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1e3);
    last = now;
    step(state, dt);
    for (const name of state.events) effect(name);
    state.events.length = 0;
    scene(state.wave, state.vigor, state.enemies.length);
    paint();
    refreshHud();
    requestAnimationFrame(frame);
  }
  layout();
  window.addEventListener("resize", layout);
  window.addEventListener("orientationchange", layout);
  requestAnimationFrame((t) => {
    last = t;
    frame(t);
  });
})();
