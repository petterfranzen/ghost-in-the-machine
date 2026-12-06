"use strict";
(() => {
  // src/cards.ts
  var ROWS = [
    ["sunbeam", "Sunbeam", 0, "sun", 2, "Gain 2 Sun."],
    ["prune", "Prune", 1, "prune", 5, "Deal 5 + Growth."],
    ["grow", "Grow", 1, "growth", 2, "Gain 2 Growth."],
    ["sprout", "Sprout", 0, "draw", 1, "Draw a card."],
    ["mulch", "Mulch", 1, "guard", 8, "Gain 8 Block."],
    ["rain", "Rain", 1, "growth", 3, "Gain 3 Growth."],
    ["bark", "Bark", 1, "guard", 4, "Gain 4 + Growth Block.", { scaled: true }],
    ["glare", "Glare", 2, "prune", 10, "Deal 10 + Growth."],
    ["shear", "Shear", 1, "prune", 3, "Deal 3 + Growth, twice.", { hits: 2 }],
    ["canopy", "Canopy", 2, "guard", 13, "Gain 13 Block."],
    ["root", "Deep Root", 2, "growth", 5, "Gain 5 Growth."],
    ["compost", "Compost", 0, "growth", 1, "Gain 1 Growth."],
    ["weed", "Weed", 1, "junk", 0, "A weed. It does nothing.", { rare: true }],
    ["sunflower", "Sunflower", 1, "growth", 5, "Gain 5 Growth. It turns to face you.", { rare: true }],
    ["thornwall", "Thornwall", 2, "guard", 6, "Gain 6 + Growth Block.", { scaled: true, rare: true }],
    ["golden", "Golden Shears", 2, "prune", 14, "Deal 14 + Growth.", { rare: true }],
    ["photosynth", "Photosynthesis", 0, "sun", 3, "Gain 3 Sun.", { rare: true }]
  ];
  function toDef([id, name, cost, kind, value, text, extra]) {
    return { id, name, cost, kind, value, text, hits: 1, scaled: false, rare: false, ...extra };
  }
  var CARDS = Object.fromEntries(ROWS.map((r) => [r[0], toDef(r)]));
  var REWARD_POOL = ROWS.filter((r) => r[6]?.rare !== true && !["sunbeam", "prune", "grow", "weed"].includes(r[0])).map((r) => r[0]);
  var RARE_POOL = ROWS.filter((r) => r[6]?.rare === true && r[0] !== "weed").map((r) => r[0]);
  var STARTING_DECK = ["prune", "prune", "prune", "prune", "prune", "grow", "grow", "grow", "mulch", "mulch"];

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
  function shuffle(items, rng2) {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng2() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  function pick(items, rng2) {
    return items[Math.floor(rng2() * items.length)];
  }
  function pickN(items, n, rng2) {
    return shuffle(items, rng2).slice(0, n);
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
  function makeCombat(def, deck, vitality, rng2, sunBase = 3) {
    const s = {
      rng: rng2,
      sunBase,
      sun: 0,
      vitality,
      vitalityMax: vitality,
      growth: 0,
      block: 0,
      draw: shuffle(deck, rng2),
      hand: [],
      discard: [],
      enemy: { def, hp: def.hp, maxHp: def.hp, growth: 0, block: 0, intentIndex: 0 },
      turn: 0,
      phase: "play",
      log: [],
      lastPlayerHit: null,
      lastEnemyHit: null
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
    s.hand = [];
    drawCards(s, HAND_SIZE);
  }
  function canPlay(s, index) {
    if (s.phase !== "play") return false;
    const id = s.hand[index];
    if (!id) return false;
    return CARDS[id].cost <= s.sun;
  }
  function playCard(s, index) {
    if (!canPlay(s, index)) return false;
    const id = s.hand[index];
    const card = CARDS[id];
    s.sun -= card.cost;
    s.hand.splice(index, 1);
    s.lastPlayerHit = null;
    applyCard(s, card);
    s.discard.push(id);
    return true;
  }
  function applyCard(s, card) {
    switch (card.kind) {
      case "sun":
        s.sun += card.value;
        return;
      case "growth":
        s.growth += card.value;
        return;
      case "draw":
        drawCards(s, card.value);
        return;
      case "guard":
        s.block += card.value + (card.scaled ? s.growth : 0);
        return;
      case "prune":
        prune(s, card);
        return;
      default:
        return;
    }
  }
  function prune(s, card) {
    const per = card.value + s.growth;
    const report = s.lastPlayerHit ?? { dealt: 0, absorbed: 0 };
    for (let hit = 0; hit < card.hits; hit += 1) {
      const absorbed = Math.min(s.enemy.block, per);
      const dealt = per - absorbed;
      s.enemy.block -= absorbed;
      s.enemy.hp = Math.max(0, s.enemy.hp - dealt);
      report.dealt += dealt;
      report.absorbed += absorbed;
      s.log.push(`${card.name} bites for ${dealt}`);
    }
    s.lastPlayerHit = report;
    if (s.enemy.hp <= 0) s.phase = "won";
  }
  function restCard(s, index) {
    if (!isPlaying(s)) return null;
    const id = s.hand[index];
    if (!id) return null;
    s.hand.splice(index, 1);
    s.discard.push(id);
    drawCards(s, 1);
    return id;
  }
  function endTurn(s) {
    if (!isPlaying(s)) return;
    s.discard.push(...s.hand);
    s.hand = [];
    s.lastPlayerHit = null;
    resolveEnemy(s);
    if (!isPlaying(s)) return;
    beginTurn(s);
  }
  function isPlaying(s) {
    return s.phase === "play";
  }
  function resolveEnemy(s) {
    const intent = currentIntent(s);
    s.enemy.block = 0;
    applyIntent(s, intent);
    s.enemy.intentIndex = (s.enemy.intentIndex + 1) % s.enemy.def.cycle.length;
  }
  function applyIntent(s, intent) {
    if (intent.kind === "attack") return bite(s, intent);
    if (intent.kind === "grow") {
      s.enemy.growth += intent.value;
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
    s.enemy.hp = Math.min(s.enemy.maxHp, s.enemy.hp + intent.value);
  }
  function bite(s, intent) {
    const incoming = intent.value + s.enemy.growth;
    const absorbed = Math.min(s.block, incoming);
    const dealt = incoming - absorbed;
    s.block -= absorbed;
    s.vitality -= dealt;
    s.lastEnemyHit = { dealt, absorbed };
    s.log.push(`${s.enemy.def.name} hits for ${dealt}`);
    if (s.vitality <= 0) {
      s.vitality = 0;
      s.phase = "lost";
    }
  }

  // src/motion.ts
  var DRIFT_STEP = 4e-3;
  var driftStep = (drift2, reduced2) => reduced2 ? drift2 : (drift2 + DRIFT_STEP) % 1;

  // src/enemies.ts
  var A = (value) => ({ kind: "attack", value });
  var G = (value) => ({ kind: "grow", value });
  var B = (value) => ({ kind: "block", value });
  var S = (value) => ({ kind: "spread", value });
  var H = (value) => ({ kind: "heal", value });
  var ENEMIES = {
    aphid: { id: "aphid", name: "Aphid Nymph", hp: 46, tier: 1, art: "aphid", cycle: [A(6), S(1), A(6)] },
    hopper: { id: "hopper", name: "Leafhopper", hp: 54, tier: 1, art: "hopper", cycle: [A(7), G(2), A(7)] },
    thistle: { id: "thistle", name: "Thistle", hp: 120, tier: 2, art: "thistle", cycle: [G(2), A(9), B(14)] },
    mildew: { id: "mildew", name: "Mildew Patch", hp: 84, tier: 2, art: "mildew", cycle: [S(1), H(8), A(11)] },
    vine: { id: "vine", name: "Creeper Vine", hp: 100, tier: 2, art: "vine", cycle: [G(2), A(11), B(16)] },
    queen: { id: "queen", name: "Aphid Queen", hp: 104, tier: 3, art: "queen", cycle: [A(9), G(2), S(1), A(9)] },
    blight: { id: "blight", name: "Blight Bloom", hp: 165, tier: 3, art: "blight", cycle: [A(14), G(3), H(12), A(14)] }
  };
  var BY_TIER = {
    1: ["aphid", "hopper"],
    2: ["thistle", "mildew", "vine"],
    3: ["queen", "blight"]
  };
  var TIER_PLAN = [1, 1, 2, 2, 2, 2, 3];

  // src/run.ts
  var VITALITY_MAX = 80;
  var HEAL_PER_BED = 8;
  var BLOOM_GROWTH = 10;
  var BLOOM_SUN = 4;
  function generateBeds(rng2) {
    let previous = "";
    return TIER_PLAN.map((tier) => {
      const pool = BY_TIER[tier];
      const fresh = pool.filter((id2) => id2 !== previous);
      const id = pick(fresh.length ? fresh : pool, rng2);
      previous = id;
      return ENEMIES[id];
    });
  }
  function offerRewards(rng2) {
    if (rng2() < 0.18) {
      const picks = pickN(REWARD_POOL, 2, rng2);
      return shuffle([...picks, pick(RARE_POOL, rng2)], rng2);
    }
    return pickN(REWARD_POOL, 3, rng2);
  }
  function newRun(seed, rng2) {
    return {
      seed,
      deck: [...STARTING_DECK],
      vitality: VITALITY_MAX,
      beds: generateBeds(rng2),
      bed: 0,
      baseSun: 3,
      bloomed: false,
      rewards: offerRewards(rng2)
    };
  }
  var isLastBed = (run2) => run2.bed >= run2.beds.length - 1;
  function advance(run2, chosen, rng2) {
    run2.deck.push(chosen);
    run2.vitality = Math.min(VITALITY_MAX, run2.vitality + HEAL_PER_BED);
    run2.bed += 1;
    run2.rewards = offerRewards(rng2);
  }
  function checkBloom(run2, growth, combat2) {
    if (run2.bloomed || growth < BLOOM_GROWTH) return false;
    run2.bloomed = true;
    run2.baseSun = BLOOM_SUN;
    if (combat2) combat2.sunBase = BLOOM_SUN;
    return true;
  }

  // src/render.ts
  var esc = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  var kindLabel = { sun: "sun", growth: "grow", prune: "prune", guard: "guard", draw: "dig", junk: "" };
  function cardHtml(card, opts = {}) {
    const data = opts.index !== void 0 ? ` data-i="${opts.index}"` : ` data-id="${esc(card.id)}"`;
    const classes = ["card"];
    if (card.rare && card.kind !== "junk") classes.push("card--rare");
    if (card.kind === "junk") classes.push("card--junk");
    if (opts.ready === false) classes.push("card--dim");
    if (opts.shake) classes.push("shake");
    return `<button class="${classes.join(" ")}" type="button"${data} aria-label="${esc(card.name)}. ${esc(card.text)}">
    <span class="card__top"><span class="card__cost">${card.cost}</span><span class="card__kind">${kindLabel[card.kind]}</span></span>
    <span class="card__name">${esc(card.name)}</span>
    <span class="card__text">${esc(card.text)}</span>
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
    thistle: () => bloom("#5a8f42", "#a874c9", "#f0d27a"),
    mildew: () => `<ellipse cx="50" cy="44" rx="30" ry="20" fill="#bfc3ad"/><ellipse cx="50" cy="60" rx="24" ry="16" fill="#d6d8c8"/><circle cx="40" cy="40" r="4" fill="#9a9e88"/><circle cx="60" cy="46" r="4" fill="#9a9e88"/>`,
    vine: () => `<path d="M20 78 C40 70 30 44 48 40 C68 36 60 20 74 18" stroke="#5a8f42" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="48" cy="40" r="8" fill="#8bc46a"/><circle cx="74" cy="18" r="7" fill="#8bc46a"/>`,
    queen: () => `<circle cx="52" cy="54" r="26" fill="#6f9c4a"/><path d="M32 30 L40 18 L52 30 L64 18 L72 30 Z" fill="#f0b429"/><circle cx="42" cy="48" r="5" fill="#3f7038"/><circle cx="62" cy="48" r="5" fill="#3f7038"/>`,
    blight: () => bloom("#5a3f6b", "#7b4a8f", "#e0b84d")
  };
  var enemyArt = (id) => `<svg viewBox="0 0 100 100" aria-hidden="true">${(ART[id] ?? ART.aphid)()}</svg>`;
  var butterfly = () => `<span class="butterfly" aria-hidden="true">
  <svg viewBox="0 0 32 24"><ellipse class="wing" cx="9" cy="12" rx="8" ry="10" fill="#eaa327"/>
  <ellipse class="wing" cx="23" cy="12" rx="8" ry="10" fill="#f0b429"/>
  <rect x="15" y="4" width="2" height="16" rx="1" fill="#4a4a3a"/></svg></span>`;
  var intentText = {
    attack: (v) => `will strike for ${v}`,
    grow: (v) => `will grow (+${v} strength)`,
    block: (v) => `will harden (+${v} shield)`,
    spread: () => "will sow a weed in your deck",
    heal: (v) => `will heal ${v}`
  };
  function intentHtml(intent, growth) {
    const shown = intent.kind === "attack" ? intent.value + growth : intent.value;
    const glyph = { attack: "\u2694", grow: "\u{1F33F}", block: "\u{1F6E1}", spread: "\u{1F331}", heal: "\u271A" }[intent.kind];
    return `<span class="glyph">${glyph}</span>${intentText[intent.kind](shown)}`;
  }
  function enemyPanel(view2, last) {
    const combat2 = view2.combat;
    const e = combat2.enemy;
    const pct = Math.round(e.hp / e.maxHp * 100);
    const note = last ? '<div class="enemy__note">the last bed</div>' : "";
    const shield = e.block > 0 ? `<span class="enemy__shield" aria-label="shield ${e.block}">\u{1F6E1} ${e.block}</span>` : "";
    const float2 = view2.float && view2.float.where === "enemy" ? `<span class="float" data-float>${esc(view2.float.text)}</span>` : "";
    return `<section class="field">${butterfly()}<div class="enemy${view2.enemyPulse ? " pulse" : ""}">
    <div class="enemy__art">${enemyArt(e.def.art)}</div>
    <div class="enemy__name">${esc(e.def.name)}</div>
    <div class="enemy__hp"><span>${e.hp}/${e.maxHp}</span>${shield}<span class="enemy__bar"><span class="enemy__fill" style="width:${pct}%"></span></span></div>
    <div class="enemy__intent">${intentHtml(currentIntent(combat2), e.growth)}</div>
    ${note}${float2}</div></section>`;
  }
  var pulseClass = (name, pulse2) => pulse2.includes(name) ? " pulse" : "";
  function stat(value, name, modifier, pulse2) {
    return `<div class="stat ${modifier}${pulseClass(modifier, pulse2)}"><div class="stat__value">${value}</div><div class="stat__name">${name}</div></div>`;
  }
  function statsRow(view2) {
    const combat2 = view2.combat;
    const float2 = view2.float && view2.float.where === "self" ? `<span class="float float--self" data-float>${esc(view2.float.text)}</span>` : "";
    return `<section class="stats">
    ${stat(combat2.vitality, "vitality", "stat--vitality", view2.pulse)}
    ${stat(combat2.sun, "sun", "stat--sun", view2.pulse)}
    ${stat(combat2.growth, "growth", "stat--growth", view2.pulse)}
    ${stat(combat2.block, "block", "stat--block", view2.pulse)}
    ${float2}
  </section>`;
  }
  function handRow(view2) {
    const combat2 = view2.combat;
    const cards = combat2.hand.map((id, i) => cardHtml(CARDS[id], { index: i, ready: CARDS[id].cost <= combat2.sun, shake: view2.shake === i })).join("");
    return `<section class="hand" data-hand>${cards}</section>`;
  }
  function hud(view2) {
    const bloom2 = view2.run.bloomed ? " \u{1F33B}" : "";
    return `<header class="hud"><div class="hud__title">Sunhouse${bloom2}</div>
    <div class="hud__bed">Bed ${view2.run.bed + 1} / ${view2.run.beds.length}</div></header>`;
  }
  function combatScreen(view2) {
    const combat2 = view2.combat;
    return `${hud(view2)}${enemyPanel(view2, isLastBed(view2.run))}${statsRow(view2)}
  ${handRow(view2)}
  <footer class="bar">
    <button class="pile" type="button" data-pile="draw" aria-label="Your draw pile, ${combat2.draw.length} cards">Draw ${combat2.draw.length}</button>
    <button class="end" type="button" data-end>End Turn</button>
    <button class="pile" type="button" data-pile="discard" aria-label="Your discard pile, ${combat2.discard.length} cards">Rest ${combat2.discard.length}</button>
  </footer>`;
  }
  function overlay(inner, extra = "") {
    return `<div class="overlay" role="dialog" aria-modal="true" ${extra}>${inner}</div>`;
  }
  var startScreen = () => overlay(`<h1>Sunhouse</h1>
  <p>Seven plants guard the greenhouse. Grow your deck, out-last each one.</p>
  <p>Tap a card to play it, hold a card to read it, tap End Turn when you are done.</p>
  <button class="primary" type="button" data-start>Enter the greenhouse</button>`);
  var lostScreen = () => overlay(`<h1>Wilted</h1>
  <p>The blight got the better of you this time. Nothing lost: a new greenhouse is already growing.</p>
  <button class="primary" type="button" data-restart>Grow again</button>`);
  var wonScreen = () => overlay(`<h1>In bloom</h1>
  <p>Every bed is yours. The whole greenhouse is warm and green.</p>
  <button class="primary" type="button" data-restart>Another greenhouse</button>`);
  var rewardScreen = (view2) => overlay(`<h1>Bed cleared</h1>
  <p>Choose a card to take to the next bed.</p>
  <div class="choices">${view2.run.rewards.map((id) => cardHtml(CARDS[id], { id })).join("")}</div>`);
  var inspectScreen = (view2) => overlay(`<h1>${esc(CARDS[view2.inspect].name)}</h1>
  <div class="choices">${cardHtml(CARDS[view2.inspect], { id: view2.inspect })}</div>
  <p>${esc(CARDS[view2.inspect].text)}</p>
  <button class="primary" type="button" data-close>Close</button>`);
  function pileScreen(view2, pile2) {
    const combat2 = view2.combat;
    const ids = pile2 === "draw" ? combat2.draw : combat2.discard;
    const counts = /* @__PURE__ */ new Map();
    ids.forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1));
    const list = [...counts].map(([id, n]) => `<p>${esc(CARDS[id].name)} \xD7 ${n}</p>`).join("") || "<p>Empty.</p>";
    return overlay(`<h1>${pile2 === "draw" ? "To draw" : "Rested"}</h1>${list}<button class="primary" type="button" data-close>Back</button>`);
  }
  function renderShell(view2) {
    const toast2 = view2.toast ? `<div class="toast show" data-toast>${esc(view2.toast)}</div>` : "";
    if (view2.screen === "start") return startScreen() + toast2;
    if (view2.screen === "lost") return lostScreen() + toast2;
    if (view2.screen === "won") return wonScreen() + toast2;
    let base = combatScreen(view2);
    if (view2.screen === "reward") base += rewardScreen(view2);
    if (view2.inspect) base += inspectScreen(view2);
    return base + toast2;
  }
  function pileHtml(view2, pile2) {
    return pileScreen(view2, pile2);
  }

  // src/main.ts
  var root = document.getElementById("app");
  var run;
  var rng;
  var combat = null;
  var screen = "start";
  var inspect = null;
  var toast = null;
  var pulse = [];
  var enemyPulse = false;
  var float = null;
  var shake = -1;
  var pile = null;
  var holdTimer = 0;
  var fxSeq = 0;
  var drift = 0;
  var seedFromUrl = () => {
    const raw = new URLSearchParams(location.search).get("seed");
    return raw ? hashSeed(raw) : null;
  };
  var view = () => ({ screen, run, combat, inspect, toast, pulse, shake, enemyPulse, float });
  function render() {
    root.innerHTML = pile && combat ? pileHtml(view(), pile) : renderShell(view());
    bind();
    placeButterfly();
    if (shake >= 0 || pulse.length || enemyPulse || float) scheduleFxClear();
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
  function driftTick() {
    drift = driftStep(drift, reduced);
    placeButterfly();
  }
  window.setInterval(driftTick, 140);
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
    }, 1900);
  }
  function begin() {
    const seed = seedFromUrl() ?? Date.now() & 4294967295;
    rng = mulberry32(seed);
    run = newRun(seed, rng);
    startBed();
  }
  function startBed() {
    combat = makeCombat(run.beds[run.bed], run.deck, run.vitality, rng, run.baseSun);
    screen = "combat";
    inspect = null;
    pile = null;
    render();
  }
  var effectPulse = {
    sun: ["stat--sun"],
    growth: ["stat--growth"],
    guard: ["stat--block"]
  };
  var hitText = (h) => {
    if (h.dealt > 0 && h.absorbed > 0) return `\u2212${h.dealt} (\u2212${h.absorbed} blocked)`;
    if (h.dealt > 0) return `\u2212${h.dealt}`;
    return `${h.absorbed} blocked`;
  };
  function playAt(index) {
    if (!combat || screen !== "combat") return;
    const card = CARDS[combat.hand[index]];
    if (!card) return;
    if (!canPlay(combat, index)) {
      shake = index;
      setToast(`Not enough sun for ${card.name}`);
      render();
      return;
    }
    playCard(combat, index);
    run.vitality = combat.vitality;
    enemyPulse = false;
    float = null;
    if (card.kind === "prune" && combat.lastPlayerHit) {
      enemyPulse = true;
      float = { text: hitText(combat.lastPlayerHit), where: "enemy" };
    }
    if (checkBloom(run, combat.growth, combat)) setToast("The sunflower opens \u2014 one more Sun each turn, from now.");
    pulse = effectPulse[card.kind] ?? [];
    render();
    if (combat.phase === "won") finishBed();
  }
  function finishBed() {
    if (isLastBed(run)) {
      screen = "won";
      render();
      return;
    }
    screen = "reward";
    render();
  }
  function restAt(index) {
    if (!combat || screen !== "combat") return;
    const id = restCard(combat, index);
    if (!id) return;
    const drawn = combat.hand[combat.hand.length - 1];
    const tail = drawn && drawn !== id ? ` \u2014 drew ${CARDS[drawn].name}` : "";
    setToast(`${CARDS[id].name} rested${tail}`);
    render();
  }
  function doEndTurn() {
    if (!combat || screen !== "combat") return;
    const before = combat.vitality;
    endTurn(combat);
    run.vitality = combat.vitality;
    pulse = [];
    enemyPulse = false;
    float = null;
    if (combat.vitality < before) {
      pulse = ["stat--vitality"];
      float = { text: `\u2212${before - combat.vitality}`, where: "self" };
    }
    render();
    if (combat.phase === "lost") {
      screen = "lost";
      render();
    }
  }
  function chooseReward(id) {
    advance(run, id, rng);
    startBed();
  }
  function bind() {
    const click = (selector, fn) => {
      const node = root.querySelector(selector);
      if (node) node.addEventListener("click", fn);
    };
    click("[data-start]", begin);
    click("[data-restart]", begin);
    click("[data-end]", doEndTurn);
    click("[data-close]", () => {
      inspect = null;
      pile = null;
      render();
    });
    root.querySelectorAll("[data-pile]").forEach((b) => b.addEventListener("click", () => {
      pile = b.dataset.pile;
      render();
    }));
    root.querySelectorAll(".choices [data-id]").forEach((b) => b.addEventListener("click", () => {
      if (screen === "reward") chooseReward(b.dataset.id);
      else {
        inspect = b.dataset.id;
        render();
      }
    }));
    if (screen === "combat") bindHand();
  }
  function bindHand() {
    const hand = root.querySelector("[data-hand]");
    if (hand) hand.addEventListener("touchstart", (e) => {
      if (e.cancelable) e.preventDefault();
    }, { passive: false });
    root.querySelectorAll("[data-hand] .card").forEach((btn) => {
      const index = Number(btn.dataset.i);
      let startY = 0;
      let drag = 0;
      let held = false;
      btn.addEventListener("pointerdown", (e) => {
        startY = e.clientY;
        drag = 0;
        held = false;
        btn.setPointerCapture(e.pointerId);
        holdTimer = window.setTimeout(() => {
          held = true;
          inspect = CARDS[combat?.hand[index] ?? "prune"].id;
          render();
        }, 450);
      });
      btn.addEventListener("pointermove", (e) => {
        drag = startY - e.clientY;
      });
      btn.addEventListener("pointerup", () => {
        window.clearTimeout(holdTimer);
        if (held) return;
        if (drag < -40) restAt(index);
        else playAt(index);
      });
      btn.addEventListener("pointercancel", () => window.clearTimeout(holdTimer));
      btn.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          playAt(index);
        }
      });
    });
  }
  render();
})();
