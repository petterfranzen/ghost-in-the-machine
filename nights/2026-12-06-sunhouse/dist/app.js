"use strict";
(() => {
  // src/cards.ts
  var ROWS = [
    // The starting three.
    { id: "prune", name: "Prune", cost: 1, fx: { damage: 6 }, up: { damage: 9 } },
    { id: "grow", name: "Grow", cost: 1, fx: { growth: 3 }, up: { growth: 5 } },
    { id: "mulch", name: "Mulch", cost: 1, fx: { shield: 6 }, up: { shield: 9 } },
    // Plain trade-offs: cost against size.
    { id: "glare", name: "Glare", cost: 2, fx: { damage: 13 }, up: { damage: 18 } },
    { id: "canopy", name: "Canopy", cost: 2, fx: { shield: 13 }, up: { shield: 18 } },
    { id: "root", name: "Deep Root", cost: 2, fx: { growth: 6 }, up: { growth: 9 } },
    { id: "sprout", name: "Sprout", cost: 0, fx: { draw: 1 }, up: { draw: 2 } },
    // Growth payoffs (Growth halves each turn, so these want it now).
    { id: "shear", name: "Shear", cost: 1, fx: { damage: 3, hits: 2 }, up: { damage: 5 } },
    { id: "bark", name: "Bark", cost: 1, fx: { shield: 3, scaled: true }, up: { shield: 6 } },
    { id: "harvest", name: "Harvest", cost: 1, fx: { damage: 4, reap: 2 }, up: { damage: 8 } },
    // Conditional.
    { id: "brace", name: "Brace", cost: 1, fx: { shield: 4, ifStrike: 6 }, up: { shield: 6, ifStrike: 8 } },
    { id: "thornback", name: "Thornback", cost: 1, fx: { damage: 4, twiceIfShield: true }, up: { damage: 6 } },
    // Power for a price in Vitality.
    { id: "graft", name: "Thorn Graft", cost: 1, fx: { damage: 11, selfHarm: 3 }, up: { damage: 15 } },
    { id: "saptap", name: "Sap Tap", cost: 0, fx: { growth: 3, selfHarm: 2 }, up: { growth: 5 } },
    { id: "sunburn", name: "Sunburn", cost: 0, fx: { sun: 2, selfHarm: 3 }, up: { selfHarm: 1 } },
    // Compost: one use a fight.
    { id: "sunbeam", name: "Sunbeam", cost: 0, fx: { sun: 2, compost: true }, up: { sun: 3 } },
    { id: "litter", name: "Leaf Litter", cost: 0, fx: { shield: 8, compost: true }, up: { shield: 12 } },
    { id: "windfall", name: "Windfall", cost: 1, fx: { damage: 16, flat: true, compost: true }, up: { damage: 22 } },
    // Rare.
    { id: "sunflower", name: "Sunflower", cost: 1, fx: { growth: 4, draw: 1 }, up: { growth: 7 }, rare: true },
    { id: "thornwall", name: "Thornwall", cost: 2, fx: { shield: 7, scaled: true }, up: { shield: 11 }, rare: true },
    { id: "golden", name: "Golden Shears", cost: 2, fx: { damage: 8, hits: 2 }, up: { damage: 11 }, rare: true },
    { id: "photosynth", name: "Photosynthesis", cost: 0, fx: { sun: 1, draw: 1 }, up: { sun: 2 }, rare: true },
    // The plants' gift.
    { id: "weed", name: "Weed", cost: 1, fx: { compost: true }, up: {}, note: "A weed. Play it to pull it out." }
  ];
  var plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  function describe(fx, note) {
    const parts = [];
    if (note) parts.push(note);
    if (fx.sun) parts.push(`Gain ${fx.sun} Sun.`);
    if (fx.growth) parts.push(`Gain ${fx.growth} Growth.`);
    if (fx.shield !== void 0) {
      if (fx.ifStrike) parts.push(`Gain ${fx.shield} Shield, or ${fx.shield + fx.ifStrike} if the plant will strike.`);
      else parts.push(`Gain ${fx.shield}${fx.scaled ? " + Growth" : ""} Shield.`);
    }
    if (fx.reap) parts.push(`Spend all Growth: deal ${fx.damage} + ${fx.reap} per Growth spent.`);
    else if (fx.damage !== void 0) {
      const twice = (fx.hits ?? 1) > 1 ? ", twice" : "";
      parts.push(`Deal ${fx.damage}${fx.flat ? "" : " + Growth"}${twice}.`);
      if (fx.twiceIfShield) parts.push("Twice if you have Shield.");
    }
    if (fx.draw) parts.push(`Draw ${plural(fx.draw, "card", "cards")}.`);
    if (fx.selfHarm) parts.push(`Lose ${fx.selfHarm} Vitality.`);
    if (fx.compost && !note) parts.push("Compost.");
    return parts.join(" ");
  }
  function kindOf(fx) {
    if (fx.damage !== void 0) return "prune";
    if (fx.shield !== void 0) return "guard";
    if (fx.growth) return "growth";
    if (fx.sun) return "sun";
    if (fx.draw) return "draw";
    return "junk";
  }
  function toDef(row, upgraded) {
    const { cost: upCost, ...upFx } = row.up;
    const fx = upgraded ? { ...row.fx, ...upFx } : row.fx;
    return {
      ...fx,
      id: upgraded ? `${row.id}+` : row.id,
      name: upgraded ? `${row.name}+` : row.name,
      cost: upgraded && upCost !== void 0 ? upCost : row.cost,
      kind: kindOf(fx),
      rare: row.rare === true,
      upgraded,
      text: describe(fx, row.note)
    };
  }
  var canUpgradeRow = (row) => Object.keys(row.up).length > 0;
  var CARDS = Object.fromEntries(
    ROWS.flatMap((row) => [toDef(row, false), ...canUpgradeRow(row) ? [toDef(row, true)] : []]).map((d) => [d.id, d])
  );
  function upgradeOf(id) {
    if (id.endsWith("+")) return null;
    return CARDS[`${id}+`] ? `${id}+` : null;
  }
  var STARTERS = ["prune", "grow", "mulch", "weed"];
  var REWARD_POOL = ROWS.filter((r) => !r.rare && !STARTERS.includes(r.id)).map((r) => r.id);
  var RARE_POOL = ROWS.filter((r) => r.rare).map((r) => r.id);
  var STARTING_DECK = ["prune", "prune", "prune", "prune", "prune", "grow", "grow", "mulch", "mulch", "mulch"];

  // src/rng.ts
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 1831565813 >>> 0;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffle(items, rng) {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  function pick(items, rng) {
    return items[Math.floor(rng() * items.length)];
  }
  function pickN(items, n, rng) {
    return shuffle(items, rng).slice(0, n);
  }
  function hashSeed(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // src/combat.ts
  var HAND_SIZE = 5;
  var SWAPS_PER_TURN = 1;
  var fadeGrowth = (growth) => Math.floor(growth / 2);
  function makeCombat(def, deck, vitality, rng, sunBase = 3, vitalityMax = vitality) {
    const s = {
      rng,
      sunBase,
      sun: 0,
      vitality,
      vitalityMax,
      growth: 0,
      block: 0,
      draw: shuffle(deck, rng),
      hand: [],
      discard: [],
      composted: [],
      swaps: 0,
      enemy: { def, hp: def.hp, maxHp: def.hp, strength: 0, block: 0, intentIndex: 0 },
      turn: 0,
      phase: "play",
      lastPlayerHit: null,
      lastEnemyHit: null,
      pricked: 0
    };
    beginTurn(s);
    return s;
  }
  function currentIntent(s) {
    const cycle = s.enemy.def.cycle;
    return cycle[s.enemy.intentIndex % cycle.length];
  }
  function reshuffle(s) {
    s.draw = shuffle(s.discard, s.rng);
    s.discard = [];
  }
  function drawCards(s, n) {
    for (let i = 0; i < n; i += 1) {
      if (s.draw.length === 0) {
        if (s.discard.length === 0) return;
        reshuffle(s);
      }
      s.hand.push(s.draw.shift());
    }
  }
  function beginTurn(s) {
    s.turn += 1;
    s.sun = s.sunBase;
    s.block = 0;
    s.swaps = SWAPS_PER_TURN;
    s.pricked = 0;
    s.hand = [];
    drawCards(s, HAND_SIZE);
  }
  function canPlay(s, index) {
    if (s.phase !== "play") return false;
    const id = s.hand[index];
    if (!id) return false;
    return CARDS[id].cost <= s.sun;
  }
  function strikeOf(s, card) {
    if (card.damage === void 0) return { per: 0, hits: 0 };
    if (card.reap) return { per: card.damage + card.reap * s.growth, hits: 1 };
    const per = card.damage + (card.flat ? 0 : s.growth);
    const hits = (card.hits ?? 1) * (card.twiceIfShield && s.block > 0 ? 2 : 1);
    return { per, hits };
  }
  function shieldOf(s, card) {
    if (card.shield === void 0) return 0;
    let gain = card.shield + (card.scaled ? s.growth : 0);
    if (card.ifStrike && currentIntent(s).kind === "attack") gain += card.ifStrike;
    return gain;
  }
  function playCard(s, index) {
    if (!canPlay(s, index)) return false;
    const id = s.hand[index];
    const card = CARDS[id];
    s.sun -= card.cost;
    s.hand.splice(index, 1);
    s.lastPlayerHit = null;
    applyCard(s, card);
    if (card.compost) s.composted.push(id);
    else s.discard.push(id);
    return true;
  }
  function applyCard(s, card) {
    if (card.sun) s.sun += card.sun;
    if (card.growth) s.growth += card.growth;
    if (card.shield !== void 0) s.block += shieldOf(s, card);
    if (card.damage !== void 0) prune(s, card);
    if (card.draw) drawCards(s, card.draw);
    if (card.selfHarm) loseVitality(s, card.selfHarm);
  }
  function loseVitality(s, amount) {
    s.vitality = Math.max(0, s.vitality - amount);
    if (s.vitality <= 0 && s.phase === "play") s.phase = "lost";
  }
  function prune(s, card) {
    const { per, hits } = strikeOf(s, card);
    if (card.reap) s.growth = 0;
    const report = { dealt: 0, absorbed: 0 };
    const thorns = currentIntent(s).kind === "bristle" ? currentIntent(s).value : 0;
    for (let hit = 0; hit < hits; hit += 1) {
      const absorbed = Math.min(s.enemy.block, per);
      const dealt = per - absorbed;
      s.enemy.block -= absorbed;
      s.enemy.hp = Math.max(0, s.enemy.hp - dealt);
      report.dealt += dealt;
      report.absorbed += absorbed;
      if (thorns) {
        s.pricked += thorns;
        loseVitality(s, thorns);
      }
    }
    s.lastPlayerHit = report;
    if (s.enemy.hp <= 0) s.phase = "won";
  }
  function swapCard(s, index) {
    if (s.phase !== "play" || s.swaps <= 0) return null;
    const id = s.hand[index];
    if (!id) return null;
    s.swaps -= 1;
    s.hand.splice(index, 1);
    s.discard.push(id);
    drawCards(s, 1);
    return id;
  }
  function endTurn(s) {
    if (s.phase !== "play") return;
    s.discard.push(...s.hand);
    s.hand = [];
    s.lastPlayerHit = null;
    s.growth = fadeGrowth(s.growth);
    resolveEnemy(s);
    if (s.phase !== "play") return;
    beginTurn(s);
  }
  function resolveEnemy(s) {
    const intent = currentIntent(s);
    s.enemy.block = 0;
    s.lastEnemyHit = null;
    applyIntent(s, intent);
    s.enemy.intentIndex = (s.enemy.intentIndex + 1) % s.enemy.def.cycle.length;
  }
  function applyIntent(s, intent) {
    if (intent.kind === "attack") return bite(s, intent);
    if (intent.kind === "grow") {
      s.enemy.strength += intent.value;
      return;
    }
    if (intent.kind === "block") {
      s.enemy.block += intent.value;
      return;
    }
    if (intent.kind === "spread") {
      s.discard.push("weed");
      return;
    }
    if (intent.kind === "heal") s.enemy.hp = Math.min(s.enemy.maxHp, s.enemy.hp + intent.value);
  }
  function bite(s, intent) {
    const incoming = intent.value + s.enemy.strength;
    const absorbed = Math.min(s.block, incoming);
    const dealt = incoming - absorbed;
    s.block -= absorbed;
    s.lastEnemyHit = { dealt, absorbed };
    loseVitality(s, dealt);
  }

  // src/enemies.ts
  var A = (value) => ({ kind: "attack", value });
  var G = (value) => ({ kind: "grow", value });
  var B = (value) => ({ kind: "block", value });
  var S = () => ({ kind: "spread", value: 1 });
  var H = (value) => ({ kind: "heal", value });
  var T = (value) => ({ kind: "bristle", value });
  var HEAVY_STRIKE = 16;
  var ROWS2 = [
    { id: "aphid", name: "Aphid Nymph", hp: 34, tier: 1, art: "aphid", cycle: [A(7), S(), A(7)] },
    { id: "hopper", name: "Leafhopper", hp: 38, tier: 1, art: "hopper", cycle: [A(6), G(2), A(6)] },
    { id: "nettle", name: "Nettle", hp: 36, tier: 1, art: "nettle", cycle: [T(3), A(11), A(5)] },
    { id: "thistle", name: "Thistle", hp: 64, tier: 2, art: "thistle", cycle: [G(2), A(10), B(12)] },
    { id: "mildew", name: "Mildew Patch", hp: 58, tier: 2, art: "mildew", cycle: [S(), H(8), A(13)] },
    { id: "vine", name: "Creeper Vine", hp: 56, tier: 2, art: "vine", cycle: [G(3), A(7), A(7)] },
    { id: "bramble", name: "Bramble", hp: 66, tier: 2, art: "bramble", cycle: [A(5), A(18), B(8)] },
    { id: "queen", name: "Aphid Queen", hp: 86, tier: 3, art: "queen", cycle: [A(10), G(2), S(), A(10)] },
    { id: "dodder", name: "Dodder", hp: 90, tier: 3, art: "dodder", cycle: [T(4), G(3), A(14)] },
    { id: "hogweed", name: "Giant Hogweed", hp: 86, tier: 3, art: "hogweed", cycle: [A(6), A(20), H(8)] },
    { id: "blight", name: "Blight Bloom", hp: 120, tier: 4, art: "blight", cycle: [A(11), G(3), T(4), A(18), H(10)] },
    { id: "fig", name: "Strangler Fig", hp: 124, tier: 4, art: "fig", cycle: [G(2), A(10), B(14), A(20)] }
  ];
  var ENEMIES = Object.fromEntries(ROWS2.map((e) => [e.id, e]));
  var BY_TIER = {
    1: ROWS2.filter((e) => e.tier === 1).map((e) => e.id),
    2: ROWS2.filter((e) => e.tier === 2).map((e) => e.id),
    3: ROWS2.filter((e) => e.tier === 3).map((e) => e.id),
    4: ROWS2.filter((e) => e.tier === 4).map((e) => e.id)
  };

  // src/map.ts
  var CHOICE_ROWS = 7;
  var FIRST_SHOP_ROW = 2;
  function typesFor(row, width, rng) {
    if (row < FIRST_SHOP_ROW) return Array.from({ length: width }, () => "fight");
    const bag = ["fight", "fight", "shop", "tough", "rest", "rest", "tough"];
    const out = [];
    for (const type of shuffle(bag, rng)) {
      if (out.length === width) break;
      if (!out.includes(type)) out.push(type);
    }
    while (out.length < width) out.push("fight");
    if (!out.some((t) => t === "fight" || t === "tough")) out[Math.floor(rng() * width)] = "fight";
    return out;
  }
  var tierFor = (row, type) => {
    if (type === "final") return 4;
    if (type === "tough") return 3;
    return row < 3 ? 1 : 2;
  };
  function linkRows(width, below) {
    if (below === 1) return Array.from({ length: width }, (_, col) => [col, 0]);
    if (below > width) {
      return Array.from({ length: width }, (_, col) => [[col, col], [col, col + 1]]).flat();
    }
    const fork = Math.floor(width / 2);
    const edges = [];
    for (let col = 0; col < width; col += 1) {
      if (col === fork) edges.push([col, 0], [col, 1]);
      else edges.push([col, col < fork ? 0 : 1]);
    }
    return edges;
  }
  function generateMap(seed) {
    const rng = mulberry32((seed ^ 388821) >>> 0);
    const start = rng() < 0.5 ? 2 : 3;
    const widths = Array.from({ length: CHOICE_ROWS }, (_, row) => row % 2 === 0 ? start : 5 - start);
    const rows = widths.map((width, row) => typesFor(row, width, rng).map((type, col) => ({ id: `${row}-${col}`, row, col, type, enemy: null, next: [] })));
    const finalRow = CHOICE_ROWS;
    rows.push([{ id: `${finalRow}-0`, row: finalRow, col: 0, type: "final", enemy: pick(BY_TIER[4], rng), next: [] }]);
    for (let row = 0; row < finalRow; row += 1) {
      const here = rows[row];
      const below = rows[row + 1];
      for (const [from, to] of linkRows(here.length, below.length)) here[from].next.push(below[to].id);
      here.forEach((n) => n.next.sort());
    }
    for (const row of rows) {
      for (const n of row) {
        if (n.type !== "shop") continue;
        for (const id of n.next) {
          const child = rows[n.row + 1].find((m) => m.id === id);
          if (child.type === "shop") child.type = "fight";
        }
      }
    }
    if (!rows.flat().some((n) => n.type === "shop")) {
      const near = (n) => [
        ...n.next.map((id) => rows[n.row + 1].find((m) => m.id === id)),
        ...(rows[n.row - 1] ?? []).filter((m) => m.next.includes(n.id))
      ];
      const spots = rows.slice(FIRST_SHOP_ROW, CHOICE_ROWS - 1).flat().filter((n) => n.type === "fight" && rows[n.row].filter((m) => m.type === "fight" || m.type === "tough").length > 1).filter((n) => near(n).every((m) => m.type !== "shop"));
      if (spots.length) pick(spots, rng).type = "shop";
    }
    let previousEnemy = "";
    for (const n of rows.flat()) {
      if (n.type !== "fight" && n.type !== "tough") continue;
      const pool = BY_TIER[tierFor(n.row, n.type)];
      const fresh = pool.filter((id) => id !== previousEnemy);
      n.enemy = pick(fresh.length ? fresh : pool, rng);
      previousEnemy = n.enemy;
    }
    return { rows };
  }
  function nodeById(map, id) {
    const row = Number(id.split("-")[0]);
    return map.rows[row]?.find((n) => n.id === id);
  }
  function choicesFrom(map, at) {
    if (at === null) return map.rows[0];
    const node = nodeById(map, at);
    if (!node) return [];
    return node.next.map((id) => nodeById(map, id));
  }

  // src/run.ts
  var VITALITY_MAX = 70;
  var BLOOM_GROWTH = 12;
  var BLOOM_SUN = 4;
  var REST_HEAL = 0.3;
  var SEEDS_FIGHT = 11;
  var SEEDS_TOUGH = 24;
  var PRICE_COMMON = 15;
  var PRICE_RARE = 28;
  var PRICE_REMOVE = 20;
  function newRun(seed) {
    return {
      seed,
      rng: mulberry32(seed),
      map: generateMap(seed),
      at: null,
      path: [],
      deck: [...STARTING_DECK],
      vitality: VITALITY_MAX,
      vitalityMax: VITALITY_MAX,
      seeds: 0,
      rewards: [],
      shop: null
    };
  }
  var currentNode = (run2) => run2.at ? nodeById(run2.map, run2.at) ?? null : null;
  var nextChoices = (run2) => choicesFrom(run2.map, run2.at);
  var stepNumber = (run2) => run2.at === null ? 0 : currentNode(run2).row + 1;
  var totalSteps = (run2) => run2.map.rows.length;
  function enterNode(run2, id) {
    const node = nextChoices(run2).find((n) => n.id === id);
    if (!node) return null;
    run2.at = id;
    run2.path.push(id);
    run2.rewards = [];
    run2.shop = node.type === "shop" ? openShop(run2.rng) : null;
    return node;
  }
  function enemyFor(node) {
    return ENEMIES[node.enemy];
  }
  function offerRewards(rng, tough) {
    if (tough || rng() < 0.12) return shuffle([...pickN(REWARD_POOL, 2, rng), pick(RARE_POOL, rng)], rng);
    return pickN(REWARD_POOL, 3, rng);
  }
  var seedsFor = (node, rng) => (node.type === "tough" ? SEEDS_TOUGH : SEEDS_FIGHT) + Math.floor(rng() * 5);
  function winFight(run2, vitality) {
    const node = currentNode(run2);
    run2.vitality = vitality;
    const seeds = seedsFor(node, run2.rng);
    run2.seeds += seeds;
    run2.rewards = node.type === "final" ? [] : offerRewards(run2.rng, node.type === "tough");
    return seeds;
  }
  function takeReward(run2, id) {
    if (id !== null && run2.rewards.includes(id)) run2.deck.push(id);
    run2.rewards = [];
  }
  var restHealAmount = (run2) => Math.round(run2.vitalityMax * REST_HEAL);
  function restHeal(run2) {
    const before = run2.vitality;
    run2.vitality = Math.min(run2.vitalityMax, run2.vitality + restHealAmount(run2));
    return run2.vitality - before;
  }
  function upgradeCard(run2, deckIndex) {
    const id = run2.deck[deckIndex];
    const up = id ? upgradeOf(id) : null;
    if (!up) return false;
    run2.deck[deckIndex] = up;
    return true;
  }
  function openShop(rng) {
    const commons = pickN(REWARD_POOL, 3, rng).map((id) => ({ id, price: PRICE_COMMON, sold: false }));
    const rare = { id: pick(RARE_POOL, rng), price: PRICE_RARE, sold: false };
    return { stock: [...commons, rare], removed: false };
  }
  function canBuy(run2, index) {
    const item = run2.shop?.stock[index];
    return !!item && !item.sold && run2.seeds >= item.price;
  }
  function buyCard(run2, index) {
    if (!canBuy(run2, index)) return false;
    const item = run2.shop.stock[index];
    run2.seeds -= item.price;
    item.sold = true;
    run2.deck.push(item.id);
    return true;
  }
  var canRemove = (run2) => !!run2.shop && !run2.shop.removed && run2.seeds >= PRICE_REMOVE && run2.deck.length > 5;
  function removeCard(run2, deckIndex) {
    if (!canRemove(run2) || !run2.deck[deckIndex]) return false;
    run2.seeds -= PRICE_REMOVE;
    run2.shop.removed = true;
    run2.deck.splice(deckIndex, 1);
    return true;
  }
  function checkBloom(combat2) {
    if (combat2.sunBase >= BLOOM_SUN || combat2.growth < BLOOM_GROWTH) return false;
    combat2.sunBase = BLOOM_SUN;
    return true;
  }
  function deckCounts(deck) {
    const counts = /* @__PURE__ */ new Map();
    deck.forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1));
    return [...counts].sort((a, b) => CARDS[a[0]].name.localeCompare(CARDS[b[0]].name));
  }

  // src/glossary.ts
  var KEYWORDS = {
    Sun: "Pays for cards. You get 3 at the start of each turn; what you do not spend is lost.",
    Vitality: "Your health for the whole run. It carries from bed to bed. At zero the run wilts.",
    Shield: "Soaks up a strike before your Vitality does. It falls away at the start of your next turn.",
    Growth: `Adds to every hit you deal. It halves when your turn ends, so spend it while it is big. ${BLOOM_GROWTH} at once opens a sunflower: +1 Sun a turn for the rest of the fight.`,
    Compost: "One use: once played, the card is gone until this fight ends.",
    Strength: "The plant's own growth: added to each of its strikes, for good.",
    Weed: "The plant sowed it into your deck for this fight. It does nothing; pay 1 Sun to pull it out.",
    Seeds: "Earned by winning fights. Spend them at a seed shop."
  };
  var KEYWORD_ORDER = ["Sun", "Shield", "Growth", "Vitality", "Compost", "Weed"];
  function keywordsIn(text) {
    return KEYWORD_ORDER.filter((k) => new RegExp(`\\b${k}\\b`, "i").test(text)).map((k) => [k, KEYWORDS[k]]);
  }
  function cardTip(card) {
    const cost = card.cost === 0 ? "Free to play." : `Costs ${card.cost} Sun.`;
    return { title: card.name, body: `${cost} ${card.text}`, keywords: keywordsIn(`Sun ${card.text}`) };
  }
  var cardTipById = (id) => cardTip(CARDS[id]);
  var STAT_TITLE = {
    vitality: "Vitality",
    sun: "Sun",
    growth: "Growth",
    shield: "Shield",
    seeds: "Seeds"
  };
  function statTip(stat2) {
    return { title: STAT_TITLE[stat2], body: KEYWORDS[STAT_TITLE[stat2]] };
  }
  function intentSummary(intent, strength) {
    switch (intent.kind) {
      case "attack": {
        const hit = intent.value + strength;
        return hit >= HEAVY_STRIKE ? `Heavy strike: ${hit}` : `Strike: ${hit}`;
      }
      case "grow":
        return `Grow: +${intent.value} Strength`;
      case "block":
        return `Harden: ${intent.value} shield`;
      case "heal":
        return `Heal: ${intent.value}`;
      case "bristle":
        return `Bristle: ${intent.value} per hit`;
      default:
        return "Sow a weed";
    }
  }
  function intentTip(intent, strength) {
    const hit = intent.value + strength;
    const bodies = {
      attack: `When you end your turn it strikes for ${hit}. Shield soaks it first. ${hit >= HEAVY_STRIKE ? "A heavy one: shield up now." : "Small enough to take if you can finish it fast."}`,
      grow: `It gains ${intent.value} Strength for good: every strike after this hits harder. Race it down before it gets big.`,
      block: `It hardens ${intent.value} shield for your next turn and does not strike. A safe turn to build Growth or keep Shield cards for later.`,
      heal: `It heals ${intent.value} and does not strike. Hit hard now, or a safe turn to set up.`,
      bristle: `Its thorns are out this turn: every hit you deal pricks you for ${intent.value} Vitality. It will not strike, so grow and shield instead of pruning.`,
      spread: "It sows a Weed into your discard pile and does not strike. A safe turn to set up."
    };
    const keywords = [["Strength", KEYWORDS.Strength]];
    if (intent.kind === "attack") keywords.unshift(["Shield", KEYWORDS.Shield]);
    if (intent.kind === "spread") keywords.unshift(["Weed", KEYWORDS.Weed]);
    return { title: intentSummary(intent, strength), body: bodies[intent.kind], keywords };
  }
  var BED_INFO = {
    fight: { title: "Fight", body: "A plant to prune back. Win seeds and a choice of three cards." },
    tough: { title: "Tough fight", body: "A bigger plant. Win about twice the seeds and a card choice that always holds a rare card." },
    rest: { title: "Rest bed", body: `Rest in the shade to heal ${Math.round(REST_HEAL * 100)}% of your Vitality, or tend one card to upgrade it for good.` },
    shop: { title: "Seed shop", body: `Spend seeds on new cards, or pay ${PRICE_REMOVE} to take one card out of your deck.` },
    final: { title: "Final bed", body: "The oldest plant in the greenhouse. Clear it and the run is in bloom." }
  };

  // src/intro.ts
  var INTRO_KEY = "sunhouse.intro.v1";
  var INTRO_STEPS = [
    { target: "sun", title: "Sun", body: "Sun pays for cards. You get 3 each turn, and the number in a card\u2019s corner is its cost. Unspent Sun is lost." },
    { target: "vitality", title: "Vitality", body: "Your health for the whole run. It carries from bed to bed. Reach zero and the run wilts." },
    { target: "shield", title: "Shield", body: "Shield soaks up the plant\u2019s strike before your Vitality does. It falls away when your next turn starts." },
    { target: "growth", title: "Growth", body: "Growth adds to every hit you deal. It halves when your turn ends, so build it and spend it in the same turn." },
    { target: "intent", title: "The plant\u2019s next move", body: "This is what the plant does when you end your turn. A strike? Shield up. Growing? Race it. Hardening or bristling? A safe turn to grow." },
    { target: "hand", title: "Your cards", body: "Tap a card to play it. Hold it, hover it or focus it to read it. Swipe one down to swap it, once a turn. Then End Turn." }
  ];
  function getStorage(source) {
    try {
      return source() ?? null;
    } catch {
      return null;
    }
  }
  function introSeen(storage2) {
    if (!storage2) return false;
    try {
      return storage2.getItem(INTRO_KEY) === "1";
    } catch {
      return false;
    }
  }
  function markIntroSeen(storage2) {
    if (!storage2) return false;
    try {
      storage2.setItem(INTRO_KEY, "1");
      return true;
    } catch {
      return false;
    }
  }

  // src/motion.ts
  var DRIFT_STEP = 4e-3;
  var driftStep = (drift2, reduced2) => reduced2 ? drift2 : (drift2 + DRIFT_STEP) % 1;

  // src/render.ts
  var esc = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  var kindLabel = { sun: "sun", growth: "grow", prune: "prune", guard: "shield", draw: "dig", junk: "weed" };
  var LONG_NAME = 11;
  var softHyphenate = (name) => name.split(" ").map((w) => w.length >= 12 ? `${w.slice(0, 5)}\xAD${w.slice(5)}` : w).join(" ");
  function cardHtml(card, opts = {}) {
    let data = ` data-id="${esc(card.id)}"`;
    if (opts.index !== void 0) data = ` data-i="${opts.index}"`;
    if (opts.deck !== void 0) data = ` data-deck="${opts.deck}"`;
    const classes = ["card"];
    if (card.rare) classes.push("card--rare");
    if (card.upgraded) classes.push("card--up");
    if (card.kind === "junk") classes.push("card--junk");
    if (opts.ready === false) classes.push("card--dim");
    if (opts.shake) classes.push("shake");
    const nameClass = card.name.length >= LONG_NAME ? "card__name card__name--long" : "card__name";
    const price = opts.price ? `<span class="card__price">${esc(opts.price)}</span>` : "";
    const label = `${card.name}. Costs ${card.cost} Sun. ${card.text}${opts.price ? ` ${opts.price}.` : ""}`;
    return `<button class="${classes.join(" ")}" type="button"${data} data-tip="card:${esc(card.id)}"${opts.disabled ? " disabled" : ""} aria-label="${esc(label)}">
    <span class="card__top"><span class="card__cost" aria-hidden="true">${card.cost}</span><span class="card__kind">${kindLabel[card.kind]}</span></span>
    <span class="${nameClass}">${esc(softHyphenate(card.name))}</span>
    <span class="card__text">${esc(card.text)}</span>${price}
  </button>`;
  }
  var PETALS = [0, 60, 120, 180, 240, 300];
  function bloom(body, flower, centre) {
    const petals = PETALS.map((a) => `<ellipse cx="50" cy="26" rx="10" ry="16" fill="${flower}" transform="rotate(${a} 50 50)"/>`).join("");
    return `${petals}<circle cx="50" cy="50" r="13" fill="${centre}"/><rect x="47" y="58" width="6" height="30" rx="3" fill="${body}"/>`;
  }
  var ART = {
    aphid: () => `<circle cx="52" cy="52" r="20" fill="#8bc46a"/><circle cx="40" cy="40" r="5" fill="#5a8f42"/><path d="M40 34 L30 24 M64 34 L74 24" stroke="#3f7038" stroke-width="3" fill="none"/>`,
    hopper: () => `<ellipse cx="52" cy="50" rx="24" ry="16" fill="#a9d07f"/><circle cx="30" cy="46" r="9" fill="#7fb35a"/><path d="M46 64 L38 80 M58 64 L66 80" stroke="#5a8f42" stroke-width="3" fill="none"/>`,
    nettle: () => `<path d="M50 90 L50 30" stroke="#4f7d3a" stroke-width="5"/><path d="M50 40 L28 26 L34 46 Z M50 40 L72 26 L66 46 Z M50 60 L26 50 L36 68 Z M50 60 L74 50 L64 68 Z" fill="#6c9e4c"/><path d="M30 30 l-4 -3 M70 30 l4 -3 M28 52 l-5 -1 M72 52 l5 -1" stroke="#2f5426" stroke-width="2"/>`,
    thistle: () => bloom("#5a8f42", "#a874c9", "#f0d27a"),
    mildew: () => `<ellipse cx="50" cy="44" rx="30" ry="20" fill="#bfc3ad"/><ellipse cx="50" cy="60" rx="24" ry="16" fill="#d6d8c8"/><circle cx="40" cy="40" r="4" fill="#9a9e88"/><circle cx="60" cy="46" r="4" fill="#9a9e88"/>`,
    vine: () => `<path d="M20 78 C40 70 30 44 48 40 C68 36 60 20 74 18" stroke="#5a8f42" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="48" cy="40" r="8" fill="#8bc46a"/><circle cx="74" cy="18" r="7" fill="#8bc46a"/>`,
    bramble: () => `<path d="M18 80 C30 40 70 60 82 22" stroke="#7a4b5c" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M34 56 l-8 -6 M50 52 l2 -10 M66 42 l8 2 M42 66 l6 8" stroke="#5a3344" stroke-width="3"/><circle cx="82" cy="22" r="8" fill="#5b2a4a"/><circle cx="74" cy="28" r="6" fill="#6e3a5c"/>`,
    queen: () => `<circle cx="52" cy="54" r="26" fill="#6f9c4a"/><path d="M32 30 L40 18 L52 30 L64 18 L72 30 Z" fill="#f0b429"/><circle cx="42" cy="48" r="5" fill="#3f7038"/><circle cx="62" cy="48" r="5" fill="#3f7038"/>`,
    dodder: () => `<path d="M14 70 C30 20 50 90 62 40 S86 30 88 60" stroke="#e39a3b" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M22 50 C40 70 56 20 80 46" stroke="#f0b459" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="62" cy="40" r="6" fill="#fff1d6"/><circle cx="30" cy="40" r="5" fill="#fff1d6"/>`,
    hogweed: () => `<rect x="47" y="40" width="6" height="52" rx="3" fill="#5a8f42"/><path d="M50 40 L20 22 M50 40 L35 14 M50 40 L50 10 M50 40 L65 14 M50 40 L80 22" stroke="#5a8f42" stroke-width="3"/><g fill="#f4f1e0"><circle cx="20" cy="22" r="8"/><circle cx="35" cy="14" r="8"/><circle cx="50" cy="10" r="8"/><circle cx="65" cy="14" r="8"/><circle cx="80" cy="22" r="8"/></g>`,
    blight: () => bloom("#5a3f6b", "#7b4a8f", "#e0b84d"),
    fig: () => `<path d="M30 92 C26 60 40 40 36 14 M50 92 C52 64 46 40 54 12 M70 92 C76 60 60 40 66 14" stroke="#7c5a3a" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M30 60 C44 52 56 66 70 56 M34 36 C46 30 56 42 66 34" stroke="#9a7650" stroke-width="4" fill="none"/><ellipse cx="50" cy="16" rx="22" ry="12" fill="#5a8f42"/>`
  };
  var enemyArt = (id) => `<svg viewBox="0 0 100 100" aria-hidden="true">${(ART[id] ?? ART.aphid)()}</svg>`;
  var butterfly = () => `<span class="butterfly" aria-hidden="true">
  <svg viewBox="0 0 32 24"><ellipse class="wing" cx="9" cy="12" rx="8" ry="10" fill="#eaa327"/>
  <ellipse class="wing" cx="23" cy="12" rx="8" ry="10" fill="#f0b429"/>
  <rect x="15" y="4" width="2" height="16" rx="1" fill="#4a4a3a"/></svg></span>`;
  var ICON = {
    attack: '<path d="M4 20 L16 8 M12 4 L20 12 M14 6 L18 2 L22 6 L18 10" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    grow: '<path d="M12 22 V10 M12 14 C6 14 4 10 4 6 C9 6 12 9 12 14 M12 11 C12 6 15 3 20 3 C20 8 17 11 12 11" stroke="currentColor" stroke-width="2" fill="none"/>',
    block: '<path d="M12 2 L20 6 V12 C20 17 16 20 12 22 C8 20 4 17 4 12 V6 Z" stroke="currentColor" stroke-width="2" fill="none"/>',
    heal: '<path d="M12 5 V19 M5 12 H19" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
    bristle: '<circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 1 V5 M12 19 V23 M1 12 H5 M19 12 H23 M4 4 L7 7 M17 17 L20 20 M20 4 L17 7 M4 20 L7 17" stroke="currentColor" stroke-width="2"/>',
    spread: '<path d="M6 20 C8 12 10 10 12 4 C14 10 16 12 18 20 M12 4 V22" stroke="currentColor" stroke-width="2" fill="none"/>',
    fight: '<path d="M12 22 V8 M12 12 C7 12 5 8 5 4 C10 4 12 8 12 12 M12 10 L17 5 M16 9 L20 8" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
    tough: '<path d="M12 22 V9 M6 6 L12 9 L18 6 M8 2 L12 6 L16 2 M9 14 L5 12 M15 14 L19 12" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="12" cy="7" r="2.5" fill="currentColor"/>',
    rest: '<path d="M3 14 H21 M5 14 V19 M19 14 V19 M6 14 C6 8 18 8 18 14" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 3 C10 6 14 6 12 9" stroke="currentColor" stroke-width="1.6" fill="none"/>',
    shop: '<path d="M6 3 H18 V21 H6 Z" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="12" cy="10" r="3" fill="currentColor"/><path d="M9 16 H15" stroke="currentColor" stroke-width="2"/>',
    final: '<path d="M3 21 V11 C3 5 21 5 21 11 V21 Z M12 5 V21 M3 13 H21" stroke="currentColor" stroke-width="2" fill="none"/>'
  };
  var icon = (name, cls = "icon") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[name] ?? ""}</svg>`;
  function enemyPanel(view2) {
    const combat2 = view2.combat;
    const e = combat2.enemy;
    const intent = currentIntent(combat2);
    const pct = Math.round(e.hp / e.maxHp * 100);
    const shield = e.block > 0 ? `<span class="enemy__shield" aria-label="shield ${e.block}">${icon("block", "icon icon--sm")} ${e.block}</span>` : "";
    const strength = e.strength > 0 ? `<span class="enemy__strength chip" data-tip="kw:Strength">+${e.strength} strength</span>` : "";
    const float2 = view2.float && view2.float.where === "enemy" ? `<span class="float" data-float>${esc(view2.float.text)}</span>` : "";
    const heavy = intent.kind === "attack" && intent.value + e.strength >= HEAVY_STRIKE ? " intent--heavy" : "";
    return `<section class="field">${butterfly()}<div class="enemy${view2.enemyPulse ? " pulse" : ""}">
    <div class="enemy__art">${enemyArt(e.def.art)}</div>
    <div class="enemy__name">${esc(e.def.name)} ${strength}</div>
    <div class="enemy__hp"><span class="enemy__label">${e.hp}/${e.maxHp}</span>${shield}<span class="enemy__bar"><span class="enemy__fill" style="width:${pct}%"></span></span></div>
    <button class="intent intent--${intent.kind}${heavy}" type="button" data-tip="intent" data-coach="intent" aria-label="Next move: ${esc(intentSummary(intent, e.strength))}. Tap to read.">
      ${icon(intent.kind === "attack" ? "attack" : intent.kind, "icon")}<span>${esc(intentSummary(intent, e.strength))}</span><span class="intent__q" aria-hidden="true">?</span>
    </button>
    ${float2}</div></section>`;
  }
  var pulseClass = (name, pulse2) => pulse2.includes(name) ? " pulse" : "";
  function stat(value, name, key, pulse2) {
    return `<button class="stat stat--${key}${pulseClass(`stat--${key}`, pulse2)}" type="button" data-tip="stat:${key}" data-coach="${key}" aria-label="${name}: ${value.replace(/<[^>]+>/g, "")}. Tap to read.">
    <span class="stat__value">${value}</span><span class="stat__name">${name}</span></button>`;
  }
  function statsRow(view2) {
    const c = view2.combat;
    const float2 = view2.float && view2.float.where === "self" ? `<span class="float float--self" data-float>${esc(view2.float.text)}</span>` : "";
    return `<section class="stats">
    ${stat(`${c.vitality}<small>/${c.vitalityMax}</small>`, "Vitality", "vitality", view2.pulse)}
    ${stat(`${c.sun}${c.sunBase > 3 ? "<small> \u{1F33B}</small>" : ""}`, "Sun", "sun", view2.pulse)}
    ${stat(`${c.growth}`, "Growth", "growth", view2.pulse)}
    ${stat(`${c.block}`, "Shield", "shield", view2.pulse)}
    ${float2}
  </section>`;
  }
  function handRow(view2) {
    const c = view2.combat;
    const cards = c.hand.map((id, i) => cardHtml(CARDS[id], { index: i, ready: CARDS[id].cost <= c.sun, shake: view2.shake === i })).join("");
    return `<section class="hand" data-hand data-coach="hand" aria-label="Your hand">${cards}</section>`;
  }
  function hud(view2, title) {
    const run2 = view2.run;
    return `<header class="hud"><div class="hud__title">${esc(title)}</div>
    <div class="hud__right"><span class="hud__chip">Step ${Math.max(1, stepNumber(run2))} / ${totalSteps(run2)}</span>
    <span class="hud__chip" data-tip="stat:seeds">${run2.seeds} seeds</span>
    <button class="hud__btn" type="button" data-deck-list aria-label="Your deck, ${run2.deck.length} cards">Deck ${run2.deck.length}</button>
    <button class="hud__btn" type="button" data-help aria-label="How to play">?</button></div></header>`;
  }
  function combatScreen(view2) {
    const c = view2.combat;
    const how = view2.finePointer ? "drag one down or press S to swap" : "swipe one down to swap";
    const swapHint = c.swaps > 0 ? `${how}${SWAPS_PER_TURN > 1 ? ` (${SWAPS_PER_TURN})` : ""}` : "swap used";
    return `${hud(view2, "Sunhouse")}${enemyPanel(view2)}${statsRow(view2)}
  ${handRow(view2)}
  <p class="hint">${view2.finePointer ? "Hover" : "Hold"} a card to read it \xB7 ${swapHint}</p>
  <footer class="bar">
    <button class="pile" type="button" data-pile="draw" aria-label="Draw pile, ${c.draw.length} cards">Draw ${c.draw.length}</button>
    <button class="end" type="button" data-end>End Turn</button>
    <button class="pile" type="button" data-pile="discard" aria-label="Spent pile, ${c.discard.length} cards">Spent ${c.discard.length}</button>
  </footer>`;
  }
  var ROW_H = 68;
  function mapScreen(view2) {
    const run2 = view2.run;
    const rows = run2.map.rows;
    const open = new Set(nextChoices(run2).map((n) => n.id));
    const past = new Set(run2.path);
    const height = rows.length * ROW_H;
    const pos = (n) => [(n.col + 0.5) / rows[n.row].length * 100, n.row * ROW_H + ROW_H / 2];
    const lines = [];
    rows.flat().forEach((n) => n.next.forEach((id) => {
      const to = rows.flat().find((m) => m.id === id);
      const [x1, y1] = pos(n);
      const [x2, y2] = pos(to);
      const cls = past.has(n.id) && past.has(id) ? "taken" : n.id === run2.at && open.has(id) ? "open" : "";
      lines.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`);
    }));
    const nodes = rows.flat().map((n) => {
      const [x, y] = pos(n);
      const state = n.id === run2.at ? "here" : open.has(n.id) ? "open" : past.has(n.id) ? "past" : n.row <= stepNumber(run2) - 1 ? "gone" : "ahead";
      const info = BED_INFO[n.type];
      const where = state === "here" ? "you are here" : state === "open" ? "you can go here" : state === "past" ? "visited" : state === "ahead" ? "ahead" : "passed by";
      const sel = view2.selected === n.id ? " is-selected" : "";
      return `<button class="bed bed--${n.type} is-${state}${sel}" type="button" data-node="${n.id}" style="left:${x}%;top:${y}px"
      ${state === "open" ? "" : "disabled"} data-tip="bed:${n.type}" aria-label="Step ${n.row + 1}: ${info.title}, ${where}">${icon(n.type)}</button>`;
    }).join("");
    const short = { fight: "Fight", tough: "Tough", rest: "Rest", shop: "Shop", final: "Final" };
    const legend = Object.keys(short).map((t) => `<span class="legend__label bed--${t}" data-tip="bed:${t}">${icon(t, "icon icon--sm")}${short[t]}</span>`).join("");
    return `${hud(view2, "Sunhouse")}
  <div class="legend">${legend}</div>
  <section class="map-scroll" data-map-scroll><div class="map" style="height:${height}px">
    <svg class="map__paths" viewBox="0 0 100 ${height}" preserveAspectRatio="none" aria-hidden="true">${lines.join("")}</svg>
    ${nodes}</div></section>
  ${mapPanel(view2)}`;
  }
  function mapPanel(view2) {
    const run2 = view2.run;
    const node = view2.selected ? nextChoices(run2).find((n) => n.id === view2.selected) : void 0;
    const vit = `<span class="panel__vit">Vitality ${run2.vitality}/${run2.vitalityMax}</span>`;
    if (!node) {
      const first = run2.at === null ? "Your path through the greenhouse. " : "";
      return `<footer class="panel" aria-live="polite"><p>${first}Pick one of the glowing beds; the lines show where each one leads. ${vit}</p></footer>`;
    }
    const info = BED_INFO[node.type];
    const plant = node.enemy ? `<strong>${esc(ENEMIES[node.enemy].name)}</strong>, ${ENEMIES[node.enemy].hp} health. ` : "";
    return `<footer class="panel" aria-live="polite"><h2>${icon(node.type, "icon icon--sm")} ${esc(info.title)}</h2>
    <p>${plant}${esc(info.body)} ${vit}</p>
    <button class="primary" type="button" data-go>Go to this bed</button></footer>`;
  }
  function overlay(inner, extra = "") {
    return `<div class="overlay" role="dialog" aria-modal="true" ${extra}>${inner}</div>`;
  }
  var startScreen = () => overlay(`<h1>Sunhouse</h1>
  <p>Walk a winding path of greenhouse beds. Prune back the plants that have run wild, gather seeds, grow your deck, and clear the final bed.</p>
  <button class="primary" type="button" data-start>Enter the greenhouse</button>`);
  var lostScreen = (view2) => overlay(`<h1>Wilted</h1>
  <p>You reached step ${stepNumber(view2.run)} of ${totalSteps(view2.run)}. Nothing lost: a new greenhouse is already growing.</p>
  <button class="primary" type="button" data-restart>Grow again</button>`);
  var wonScreen = (view2) => overlay(`<h1>In bloom</h1>
  <p>The final bed is yours, with ${view2.run.vitality} Vitality to spare. The whole greenhouse is warm and green.</p>
  <button class="primary" type="button" data-restart>Another greenhouse</button>`);
  var rewardScreen = (view2) => overlay(`<h1>Bed cleared</h1>
  <p>+${view2.lastSeeds} seeds (${view2.run.seeds} in all). Tap a card to take it (hold to read it), or pass to keep your deck lean.</p>
  <div class="choices">${view2.run.rewards.map((id) => cardHtml(CARDS[id], { id })).join("")}</div>
  <button class="secondary" type="button" data-skip>Pass</button>`);
  var restScreen = (view2) => overlay(`<h1>Rest bed</h1>
  <p>A bench in the shade. Choose one.</p>
  <div class="options">
    <button class="option" type="button" data-heal><strong>Rest</strong><span>Heal ${restHealAmount(view2.run)} Vitality (now ${view2.run.vitality}/${view2.run.vitalityMax})</span></button>
    <button class="option" type="button" data-tend><strong>Tend a card</strong><span>Upgrade one card for the rest of the run</span></button>
  </div>`);
  function shopScreen(view2) {
    const run2 = view2.run;
    const shop = run2.shop;
    if (!shop) return "";
    const stock = shop.stock.map((item, i) => {
      const price = item.sold ? "Sold" : `${item.price} seeds`;
      return `<div class="stock" data-buy="${i}">${cardHtml(CARDS[item.id], { id: item.id, disabled: item.sold || !canBuy(run2, i), price })}</div>`;
    }).join("");
    const removeText = shop.removed ? "Already took one out here" : `Take a card out \u2014 ${PRICE_REMOVE} seeds`;
    return overlay(`<h1>Seed shop</h1>
    <p>You have <strong>${run2.seeds} seeds</strong>. Tap a card to buy it.</p>
    <div class="choices">${stock}</div>
    <div class="options">
      <button class="secondary" type="button" data-remove ${canRemove(run2) ? "" : "disabled"}>${removeText}</button>
      <button class="primary" type="button" data-leave>Leave the shop</button>
    </div>`);
  }
  function pickerScreen(view2) {
    const run2 = view2.run;
    if (view2.picker === "deck") {
      const list = deckCounts(run2.deck).map(([id, n]) => `<li>${esc(CARDS[id].name)} \xD7 ${n}</li>`).join("");
      return overlay(`<h1>Your deck</h1><ul class="list">${list}</ul><button class="primary" type="button" data-close>Back</button>`);
    }
    const upgrading = view2.picker === "upgrade";
    const cards = run2.deck.map((id, i) => {
      const up = upgrading ? upgradeOf(id) : id;
      return up && run2.deck.indexOf(id) === i ? cardHtml(CARDS[up], { deck: i }) : "";
    }).join("");
    const title = upgrading ? "Tend a card" : "Take a card out";
    const help2 = upgrading ? "Each card is shown upgraded. Tap the one to keep." : `Tap the card to take out of your deck (${PRICE_REMOVE} seeds).`;
    return overlay(`<h1>${title}</h1><p>${help2}</p><div class="choices choices--deck">${cards || "<p>Nothing left to upgrade.</p>"}</div>
    <button class="secondary" type="button" data-close>Back</button>`);
  }
  var sheetScreen = (view2) => {
    const sheet2 = view2.sheet;
    const card = sheet2.card ? `<div class="choices">${cardHtml(CARDS[sheet2.card], { id: sheet2.card, disabled: true })}</div>` : "";
    const kws = (sheet2.keywords ?? []).map(([k, v]) => `<li><strong>${esc(k)}</strong>: ${esc(v)}</li>`).join("");
    return overlay(`<h1>${esc(sheet2.title)}</h1>${card}<p>${esc(sheet2.body)}</p>${kws ? `<ul class="list list--kw">${kws}</ul>` : ""}
    <button class="primary" type="button" data-close>Close</button>`, "data-sheet");
  };
  function pileScreen(view2) {
    const c = view2.combat;
    const ids = view2.pile === "draw" ? c.draw : c.discard;
    const list = deckCounts(ids).map(([id, n]) => `<li>${esc(CARDS[id].name)} \xD7 ${n}</li>`).join("") || "<li>Empty.</li>";
    const composted = view2.pile === "discard" && c.composted.length ? `<p>Composted this fight: ${deckCounts(c.composted).map(([id, n]) => `${esc(CARDS[id].name)} \xD7 ${n}`).join(", ")}</p>` : "";
    const note = view2.pile === "draw" ? "<p>Shown in no particular order.</p>" : "<p>Shuffled back in when the draw pile runs out.</p>";
    return overlay(`<h1>${view2.pile === "draw" ? "To draw" : "Spent"}</h1>${note}<ul class="list">${list}</ul>${composted}
    <button class="primary" type="button" data-close>Back</button>`);
  }
  function coachHtml(step) {
    const s = INTRO_STEPS[step];
    const last = step === INTRO_STEPS.length - 1;
    const top = s.target === "hand" ? " coach--top" : "";
    return `<div class="coach-layer" role="dialog" aria-modal="true" aria-labelledby="coach-title"><div class="coach-dim" aria-hidden="true"></div>
  <div class="coach${top}" data-coach-box>
    <div class="coach__count">${step + 1} of ${INTRO_STEPS.length}</div>
    <h2 id="coach-title">${esc(s.title)}</h2><p>${esc(s.body)}</p>
    <div class="coach__buttons">
      <button class="secondary" type="button" data-coach-skip>Skip</button>
      ${step > 0 ? '<button class="secondary" type="button" data-coach-back>Back</button>' : ""}
      <button class="primary" type="button" data-coach-next>${last ? "Start" : "Next"}</button>
    </div></div></div>`;
  }
  function renderShell(view2) {
    const toast2 = view2.toast ? `<div class="toast show" data-toast role="status">${esc(view2.toast)}</div>` : "";
    let base = "";
    if (view2.screen === "start") base = startScreen();
    else if (view2.screen === "lost") base = lostScreen(view2);
    else if (view2.screen === "won") base = wonScreen(view2);
    else if (view2.screen === "map") base = mapScreen(view2);
    else if (view2.screen === "rest") base = restScreen(view2);
    else if (view2.screen === "shop") base = shopScreen(view2);
    else {
      base = combatScreen(view2);
      if (view2.screen === "reward") base += rewardScreen(view2);
    }
    if (view2.picker) base += pickerScreen(view2);
    if (view2.pile && view2.combat) base += pileScreen(view2);
    if (view2.sheet) base += sheetScreen(view2);
    else if (view2.coach !== null && view2.screen === "combat") base += coachHtml(view2.coach);
    return base + toast2;
  }

  // src/main.ts
  var root = document.getElementById("app");
  var tipBox = document.getElementById("tip");
  var run = newRun(1);
  var combat = null;
  var screen = "start";
  var sheet = null;
  var toast = null;
  var pulse = [];
  var enemyPulse = false;
  var float = null;
  var shake = -1;
  var pile = null;
  var picker = null;
  var selected = null;
  var coach = null;
  var lastSeeds = 0;
  var fxSeq = 0;
  var drift = 0;
  var storage = getStorage(() => window.localStorage);
  var introDone = introSeen(storage);
  var seedFromUrl = () => {
    const raw = new URLSearchParams(location.search).get("seed");
    return raw ? hashSeed(raw) : null;
  };
  var view = () => ({
    screen,
    run,
    combat,
    sheet,
    toast,
    pulse,
    shake,
    enemyPulse,
    float,
    coach,
    picker,
    selected,
    pile,
    lastSeeds,
    finePointer: finePointer.matches
  });
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  var lastDialog = "";
  function focusSelector(el) {
    if (!el || !root.contains(el)) return null;
    for (const attr of ["data-i", "data-node", "data-deck", "data-id", "data-tip", "data-pile"]) {
      const v = el.getAttribute(attr);
      if (v !== null) return `[${attr}="${CSS.escape(v)}"]`;
    }
    for (const attr of ["data-end", "data-go", "data-heal", "data-tend", "data-leave", "data-remove", "data-help", "data-deck-list"]) {
      if (el.hasAttribute(attr)) return `[${attr}]`;
    }
    return null;
  }
  function render() {
    const wasHand = document.activeElement?.closest("[data-hand]") != null;
    const focusSel = focusSelector(document.activeElement);
    const scroller = root.querySelector("[data-map-scroll]");
    const scrollTop = scroller ? scroller.scrollTop : -1;
    root.innerHTML = renderShell(view());
    placeButterfly();
    if (shake >= 0 || pulse.length || enemyPulse || float) scheduleFxClear();
    hideTip();
    if (coach !== null && screen === "combat" && !sheet) {
      root.querySelector(`[data-coach="${INTRO_STEPS[coach].target}"]`)?.classList.add("coach-target");
    }
    const newScroller = root.querySelector("[data-map-scroll]");
    if (newScroller) {
      if (scrollTop >= 0) newScroller.scrollTop = scrollTop;
      else centreMap(newScroller);
    }
    const dialogs = root.querySelectorAll('[role="dialog"]');
    const dialog = dialogs[dialogs.length - 1];
    const dialogKey = dialog ? `${screen}|${dialog.querySelector("h1,h2")?.textContent ?? ""}` : "";
    if (dialog && dialogKey !== lastDialog) {
      const first = dialog.querySelector(".primary:not([disabled])") ?? dialog.querySelector("button:not([disabled])");
      first?.focus({ preventScroll: true });
    } else if (focusSel) {
      const target = root.querySelector(focusSel);
      const fallback = wasHand ? root.querySelector("[data-hand] .card") ?? root.querySelector("[data-end]") : null;
      const next = target && !target.disabled ? target : fallback;
      next?.focus({ preventScroll: true });
    }
    lastDialog = dialogKey;
  }
  function centreMap(scroller) {
    const target = scroller.querySelector(".bed.is-open") ?? scroller.querySelector(".bed.is-here");
    if (target) scroller.scrollTop = Math.max(0, target.offsetTop - scroller.clientHeight * 0.4);
  }
  function placeButterfly() {
    const node = root.querySelector(".butterfly");
    if (node) node.style.left = `${(drift * 116 - 8).toFixed(2)}%`;
  }
  var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduced = motionQuery.matches;
  motionQuery.addEventListener("change", (e) => {
    reduced = e.matches;
  });
  window.setInterval(() => {
    drift = driftStep(drift, reduced);
    placeButterfly();
  }, 140);
  function scheduleFxClear() {
    fxSeq += 1;
    const mine = fxSeq;
    window.setTimeout(() => {
      if (mine !== fxSeq) return;
      pulse = [];
      enemyPulse = false;
      float = null;
      shake = -1;
      render();
    }, 900);
  }
  var toastTimer = 0;
  function setToast(message) {
    toast = message;
    window.clearTimeout(toastTimer);
    if (message) toastTimer = window.setTimeout(() => {
      toast = null;
      render();
    }, 2200);
  }
  function tipFor(key) {
    const [kind, value] = key.split(":");
    if (kind === "card") return { ...cardTipById(value), card: value };
    if (kind === "stat") return statTip(value);
    if (kind === "bed") return BED_INFO[value];
    if (kind === "kw") return { title: value, body: KEYWORDS[value] };
    if (kind === "intent" && combat) return intentTip(currentIntent(combat), combat.enemy.strength);
    return null;
  }
  function showTip(el) {
    const tip = tipFor(el.dataset.tip);
    if (!tip) return;
    const kws = (tip.keywords ?? []).map(([k, v]) => `<li><strong>${esc(k)}</strong>: ${esc(v)}</li>`).join("");
    tipBox.innerHTML = `<strong>${esc(tip.title)}</strong><span>${esc(tip.body)}</span>${kws ? `<ul>${kws}</ul>` : ""}`;
    tipBox.hidden = false;
    el.setAttribute("aria-describedby", "tip");
    const box = el.getBoundingClientRect();
    const w = tipBox.offsetWidth;
    const h = tipBox.offsetHeight;
    const left = Math.min(window.innerWidth - w - 8, Math.max(8, box.left + box.width / 2 - w / 2));
    const above = box.top - h - 8;
    const top = above >= 8 ? above : Math.min(window.innerHeight - h - 8, box.bottom + 8);
    tipBox.style.left = `${left}px`;
    tipBox.style.top = `${top}px`;
  }
  function hideTip() {
    tipBox.hidden = true;
  }
  var tipTarget = (e) => e.target?.closest?.("[data-tip]");
  root.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    const el = tipTarget(e);
    if (el) showTip(el);
  });
  root.addEventListener("pointerout", (e) => {
    const el = tipTarget(e);
    if (el && !el.contains(e.relatedTarget)) hideTip();
  });
  root.addEventListener("focusin", (e) => {
    const el = tipTarget(e);
    if (el && el.matches(":focus-visible")) showTip(el);
    else hideTip();
  });
  root.addEventListener("focusout", hideTip);
  var pressTimer = 0;
  var longPressed = false;
  var pressX = 0;
  var pressY = 0;
  root.addEventListener("pointerdown", (e) => {
    longPressed = false;
    const el = tipTarget(e);
    if (!el || sheet) return;
    pressX = e.clientX;
    pressY = e.clientY;
    window.clearTimeout(pressTimer);
    pressTimer = window.setTimeout(() => {
      longPressed = true;
      openSheet(el.dataset.tip);
    }, 450);
  });
  root.addEventListener("pointermove", (e) => {
    if (Math.hypot(e.clientX - pressX, e.clientY - pressY) > 12) window.clearTimeout(pressTimer);
  });
  var endPress = () => window.clearTimeout(pressTimer);
  root.addEventListener("pointerup", endPress);
  root.addEventListener("pointercancel", endPress);
  root.addEventListener("click", (e) => {
    if (!longPressed) return;
    longPressed = false;
    e.preventDefault();
    e.stopPropagation();
  }, true);
  function openSheet(key) {
    const tip = tipFor(key);
    if (!tip) return;
    sheet = tip;
    render();
  }
  function begin() {
    const seed = seedFromUrl() ?? Date.now() & 4294967295;
    run = newRun(seed >>> 0);
    combat = null;
    selected = null;
    picker = null;
    sheet = null;
    screen = "map";
    render();
  }
  function selectNode(id) {
    selected = id;
    render();
  }
  function goTo(id) {
    const node = enterNode(run, id);
    if (!node) return;
    selected = null;
    if (node.type === "rest") screen = "rest";
    else if (node.type === "shop") screen = "shop";
    else {
      combat = makeCombat(enemyFor(node), run.deck, run.vitality, run.rng, 3, run.vitalityMax);
      screen = "combat";
      if (!introDone) coach = 0;
    }
    render();
  }
  function backToMap(message) {
    screen = "map";
    picker = null;
    combat = null;
    if (message) setToast(message);
    render();
  }
  var effectPulse = {
    sun: ["stat--sun"],
    growth: ["stat--growth"],
    guard: ["stat--shield"]
  };
  var hitText = (h) => {
    if (h.dealt > 0 && h.absorbed > 0) return `\u2212${h.dealt} (\u2212${h.absorbed} blocked)`;
    if (h.dealt > 0) return `\u2212${h.dealt}`;
    return `${h.absorbed} blocked`;
  };
  function playAt(index) {
    if (!combat || screen !== "combat" || coach !== null) return;
    const card = CARDS[combat.hand[index]];
    if (!card) return;
    if (!canPlay(combat, index)) {
      shake = index;
      setToast(`Not enough Sun for ${card.name} (costs ${card.cost})`);
      render();
      return;
    }
    const before = combat.vitality;
    playCard(combat, index);
    enemyPulse = false;
    float = null;
    pulse = [...effectPulse[card.kind] ?? []];
    if (card.damage !== void 0 && combat.lastPlayerHit) {
      enemyPulse = true;
      float = { text: hitText(combat.lastPlayerHit), where: "enemy" };
    }
    if (combat.vitality < before) {
      pulse.push("stat--vitality");
      if (!float) float = { text: `\u2212${before - combat.vitality}`, where: "self" };
      if (combat.pricked > 0) setToast(`The thorns prick you for ${before - combat.vitality}`);
    }
    if (card.compost) setToast(`${card.name} composted: gone for this fight`);
    if (checkBloom(combat)) setToast("A sunflower opens: +1 Sun each turn for the rest of this fight.");
    render();
    if (combat.phase === "won") finishFight();
    else if (combat.phase === "lost") {
      screen = "lost";
      render();
    }
  }
  function finishFight() {
    if (!combat) return;
    lastSeeds = winFight(run, combat.vitality);
    setToast(null);
    if (run.rewards.length === 0) {
      screen = "won";
      render();
      return;
    }
    screen = "reward";
    render();
  }
  function swapAt(index) {
    if (!combat || screen !== "combat" || coach !== null) return;
    if (combat.swaps <= 0) {
      setToast("You have swapped a card this turn already");
      render();
      return;
    }
    const id = swapCard(combat, index);
    if (!id) return;
    const drawn = combat.hand[combat.hand.length - 1];
    setToast(`${CARDS[id].name} swapped${drawn && drawn !== id ? ` for ${CARDS[drawn].name}` : ""}`);
    render();
  }
  function doEndTurn() {
    if (!combat || screen !== "combat" || coach !== null) return;
    const before = combat.vitality;
    const growth = combat.growth;
    endTurn(combat);
    if (growth > 0) setToast(`Growth halves as the turn ends: ${growth} \u2192 ${combat.growth}`);
    pulse = [];
    enemyPulse = false;
    float = null;
    const hit = combat.lastEnemyHit;
    if (combat.vitality < before) {
      pulse = ["stat--vitality"];
      float = { text: `\u2212${before - combat.vitality}`, where: "self" };
    } else if (hit && hit.absorbed > 0) {
      pulse = ["stat--shield"];
      float = { text: `${hit.absorbed} blocked`, where: "self" };
    }
    render();
    if (combat.phase === "lost") {
      screen = "lost";
      render();
    }
  }
  function finishCoach() {
    coach = null;
    introDone = true;
    markIntroSeen(storage);
    render();
  }
  function help() {
    if (screen === "combat") {
      coach = 0;
      render();
      return;
    }
    sheet = {
      title: "How a run works",
      body: "Each step down the greenhouse you choose one bed. Fights give seeds and a card; the walkthrough of Sun, Vitality, Shield, Growth and the plant\u2019s next move plays in a fight (tap ? there).",
      keywords: ["fight", "tough", "rest", "shop", "final"].map((t) => [BED_INFO[t].title, BED_INFO[t].body])
    };
    render();
  }
  function closeLayer() {
    if (sheet) sheet = null;
    else if (pile) pile = null;
    else if (picker) picker = null;
    else if (coach !== null) {
      finishCoach();
      return;
    } else return;
    render();
  }
  function onClick(e) {
    const el = e.target.closest("button");
    if (!el || el.disabled) return;
    const has = (attr) => el.hasAttribute(attr);
    if (has("data-close")) return closeLayer();
    if (has("data-start") || has("data-restart")) return begin();
    if (has("data-coach-next")) {
      if (coach !== null && coach < INTRO_STEPS.length - 1) {
        coach += 1;
        render();
      } else finishCoach();
      return;
    }
    if (has("data-coach-back")) {
      if (coach) {
        coach -= 1;
        render();
      }
      return;
    }
    if (has("data-coach-skip")) return finishCoach();
    if (has("data-help")) return help();
    if (has("data-deck-list")) {
      picker = "deck";
      render();
      return;
    }
    if (has("data-node")) return selectNode(el.dataset.node);
    if (has("data-go") && selected) return goTo(selected);
    if (has("data-end")) return doEndTurn();
    if (has("data-pile")) {
      pile = el.dataset.pile;
      render();
      return;
    }
    if (has("data-heal")) {
      const n = restHeal(run);
      return backToMap(`You rest in the shade: +${n} Vitality`);
    }
    if (has("data-tend")) {
      picker = "upgrade";
      render();
      return;
    }
    if (has("data-remove")) {
      picker = "remove";
      render();
      return;
    }
    if (has("data-leave")) return backToMap();
    if (has("data-skip")) {
      takeReward(run, null);
      return backToMap("You passed: the deck stays lean");
    }
    if (has("data-deck")) return pickDeckCard(Number(el.dataset.deck));
    if (el.closest("[data-buy]")) return buyAt(Number(el.closest("[data-buy]").dataset.buy));
    if (screen === "reward" && has("data-id")) {
      const id = el.dataset.id;
      takeReward(run, id);
      return backToMap(`${CARDS[id].name} joins your deck`);
    }
    if (has("data-tip") && !el.closest("[data-hand]")) openSheet(el.dataset.tip);
  }
  function pickDeckCard(index) {
    const id = run.deck[index];
    if (picker === "upgrade" && upgradeCard(run, index)) return backToMap(`${CARDS[id].name} tended: now ${CARDS[run.deck[index]].name}`);
    if (picker === "remove" && removeCard(run, index)) {
      picker = null;
      setToast(`${CARDS[id].name} taken out of your deck`);
      render();
    }
  }
  function buyAt(index) {
    const item = run.shop?.stock[index];
    if (!item || !buyCard(run, index)) return;
    setToast(`${CARDS[item.id].name} bought`);
    render();
  }
  root.addEventListener("click", onClick);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLayer();
  });
  root.addEventListener("touchstart", (e) => {
    if (e.target.closest("[data-hand]") && e.cancelable) e.preventDefault();
  }, { passive: false });
  var dragStartY = 0;
  var dragCard = null;
  root.addEventListener("pointerdown", (e) => {
    const card = e.target.closest("[data-hand] .card");
    dragCard = card;
    if (!card) return;
    dragStartY = e.clientY;
    card.setPointerCapture(e.pointerId);
  });
  root.addEventListener("pointerup", (e) => {
    const card = dragCard;
    dragCard = null;
    if (!card || longPressed || !card.isConnected) return;
    const index = Number(card.dataset.i);
    if (e.clientY - dragStartY > 40) swapAt(index);
    else if (Math.abs(e.clientY - dragStartY) < 30) playAt(index);
  });
  document.addEventListener("keydown", (e) => {
    const focused = e.target.closest?.("[data-hand] .card");
    if (focused && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      playAt(Number(focused.dataset.i));
      return;
    }
    const card = focused ?? root.querySelector("[data-hand] .card:hover");
    if (card && (e.key === "ArrowDown" || e.key === "s" || e.key === "S")) {
      e.preventDefault();
      swapAt(Number(card.dataset.i));
    }
  });
  render();
})();
