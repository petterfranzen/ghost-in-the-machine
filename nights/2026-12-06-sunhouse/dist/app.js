"use strict";
(() => {
  // src/cards.ts
  var GOODS = ["grain", "flour", "herbs", "dried", "blooms", "pressed"];
  var RAW = ["grain", "herbs", "blooms"];
  var PROCESSED_FROM = { grain: "flour", herbs: "dried", blooms: "pressed" };
  var isRaw = (g) => RAW.includes(g);
  var GOOD_NAME = {
    grain: "grain",
    flour: "flour",
    herbs: "fresh herbs",
    dried: "dried herbs",
    blooms: "cut blooms",
    pressed: "pressed flowers"
  };
  var counted = (n, name, gap = " ") => `${n}${gap}${n === 1 ? name.replace(/s$/, "") : name}`;
  var CROPS = {
    wheat: { id: "wheat", name: "Wheat", days: 6, yields: { grain: 4 }, uses: "Sell as grain, or play Mill to make flour." },
    rye: { id: "rye", name: "Rye", days: 4, yields: { grain: 3 }, hardy: true, uses: "Sell as grain, or play Mill to make flour. Cold nights do not stop it." },
    chamomile: { id: "chamomile", name: "Chamomile", days: 4, yields: { herbs: 3 }, uses: "Sell as fresh herbs, or play Dry to keep them." },
    sage: { id: "sage", name: "Sage", days: 6, yields: { herbs: 4 }, hardy: true, uses: "Sell as fresh herbs, or play Dry to keep them. Cold nights do not stop it." },
    sweetpea: { id: "sweetpea", name: "Sweet pea", days: 4, yields: { blooms: 3 }, uses: "Sell as cut blooms, or play Press to keep them." },
    poppy: { id: "poppy", name: "Poppy", days: 6, yields: { blooms: 5 }, uses: "Sell as cut blooms, or play Press to keep them." },
    marigold: { id: "marigold", name: "Marigold", days: 3, yields: { blooms: 2 }, cleans: 1, uses: "Picking it lowers Blight by 1." },
    lavender: { id: "lavender", name: "Lavender", days: 7, yields: { herbs: 3, blooms: 3 }, uses: "Gives both herbs and blooms. Dry and Press keep them." }
  };
  var STRAIN_AT = 2;
  var STRAINS = {
    wheat: [
      { id: "millwheat", name: "Millwheat", yields: { flour: 3, grain: 1 }, text: "Picked as 3 flour and 1 grain: no milling, and flour keeps through the Gale." },
      { id: "longstraw", name: "Longstraw", yields: { grain: 5 }, straw: true, text: "Gives 5 grain, and its straw mulches the next crop in that planter." }
    ],
    rye: [
      { id: "winterrye", name: "Winter rye", galeproof: true, text: "Grows 1 a day in a Gale, and no Gale can rot or wither it." },
      { id: "scatterrye", name: "Scatter rye", free: true, text: "Sowing it takes no play." }
    ],
    chamomile: [
      { id: "balmdaisy", name: "Balm daisy", yields: { herbs: 1 }, cleans: 1, text: "Gives only 1 fresh herb, but picking it lowers Blight by 1." },
      { id: "gooddaisy", name: "Kind daisy", company: 3, text: "Gives 1 more for each other planter in use when you pick it, up to 3 more." }
    ],
    sage: [
      { id: "atticsage", name: "Attic sage", yields: { dried: 3 }, text: "Picked as 3 dried herbs: no drying, and they keep through the Gale." },
      { id: "woodysage", name: "Woody sage", back: 2, text: "Stays in its planter: after picking it grows on from 2." }
    ],
    sweetpea: [
      { id: "albumpea", name: "Album pea", yields: { pressed: 2 }, text: "Picked as 2 pressed flowers: no pressing, and they keep through the Gale." },
      { id: "scentedpea", name: "Scented pea", draws: 2, text: "Picking it draws 2 cards." }
    ],
    poppy: [
      { id: "showpoppy", name: "Show poppy", show: 4, text: "Pick it on a sunny day and the village comes to look: Bloom +4." },
      { id: "fieldpoppy", name: "Field poppy", back: 0, text: "Sows itself: after picking, a new one is already in the planter." }
    ],
    marigold: [
      { id: "smokegold", name: "Smoke gold", cleans: 2, text: "Picking it lowers Blight by 2, not 1." },
      { id: "embergold", name: "Ember gold", cleans: 0, warms: 4, text: "Picking it lowers Frost by 4, and no longer lowers Blight." }
    ],
    lavender: [
      { id: "lowlavender", name: "Low lavender", days: 5, text: "Ripe at 5 growth, not 7." },
      { id: "tallavender", name: "Tall lavender", yields: { herbs: 5, blooms: 5 }, text: "Gives 5 fresh herbs and 5 cut blooms." }
    ]
  };
  var STRAINED = Object.fromEntries(Object.entries(STRAINS).flatMap(([id, pair]) => pair.map((s) => [s.id, { ...CROPS[id], ...s, id, uses: s.text, strain: s.id }])));
  var cropAs = (id, strains = {}) => STRAINED[strains[id]] ?? CROPS[id];
  var strainLoses = (id, strain) => Object.keys(CROPS[id].yields).filter((g) => strain.yields && !strain.yields[g]);
  var seed = (crop) => ({
    id: crop.id,
    name: crop.name,
    kind: "seed",
    target: "empty",
    crop: crop.id,
    text: `Sow in an empty planter. Ripe in ${crop.days} growth. ${yieldText(crop)}.`
  });
  var cardAs = (id, strains = {}, pages = []) => {
    const card = CARDS[id];
    if (card?.process && pages.includes("millwheel")) return { ...card, text: processText(card.name, PROCESS_MORE) };
    return card?.crop && strains[card.crop] ? seed(cropAs(card.crop, strains)) : card;
  };
  function yieldText(crop) {
    return Object.entries(crop.yields).map(([g, n]) => counted(n ?? 0, GOOD_NAME[g])).join(" and ");
  }
  var PROCESS_MAX = 3;
  var PROCESS_MORE = 5;
  var processText = (name, n) => ({ Mill: `Mill up to ${n} grain into flour.`, Dry: `Dry up to ${n} fresh herbs.`, Press: `Press up to ${n} cut blooms.` })[name];
  var CARDS = {
    ...Object.fromEntries(Object.values(CROPS).map((c) => [c.id, seed(c)])),
    water: { id: "water", name: "Water", kind: "practice", target: "crop", text: "A growing crop gains 1 growth now, or 2 on a rainy day." },
    mulch: { id: "mulch", name: "Mulch", kind: "practice", target: "crop", text: "Until harvest, cold nights and drought still grow this crop 1." },
    cloche: { id: "cloche", name: "Cloche", kind: "practice", target: "crop", text: "Until harvest, a Gale cannot rot or wither this crop." },
    feed: { id: "feed", name: "Feed", kind: "practice", target: "crop", text: "This crop yields 1 more of each good at harvest." },
    prune: { id: "prune", name: "Prune", kind: "practice", target: "none", text: "Cut out the blight: Blight \u22122." },
    compost: { id: "compost", name: "Compost", kind: "practice", target: "hand", text: "Blight \u22121, and compost another card in your hand: it leaves your deck for good." },
    mill: { id: "mill", name: "Mill", kind: "process", target: "none", process: "grain", text: processText("Mill", PROCESS_MAX) },
    dry: { id: "dry", name: "Dry", kind: "process", target: "none", process: "herbs", text: processText("Dry", PROCESS_MAX) },
    press: { id: "press", name: "Press", kind: "process", target: "none", process: "blooms", text: processText("Press", PROCESS_MAX) }
  };
  var DRAFT_SEEDS = ["wheat", "rye", "chamomile", "sage", "sweetpea", "poppy", "marigold", "lavender"];
  var DRAFT_TOOLS = ["water", "mulch", "cloche", "feed", "prune", "compost"];
  var PAGES = {
    longlight: { id: "longlight", name: "Long light", text: "Draw 7 cards a day, not 5." },
    manyhands: { id: "manyhands", name: "Many hands", text: "Play 3 cards a day, not 2. Every Gale from now on adds 3 more." },
    millwheel: { id: "millwheel", name: "Mill wheel", text: `Mill, Dry and Press turn up to ${PROCESS_MORE} goods, not ${PROCESS_MAX}.` },
    patience: { id: "patience", name: "Patient village", text: "An order delivered on a later day than you filled it pays 2 more Bloom." },
    coldframe: { id: "coldframe", name: "Cold frames", text: "Every crop grows 1 on cold nights and in drought." },
    hardy: { id: "hardy", name: "Hardy stock", text: "Blight no longer withers crops when a Gale comes." },
    bees: { id: "bees", name: "Bee skeps", text: "Sunny days grow crops 3, not 2." },
    cellar: { id: "cellar", name: "Root cellar", text: "Fresh goods no longer spoil." },
    barrel: { id: "barrel", name: "Rain barrel", text: "Water is free: it does not count as one of your plays." },
    earlythaw: { id: "earlythaw", name: "Early thaw", text: "Frost \u22128 now. Every Gale from now on adds 2 more." }
  };

  // src/rng.ts
  function mulberry32(seed2) {
    let a = seed2 >>> 0;
    const next = () => {
      a = a + 1831565813 >>> 0;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    return Object.assign(next, { state: () => a });
  }
  function shuffle(items, rng) {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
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

  // src/calendar.ts
  var SEASONS = ["thaw", "summer", "gale"];
  var SEASON_DAYS = { thaw: 5, summer: 6, gale: 3 };
  var YEARS = 3;
  var YEAR_DAYS = SEASON_DAYS.thaw + SEASON_DAYS.summer + SEASON_DAYS.gale;
  var RUN_DAYS = YEARS * YEAR_DAYS;
  var LAST_DAY = RUN_DAYS - SEASON_DAYS.gale - 1;
  var FORECAST_DAYS = 4;
  var SEASON_NAME = { thaw: "Thaw", summer: "High summer", gale: "Gale" };
  var WEATHER_NAME = {
    fair: "Fair",
    sun: "Sun",
    rain: "Rain",
    frost: "Cold night",
    drought: "Drought",
    gale: "Gale"
  };
  function readDay(d) {
    const year = Math.floor(d / YEAR_DAYS) + 1;
    let rest = d % YEAR_DAYS;
    for (const season of SEASONS) {
      if (rest < SEASON_DAYS[season]) return { day: d, year, season, dayOfSeason: rest, seasonLength: SEASON_DAYS[season] };
      rest -= SEASON_DAYS[season];
    }
    throw new Error("unreachable");
  }
  var DAYS = Array.from({ length: RUN_DAYS }, (_, d) => Object.freeze(readDay(d)));
  var dayInfo = (day) => DAYS[Math.min(Math.max(day, 0), RUN_DAYS - 1)];
  var isSeasonStart = (day) => day < RUN_DAYS && dayInfo(day).dayOfSeason === 0;
  var isYearStart = (day) => day < RUN_DAYS && day % YEAR_DAYS === 0;
  var WEATHER_TABLE = {
    thaw: [["fair", 4], ["rain", 3], ["sun", 1], ["frost", 2]],
    summer: [["sun", 3], ["fair", 3], ["rain", 1], ["drought", 2]],
    gale: [["gale", 1]]
  };
  function draw(table, rng) {
    const total = table.reduce((s, [, w]) => s + w, 0);
    let r = rng() * total;
    for (const [weather, w] of table) {
      r -= w;
      if (r < 0) return weather;
    }
    return table[table.length - 1][0];
  }
  function makeWeather(seed2) {
    const rng = mulberry32(seed2 ^ 388821);
    return Array.from({ length: RUN_DAYS }, (_, d) => draw(WEATHER_TABLE[dayInfo(d).season], rng));
  }
  function forecast(weather, day) {
    const out = [];
    for (let d = day; d < Math.min(RUN_DAYS, day + FORECAST_DAYS); d += 1) out.push({ day: d, weather: weather[d], info: dayInfo(d) });
    return out;
  }
  function daysToGale(day) {
    let d = day;
    while (d < RUN_DAYS && dayInfo(d).season !== "gale") d += 1;
    return d - day;
  }

  // src/houses.ts
  var TOOLS = ["mill", "dry", "press", "water", "compost"];
  var HOUSES = {
    walled: {
      id: "walled",
      name: "Walled garden",
      line: "South wall, good soil, kind neighbours.",
      rule: "No special rule. Start here.",
      deck: ["wheat", "wheat", "chamomile", "chamomile", "sweetpea", "sweetpea", ...TOOLS],
      first: "sweetpea",
      needs: 0,
      planters: 4,
      frostStart: 0
    },
    sea: {
      id: "sea",
      name: "Sea wall",
      line: "Salt on the panes and a wind off the water.",
      rule: "Salt air: fresh goods spoil at the end of the Thaw too, not only when a Gale comes.",
      deck: ["sweetpea", "poppy", "lavender", "lavender", "sage", "poppy", ...TOOLS],
      first: "sweetpea",
      needs: 0,
      planters: 4,
      frostStart: 0
    },
    north: {
      id: "north",
      name: "North slope",
      line: "Long shadows. The sun comes late and goes early.",
      rule: "Long nights: Frost rises 3 a day all year, not 2.",
      deck: ["rye", "rye", "sage", "sage", "marigold", "sweetpea", ...TOOLS],
      first: "rye",
      needs: 1,
      planters: 4,
      frostStart: 0
    },
    ruin: {
      id: "ruin",
      name: "Old ruin",
      line: "Ivy through the roof and one bench fallen in.",
      rule: "Three planters, not four, and Blight never falls below 1.",
      deck: ["wheat", "poppy", "sage", "chamomile", "lavender", "marigold", ...TOOLS],
      first: "chamomile",
      needs: 2,
      planters: 3,
      frostStart: 0
    }
  };
  var HOUSE_IDS = Object.keys(HOUSES);

  // src/levels.ts
  var TURNS_LOSS = 5;
  var PANES_FROST = 6;
  var BARE_FROST = 3;
  var SETTING_LIST = [
    { id: "longwalk", name: "The long walk", text: "Every delivery is its own walk to the village." },
    { id: "salt", name: "Salt in the air", text: "Fresh goods spoil when the Thaw ends and halfway through High summer too, not only when a Gale comes." },
    { id: "turns", name: "Fair shares", text: `Deliver to the same regular twice in a row and the second order earns ${TURNS_LOSS} less Bloom.` },
    { id: "panes", name: "Loose panes", text: `When a Gale comes, every Blight adds ${PANES_FROST} Frost, not 3.` },
    { id: "bare", name: "Bare beds", text: `Every planter standing empty when a Gale comes adds ${BARE_FROST} Frost.` }
  ];
  var SETTINGS = Object.fromEntries(SETTING_LIST.map((s) => [s.id, s]));
  var SETTING_IDS = SETTING_LIST.map((s) => s.id);
  var LADDERS = {
    walled: ["turns", "longwalk", "salt", "bare", "panes"],
    sea: ["turns", "longwalk", "panes"],
    north: ["turns", "longwalk", "salt", "bare"],
    ruin: ["longwalk", "turns", "salt", "bare"]
  };
  var ladderFor = (house2) => LADDERS[house2];
  var topLevel = (house2) => LADDERS[house2].length + 1;
  var stepsAt = (house2, level) => LADDERS[house2].slice(0, Math.max(0, level - 1));
  var settingOn = (run2, id) => stepsAt(run2.house, run2.level).includes(id);
  var settingsAt = (house2, level) => stepsAt(house2, level).map((id) => SETTINGS[id]);
  var levelName = (level) => level <= 1 ? "The usual setting" : `Level ${level}`;
  var levelNews = (house2, level) => {
    const steps = ladderFor(house2);
    return level >= 2 && level <= steps.length + 1 ? SETTINGS[steps[level - 2]].text : "";
  };
  var levelToTry = (house2, best2) => Math.min(topLevel(house2), Math.max(1, Math.floor(best2) + 1));
  var levelsOpen = (house2, best2) => Array.from({ length: levelToTry(house2, best2) }, (_, i) => i + 1);

  // src/orders.ts
  var REGULARS = ["baker", "apothecary", "florist"];
  var REGULAR_INFO = {
    baker: { id: "baker", name: "Mrs Pell", title: "the baker", raw: "grain", processed: "flour", likes: "Grain and flour." },
    apothecary: { id: "apothecary", name: "Mr Aske", title: "the apothecary", raw: "herbs", processed: "dried", likes: "Fresh and dried herbs." },
    florist: { id: "florist", name: "Wren", title: "the florist", raw: "blooms", processed: "pressed", likes: "Cut blooms and pressed flowers." }
  };
  function orderBloom(wants2) {
    return 1 + Object.entries(wants2).reduce((s, [g, n]) => s + (n ?? 0) * (isRaw(g) ? 1 : 2), 0);
  }
  function makeOffers(regular, year, rng, nextId) {
    const r = REGULAR_INFO[regular];
    const extra = rng() < 0.5 ? 0 : 1;
    const rawWants = { [r.raw]: 3 + year + extra };
    const procWants = year === 1 ? { [r.processed]: 3 } : { [r.processed]: 1 + year, [r.raw]: year - 1 + (1 - extra) };
    return [rawWants, procWants].map((wants2, i) => ({ id: nextId + i, regular, wants: wants2, bloom: orderBloom(wants2) }));
  }
  var emptyLarder = () => Object.fromEntries(GOODS.map((g) => [g, 0]));
  function canFill(larder, wants2) {
    return Object.entries(wants2).every(([g, n]) => larder[g] >= (n ?? 0));
  }
  function missing(larder, wants2) {
    const out = {};
    for (const [g, n] of Object.entries(wants2)) {
      const short2 = (n ?? 0) - larder[g];
      if (short2 > 0) out[g] = short2;
    }
    return out;
  }

  // src/year.ts
  var OCCASIONS = {
    supper: { id: "supper", name: "Harvest supper", wants: [{ grain: 3, flour: 2 }, { grain: 4, flour: 4 }, { grain: 6, flour: 6 }] },
    wedding: { id: "wedding", name: "Village wedding", wants: [{ blooms: 4, pressed: 2 }, { blooms: 5, pressed: 4 }, { blooms: 6, pressed: 6 }] },
    infirmary: { id: "infirmary", name: "The sickroom", wants: [{ herbs: 4, dried: 2 }, { herbs: 5, dried: 4 }, { herbs: 6, dried: 6 }] },
    oven: { id: "oven", name: "The new oven", wants: [{ flour: 5 }, { flour: 7 }, { flour: 10 }] },
    tea: { id: "tea", name: "Tea for the mill", wants: [{ dried: 5 }, { dried: 7 }, { dried: 10 }] },
    album: { id: "album", name: "The school album", wants: [{ pressed: 5 }, { pressed: 7 }, { pressed: 10 }] },
    fair: { id: "fair", name: "The seed fair", wants: [{ grain: 3, herbs: 3, blooms: 3 }, { grain: 4, herbs: 4, blooms: 4 }, { grain: 5, herbs: 5, blooms: 5 }] },
    dance: { id: "dance", name: "The barn dance", wants: [{ grain: 4, blooms: 4 }, { grain: 6, blooms: 6 }, { grain: 8, blooms: 8 }] }
  };
  var YEAR_RULES = {
    mud: { id: "mud", name: "Muddy lanes", text: "Every delivery takes a play, not only the first of the day." },
    tired: { id: "tired", name: "Tired soil", text: "A crop sown where the same crop last grew gives 1 less of each good." },
    lowsun: { id: "lowsun", name: "Low sun", text: "Sunny days grow crops 1 less." },
    fussy: { id: "fussy", name: "Short purses", text: "Each regular takes only one of their two orders a season." },
    hard: { id: "hard", name: "Hard weather", text: "Each cold night and each day of drought adds 2 more Frost." },
    sharp: { id: "sharp", name: "A sharp Gale", text: "The Gale adds 3 more Frost when it arrives." },
    close: { id: "close", name: "Close air", text: "High summer raises Blight by 1 instead of easing it." }
  };
  function occasionBloom(wants2, year) {
    const worth = Object.entries(wants2).reduce((s, [g, n]) => s + (n ?? 0) * (isRaw(g) ? 1 : 2), 0);
    return year === 3 ? Math.round(worth * 1.5) : worth;
  }
  function offerOccasions(year, had, pages, rules, rng) {
    const ids = shuffle(Object.keys(OCCASIONS).filter((o) => !had.includes(o)), rng);
    const years = shuffle(Object.keys(YEAR_RULES).filter((r) => !rules.includes(r) && !(year === 3 && r === "sharp")), rng);
    const prizes = shuffle(Object.keys(PAGES).filter((p) => !pages.includes(p)), rng);
    return [0, 1].map((i) => {
      const wants2 = { ...OCCASIONS[ids[i]].wants[year - 1] };
      return { id: ids[i], wants: wants2, rule: years[i], prize: year < 3 ? prizes[i] : null, bloom: occasionBloom(wants2, year) };
    });
  }

  // src/garden.ts
  var BLOOM_GOAL = 120;
  var PACE = [20, 60, BLOOM_GOAL];
  var FROST_MAX = 30;
  var FROST_PER_DAY = 2;
  var GALE_JUMP = [9, 15];
  var GALE_JUMP_PER_BLIGHT = 3;
  var BLIGHT_MAX = 6;
  var BLIGHT_SAFE = 2;
  var BLIGHT_SEASON_DROP = 1;
  var frostRelief = (bloom, frost) => Math.min(frost, Math.max(0, bloom));
  var HEDGE_YIELD = 2;
  var HEDGE_GROWTH = 2;
  var HEDGE_FLOOR = [1, 4];
  var HEDGE_POLLEN = 1;
  var hedgeStands = (run2) => run2.stats.cleared === 0;
  var HAND_SIZE = 5;
  var PLAYS_PER_DAY = 2;
  var PLANTERS_MAX = 6;
  var emptyTallies = () => Object.fromEntries(REGULARS.map((r) => [r, { count: 0, goods: {} }]));
  var emptyPlanter = (hedge = false) => ({
    crop: null,
    growth: 0,
    mulch: false,
    cloche: false,
    fed: 0,
    hedge,
    last: null,
    tired: false,
    straw: false,
    dug: false
  });
  var clear = (p, straw = false) => {
    Object.assign(p, emptyPlanter(p.hedge), { last: p.crop ?? p.last, straw });
  };
  function newRun(seed2, house2 = "walled", level = 1) {
    const rng = mulberry32(seed2);
    const at = HOUSES[house2];
    const floor = house2 === "ruin" ? RUIN_FLOOR : 0;
    const run2 = {
      seed: seed2,
      house: house2,
      level,
      rng,
      day: 0,
      bloom: 0,
      frost: at.frostStart,
      blight: floor,
      blightFloor: floor,
      deck: [...at.deck],
      draw: shuffle(at.deck, rng),
      hand: [],
      discard: [],
      plays: 0,
      planters: Array.from({ length: at.planters }, () => emptyPlanter()),
      clearedYear: 0,
      larder: emptyLarder(),
      offers: { baker: [], apothecary: [], florist: [] },
      held: [],
      years: [],
      strains: {},
      picked: {},
      walkedDay: -1,
      stokedDay: -1,
      lastServed: null,
      dealt: false,
      weather: makeWeather(seed2),
      pages: [],
      pending: [],
      phase: "play",
      notes: [],
      stats: {
        delivered: 0,
        heldDeliveries: 0,
        cleared: 0,
        withered: 0,
        spoiled: 0,
        rotted: 0,
        deliveredTo: emptyTallies(),
        bloomByYear: Array(YEARS).fill(0),
        frostByYear: Array(YEARS).fill(0),
        occasionBloom: 0
      },
      nextId: 1
    };
    Object.assign(run2.planters[1], { crop: at.first, growth: CROPS[at.first].days });
    Object.assign(run2.planters[2], { crop: at.first, growth: CROPS[at.first].days - 2 });
    beginDay(run2);
    return run2;
  }
  var cropOf = (run2, id) => cropAs(id, run2.strains);
  var thisYear = (run2) => run2.years.find((y) => y.year === dayInfo(run2.day).year) ?? null;
  var planYear = (run2) => today(run2).year + (today(run2).season === "gale" ? 1 : 0);
  var planAhead = (run2) => run2.years.find((y) => y.year === planYear(run2)) ?? null;
  var yearRule = (run2, id) => thisYear(run2)?.rule === id;
  var has = (run2, page) => run2.pages.includes(page);
  var handSize = (run2) => HAND_SIZE + (has(run2, "longlight") ? 2 : 0);
  var playsPerDay = (run2) => PLAYS_PER_DAY + (has(run2, "manyhands") ? 1 : 0);
  var playsLeft = (run2) => Math.max(0, playsPerDay(run2) - run2.plays);
  var processMax = (run2) => has(run2, "millwheel") ? PROCESS_MORE : PROCESS_MAX;
  var today = (run2) => dayInfo(run2.day);
  var isRipe = (run2, p) => p.crop !== null && p.growth >= cropOf(run2, p.crop).days;
  var isGrowing = (run2, p) => p.crop !== null && !isRipe(run2, p);
  var canTrade = (run2) => run2.phase === "play" && today(run2).season !== "gale";
  var busy = (run2) => run2.phase !== "play" || run2.pending.length > 0;
  function setBlight(run2, value) {
    run2.blight = Math.min(BLIGHT_MAX, Math.max(run2.blightFloor, value));
  }
  function bank(run2, bloom) {
    const before = run2.bloom;
    run2.bloom = Math.min(BLOOM_GOAL, run2.bloom + bloom);
    run2.frost -= frostRelief(bloom, run2.frost);
    const year = today(run2).year;
    run2.stats.bloomByYear[year - 1] += run2.bloom - before;
    run2.stats.frostByYear[year - 1] = run2.frost;
    checkEnd(run2);
  }
  function checkEnd(run2) {
    if (run2.phase !== "play") return;
    if (run2.bloom >= BLOOM_GOAL) {
      run2.phase = "won";
      run2.notes.push("The Bloom ribbon is full: the village is in flower.");
    } else if (run2.frost >= FROST_MAX) {
      run2.frost = FROST_MAX;
      run2.phase = "lost";
      run2.notes.push("Frost has reached the glass before the village was in flower.");
    }
  }
  function drawCards(run2, n) {
    for (let i = 0; i < n; i += 1) {
      if (run2.draw.length === 0) {
        if (run2.discard.length === 0) return;
        run2.draw = shuffle(run2.discard, run2.rng);
        run2.discard = [];
      }
      run2.hand.push(run2.draw.pop());
    }
  }
  function playCost(run2, id) {
    if (id === "water" && has(run2, "barrel")) return 0;
    const crop = CARDS[id]?.crop;
    return crop && cropOf(run2, crop).free ? 0 : 1;
  }
  var DIG_GROWTH = 1;
  var canDigIn = (run2, p) => isGrowing(run2, p) && !p.dug;
  var digging = (run2, index) => CARDS[run2.hand[index]]?.target === "empty" && !run2.planters.some((p) => p.crop === null);
  function blockedReason(run2, index) {
    const card = CARDS[run2.hand[index]];
    if (!card || busy(run2)) return "Not now.";
    if (playsLeft(run2) < playCost(run2, card.id)) return "No plays left today. End the day.";
    if (digging(run2, index) && !run2.planters.some((p) => canDigIn(run2, p))) {
      return run2.planters.some((p) => isRipe(run2, p)) ? "Every planter is full. Harvest one first." : "Every planter is full, and each crop has had its seed dug in.";
    }
    if (card.target === "crop" && !run2.planters.some((p) => isGrowing(run2, p))) return "Nothing is growing to tend.";
    if (card.process && run2.larder[card.process] === 0) return `You have no ${card.process === "herbs" ? "fresh herbs" : card.process === "blooms" ? "cut blooms" : "grain"} to ${card.name.toLowerCase()}.`;
    if (card.id === "prune" && run2.blight <= run2.blightFloor) return "There is no blight to cut out.";
    return null;
  }
  function targetsFor(run2, index) {
    const card = CARDS[run2.hand[index]];
    if (!card) return [];
    const dig = digging(run2, index);
    if (card.target === "empty") return run2.planters.flatMap((p, i) => (dig ? canDigIn(run2, p) : p.crop === null) ? [i] : []);
    if (card.target === "crop") return run2.planters.flatMap((p, i) => isGrowing(run2, p) ? [i] : []);
    if (card.target === "hand") return run2.hand.flatMap((_, i) => i !== index ? [i] : []);
    return [];
  }
  var needsTarget = (card, run2, index) => card.target === "empty" || card.target === "crop" || card.target === "hand" && targetsFor(run2, index).length > 0;
  function playCard(run2, index, target = -1) {
    const card = CARDS[run2.hand[index]];
    if (!card || blockedReason(run2, index)) return false;
    if (needsTarget(card, run2, index) && !targetsFor(run2, index).includes(target)) return false;
    const planter = run2.planters[target];
    switch (card.id) {
      case "water":
        planter.growth += run2.weather[run2.day] === "rain" ? 2 : 1;
        break;
      case "mulch":
        planter.mulch = true;
        break;
      case "cloche":
        planter.cloche = true;
        break;
      case "feed":
        planter.fed += 1;
        break;
      case "prune":
        setBlight(run2, run2.blight - 2);
        break;
      case "compost": {
        setBlight(run2, run2.blight - 1);
        if (target >= 0) {
          const gone = run2.hand[target];
          run2.deck.splice(run2.deck.indexOf(gone), 1);
          run2.hand.splice(target, 1);
          if (target < index) index -= 1;
          run2.notes.push(`${CARDS[gone].name} composted: it leaves your deck.`);
        }
        break;
      }
      default:
        if (card.kind === "seed" && planter.crop) {
          planter.growth += DIG_GROWTH;
          planter.dug = true;
        } else if (card.kind === "seed") {
          Object.assign(planter, emptyPlanter(planter.hedge), { crop: card.crop, last: planter.last, tired: planter.last === card.crop, mulch: planter.straw });
        }
        if (card.process) {
          const n = Math.min(run2.larder[card.process], processMax(run2));
          const into = PROCESSED_FROM[card.process];
          run2.larder[card.process] -= n;
          run2.larder[into] += n;
          run2.notes.push(`${card.name}: ${n} ${card.process} \u2192 ${n} ${into}.`);
        }
    }
    run2.plays += playCost(run2, card.id);
    run2.hand.splice(index, 1);
    run2.discard.push(card.id);
    return true;
  }
  var blightPenalty = (run2) => Math.max(0, run2.blight - BLIGHT_SAFE);
  function harvestYield(run2, p) {
    if (!p.crop) return {};
    const crop = cropOf(run2, p.crop);
    const company = Math.min(crop.company ?? 0, run2.planters.filter((o) => o !== p && o.crop).length);
    const extra = p.fed + company + (p.hedge ? HEDGE_YIELD : 0) + (hedgeStands(run2) ? HEDGE_POLLEN : 0) - blightPenalty(run2) - (p.tired && yearRule(run2, "tired") ? 1 : 0);
    const out = {};
    for (const [g, n] of Object.entries(crop.yields)) out[g] = Math.max(0, (n ?? 0) + extra);
    return out;
  }
  var showBloom = (run2, p) => p.crop && run2.weather[run2.day] === "sun" ? cropOf(run2, p.crop).show ?? 0 : 0;
  function harvest(run2, index) {
    const p = run2.planters[index];
    if (!p || !isRipe(run2, p) || busy(run2)) return false;
    const id = p.crop;
    const crop = cropOf(run2, id);
    for (const [g, n] of Object.entries(harvestYield(run2, p))) run2.larder[g] += n ?? 0;
    if (crop.cleans) setBlight(run2, run2.blight - crop.cleans);
    if (crop.warms) run2.frost = Math.max(0, run2.frost - crop.warms);
    const show = showBloom(run2, p);
    if (crop.back !== void 0) Object.assign(p, { growth: crop.back, fed: 0, dug: false, tired: true, last: id });
    else clear(p, crop.straw);
    if (crop.draws) drawCards(run2, crop.draws);
    run2.picked[id] = (run2.picked[id] ?? 0) + 1;
    if (run2.picked[id] >= STRAIN_AT && !run2.strains[id]) run2.pending.push({ kind: "strain", crop: id, options: STRAINS[id].map((s) => s.id) });
    if (show) bank(run2, show);
    return true;
  }
  var hedgeLeft = (run2) => run2.stats.cleared < HEDGE_FLOOR.length && run2.planters.length < PLANTERS_MAX;
  var hedgeAvailable = (run2) => !busy(run2) && run2.clearedYear < today(run2).year && hedgeLeft(run2);
  function hedgeCost(run2) {
    const floor = Math.min(BLIGHT_MAX, run2.blightFloor + (HEDGE_FLOOR[run2.stats.cleared] ?? 0));
    const to = Math.min(BLIGHT_MAX, Math.max(floor, run2.blight + 1));
    const less = (hedgeStands(run2) ? HEDGE_POLLEN : 0) + blightPenalty({ ...run2, blight: to }) - blightPenalty(run2);
    const gale = today(run2).year < YEARS ? (to - run2.blight) * galePerBlight(run2) : 0;
    return { from: run2.blight, to, floor, less, gale };
  }
  function supply(run2) {
    const goods = new Set(GOODS.filter((g) => run2.larder[g] > 0));
    const crops = [...run2.deck.map((id) => CARDS[id].crop), ...run2.planters.map((p) => p.crop)];
    for (const id of crops) if (id) for (const g of Object.keys(cropAs(id, run2.strains).yields)) goods.add(g);
    for (const g of [...goods]) if (PROCESSED_FROM[g]) goods.add(PROCESSED_FROM[g]);
    return goods;
  }
  function clearHedge(run2) {
    if (!hedgeAvailable(run2)) return false;
    run2.planters.push(emptyPlanter(true));
    run2.clearedYear = today(run2).year;
    run2.blightFloor += HEDGE_FLOOR[run2.stats.cleared];
    setBlight(run2, run2.blight + 1);
    run2.stats.cleared += 1;
    return true;
  }
  var BASKET_MAX = 3;
  var basketFull = (run2) => run2.held.length >= BASKET_MAX;
  function fillOrder(run2, id) {
    if (!canTrade(run2) || busy(run2) || basketFull(run2)) return false;
    for (const regular of REGULARS) {
      const order2 = run2.offers[regular].find((o) => o.id === id);
      if (!order2) continue;
      if (!canFill(run2.larder, order2.wants)) return false;
      for (const [g, n] of Object.entries(order2.wants)) run2.larder[g] -= n ?? 0;
      run2.offers[regular] = yearRule(run2, "fussy") ? [] : run2.offers[regular].filter((o) => o.id !== id);
      run2.held.push({ ...order2, filledDay: run2.day });
      return true;
    }
    return false;
  }
  var turnLoss = (run2, order2) => settingOn(run2, "turns") && run2.lastServed === order2.regular ? TURNS_LOSS : 0;
  var deliveryBloom = (run2, order2) => Math.max(0, order2.bloom + (has(run2, "patience") && order2.filledDay < run2.day ? 2 : 0) - turnLoss(run2, order2));
  var orderBloom2 = (run2, order2) => deliveryBloom(run2, { ...order2, filledDay: run2.day });
  var walkIsEach = (run2) => yearRule(run2, "mud") || settingOn(run2, "longwalk");
  var walkCost = (run2) => run2.walkedDay === run2.day && !walkIsEach(run2) ? 0 : 1;
  var canDeliver = (run2) => canTrade(run2) && !busy(run2) && playsLeft(run2) >= walkCost(run2);
  function deliver(run2, id) {
    const i = run2.held.findIndex((o) => o.id === id);
    if (i < 0 || !canDeliver(run2)) return false;
    const order2 = run2.held[i];
    run2.plays += walkCost(run2);
    run2.walkedDay = run2.day;
    run2.held.splice(i, 1);
    setBlight(run2, run2.blight + 1);
    run2.stats.delivered += 1;
    if (order2.filledDay < run2.day) run2.stats.heldDeliveries += 1;
    const tally = run2.stats.deliveredTo[order2.regular];
    tally.count += 1;
    for (const [g, n] of Object.entries(order2.wants)) tally.goods[g] = (tally.goods[g] ?? 0) + (n ?? 0);
    const bloom = deliveryBloom(run2, order2);
    run2.lastServed = order2.regular;
    bank(run2, bloom);
    return true;
  }
  var STOVE_WARMTH = 2;
  var canStoke = (run2) => !busy(run2) && playsLeft(run2) > 0 && run2.stokedDay !== run2.day && run2.frost > 0;
  function stoke(run2) {
    if (!canStoke(run2)) return false;
    run2.plays += 1;
    run2.stokedDay = run2.day;
    run2.frost = Math.max(0, run2.frost - STOVE_WARMTH);
    return true;
  }
  function giveable(run2) {
    const y = thisYear(run2);
    const out = {};
    if (y?.state !== "open" || !canTrade(run2)) return out;
    for (const [g, n] of Object.entries(y.wants)) {
      const some = Math.min(run2.larder[g], (n ?? 0) - (y.given[g] ?? 0));
      if (some > 0) out[g] = some;
    }
    return out;
  }
  var stillWanted = (y) => Object.entries(y.wants).reduce((s, [g, n]) => s + (n ?? 0) - (y.given[g] ?? 0), 0);
  function give(run2) {
    const y = thisYear(run2);
    const goods = giveable(run2);
    if (!y || busy(run2) || !Object.keys(goods).length) return false;
    for (const [g, n] of Object.entries(goods)) {
      run2.larder[g] -= n ?? 0;
      y.given[g] = (y.given[g] ?? 0) + (n ?? 0);
    }
    if (stillWanted(y) === 0) {
      y.state = "done";
      run2.stats.occasionBloom += y.bloom;
      if (y.prize) gainPage(run2, y.prize);
      bank(run2, y.bloom);
    }
    return true;
  }
  function gainPage(run2, page) {
    run2.pages.push(page);
    if (page === "earlythaw") run2.frost = Math.max(0, run2.frost - 8);
  }
  function choose(run2, option) {
    const choice2 = run2.pending[0];
    if (!choice2 || run2.phase !== "play") return false;
    if (option === null) {
      if (choice2.kind !== "draft") return false;
    } else {
      const picked2 = choice2.options[option];
      if (!picked2) return false;
      if (choice2.kind === "occasion") run2.years.push({ ...picked2, year: planYear(run2), given: {}, state: "open" });
      else if (choice2.kind === "strain") run2.strains[choice2.crop] = picked2;
      else {
        run2.deck.push(picked2);
        run2.hand.push(picked2);
      }
    }
    if (option === null) drawCards(run2, 1);
    run2.pending.shift();
    return true;
  }
  function deal(run2) {
    run2.dealt = true;
    drawCards(run2, handSize(run2) - (run2.pending.some((c) => c.kind === "draft") ? 1 : 0));
  }
  function draftOptions(rng) {
    const seeds = pickN(DRAFT_SEEDS, 2, rng);
    return shuffle([...seeds, pickN(DRAFT_TOOLS, 1, rng)[0]], rng);
  }
  var SHARP_GALE = 3;
  var HARD_FROST = 2;
  var RUIN_FLOOR = 1;
  var galeBase = (run2, year) => (GALE_JUMP[year - 1] ?? 0) + (has(run2, "earlythaw") ? 2 : 0) + (has(run2, "manyhands") ? 3 : 0) + (run2.years.find((y) => y.year === year)?.rule === "sharp" ? SHARP_GALE : 0);
  var galePerBlight = (run2) => settingOn(run2, "panes") ? PANES_FROST : GALE_JUMP_PER_BLIGHT;
  var bareFrost = (run2) => settingOn(run2, "bare") ? BARE_FROST * run2.planters.filter((p) => !p.crop).length : 0;
  var galeJump = (run2) => galeBase(run2, today(run2).year) + run2.blight * galePerBlight(run2) + bareFrost(run2);
  var FIRST_DRAFT = 1;
  var FIRST_OCCASION = 2;
  var post = (run2, day) => {
    const d = today(run2);
    return d.season === "gale" && d.dayOfSeason === day && d.year < YEARS;
  };
  var newYear = (run2) => run2.day > 0 && isYearStart(run2.day);
  var draftToday = (run2) => run2.day === FIRST_DRAFT || post(run2, 0) || isSeasonStart(run2.day) && today(run2).season === "summer" || newYear(run2) && run2.catalogue !== today(run2).year;
  var occasionToday = (run2) => (run2.day === FIRST_OCCASION || post(run2, 1) || newYear(run2)) && !planAhead(run2);
  var ordersToday = (run2) => post(run2, 2) || isSeasonStart(run2.day) && today(run2).season !== "gale" && !(newYear(run2) && REGULARS.some((r) => run2.offers[r].length));
  var rulesHad = (run2) => [...run2.years.map((y) => y.rule), ...settingOn(run2, "longwalk") ? ["mud"] : []];
  var saltyMorning = (run2, d) => d.season === "summer" && (d.dayOfSeason === 0 && (run2.house === "sea" || settingOn(run2, "salt")) || d.dayOfSeason === d.seasonLength / 2 && settingOn(run2, "salt"));
  function beginDay(run2) {
    const info = today(run2);
    if (saltyMorning(run2, info)) spoil(run2);
    if (isSeasonStart(run2.day)) {
      if (run2.day > 0 && info.season !== "gale") setBlight(run2, run2.blight + (info.season === "summer" && yearRule(run2, "close") ? 1 : -BLIGHT_SEASON_DROP));
      if (info.season === "gale") galeArrives(run2);
    }
    checkEnd(run2);
    if (run2.phase !== "play") return;
    if (ordersToday(run2)) for (const r of REGULARS) {
      run2.offers[r] = makeOffers(r, planYear(run2), run2.rng, run2.nextId);
      run2.nextId += 2;
    }
    if (post(run2, 2)) run2.notes.push("Orders by post: fill them from tomorrow.");
    if (occasionToday(run2)) run2.pending.push({ kind: "occasion", options: offerOccasions(planYear(run2), run2.years.map((y) => y.id), run2.pages, rulesHad(run2), run2.rng) });
    if (post(run2, 0)) run2.catalogue = planYear(run2);
    if (draftToday(run2)) run2.pending.push({ kind: "draft", options: draftOptions(run2.rng) });
    deal(run2);
  }
  function spoil(run2) {
    if (has(run2, "cellar")) return;
    let spoiled = 0;
    for (const g of RAW) {
      spoiled += run2.larder[g];
      run2.larder[g] = 0;
    }
    run2.stats.spoiled += spoiled;
    if (spoiled) run2.notes.push(`${spoiled} fresh good${spoiled > 1 ? "s" : ""} spoiled.`);
  }
  function galeArrives(run2) {
    const jump = galeJump(run2);
    const bare = bareFrost(run2);
    run2.frost += jump;
    for (const r of REGULARS) run2.offers[r] = [];
    const open = run2.planters.filter((p) => p.crop && !p.cloche && !cropOf(run2, p.crop).galeproof);
    const ripe = open.filter((p) => isRipe(run2, p));
    const strike = has(run2, "hardy") ? 0 : run2.blight;
    const exposed = shuffle(open.filter((p) => isGrowing(run2, p)), run2.rng).slice(0, strike);
    for (const p of [...ripe, ...exposed]) clear(p);
    run2.stats.rotted += ripe.length;
    run2.stats.withered += exposed.length;
    run2.notes.push(`The Gale arrives: Frost +${jump}${bare ? `, ${bare} of it through empty planters` : ""}.`);
    const y = thisYear(run2);
    if (y?.state === "open") {
      y.state = "missed";
      run2.notes.push(`${OCCASIONS[y.id].name}: not enough set aside.`);
    }
    if (ripe.length) run2.notes.push(`${ripe.length} ripe crop${ripe.length > 1 ? "s" : ""} left out rotted.`);
    spoil(run2);
    if (exposed.length) run2.notes.push(`Blight withered ${exposed.length} growing crop${exposed.length > 1 ? "s" : ""}.`);
  }
  function growthToday(run2, p, weather) {
    if (!isGrowing(run2, p)) return 0;
    const crop = cropOf(run2, p.crop);
    const sun = (has(run2, "bees") ? 3 : 2) - (yearRule(run2, "lowsun") ? 1 : 0);
    let g = { fair: 1, sun, rain: 1, frost: 0, drought: 0, gale: crop.galeproof ? 1 : 0 }[weather];
    if (weather === "frost" && (crop.hardy || p.mulch || has(run2, "coldframe"))) g = 1;
    if (weather === "drought" && (p.mulch || has(run2, "coldframe"))) g = 1;
    if (p.hedge && weather !== "gale") g += HEDGE_GROWTH;
    return Math.max(0, g);
  }
  function frostToday(run2, weather) {
    return FROST_PER_DAY + ((weather === "frost" || weather === "drought") && yearRule(run2, "hard") ? HARD_FROST : 0) + (run2.house === "north" ? 1 : 0);
  }
  function frostAhead(run2) {
    const info = today(run2);
    if (run2.phase !== "play" || info.season === "thaw") return null;
    const last = info.year === YEARS;
    const end = last ? LAST_DAY + 1 : info.year * YEAR_DAYS;
    let frost = run2.frost + (info.season === "summer" && !last ? galeJump(run2) : 0);
    for (let d = run2.day; d < end; d += 1) frost += frostToday(run2, d < run2.day + FORECAST_DAYS || dayInfo(d).season === "gale" ? run2.weather[d] : "fair");
    return frost;
  }
  function tonight(run2) {
    const next = dayInfo(run2.day + 1);
    const none = { rots: [], spoils: 0, withers: 0, growing: [] };
    if (run2.phase !== "play" || run2.day >= LAST_DAY || next.dayOfSeason !== 0 && !saltyMorning(run2, next)) return none;
    const spoils = has(run2, "cellar") ? 0 : RAW.reduce((s, g) => s + run2.larder[g], 0);
    if (next.season === "summer") return saltyMorning(run2, next) ? { ...none, spoils } : none;
    if (next.season !== "gale") return none;
    const open = run2.planters.flatMap((p, i) => p.crop && !p.cloche && !cropOf(run2, p.crop).galeproof ? [i] : []);
    const ripens = (i) => {
      const p = run2.planters[i];
      return p.growth + growthToday(run2, p, run2.weather[run2.day]) >= cropOf(run2, p.crop).days;
    };
    const growing = open.filter((i) => !ripens(i));
    return { rots: open.filter(ripens), spoils, withers: has(run2, "hardy") ? 0 : Math.min(run2.blight, growing.length), growing };
  }
  function endDay(run2) {
    if (busy(run2)) return false;
    run2.notes = [];
    const weather = run2.weather[run2.day];
    const info = dayInfo(run2.day);
    for (const p of run2.planters) p.growth += growthToday(run2, p, weather);
    run2.frost += frostToday(run2, weather);
    run2.stats.frostByYear[info.year - 1] = run2.frost;
    checkEnd(run2);
    if (run2.phase === "play" && run2.day >= LAST_DAY) {
      run2.phase = "lost";
      run2.notes.push("The third Gale came before the village was in flower.");
    }
    if (run2.phase !== "play") return true;
    run2.discard.push(...run2.hand);
    run2.hand = [];
    run2.plays = 0;
    run2.dealt = false;
    run2.day += 1;
    beginDay(run2);
    return true;
  }

  // src/glossary.ts
  var KEYWORDS = {
    Bloom: `The village\u2019s goodwill. Deliveries and occasions fill it. Fill it to ${BLOOM_GOAL} before the third Gale arrives and the run is won. The marks show where a winning run stands as the first two Gales arrive: ${PACE[0]} and ${PACE[1]}.`,
    Frost: `The clock. It rises ${FROST_PER_DAY} a day (${FROST_PER_DAY + 1} on the North slope) and jumps when a Gale arrives. Every Bloom pushes it back 1 (never below 0), and the stove takes off ${STOVE_WARMTH}. From High summer on, the striped part shows where it will stand when the year\u2019s Gale has passed, with the basket delivered where that keeps the run alive. At ${FROST_MAX} the run is lost.`,
    Blight: `Rises 1 with every delivery and with the hedge. Above ${BLIGHT_SAFE}, every harvest yields 1 less of each good per level. When a Gale comes, each level withers one growing crop and adds ${GALE_JUMP_PER_BLIGHT} Frost.`,
    Gale: `Three hard days at the end of each year. On arrival Frost jumps ${GALE_JUMP[0]} in year 1 and ${GALE_JUMP[1]} in year 2, plus ${GALE_JUMP_PER_BLIGHT} per Blight. Ripe crops left out rot, fresh goods spoil, and Blight withers growing crops. Nothing grows but Winter rye, and nobody trades, but in years 1 and 2 the post brings a seed packet, next year\u2019s occasion and the Thaw\u2019s first orders. The third Gale ends the run.`,
    Hold: `A filled order waits in your basket, which has room for ${BASKET_MAX}, until you carry it to the village. It keeps through a Gale.`,
    Walk: "The first delivery of a day takes one of your plays. The rest of the basket can go with it for nothing, unless the lanes are muddy.",
    Strain: `Pick the same crop ${STRAIN_AT} times and it throws a new strain. You choose one of two, and every packet and plant of that crop is that strain for the rest of the run.`,
    Occasion: "One a year. Tap it to set aside goods from your larder: no play, no Blight. When it has them all you get its Bloom and its prize. If the Gale comes first, what you set aside is lost.",
    Fresh: "Grain, fresh herbs and cut blooms. They spoil when a Gale comes, and at the Sea wall when the Thaw ends too.",
    Processed: "Flour, dried herbs and pressed flowers. They keep through the Gale and pay 2 Bloom each instead of 1.",
    Hedge: `While it stands uncut, its wildlife pollinates the sunhouse: every harvest yields ${HEDGE_POLLEN} more of each good. Or clear it for a new planter: once a year, twice a run at most. Its ground grows crops ${HEDGE_GROWTH} faster a day and yields ${HEDGE_YIELD} more of each good. But old blight comes up: the first clearing raises Blight\u2019s floor by ${HEDGE_FLOOR[0]}, the second by ${HEDGE_FLOOR[1]}, and the first cut drives the wildlife off for good.`,
    Compost: "Removes a card from your deck for good.",
    Growth: `A crop ripens when its growth reaches the number on its seed. A fair or rainy day gives 1, sun 2; cold nights and drought give 0. Hedge ground adds ${HEDGE_GROWTH} a day outside a Gale.`
  };
  var KEYWORD_ORDER = ["Bloom", "Frost", "Blight", "Gale", "Growth", "Strain", "Fresh", "Processed", "Compost", "Hold", "Walk", "Hedge"];
  function keywordsIn(text) {
    return KEYWORD_ORDER.filter((k) => new RegExp(`\\b${k}`, "i").test(text)).map((k) => [k, KEYWORDS[k]]);
  }
  function cardTip(card, strains = {}) {
    let body = card.text;
    if (card.crop) body += ` ${cropAs(card.crop, strains).uses}`;
    const kind = card.kind === "seed" ? "Seed packet." : card.kind === "process" ? "Processing." : "Practice.";
    const spare = card.crop ? " With every planter taken, dig it in beside a growing crop: that crop grows 1, once a crop." : "";
    const strain = card.crop && !strains[card.crop] ? strainText(card.crop) : "";
    return { title: card.name, body: `${kind} ${body}${spare}${strain}`, keywords: keywordsIn(`${body} ${card.crop ? "growth" : ""}`) };
  }
  var strainText = (crop) => ` Pick it ${STRAIN_AT} times and it becomes ${STRAINS[crop].map((s) => s.name).join(" or ")}, as you choose.`;
  var cardTipById = (id, strains = {}, pages = []) => cardTip(cardAs(id, strains, pages), strains);
  var RULES = [
    ["The goal", `${BLOOM_GOAL} Bloom before the third Gale arrives. If Frost reaches ${FROST_MAX} first, the run is lost.`],
    ["A day", "Two plays: a card, the walk to the village or the stove. Picking crops, filling orders and setting goods aside are free. In the evening crops grow with the weather and you get five new cards. With every planter taken, a seed can be dug in once beside each crop: it grows 1."],
    ["Goods", "Grain, fresh herbs and cut blooms spoil when a Gale comes. Mill, Dry and Press cards make goods that keep and pay double."],
    ["Orders", `Filled ones wait in your basket (room for ${BASKET_MAX}), also through a Gale. Delivering earns Bloom, takes off as much Frost and adds 1 Blight.`],
    ["Strains", `Pick the same crop ${STRAIN_AT} times and you choose what all of it becomes.`],
    ["The occasion", "One a year. Set its goods aside before the Gale: it pays Bloom and, in years 1 and 2, a rule in your favour."],
    ["Blight", `Above ${BLIGHT_SAFE}, each level takes 1 from every harvest. Every level adds ${GALE_JUMP_PER_BLIGHT} to a Gale\u2019s Frost and withers one growing crop.`],
    ["The Gale", `Frost jumps ${GALE_JUMP[0]} in year 1 and ${GALE_JUMP[1]} in year 2. Ripe crops left out rot. For ${SEASON_DAYS.gale} days nothing grows and nobody trades, but the post brings next year\u2019s seeds and plans.`]
  ];
  var SAID = [
    ["longwalk", "The first delivery of a day takes one of your plays. The rest of the basket can go with it for nothing, unless the lanes are muddy.", "Every delivery is a walk of its own and takes one of your plays."],
    ["longwalk", "a card, the walk to the village or the stove", "a card, a walk to the village (one for every delivery) or the stove"],
    ["longwalk", "The walk to deliver takes a play, however many you carry.", "Every delivery takes a play."],
    ["salt", "They spoil when a Gale comes, and at the Sea wall when the Thaw ends too.", "They spoil when the Thaw ends, halfway through High summer and when a Gale comes."],
    ["salt", "cut blooms spoil when a Gale comes.", "cut blooms spoil when the Thaw ends, halfway through High summer and when a Gale comes."],
    ["salt", "Fresh goods spoil when a Gale comes; filled", "Fresh goods spoil when the Thaw ends, halfway through High summer and when a Gale comes; filled"],
    ["turns", "Delivering earns Bloom, takes off as much Frost and adds 1 Blight.", `Delivering earns Bloom, takes off as much Frost and adds 1 Blight. Serve the same regular twice in a row and the second order earns ${TURNS_LOSS} less.`],
    ["turns", "the rest are gone when the season ends.", `the rest are gone when the season ends. Deliver to the same regular twice in a row and the second order earns ${TURNS_LOSS} less Bloom.`],
    ["panes", `adds ${GALE_JUMP_PER_BLIGHT} Frost`, `adds ${PANES_FROST} Frost`],
    ["panes", `plus ${GALE_JUMP_PER_BLIGHT} per Blight`, `plus ${PANES_FROST} per Blight`],
    ["panes", `Every level adds ${GALE_JUMP_PER_BLIGHT} to`, `Every level adds ${PANES_FROST} to`],
    ["bare", " Ripe crops left out rot", ` Every empty planter adds ${BARE_FROST} more. Ripe crops left out rot`],
    ["bare", "Empty. Play a seed card", `Empty: it adds ${BARE_FROST} Frost if it stands so when a Gale comes. Play a seed card`]
  ];
  var SEA_SAID = [
    ["Fresh goods spoil when a Gale comes; filled", "Fresh goods spoil when the Thaw ends and when a Gale comes; filled"],
    ["cut blooms spoil when a Gale comes.", "cut blooms spoil when the Thaw ends and when a Gale comes."]
  ];
  var inRun = (text, run2) => (run2.house === "sea" ? SEA_SAID : []).reduce(
    (s, [was, is]) => s.replace(was, is),
    SAID.reduce((s, [id, was, is]) => settingOn(run2, id) ? s.replace(was, is) : s, text)
  );
  var tipIn = (tip, run2) => ({
    ...tip,
    body: inRun(tip.body, run2),
    ...tip.keywords ? { keywords: tip.keywords.map(([k, d]) => [k, inRun(d, run2)]) } : {}
  });
  var ruleLines = (run2) => RULES.map(([k, d]) => [k, inRun(d, run2)]);
  function barTip(bar) {
    const title = { bloom: "Bloom", frost: "Frost", blight: "Blight" }[bar];
    const extra = bar === "blight" ? ` It fades ${BLIGHT_SEASON_DROP} each new Thaw and High summer (in a year of close air, not that summer); Prune, Compost and marigolds cut it. It never falls below its floor (the hedge raises it). Max ${BLIGHT_MAX}.` : "";
    return { title, body: KEYWORDS[title] + extra };
  }
  var SEASON_TIP = {
    thaw: { title: "Thaw", body: `${SEASON_DAYS.thaw} days. Gentle weather, cold nights now and then. A seed draft, new orders, and a choice of two occasions for the year.` },
    summer: { title: "High summer", body: `${SEASON_DAYS.summer} days. Sun ripens crops fast; drought stops them. A seed draft and new orders.` },
    gale: { title: "Gale", body: `${SEASON_DAYS.gale} days. ${KEYWORDS.Gale}` }
  };
  var WEATHER_BODY = {
    fair: "Crops grow 1.",
    sun: "Crops grow 2.",
    rain: "Crops grow 1, and Water gives 2 today.",
    frost: "Crops do not grow, unless hardy or mulched (then 1).",
    drought: "Crops do not grow, unless mulched (then 1).",
    gale: "Crops do not grow, and nobody trades. As it lands, ripe crops rot and fresh goods spoil."
  };
  function weatherTip(weather, season, dayLabel) {
    return { title: `${dayLabel}: ${WEATHER_NAME[weather]}`, body: `${SEASON_NAME[season]}. ${WEATHER_BODY[weather]}` };
  }
  var goodsText = (wants2) => Object.entries(wants2).map(([g, n]) => counted(n ?? 0, GOOD_NAME[g])).join(" and ");
  function regularTip(id) {
    const r = REGULAR_INFO[id];
    return { title: `${r.name}, ${r.title}`, body: `Likes ${r.likes.toLowerCase()} Writes two orders each Thaw and High summer, a little bigger each year. Fill either or both from your larder (only one in a year of short purses); the rest are gone when the season ends.`, keywords: [["Hold", KEYWORDS.Hold], ["Walk", KEYWORDS.Walk]] };
  }
  function orderTip(order2, held) {
    const r = REGULAR_INFO[order2.regular];
    const body = held ? `Filled and waiting in your basket. Deliver it for ${order2.bloom} Bloom: Frost falls by as much (not below 0), and Blight rises 1. The walk takes a play. Nobody trades in a Gale.` : `${r.name} wants ${goodsText(order2.wants)}. Fill it to put it in your basket; deliver it now or later for ${order2.bloom} Bloom.`;
    return { title: held ? `Held: ${order2.bloom} Bloom` : `Order: ${order2.bloom} Bloom`, body, keywords: keywordsIn("Bloom Frost Blight Hold Walk") };
  }
  function cropTip(cropId, strains = {}) {
    const c = cropAs(cropId, strains);
    return { title: c.name, body: `Ripe at ${c.days} growth: ${yieldText(c)}. ${c.uses}${strains[cropId] ? "" : strainText(cropId)}`, keywords: keywordsIn("Growth Strain") };
  }
  function occasionTip(o) {
    const rule = YEAR_RULES[o.rule];
    const earns = `${o.bloom} Bloom${o.prize ? ` and the almanac page ${PAGES[o.prize].name}: ${PAGES[o.prize].text}` : "."}`;
    return { title: OCCASIONS[o.id].name, body: `Wants ${goodsText(o.wants)} by the Gale. It earns ${earns} The year has ${rule.name.toLowerCase()}: ${rule.text}`, keywords: [["Occasion", KEYWORDS.Occasion]] };
  }
  var STOVE_TIP = { title: "The stove", body: `Takes one play: Frost \u2212${STOVE_WARMTH}. Once a day, and it cannot take Frost below 0.` };
  function pageTip(id) {
    return { title: `Almanac: ${PAGES[id].name}`, body: PAGES[id].text };
  }
  function hedgeAsk(run2) {
    const { from, to, floor, less, gale } = hedgeCost(run2);
    const again = run2.stats.cleared > 0;
    const gain = `You gain a planter where crops grow ${HEDGE_GROWTH} faster a day and yield ${HEDGE_YIELD} more of each good.`;
    const costs = [less > 0 ? `every harvest gives ${less} less of each good` : "", gale > 0 ? `the next Gale adds ${gale} more Frost` : ""].filter(Boolean).join(", and ");
    const price = `Blight goes from ${from} to ${to}, and never below ${floor} again. ${again ? "" : "The wildlife leaves for good. "}${costs ? `${costs[0].toUpperCase()}${costs.slice(1)}.` : ""}`.trim();
    return { title: again ? `Cut the rest, for Blight ${to}?` : "Clear the hedge?", body: again ? `${price} ${gain}` : `${gain} ${price}`, keywords: HEDGE_TIP.keywords };
  }
  var HEDGE_TIP = { title: "The hedge", body: KEYWORDS.Hedge, keywords: keywordsIn("Blight") };
  var GOOD_TIP = (g, most = PROCESS_MAX) => ({
    title: GOOD_NAME[g][0].toUpperCase() + GOOD_NAME[g].slice(1),
    body: ["grain", "herbs", "blooms"].includes(g) ? `${KEYWORDS.Fresh} Mill, Dry or Press turn up to ${most} into keeping goods.` : KEYWORDS.Processed
  });
  var levelSheet = (house2, level) => ({
    title: `${HOUSES[house2].name}, ${levelName(level).toLowerCase()}`,
    body: house2 === "walled" ? "Each level keeps the rules of the levels below it." : `${HOUSES[house2].rule} Each level keeps the rules of the levels below it.`,
    keywords: settingsAt(house2, level).map((s) => [s.name, s.text])
  });

  // src/intro.ts
  var INTRO_KEY = "sunhouse.intro.v5";
  var INTRO_STEPS = [
    { target: "bloom", title: "Bloom: the goal", body: "The village\u2019s goodwill. Grow crops, fill orders and deliver them. Fill this bar before the third Gale comes and you win." },
    { target: "frost", title: "Frost: the clock", body: "It rises every day and leaps when a Gale comes. Each Bloom you earn pushes it back 1. If it fills, the run is lost." },
    { target: "garden", title: "Your planters", body: "Crops grow each evening with the weather above. The yellow rim means ripe: tap it to pick it." },
    { target: "hand", title: "Two plays a day", body: "Tap a card, then a planter. Hold a card to read it. What you do not play is put away tonight, and you draw five new cards tomorrow." }
  ];
  var canFillOne = (run2) => canTrade(run2) && Object.values(run2.offers).flat().some((o) => canFill(run2.larder, o.wants));
  var PARTS = [
    {
      id: "village",
      hides: false,
      when: canFillOne,
      step: { target: "village", title: "An order you can fill", body: "Tap it and it waits in your basket. The walk to deliver takes a play, however many you carry. Fresh goods spoil when a Gale comes; filled orders keep." }
    },
    { id: "second", hides: true, when: (run2) => run2.stats.delivered + run2.held.length > 0 || canFillOne(run2) },
    {
      id: "year",
      hides: true,
      when: (run2) => thisYear(run2) !== null,
      step: { target: "year", title: "The year\u2019s occasion", body: "It wants these goods before the Gale. Tap here to set aside what you have: it takes no play." }
    },
    {
      id: "blight",
      hides: true,
      when: (run2) => run2.blight > 0,
      step: { target: "blight", title: "Blight: the catch", body: "Every delivery adds 1. Above 2 it shrinks your harvests, and all of it makes the Gale worse. It fades a little each season." }
    },
    { id: "stove", hides: true, when: (run2) => run2.frost >= 6 },
    {
      id: "hedge",
      hides: true,
      when: (run2) => run2.stats.delivered > 0 && run2.walkedDay < run2.day,
      step: { target: "hedge", title: "The hedge", body: "Its wildlife adds 1 to every harvest. You can clear it for one more planter on rich ground, but the wildlife goes and some Blight stays for good." }
    },
    {
      id: "gale",
      hides: false,
      when: (run2) => today(run2).season === "summer" && daysToGale(run2.day) < FORECAST_DAYS,
      step: { target: "frost", title: "A Gale is coming", body: "The striped part is where Frost will stand when it has passed. As it lands, ripe crops rot and fresh goods spoil. Dried, milled and pressed goods keep." }
    }
  ];
  var hiddenParts = (run2, seen2) => PARTS.filter((p) => p.hides && !seen2.includes(p.id) && !p.when(run2)).map((p) => p.id);
  var newParts = (run2, seen2) => PARTS.filter((p) => !seen2.includes(p.id) && p.when(run2));
  function getStorage(source) {
    try {
      return source() ?? null;
    } catch {
      return null;
    }
  }
  function loadSeen(storage2) {
    try {
      const raw = JSON.parse(storage2?.getItem(INTRO_KEY) ?? "[]");
      return Array.isArray(raw) ? raw.filter((x) => typeof x === "string") : [];
    } catch {
      return [];
    }
  }
  function saveSeen(storage2, seen2) {
    if (!storage2) return false;
    try {
      storage2.setItem(INTRO_KEY, JSON.stringify(seen2));
      return true;
    } catch {
      return false;
    }
  }

  // src/forecast.ts
  function carry(run2, orders, from = run2.day, worst = false) {
    const info = today(run2);
    const last = info.year === YEARS;
    const end = last ? LAST_DAY + 1 : info.year * YEAR_DAYS;
    const out = { frost: run2.frost, lost: false, won: false, all: false };
    let { blight, bloom, lastServed } = run2;
    let i = 0;
    for (let d = run2.day; d < end; d += 1) {
      const at = dayInfo(d);
      if (!last && d > run2.day && at.season === "gale" && at.dayOfSeason === 0) {
        out.frost += galeBase(run2, at.year) + blight * galePerBlight(run2) + bareFrost(run2);
        if (out.frost >= FROST_MAX) out.lost = true;
      }
      if (at.season !== "gale" && d >= from) {
        let plays = d === run2.day ? playsLeft(run2) : playsPerDay(run2);
        let walked = d === run2.day && run2.walkedDay === d;
        for (; i < orders.length; i += 1) {
          const cost = walked && !walkIsEach(run2) ? 0 : 1;
          if (plays < cost) break;
          plays -= cost;
          walked = true;
          const paid = deliveryBloom({ ...run2, day: d, lastServed }, orders[i]);
          lastServed = orders[i].regular;
          bloom += paid;
          blight = Math.min(BLIGHT_MAX, blight + 1);
          out.frost -= frostRelief(paid, out.frost);
          if (bloom >= BLOOM_GOAL && !out.lost) out.won = true;
        }
      }
      const known2 = d < run2.day + FORECAST_DAYS || at.season === "gale";
      out.frost += frostToday(run2, known2 ? run2.weather[d] : worst ? "drought" : "fair");
      if (out.frost >= FROST_MAX) out.lost = true;
    }
    if (out.won) out.lost = false;
    out.all = i === orders.length;
    return out;
  }
  function sequences(orders, k) {
    if (k === 0) return [[]];
    return orders.flatMap((o, i) => sequences(orders.filter((_, j) => j !== i), k - 1).map((rest) => [o, ...rest]));
  }
  function rescue(run2) {
    const info = today(run2);
    if (!run2.held.length || info.season === "gale") return null;
    let best2 = null;
    const days = Array.from({ length: info.seasonLength - info.dayOfSeason }, (_, i) => run2.day + i);
    for (const day of days) for (let k = run2.held.length; k > 0; k -= 1) {
      const tried2 = sequences(run2.held, k).map((orders) => ({ orders, sure: carry(run2, orders, day, true), end: carry(run2, orders, day) })).map((t) => ({ ...t, ok: t.sure.all && !t.sure.lost }));
      const good = tried2.filter((t) => t.ok);
      if (!good.length) continue;
      const any = good.length === tried2.length;
      const pick2 = good.reduce((a, b) => (any ? b.end.frost > a.end.frost : b.end.frost < a.end.frost) ? b : a);
      const plan = { orders: pick2.orders, any, day, frost: pick2.end.frost, won: good.every((t) => t.sure.won) };
      if (!best2 || plan.won && !best2.won || plan.won === best2.won && plan.frost < best2.frost) best2 = plan;
    }
    return best2;
  }
  function losing(run2) {
    for (let k = 1; k <= run2.held.length; k += 1) {
      const bad = sequences(run2.held, k).map((orders) => ({ orders, end: carry(run2, orders) })).filter((t) => t.end.lost);
      if (bad.length) {
        const most = bad.reduce((a, b) => b.end.frost > a.end.frost ? b : a);
        return { orders: most.orders, frost: most.end.frost };
      }
    }
    return null;
  }
  function tonightAdds(run2) {
    const lands = run2.day < LAST_DAY && dayInfo(run2.day + 1).season === "gale" && today(run2).season !== "gale";
    return frostToday(run2, run2.weather[run2.day]) + (lands ? galeJump(run2) : 0);
  }
  var freezesTonight = (run2) => run2.phase === "play" && run2.frost + tonightAdds(run2) >= FROST_MAX;
  var endsTonight = (run2) => freezesTonight(run2) || run2.phase === "play" && run2.day >= LAST_DAY;
  function tried(run2, ...moves) {
    const { rng: _, ...plain } = run2;
    const r = { ...structuredClone(plain), rng: mulberry32(1) };
    for (const m of moves) {
      r.pending = [];
      if (!m.go(r)) return null;
    }
    return r;
  }
  var picks = (run2) => run2.planters.flatMap((p, i) => p.crop && isRipe(run2, p) ? [{ what: `pick the ${cropOf(run2, p.crop).name}`, go: (r) => harvest(r, i) }] : []);
  var play = (run2, i, target = -1) => ({ what: `play ${CARDS[run2.hand[i]].name}`, go: (r) => playCard(r, i, target) });
  function waysToday(run2) {
    const attempt = (...moves) => {
      const r = tried(run2, ...moves);
      if (!r || r.phase !== "won" && (run2.day >= LAST_DAY || r.frost + tonightAdds(r) >= run2.frost + tonightAdds(run2))) return [];
      return [{ what: moves.map((m) => m.what).join(", then "), to: r.frost + tonightAdds(r), won: r.phase === "won" }];
    };
    const best2 = (ways) => ways.sort((a, b) => Number(b.won) - Number(a.won) || a.to - b.to).slice(0, 1);
    const fills = REGULARS.flatMap((id) => run2.offers[id]).map((o) => ({ what: `fill and deliver ${REGULAR_INFO[o.regular].name}\u2019s order`, go: (r) => fillOrder(r, o.id) && deliver(r, o.id) }));
    const ready = [...picks(run2), ...run2.hand.flatMap((id, i) => CARDS[id].process ? [play(run2, i)] : [])];
    const now = [
      ...run2.held.flatMap((o) => attempt({ what: `deliver ${REGULAR_INFO[o.regular].name}\u2019s order`, go: (r) => deliver(r, o.id) })),
      ...fills.flatMap((f) => attempt(f))
    ];
    return [
      ...best2(now.length ? now : ready.flatMap((m) => fills.flatMap((f) => attempt(m, f)))),
      ...attempt({ what: "finish the occasion", go: (r) => give(r) }),
      ...best2(picks(run2).flatMap((m) => attempt(m))),
      ...attempt({ what: "light the stove", go: (r) => stoke(r) }),
      ...best2(run2.hand.flatMap((id, i) => id === "prune" ? attempt({ ...play(run2, i), what: "prune the Blight" }) : []))
    ];
  }
  function lastChance(run2) {
    const ways = waysToday(run2).map((w) => `${w.what} (${w.won ? "it wins the run" : w.to < FROST_MAX ? `Frost ${w.to} tomorrow` : `Frost ${w.to}: not enough alone`})`);
    const now = run2.day >= LAST_DAY ? `This is the last day, and Bloom is at ${run2.bloom} of ${BLOOM_GOAL}. End it and the run is lost.` : `Frost is at ${run2.frost} and tonight adds ${tonightAdds(run2)}. At ${FROST_MAX} the run is lost.`;
    return ways.length ? `${now} Today you can still ${ways.length > 1 ? `${ways.slice(0, -1).join(", ")} or ${ways[ways.length - 1]}` : ways[0]}.` : now;
  }
  function morning(was, run2) {
    const { rots, withers } = tonight(run2);
    const goods = { ...run2.larder };
    if (!has(run2, "cellar")) for (const g of RAW) goods[g] = 0;
    const over = [...run2.held.map((o) => o.wants), ...REGULARS.map((r) => run2.stats.deliveredTo[r].goods), ...run2.years.filter((y) => y.state === "done").map((y) => y.given)];
    for (const wants2 of over) for (const [g, n] of Object.entries(wants2)) goods[g] += n ?? 0;
    const sown = run2.planters.filter((p, i) => p.crop && !was.planters[i]?.crop).length;
    return {
      goods,
      crops: run2.planters.filter((p) => p.crop).length - rots.length - withers - sown,
      basket: run2.held.length,
      bloom: run2.bloom,
      frost: run2.frost + tonightAdds(run2),
      blight: run2.blight
    };
  }
  function better(a, b, picked2) {
    const more = [...GOODS.map((g) => a.goods[g] - b.goods[g]), a.crops - b.crops, a.bloom - b.bloom];
    const cold = [b.frost - a.frost, b.blight - a.blight];
    return [...more, ...cold, a.basket - b.basket].every((d) => d >= 0) && [...more, ...picked2 ? cold : []].some((d) => d > 0);
  }
  var evePicks = (run2) => run2.planters.flatMap((p, i) => p.crop && isRipe(run2, p) ? [{ what: `pick the ${cropOf(run2, p.crop).name}`, exact: `pick the ${cropOf(run2, p.crop).name} in planter ${i + 1}`, pick: true, go: (r) => harvest(r, i) }] : []);
  var eveCards = (run2) => run2.hand.flatMap((id, i) => {
    if (blockedReason(run2, i)) return [];
    if (!needsTarget(CARDS[id], run2, i)) return [{ ...play(run2, i), exact: play(run2, i).what }];
    return targetsFor(run2, i).map((t) => {
      const move = play(run2, i, t);
      const crop = run2.planters[t]?.crop;
      if (CARDS[id].target === "hand" || !crop) return { ...move, exact: move.what };
      const at = `the ${cropOf(run2, crop).name} in planter ${t + 1}`;
      return digging(run2, i) ? { ...move, what: `dig in ${CARDS[id].name}`, exact: `dig ${CARDS[id].name} in beside ${at}` } : { ...move, exact: `${move.what} on ${at}` };
    });
  });
  var eveOrders = (run2) => [
    ...REGULARS.flatMap((id) => run2.offers[id]).map((o) => ({ what: "fill an order", exact: `fill ${REGULAR_INFO[o.regular].name}\u2019s order for ${goodsText(o.wants)}`, go: (r) => fillOrder(r, o.id) })),
    { what: "finish the occasion", exact: "finish the occasion", go: (r) => give(r) }
  ];
  function nameThem(all, helps) {
    const seen2 = all.map((m) => ({ m, ok: helps(m) })).filter((x) => x.ok !== null);
    const clear2 = (what) => seen2.every((x) => x.m.what !== what || x.ok);
    return [...new Set(seen2.filter((x) => x.ok).map(({ m }) => clear2(m.what) ? m.what : m.exact))];
  }
  function galeWays(run2) {
    const idle = morning(run2, run2);
    const after = (...moves) => {
      const r = tried(run2, ...moves);
      return r && (r.phase === "won" ? "won" : morning(run2, r));
    };
    const beats = (a, b, picked2) => a !== null && b !== "won" && (a === "won" || b === null || better(a, b, picked2));
    const ready = evePicks(run2);
    const all = [...ready, ...eveOrders(run2), ...eveCards(run2)];
    const alone = new Map(all.map((m) => [m.exact, after(m)]));
    const helps = (m) => alone.get(m.exact) === null ? null : beats(alone.get(m.exact) ?? null, idle, Boolean(m.pick));
    const ways = nameThem(all, helps);
    const tends = (m) => m.what === `play ${CARDS.water.name}` || m.what.startsWith("dig in ");
    const firsts = all.filter((m) => (m.pick || tends(m)) && helps(m) === false);
    const chains = firsts.map((m) => {
      const r = tried(run2, m);
      r.pending = [];
      const isProcess = (t) => Object.values(CARDS).some((c) => c.process && t.what === `play ${c.name}`);
      const then = m.pick ? [...eveOrders(r), ...eveCards({ ...r, hand: r.hand.slice(0, run2.hand.length) }).filter(isProcess)] : evePicks(r);
      return { m, then: nameThem(then, (t) => {
        const both = after(m, t);
        if (both === null) return null;
        if (!m.pick && (alone.has(t.exact) || !m.exact.endsWith(t.exact.slice(5)))) return false;
        return beats(both, idle, Boolean(t.pick)) && (!alone.has(t.exact) || beats(both, alone.get(t.exact) ?? null, Boolean(t.pick)));
      }) };
    });
    let tended = false;
    for (const { m, then } of chains) {
      if (!then.length || !m.pick && tended) continue;
      if (!m.pick) tended = true;
      const every = chains.every((c) => c.m.what !== m.what || c.then.includes(then[0]));
      const way = m.pick ? `${every ? m.what : m.exact}, then ${then[0]}` : `${m.exact}, then pick it`;
      if (!ways.includes(way)) ways.push(way);
    }
    return ways;
  }
  function galeTakes(run2) {
    if (daysToGale(run2.day) !== 1 || run2.day >= LAST_DAY) return null;
    const { rots, spoils, withers } = tonight(run2);
    const all = galeWays(run2);
    const open = thisYear(run2)?.state === "open" && all.some((w) => w.endsWith("finish the occasion"));
    if (!all.length || !(open || rots.length + spoils + withers)) return null;
    const single = all.filter((w) => w.startsWith("play ") && !w.includes(", then ")).map((w) => w.slice(5));
    const ways = [...all.filter((w) => !w.startsWith("play ") || w.includes(", then ")), ...single.length ? [`play ${list(single, "or")}`] : []];
    const n = (k, what) => `${k} ${what}${k === 1 ? "" : "s"}`;
    const takes = [
      rots.length && `${n(rots.length, "ripe crop")} will rot`,
      withers && `Blight will wither ${n(withers, "growing crop")}`,
      spoils && `${n(spoils, "fresh good")} will spoil`,
      open && "the year\u2019s occasion will be missed"
    ].filter((t) => Boolean(t));
    return `The Gale lands tonight: ${list(takes, "and")}. Today you can still ${ways.some((w) => w.includes(", then ")) ? ways.join("; or ") : list(ways, "or")}.`;
  }
  var list = (parts, word) => parts.length > 1 ? `${parts.slice(0, -1).join(", ")} ${word} ${parts[parts.length - 1]}` : parts[0];
  function stoveAlone(run2) {
    const info = today(run2);
    const last = info.year === YEARS;
    const end = last ? LAST_DAY + 1 : info.year * YEAR_DAYS;
    let { frost } = run2;
    for (let d = run2.day; d < end; d += 1) {
      const at = dayInfo(d);
      if (!last && d > run2.day && at.season === "gale" && at.dayOfSeason === 0) frost += galeJump(run2);
      if (frost >= FROST_MAX) return null;
      if (d > run2.day || canStoke({ ...run2, pending: [] })) frost = Math.max(0, frost - STOVE_WARMTH);
      frost += frostToday(run2, d < run2.day + FORECAST_DAYS || at.season === "gale" ? run2.weather[d] : "drought");
      if (frost >= FROST_MAX) return null;
    }
    return frost;
  }
  var named = (orders) => orders.map((o) => `${REGULAR_INFO[o.regular].name}\u2019s order for ${goodsText(o.wants)}`).join(", then ");
  function frostSays(run2) {
    const info = today(run2);
    const last = info.year === YEARS;
    const gale = info.season === "gale";
    const when = last ? "on the last evening" : "after the Gale";
    const tonight2 = `+${frostToday(run2, run2.weather[run2.day])} tonight`;
    const ahead = frostAhead(run2);
    const doomed = (at) => ({ ahead: at, end: at ?? run2.frost + tonightAdds(run2), fatal: true, text: `+${tonightAdds(run2)} tonight ends the run`, how: lastChance(run2) });
    if (ahead === null && freezesTonight(run2)) return doomed(null);
    if (ahead === null) return { ahead, end: run2.frost, fatal: false, text: last ? tonight2 : `${tonight2}, +${galeJump(run2)} as the Gale lands`, how: "" };
    const held = run2.held.length;
    const plan = rescue(run2);
    const stands = `As things are, Frost stands at ${ahead} ${when}.`;
    if (plan?.won && plan.day === run2.day && plan.any && plan.orders.length === held) {
      return { ahead, end: run2.frost, fatal: false, text: "Deliver the basket to win", how: `The basket is worth the last of the Bloom: deliver it today and the run is won.` };
    }
    if (ahead < FROST_MAX) {
      const now = held && !gale ? carry(run2, run2.held) : null;
      if (now?.lost) return { ahead, end: ahead, fatal: false, text: `${ahead}, but ${now.frost} if you deliver`, how: `${stands} Delivering the whole basket would make it ${now.frost}, and ${FROST_MAX} loses the run: each delivery adds a Blight, and there is little Frost to take off.` };
      const part = held && !gale ? losing(run2) : null;
      if (part) {
        const some = part.orders.length === 1 ? "one order" : "some orders";
        return { ahead, end: ahead, fatal: false, text: `${ahead}, but ${part.frost} after ${some}`, how: `${stands} Delivering only ${named(part.orders)} would make it ${part.frost}, and ${FROST_MAX} loses the run: each delivery adds a Blight, and there is little Frost to take off.` };
      }
      return { ahead, end: ahead, fatal: false, text: `${ahead} ${when}`, how: stands };
    }
    if (!plan) {
      if (run2.day < LAST_DAY && freezesTonight(run2)) return doomed(ahead);
      const lost = `${stands} At ${FROST_MAX} the run is lost.`;
      const warm = stoveAlone(run2);
      if (warm !== null) return { ahead, end: warm, fatal: false, text: `${ahead}, or ${warm} with the stove`, how: `${lost} The stove lit every day from now on${gale || last ? "" : ", the Gale\u2019s days too,"} makes it ${warm}.` };
      const days = gale || last ? 0 : info.seasonLength - info.dayOfSeason;
      const text2 = gale ? `${ahead} ${when}` : `${ahead} unless you do more`;
      const time = days ? ` ${days === 1 ? "Today is the last day" : `There are ${days} days, today included,`} before the Gale lands.` : "";
      const helps = gale ? ` The stove takes off ${STOVE_WARMTH} a day, also in the Gale.` : ` ${held ? "The basket alone does not save it: it takes" : "It takes"} new deliveries, the stove (${STOVE_WARMTH} a day${last ? "" : ", also in the Gale"})${last ? "" : " and less Blight"}.`;
      return { ahead, end: ahead, fatal: true, text: text2, how: `${lost}${time}${helps}` };
    }
    const n = plan.orders.length;
    const names = named(plan.orders);
    const what = plan.any ? n === held ? n === 1 ? "the basket" : `all ${n} orders in the basket` : `any ${n} of the ${held} orders in the basket` : names;
    const day = plan.day === run2.day ? "today" : `on day ${plan.day + 1}`;
    const end = plan.won ? "wins the run" : `makes it ${plan.frost}`;
    const plain = plan.any && n === held && plan.day === run2.day;
    const text = `${ahead}, ${plan.won ? "or a win" : `or ${plan.frost}`}${plain ? " if you deliver" : ": see how"}`;
    return { ahead, end: plan.won ? run2.frost : plan.frost, fatal: false, text, how: `${stands} At ${FROST_MAX} the run is lost. Delivering ${what} ${day} ${end}.` };
  }

  // src/motion.ts
  var GROW = "cubic-bezier(.2,.7,.2,1)";
  var OUT = "ease-out";
  var read = (run2) => ({
    seed: run2.seed,
    day: run2.day,
    over: run2.phase !== "play",
    bars: { bloom: run2.bloom, frost: run2.frost, blight: run2.blight },
    larder: { ...run2.larder },
    beds: run2.planters.map((p) => ({ crop: p.crop, days: p.crop ? cropOf(run2, p.crop).days : 1, growth: p.growth, ripe: isRipe(run2, p), mark: `${p.mulch}${p.cloche}${p.fed}` })),
    held: run2.held.map((o) => o.id)
  });
  var drawnHeight = (days, growth) => growth <= 0 ? 8 : 14 + 60 * Math.min(1, growth / days);
  function harvestIcons(before, after, most = 6) {
    const gained = GOODS.map((g) => ({ g, n: Math.max(0, after[g] - before[g]) })).filter((x) => x.n > 0);
    const out = [];
    while (out.length < most && gained.some((x) => x.n > 0)) for (const x of gained) if (x.n > 0 && out.length < most) {
      out.push(x.g);
      x.n -= 1;
    }
    return out;
  }
  var FxLayer = class {
    constructor(root2, run2, selected2) {
      this.still = window.matchMedia("(prefers-reduced-motion: reduce)");
      // what flies between places
      this.was = null;
      this.picked = null;
      this.running = [];
      this.ghosts = [];
      this.counting = 0;
      // Taken from the old page just before it goes.
      this.flown = null;
      this.bedBoxes = [];
      this.heldOld = /* @__PURE__ */ new Map();
      this.house = null;
      this.root = root2;
      this.run = run2;
      this.selected = selected2;
      this.air = document.createElement("div");
      this.air.className = "air";
      this.air.setAttribute("aria-hidden", "true");
      document.body.append(this.air);
    }
    // End everything that is moving, at once, and clear up after it.
    finish() {
      cancelAnimationFrame(this.counting);
      for (const a of this.running) a.cancel();
      for (const g of this.ghosts) g.remove();
      this.running = [];
      this.ghosts = [];
    }
    before() {
      this.finish();
      this.flown = null;
      this.heldOld.clear();
      this.house = null;
      if (this.still.matches || !this.was) return;
      const now = this.run();
      if (!now || now.seed !== this.was.seed) return;
      const next = read(now);
      if (JSON.stringify(next) === JSON.stringify(this.was)) return;
      const box = (el) => {
        const { left, top, width, height } = el.getBoundingClientRect();
        return { left, top, width, height };
      };
      if (this.picked !== null) {
        const art = this.root.querySelector(`[data-card="${this.picked}"] .card__art`);
        if (art) this.flown = { art, box: box(art) };
      }
      this.bedBoxes = [...this.root.querySelectorAll("[data-planter]")].map(box);
      this.root.querySelectorAll("[data-deliver]").forEach((node) => this.heldOld.set(Number(node.dataset.deliver), { node, box: box(node) }));
      this.house = this.root.querySelector(".scene > .house");
    }
    after() {
      const run2 = this.run();
      const was = this.was;
      const now = run2 ? read(run2) : null;
      this.was = now;
      this.picked = this.selected();
      if (this.still.matches || !was || !now || was.seed !== now.seed || JSON.stringify(was) === JSON.stringify(now)) return;
      this.gauges(was, now);
      if (now.day !== was.day) this.dayPasses(was, now);
      else {
        this.planters(was, now);
        this.basket(was, now);
      }
    }
    play(el, frames, options) {
      if (!el) return null;
      const a = el.animate(frames, { fill: "backwards", ...options });
      this.running.push(a);
      return a;
    }
    // Something that exists only while it moves.
    ghost(node, into, frames, options, done) {
      into.append(node);
      this.ghosts.push(node);
      const a = this.play(node, frames, { fill: "both", ...options });
      a?.addEventListener("finish", () => {
        node.remove();
        done?.();
      });
    }
    place(node, b) {
      node.style.cssText += `;position:absolute;margin:0;left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`;
      return node;
    }
    // The bars slide to their new length and the numbers count along. The page
    // already holds the true number; the counting one is drawn over it.
    gauges(was, now) {
      const max = { bloom: BLOOM_GOAL, frost: FROST_MAX, blight: BLIGHT_MAX };
      const moved = [];
      for (const k of ["bloom", "frost", "blight"]) {
        if (was.bars[k] === now.bars[k]) continue;
        this.play(this.root.querySelector(`.ribbon--${k} .ribbon__fill`), [{ transform: `scaleX(${was.bars[k] / max[k]})` }, { transform: `scaleX(${now.bars[k] / max[k]})` }], { duration: 500, easing: OUT });
        const el = this.root.querySelector(`.ribbon--${k} .ribbon__value b`);
        if (el) moved.push({ el, from: was.bars[k], to: now.bars[k] });
      }
      if (!moved.length) return;
      const start = performance.now();
      const step2 = (t) => {
        const q = Math.min(1, Math.max(0, (t - start) / 500));
        for (const m of moved) {
          if (q < 1) m.el.dataset.count = String(Math.round(m.from + (m.to - m.from) * (1 - (1 - q) ** 2)));
          else delete m.el.dataset.count;
        }
        if (q < 1) this.counting = requestAnimationFrame(step2);
      };
      step2(start);
    }
    // The evening. Night dips over the plate while the next day comes down the
    // glass from the ridge, bringing its sky and the longer frost; then the crops
    // that grew, grow. All done in 900ms.
    dayPasses(was, now) {
      const scene = this.root.querySelector(".scene");
      if (!scene) return;
      this.play(scene.querySelector(".scene__night"), [{ opacity: 0 }, { opacity: 0.45, offset: 0.4 }, { opacity: 0 }], { duration: 500, easing: "ease-in-out" });
      if (this.house) {
        const pane = document.createElement("div");
        pane.className = "scene__old";
        pane.append(this.house);
        const how = { duration: 600, easing: "ease-in-out" };
        this.play(this.house, [{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }], { ...how, fill: "both" });
        this.ghost(pane, scene, [{ transform: "translateY(0)" }, { transform: "translateY(100%)" }], how);
      }
      now.beds.forEach((b, i) => {
        const old = was.beds[i];
        if (!old || !b.crop || old.crop !== b.crop || old.growth === b.growth) return;
        this.grow(i, old, b, 250 + i * 10);
      });
      this.play(this.root.querySelector(".layer"), [{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: OUT });
      [...this.root.querySelectorAll("[data-hand] .card")].forEach((c, i) => this.play(c, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 180, delay: i * 25, easing: OUT }));
    }
    grow(i, old, b, delay) {
      const plant2 = this.root.querySelector(`[data-planter="${i}"] .plant`);
      const from = drawnHeight(b.days, old.growth) / drawnHeight(b.days, b.growth);
      const ripened = b.ripe && !old.ripe;
      this.play(plant2, ripened ? [{ transform: `scale(${from})`, opacity: 0.3 }, { transform: "scale(1.08)", opacity: 1, offset: 0.65 }, { transform: "scale(1)", opacity: 1 }] : [{ transform: `scale(${from})` }, { transform: "scale(1)" }], { duration: 600, delay, easing: GROW });
    }
    // Within a day: a card lands on a planter, or a crop goes to the larder.
    planters(was, now) {
      const cut = now.beds.findIndex((b, i) => was.beds[i]?.crop && (!b.crop || b.growth < was.beds[i].growth));
      const target = cut >= 0 ? -1 : now.beds.findIndex((b, i) => was.beds[i] && b.crop && (b.crop !== was.beds[i].crop || b.growth !== was.beds[i].growth || b.mark !== was.beds[i].mark));
      if (target >= 0) {
        const b = now.beds[target], old = was.beds[target];
        const to = this.root.querySelector(`[data-planter="${target}"] .bed__box`)?.getBoundingClientRect();
        if (this.flown && to) {
          const f = this.flown.box;
          const dx = to.left + to.width / 2 - (f.left + f.width / 2), dy = to.top - (f.top + f.height / 2);
          this.ghost(this.place(this.flown.art, f), this.air, [
            { transform: "none", opacity: 1 },
            { transform: `translate(${dx * 0.8}px, ${dy * 0.86}px) scale(.5)`, opacity: 1, offset: 0.75 },
            { transform: `translate(${dx}px, ${dy}px) scale(.3)`, opacity: 0 }
          ], { duration: 260, easing: "ease-in" });
        }
        if (!old.crop) this.play(this.root.querySelector(`[data-planter="${target}"] .plant`), [{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: 260, delay: 200, easing: GROW });
        else if (old.growth !== b.growth) this.grow(target, old, b, 200);
        else this.play(this.root.querySelector(`[data-planter="${target}"] .mark`), [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 200 });
        return;
      }
      const from = this.bedBoxes[cut];
      if (cut < 0 || !from) return;
      const arrived = /* @__PURE__ */ new Set();
      harvestIcons(was.larder, now.larder).forEach((g, i) => {
        const cell = this.root.querySelector(`[data-good="${g}"]`);
        const icon = cell?.querySelector(".good-art");
        if (!cell || !icon) return;
        const at = icon.getBoundingClientRect(), size = 28;
        const x = from.left + from.width / 2 - size / 2 + (i % 3 - 1) * 14, y = from.top + from.height * 0.45;
        const dx = at.left + at.width / 2 - size / 2 - x, dy = at.top + at.height / 2 - size / 2 - y;
        const lift = 60 + Math.abs(dx) * 0.08;
        const arc = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => ({ transform: `translate(${(dx * t).toFixed(1)}px, ${(dy * t - 4 * lift * t * (1 - t)).toFixed(1)}px)`, opacity: t === 1 ? 0.4 : 1 }));
        const first = !arrived.has(g);
        arrived.add(g);
        this.ghost(this.place(icon.cloneNode(true), { left: x, top: y, width: size, height: size }), this.air, arc, { duration: 380, delay: i * 50 });
        if (first) this.play(cell.querySelector("b"), [{ transform: "scale(1)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }], { duration: 220, delay: i * 50 + 340 });
        if (first) this.play(cell, [{ transform: "scale(1)" }, { transform: "scale(1.15)" }, { transform: "scale(1)" }], { duration: 220, delay: i * 50 + 340 });
      });
    }
    // A filled order settles in; a delivered one slides away and fades.
    basket(was, now) {
      for (const id of now.held) if (!was.held.includes(id)) {
        this.play(this.root.querySelector(`[data-deliver="${id}"]`), [{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "none" }], { duration: 200, easing: OUT });
      }
      for (const id of was.held) if (!now.held.includes(id)) {
        const old = this.heldOld.get(id);
        if (!old) continue;
        old.node.removeAttribute("data-deliver");
        old.node.tabIndex = -1;
        this.ghost(this.place(old.node, old.box), this.air, [{ transform: "none", opacity: 1 }, { transform: "translateX(70px)", opacity: 0 }], { duration: 300, easing: "ease-in" });
      }
    }
  };

  // src/art.ts
  var svg = (box, body, cls) => `<svg class="${cls}" viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;
  var n1 = (n) => n.toFixed(1);
  var leaf = (x, y, dx, dy, w, attrs) => {
    const l = Math.hypot(dx, dy) || 1, ox = -dy / l * w, oy = dx / l * w;
    return `<path ${attrs} d="M${n1(x)} ${n1(y)} Q${n1(x + dx * 0.45 + ox)} ${n1(y + dy * 0.45 + oy)} ${n1(x + dx)} ${n1(y + dy)} Q${n1(x + dx * 0.45 - ox)} ${n1(y + dy * 0.45 - oy)} ${n1(x)} ${n1(y)}z"/>`;
  };
  var flower = (x, y, r, petal, eye) => {
    let o = "";
    for (let a = -90; a < 270; a += 72) {
      const q = a * Math.PI / 180;
      o += `<circle ${petal} cx="${n1(x + Math.cos(q) * r * 0.58)}" cy="${n1(y + Math.sin(q) * r * 0.58)}" r="${n1(r * 0.46)}"/>`;
    }
    return `${o}<circle ${eye} cx="${x}" cy="${y}" r="${n1(r * 0.27)}"/>`;
  };
  var ear = (x, top, pairs, s, attrs) => {
    let o = `<ellipse ${attrs} cx="${x}" cy="${n1(top)}" rx="${n1(1.25 * s)}" ry="${n1(2.3 * s)}"/>`;
    for (let i = 0; i < pairs; i += 1) for (const side of [-1, 1]) {
      const cx = x + side * 1.9 * s, cy = top + (2.6 + i * 3.1) * s;
      o += `<ellipse ${attrs} cx="${n1(cx)}" cy="${n1(cy)}" rx="${n1(1.3 * s)}" ry="${n1(2.2 * s)}" transform="rotate(${side * 28} ${n1(cx)} ${n1(cy)})"/>`;
    }
    return o;
  };
  function portraitSvg(id) {
    const face = "Q44.6 20.4 45 26.2 Q46.6 29.4 49.2 32.4 Q49 34 46.2 34.2 L46.8 36.4 L45.6 37.6 L46.4 39.4 Q46.6 43.6 42.4 44.6 Q39 45.2 37.6 46.4";
    const body = {
      baker: `<path d="M20 33 Q17.6 13.4 32.6 12.6 Q42.4 12.6 44 19 ${face} Q36.8 50.2 40 52 Q54.6 54.4 57 64 H7 Q8.4 54.6 20.6 51.8 Q25.4 50 24.4 43 Q20.8 39.6 20 33z"/><circle cx="16.4" cy="36.4" r="6.6"/><path fill="#D9764A" d="M44.8 21.6 Q42.6 9.4 30.6 9.8 Q16 10.6 17 29.4 Q18.6 32.4 22.4 33.4 Q28 23.4 44.8 21.6z"/><path fill="#D9764A" d="M20.4 31 Q12.4 26.6 9.6 28.4 Q11.6 31.4 18.4 33.4z"/>`,
      apothecary: `<path d="M19 27.6 Q15.4 23.6 18 18.6 Q17.4 12.6 24 11.4 Q29 7.6 36.4 9.4 Q43.4 10.4 44 18.4 Q44.8 21 45 26.2 Q46.6 29.4 49.4 32.6 Q49 34.2 46.2 34.4 L47 36.4 L45.8 37.6 Q48.6 42.4 48.4 51 Q42.4 48.4 38.6 45.6 Q37.8 47 38 50 L41 53 Q54.6 55.4 57 64 H7 Q8.4 55.6 21 53 L22.6 42 Q17.6 36.4 19 27.6z"/><path fill="#FFFDF4" d="M21.8 42.6 Q28.4 48.6 38.4 46.6 L42.6 54.4 L36.4 57.6 L33.4 52.4 Q25.6 52.4 20.4 48.4z"/><circle cx="41" cy="26.4" r="4" fill="none" stroke="#F2BE45" stroke-width="2.2"/><path d="M37 26 L28.6 25" fill="none" stroke="#F2BE45" stroke-width="2.2" stroke-linecap="round"/>`,
      florist: `<path d="M21.6 30 Q22 20 33 20 L44 20 Q44.6 22 44.8 26.6 Q46.2 29.6 48.8 32.2 Q48.6 33.8 45.8 34 L46.4 36.2 L45.2 37.4 L46 39.2 Q46 43.2 42 44.2 Q38.8 44.8 37.4 46 Q37 50.4 40 52 Q53.4 54.2 55.8 64 H9 Q10.4 54.6 22.4 52.2 Q26 51 25.6 47 Q18.4 47.4 17.4 42.6 Q21.2 40.6 21.6 30z"/><path d="M6.4 27.2 Q18 19.4 33 18.8 Q48.6 17.8 58.4 21 Q59.8 22.6 57.6 23.6 Q46 22.4 33.4 24.2 Q18.4 26.2 8.4 30.4 Q5.6 29.8 6.4 27.2z"/><path d="M19 23 Q19 8.4 32 7.6 Q43.6 7.4 45 20.4z"/>${flower(24.4, 18.4, 8.4, 'fill="#F08FA6"', 'fill="#FFFDF4"')}`
    };
    return svg("0 0 64 64", `<rect width="64" height="64" fill="#D8E6EA"/><g fill="#1D5478">${body[id]}</g>`, "portrait");
  }
  function basketSvg() {
    return svg("0 0 24 20", '<path fill="none" stroke="currentColor" stroke-width="2.4" d="M5.4 9 Q12 -5 18.6 9"/><path fill="currentColor" d="M1 8 H23 V11 H1z M2.6 12.2 H21.4 L19.4 20 H4.6z"/>', "basket-art");
  }
  function flameSvg() {
    return svg("0 0 20 24", '<path fill="#D2603F" d="M10 0 Q12 6 16 9.6 Q20 14 17.6 19 Q15 24 10 24 Q5 24 2.4 19 Q0 13.6 4.6 9 Q5.6 11.4 7.2 12 Q6.6 5 10 0z"/><path fill="#F2BE45" d="M10.4 11 Q14.4 15.4 13.6 18.6 Q12.6 22 10 22 Q7 22 6.6 18.8 Q6.6 15.4 10.4 11z"/>', "flame");
  }
  function pageSvg(id) {
    const s = (d, w = 2) => `<path class="s" stroke-width="${w}" d="${d}"/>`;
    const f = (d) => `<path class="p" fill-rule="evenodd" d="${d}"/>`;
    const rays = (cx, cy, r0, r1, from, to, step2) => {
      let d = "";
      for (let a = from; a <= to; a += step2) {
        const q = a * Math.PI / 180;
        d += `M${n1(cx + Math.cos(q) * r0)} ${n1(cy + Math.sin(q) * r0)} L${n1(cx + Math.cos(q) * r1)} ${n1(cy + Math.sin(q) * r1)}`;
      }
      return d;
    };
    const hand = (x, y, k, turn) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${s("M-3.6 0 V-8 M-1.2 0 V-10 M1.2 0 V-9.4 M3.6 0 V-7 M-3.4 3 L-7.4 -2", 2)}${f("M-4.8 -1 H4.8 V4 Q4.6 8 2.6 9 V14 H-2.6 V9 Q-4.6 8 -4.8 4z")}</g>`;
    const p = 'class="p"';
    const body = {
      longlight: `${f("M9 24 A9 9 0 0 1 27 24z")}${s(rays(18, 24, 12, 17, 180, 360, 22.5), 1.8)}${s("M3 27.6 H33 M8 31 H28", 1.8)}`,
      manyhands: hand(8.6, 19, 0.92, -14) + hand(18, 16, 1.12, 0) + hand(27.4, 19, 0.92, 14),
      millwheel: `${f("M18 4.4 A11 11 0 1 1 17.9 4.4z M18 7.4 A8 8 0 1 0 18.1 7.4z")}${s(rays(18, 15.4, 0, 9, 0, 315, 45), 1.8)}${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<rect ${p} x="15.2" y="1.2" width="5.6" height="3" transform="rotate(${a + 12} 18 15.4)"/>`).join("")}<circle ${p} cx="18" cy="15.4" r="2.6"/>${s("M1.6 31.4 q4 -3.4 8 0 t8 0 t8 0 t8 0", 2.2)}`,
      patience: `${f("M2 18 L8.4 11.4 L14.8 18 V31 H2z M6.6 23 V31 H10.4 V23z")}${f("M11.6 12.4 L19 4.6 L26.4 12.4 V31 H16 V17z M19 21 V27 H23 V21z")}${f("M27.4 19.6 L30.4 15.8 L34.6 20.8 V31 H27.4z")}${s("M22.4 5.4 q-1.6 -2 .4 -4", 1.6)}`,
      coldframe: `${s("M5 20 L31 9 M5 20 V30 M31 9 V30 M14 16.2 V30 M22.6 12.6 V30", 2)}${f("M3 28.4 H33 V32 H3z")}${leaf(9.6, 28, -3, -7, 2.4, p)}${leaf(9.6, 28, 3, -5.4, 2.2, p)}${leaf(18.2, 28, -3, -9, 2.6, p)}${leaf(18.2, 28, 3, -7, 2.4, p)}${leaf(26.8, 28, -3, -10, 2.8, p)}${leaf(26.8, 28, 3, -8, 2.6, p)}`,
      hardy: `${s("M18 32 V12", 2.6)}${[[27, 11], [20.6, 10], [15, 7.6]].map(([y, r]) => leaf(18, y, -r, -5, 4, p) + leaf(18, y, r, -5, 4, p)).join("")}${leaf(18, 13, 0, -9, 4, p)}${s(`${rays(6, 7, 0, 4.4, 0, 300, 60)}${rays(30, 7, 0, 4.4, 0, 300, 60)}`, 1.4)}`,
      bees: `${f("M6 29 Q5 25.6 7 24 H25 Q27 25.6 26 29z M7.6 22.8 Q6.6 19.6 8.8 18.2 H23.2 Q25.4 19.6 24.4 22.8z M9.6 17 Q8.8 13.8 11 12.6 H21 Q23.2 13.8 22.4 17z M12.4 11.4 Q12.8 7 16 7 Q19.2 7 19.6 11.4z M3 30.2 H29 V32.6 H3z")}${[[28.6, 9.6], [31, 17.4], [5.4, 9]].map(([x, y]) => `<ellipse ${p} cx="${x}" cy="${y}" rx="2.4" ry="1.5"/><ellipse ${p} cx="${x - 0.4}" cy="${y - 2.4}" rx="1" ry="1.7"/>`).join("")}`,
      cellar: `${f("M4 32 V16 Q4 3 18 3 Q32 3 32 16 V32z M7.4 29 H28.6 V16 Q28.6 6.4 18 6.4 Q7.4 6.4 7.4 16z")}${s("M7.4 19.4 H28.6", 1.8)}${[[10, 13.4], [15.6, 12.4], [21.2, 13.4]].map(([x, y]) => `<rect ${p} x="${x}" y="${y}" width="4" height="${18.6 - y}"/>`).join("")}${[[11.4, 26], [18, 26], [24.6, 26]].map(([x, y]) => `<circle ${p} cx="${x}" cy="${y}" r="2.9"/>`).join("")}`,
      barrel: `${f("M8.4 11 H27.6 Q31.4 21.4 27.6 32 H8.4 Q4.6 21.4 8.4 11z M7 15 V16.6 H29 V15z M7 26.4 V28 H29 V26.4z")}${[[11, 5.6], [18, 3.8], [25, 5.6]].map(([x, y]) => f(`M${x} ${y - 3} Q${x + 2.4} ${y + 1} ${x} ${y + 2.4} Q${x - 2.4} ${y + 1} ${x} ${y - 3}z`)).join("")}`,
      earlythaw: `${f("M2 2 H34 V5 H31 L29.4 13 L27.6 5 H24 L22 10 L20 5 H14.6 L12.4 15 L10 5 H7.6 L6 10.4 L4.4 5 H2z")}${s("M17 33 Q15 14.6 21.6 14 Q25.4 13.8 25.6 18", 1.7)}${leaf(17, 33, -7.4, -12, 2.4, p)}${leaf(17, 33, 7, -7, 2.2, p)}${leaf(25.6, 17.4, 0, 9.8, 3.4, p)}${leaf(25.2, 17.4, -5.6, 7.4, 2.8, p)}${leaf(26, 17.4, 5.6, 7.4, 2.8, p)}<circle ${p} cx="25.6" cy="17.4" r="1.9"/>${f("M12.4 17.4 q1.8 2.8 0 3.8 q-1.8 -1 0 -3.8z")}`
    };
    return svg("0 0 36 34", body[id] ?? "", "tool page-art");
  }
  function weatherSvg(w) {
    const sun = (cx, cy, r, c) => {
      let rays = "";
      for (let a = 0; a < 360; a += 45) {
        const q = a * Math.PI / 180, x = Math.cos(q), y = Math.sin(q);
        rays += `M${n1(cx + x * (r + 2.6))} ${n1(cy + y * (r + 2.6))} L${n1(cx + x * (r + 5.4))} ${n1(cy + y * (r + 5.4))}`;
      }
      return `<circle fill="${c}" cx="${cx}" cy="${cy}" r="${r}"/><path stroke="${c}" stroke-width="2.4" stroke-linecap="round" d="${rays}"/>`;
    };
    const cloud = (dy, c) => `<path fill="${c}" transform="translate(0 ${dy})" d="M8 24 a5.5 5.5 0 0 1 -.4 -11 a8 8 0 0 1 15 -1.6 a6.4 6.4 0 0 1 1.6 12.6z"/>`;
    const wind = (d) => `<path fill="none" stroke="#4B6069" stroke-width="3" stroke-linecap="round" d="${d}"/>`;
    const body = {
      sun: sun(16, 16, 6.4, "#D9942A"),
      fair: sun(20, 11, 4.8, "#D9942A") + cloud(3, "#86A5B3"),
      rain: `${cloud(-3, "#5F8296")}<path stroke="#2F78A3" stroke-width="2.6" stroke-linecap="round" d="M10 24.5 l-1.6 4.5 M17 24.5 l-1.6 4.5 M24 24.5 l-1.6 4.5"/>`,
      frost: '<path fill="none" stroke="#2F78A3" stroke-width="2.6" stroke-linecap="round" d="M16 4 V28 M5.6 10 L26.4 22 M5.6 22 L26.4 10 M12.6 6.4 L16 9.6 L19.4 6.4 M12.6 25.6 L16 22.4 L19.4 25.6"/>',
      drought: `${sun(16, 11.6, 5, "#C9562F")}<path fill="#8A6045" d="M2 24 h9 l1.6 3 -1 3 H2z M13.6 24 h7 l-1.4 3 1.6 3 h-7 l1 -3z M23 24 h7 v6 h-6.6 l-1.8 -3z"/>`,
      gale: wind("M4 11 H18 a4 4 0 1 0 -3.6 -5.6") + wind("M4 17.4 H25 a4 4 0 1 1 -3.8 5.4") + wind("M4 23.8 H14 a2.8 2.8 0 1 1 -2.6 4")
    };
    return svg("0 0 32 32", body[w], `weather weather--${w}`);
  }
  function goodSvg(g) {
    const cut = 'fill="#FFFBF0"';
    const body = {
      grain: `<path stroke="#B8801C" stroke-width="1.7" stroke-linecap="round" d="M12 23 V8"/>${ear(12, 3.6, 4, 1.18, 'fill="#B8801C"')}`,
      flour: `<path fill="#17303F" d="M8.4 2 Q12 3.6 15.6 2 L14.8 6 H9.2z M7.6 7.4 H16.4 Q21.6 13 19.8 21 Q12 23.6 4.2 21 Q2.4 13 7.6 7.4z"/>${ear(12, 12, 2, 0.95, cut)}`,
      herbs: `<path stroke="#3E6B4F" stroke-width="1.7" stroke-linecap="round" d="M12 23 V7"/>${leaf(12, 8.4, 0, -7.4, 3.8, 'fill="#3E6B4F"')}${[[13.4, 7], [19.4, 8.4]].map(([y, s]) => leaf(12, y, -s, -5.4, 4.2, 'fill="#3E6B4F"') + leaf(12, y, s, -5.4, 4.2, 'fill="#3E6B4F"')).join("")}`,
      dried: `<path fill="#8A6045" d="M8.4 1.4 L11 8 H13 L15.6 1.4 L13.2 2.6 L12 1 L10.8 2.6z"/><rect fill="#D07A4C" x="8.8" y="7.6" width="6.4" height="2.6"/>${[[-7.6, 10.4], [-4, 12.4], [0, 13], [4, 12.4], [7.6, 10.4]].map(([dx, dy]) => leaf(12, 10, dx, dy, 3, 'fill="#8A6045"')).join("")}`,
      blooms: `<path stroke="#3E6B4F" stroke-width="2" stroke-linecap="round" d="M12 23 V13"/>${leaf(12, 21.4, 7, -4.4, 2.6, 'fill="#3E6B4F"')}${flower(12, 8.2, 8, 'fill="#C2506C"', 'fill="#F2BE45"')}`,
      pressed: `<path fill="#6B4A72" fill-rule="evenodd" d="M2 2 H22 V22 H2z M4.8 4.8 V19.2 H19.2 V4.8z"/><path stroke="#6B4A72" stroke-width="1.6" d="M12 18.6 V11"/>${flower(12, 10.4, 5.4, 'fill="#6B4A72"', cut)}`
    };
    return svg("0 0 24 24", body[g], "good-art");
  }
  function hedgeSvg(cut = false) {
    let o = "";
    if (cut) for (let i = 0; i < 6; i += 1) o += `<path stroke="#6E8F78" stroke-width="4" stroke-linecap="round" d="M${11 + i * 14} 44 l${i % 2 ? 2 : -2} ${-9 - i % 3 * 3}"/>`;
    else {
      const at = [[12, 32, 12], [80, 32, 12], [28, 24, 14], [64, 24, 14], [46, 17, 15], [36, 34, 13], [58, 34, 13]];
      for (const [x, y, r] of at) o += `<circle fill="#2E5D4B" cx="${x}" cy="${y}" r="${r}"/>`;
      for (const [x, y, r] of at) o += `<path fill="none" stroke="#5E9079" stroke-width="2" stroke-linecap="round" d="M${n1(x - r * 0.6)} ${n1(y - r * 0.15)} A${n1(r * 0.62)} ${n1(r * 0.62)} 0 0 1 ${n1(x - r * 0.05)} ${n1(y - r * 0.62)}"/>`;
    }
    return svg("0 0 92 46", o, "hedge");
  }
  function pressedFlowerSvg() {
    return svg("0 0 20 20", flower(10, 10, 9, 'fill="#D2603F"', 'fill="#F2BE45"'), "pressed");
  }
  function toolSvg(id) {
    const line = (d, w, cls = "s") => `<path class="s ${cls}" stroke-width="${w}" d="${d}"/>`;
    const body = {
      water: `<path class="p" d="M12.5 13 H26 L27.6 31 H11z"/><path class="p" d="M12.6 26 L4.6 12.6 L7 11 L12.8 17.6z"/><path class="p" d="M1.4 13.6 L8.6 8.4 L9.8 10.2 L2.6 15.4z"/>${line("M14 13 Q14 4.4 19.4 4.4 Q24.6 4.4 24.8 13", 2.4)}${line("M26.8 16.4 Q34 16.6 33 22.6 Q32 27.4 27.6 27.6", 2.4)}<rect class="h-gold" x="11.9" y="18.6" width="14.8" height="3.2"/>${[[2.2, 19.6], [6.2, 22], [2.8, 27]].map(([x, y]) => `<path class="p" d="M${x} ${y - 2.6} Q${x + 2.4} ${y + 1} ${x} ${y + 1.8} Q${x - 2.4} ${y + 1} ${x} ${y - 2.6}z"/>`).join("")}`,
      mulch: `<path class="p" d="M1.5 31 Q8 14.6 18 14.6 Q28 14.6 34.5 31z"/>${line("M3 24.4 L13.6 19.6 M9 15.6 L18.6 21.4 M19.4 11.6 L15.4 24.4 M27.4 13.4 L19.8 25.8 M33.4 23.4 L22 20.4 M7.4 28.6 L18 26.6 M21.6 28.8 L31 27", 1.9, "h-gold-l")}`,
      cloche: `<path class="p" opacity=".34" d="M6 29 V18 Q6 6.4 18 6.4 Q30 6.4 30 18 V29z"/>${line("M6 29 V18 Q6 6.4 18 6.4 Q30 6.4 30 18 V29", 2.2)}<circle class="p" cx="18" cy="3.8" r="2.7"/><rect class="p" x="2.6" y="28.4" width="30.8" height="3.4"/>${line("M18 28 V17.4", 2.2, "h-leaf-l")}${leaf(18, 21.6, -8, -6.6, 4.6, 'class="h-leaf"')}${leaf(18, 19.4, 7.6, -6.8, 4.6, 'class="h-leaf"')}`,
      feed: `<path class="p" d="M10.4 2 Q14 4.4 18 2.6 Q22 4.4 25.6 2 L23 8.6 H13z"/><path class="p" d="M12.4 11.4 H23.6 Q33.4 19 30 31.4 Q18 34 6 31.4 Q2.6 19 12.4 11.4z"/><rect class="h-rust" x="11.6" y="8.2" width="12.8" height="3.6"/>${leaf(13, 28.4, 10.6, -11.6, 8.4, 'fill="#3E6B4F"')}`,
      prune: `<path class="p" d="M16 19.4 L6.6 1.6 Q3 11.4 13.4 21.6z"/><path class="p" d="M20 19.4 L29.4 1.6 Q33 11.4 22.6 21.6z"/>${line("M21 17.6 Q12 22 10.4 31", 4.2, "h-rust-l")}${line("M15 17.6 Q24 22 25.6 31", 4.2, "h-rust-l")}<circle class="p" cx="18" cy="19.2" r="2.5"/>`,
      compost: `<path fill="#A9BFA9" d="M7 16 Q11 7.6 18 9 Q26 7.6 29 16z"/>${leaf(17.6, 12, -9.4, -7.4, 5, 'class="h-leaf"')}${leaf(18.4, 12, 8.6, -10, 5.4, 'class="h-leaf"')}<path class="p" d="M3.4 15 H32.6 V19 H3.4z M3.4 21 H32.6 V25 H3.4z M3.4 27 H32.6 V31 H3.4z M6 13 H9.6 V33 H6z M26.4 13 H30 V33 H26.4z"/>`,
      mill: `<path class="p" d="M8.4 10.2 H27.6 L30.4 31 Q18 34 5.6 31z"/><path class="p" d="M7.4 3.4 L10.6 5 L14.2 3 L18 5 L21.8 3 L25.4 5 L28.6 3.4 V8.4 H7.4z"/>${ear(18, 15.4, 4, 1.24, 'class="h-gold"').replaceAll('class="h-gold"', 'fill="#C98A1B"')}<path stroke="#C98A1B" stroke-width="1.8" stroke-linecap="round" d="M18 30 V17"/>`,
      dry: `<rect class="p" x="2" y="1.6" width="32" height="3"/>${line("M18 4 V10", 2)}${line("M18 11 L14 6.6 M18 11 L22 6.6", 2)}<rect class="h-rust" x="13.8" y="10.4" width="8.4" height="3"/>${[[-12.4, 14], [-6.4, 17.4], [0, 19], [6.4, 17.4], [12.4, 14]].map(([dx, dy]) => line(`M18 13 L${18 + dx} ${13 + dy}`, 1.8) + leaf(18 + dx * 0.4, 13 + dy * 0.4, dx * 0.25 - 4, dy * 0.3, 1.8, 'class="p"') + leaf(18 + dx * 0.4, 13 + dy * 0.4, dx * 0.25 + 4, dy * 0.3, 1.8, 'class="p"') + leaf(18 + dx * 0.72, 13 + dy * 0.72, dx * 0.4, dy * 0.4, 3.6, 'class="h-gold"')).join("")}`,
      press: `<path class="p" fill-rule="evenodd" d="M3 5.6 H33 V31.6 H3z M7.4 10 V27.2 H28.6 V10z"/><path class="p" d="M5.4 1.4 H11 V4 H5.4z M25 1.4 H30.6 V4 H25z M7.2 3 H9.2 V6 H7.2z M26.8 3 H28.8 V6 H26.8z"/>${line("M18 26.6 V19", 2)}${leaf(18, 26, 6.4, -4.6, 2.6, 'class="p"')}${leaf(18, 26, -6.4, -4.6, 2.6, 'class="p"')}${flower(18, 16.4, 6.4, 'class="h-rose"', 'class="h-gold"')}`
    };
    return svg("0 0 36 34", body[id] ?? "", "tool");
  }

  // src/plants.ts
  var f1 = (n) => n.toFixed(1);
  var stem = (x0, x1, h, w = 1.8) => `<path class="s" stroke-width="${w}" d="M${f1(x0)} 88 Q${f1(x0)} ${f1(88 - h * 0.55)} ${f1(x1)} ${f1(88 - h)}"/>`;
  var blade = (x, y, dx, dy, w) => {
    const nx = -dy, ny = dx, l = Math.hypot(dx, dy) || 1;
    const cx = x + dx / 2, cy = y + dy / 2, ox = nx / l * w, oy = ny / l * w;
    return `<path class="p" d="M${f1(x)} ${f1(y)} Q${f1(cx + ox)} ${f1(cy + oy)} ${f1(x + dx)} ${f1(y + dy)} Q${f1(cx - ox)} ${f1(cy - oy)} ${f1(x)} ${f1(y)}z"/>`;
  };
  var dot = (cls, x, y, rx, ry = rx, rot = 0) => `<ellipse class="${cls}" cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}"${rot ? ` transform="rotate(${rot} ${f1(x)} ${f1(y)})"` : ""}/>`;
  var HEAD_COLOUR = {
    wheat: "gold",
    rye: "rust",
    chamomile: "white",
    marigold: "orange",
    sage: "leaf",
    sweetpea: "rose",
    poppy: "red",
    lavender: "violet"
  };
  var STRAIN_LOOK = {
    millwheat: { head: "white", tall: 0.88, wide: 1.12 },
    longstraw: { head: "orange", wide: 0.86 },
    winterrye: { head: "ice", tall: 0.94 },
    scatterrye: { head: "leaf", wide: 1.15 },
    balmdaisy: { head: "rose", eye: "white" },
    gooddaisy: { head: "gold", eye: "rust", wide: 1.12 },
    atticsage: { head: "rust" },
    woodysage: { head: "gold", wide: 1.12 },
    albumpea: { head: "violet", eye: "gold" },
    scentedpea: { head: "white", eye: "rose" },
    showpoppy: { head: "orange", wide: 1.1 },
    fieldpoppy: { head: "rose", tall: 0.9 },
    smokegold: { head: "rust", eye: "gold" },
    embergold: { head: "red", eye: "gold" },
    lowlavender: { head: "rose", tall: 0.72, wide: 1.1 },
    tallavender: { head: "violet", wide: 1.14 }
  };
  function plant(id, g, ripe, strain) {
    const look = strain ? STRAIN_LOOK[strain] : void 0;
    const H = 14 + 60 * g, h = ripe ? `h-${look?.head ?? HEAD_COLOUR[id]}` : "p", bud = ripe ? 1 : Math.max(0, (g - 0.5) * 1.3);
    let o = "";
    if (g <= 0) return dot("p", 26, 86, 2.2, 1.6) + dot("p", 34, 86.5, 2.2, 1.6) + stem(30, 30, 7, 1.6) + blade(30, 82, -6, -5, 2) + blade(30, 82, 6, -5, 2);
    if (id === "wheat" || id === "rye") {
      const rye = id === "rye";
      for (const [x, d, k] of [[24, -13, 0.8], [27, -5, 0.95], [30, 1, 1.08], [33, 8, 0.92], [36, 15, 0.78]]) {
        const y = 88 - H * k, tx = x + d * g;
        o += stem(x, tx, H * k, 1.5) + blade(x, 88 - H * k * 0.35, d < 0 ? -9 : 9, -H * 0.28, 1.7);
        if (bud > 0) for (let i = 0; i < 6; i += 1) {
          const yy = y + 9 - i * 3 * bud;
          o += dot(h, tx - 2, yy, 1.8 * bud, 3 * bud, -24) + dot(h, tx + 2, yy, 1.8 * bud, 3 * bud, 24);
          if (rye && ripe) o += `<path class="s ${h}-l" stroke-width=".7" d="M${f1(tx)} ${f1(yy)} l${i % 2 ? 7 : -7} -11"/>`;
        }
      }
    }
    if (id === "chamomile" || id === "marigold") {
      const m = id === "marigold";
      for (const [x, d, k] of [[28, -17, 0.72], [29, -7, 0.98], [31, 4, 0.8], [32, 14, 1], [33, 21, 0.62]].slice(0, m ? 4 : 5)) {
        const y = 88 - H * k, tx = 30 + d * (0.4 + 0.6 * g);
        o += stem(x, tx, H * k, m ? 2.2 : 1.3);
        for (let i = 1; i < 4; i += 1) {
          const ly = 88 - H * k * i * 0.22, lx = x + (tx - x) * i * 0.2;
          o += m ? blade(lx, ly, -9, -4, 2.6) + blade(lx, ly, 9, -4, 2.6) : blade(lx, ly, -7, -5, 0.9) + blade(lx, ly, 7, -5, 0.9) + blade(lx, ly, -7, 0, 0.8) + blade(lx, ly, 7, 0, 0.8);
        }
        if (bud > 0) {
          const r = (m ? 6.6 : 5.6) * bud;
          for (let a = 0; a < 360; a += m ? 30 : 40) {
            const q = a * Math.PI / 180;
            o += dot(h, tx + Math.cos(q) * r * 0.75, y + Math.sin(q) * r * 0.6, r * 0.5, r * 0.32, a);
          }
          o += dot(ripe ? `h-${look?.eye ?? (m ? "rust" : "gold")}` : "p", tx, y, r * 0.42, r * 0.36);
        }
      }
    }
    if (id === "sage") {
      const leaves = look?.head === "rust" ? "h-rust" : "h-leaf";
      for (const [x, d, k] of [[27, -14, 0.7], [29, -5, 0.95], [31, 6, 0.9], [33, 15, 0.66]]) {
        const tx = 30 + d * (0.4 + 0.6 * g);
        o += stem(x, tx, H * k, 2);
        for (let i = 1; i <= 5; i += 1) {
          const t = i / 5, lx = x + (tx - x) * t * t, ly = 88 - H * k * t, s = (11 - i) * (0.5 + 0.5 * g);
          o += blade(lx, ly, -s, -s * 0.55, 3.4).replace('"p"', `"${ripe && i > 2 ? leaves : "p"}"`) + blade(lx, ly, s, -s * 0.55, 3.4).replace('"p"', `"${ripe && i > 2 ? leaves : "p"}"`);
        }
        if (ripe) o += dot(look?.head === "gold" ? "h-gold" : "h-violet", tx, 88 - H * k - 4, look ? 2.4 : 1.8, look ? 5 : 4);
      }
    }
    if (id === "sweetpea") {
      o += '<path class="s cane" stroke-width="1.4" d="M20 88 L30 8 M40 88 L30 8 M24 56 H36"/>';
      const n = Math.round(3 + 6 * g);
      for (let i = 0; i < n; i += 1) {
        const y = 84 - i * 8, s = i % 2 ? 1 : -1, x = 30 + s * (9 - i * 0.8);
        o += `<path class="s" stroke-width="1.5" d="M${f1(30 - s * (9 - i * 0.8))} ${y + 8} Q30 ${y + 2} ${f1(x)} ${y}"/>` + blade(x, y, s * 9, -5, 2.6) + blade(x, y, s * 7, 4, 2.4);
        if (bud > 0 && i > 1 && i % 2 === n % 2) {
          const fx2 = x + s * 5, fy = y - 5;
          o += dot(h, fx2 - 2.6, fy, 3.6 * bud, 4.6 * bud, -28) + dot(h, fx2 + 2.6, fy, 3.6 * bud, 4.6 * bud, 28) + dot(ripe ? `h-${look?.eye ?? "white"}` : "p", fx2, fy + 2.4, 1.8 * bud, 2.4 * bud);
        }
      }
    }
    if (id === "poppy") {
      for (const [dx, dy] of [[-14, -8], [-11, -15], [13, -9], [10, -16], [-6, -19]]) o += blade(30, 87, dx * (0.5 + g / 2), dy * (0.5 + g / 2), 2.6);
      [[28, -13, 0.8], [30, 2, 1.08], [32, 16, 0.7]].forEach(([x, d, k], i) => {
        const y = 88 - H * k, tx = 30 + d * (0.4 + 0.6 * g), b = bud;
        o += stem(x, tx, H * k, 1.3);
        if (b > 0) o += ripe ? `<path class="${h}" d="M${f1(tx - 9)} ${f1(y - 6)} Q${f1(tx - 10)} ${f1(y + 5)} ${f1(tx)} ${f1(y + 5)} Q${f1(tx + 10)} ${f1(y + 5)} ${f1(tx + 9)} ${f1(y - 6)} Q${f1(tx + 4)} ${f1(y - 9)} ${f1(tx)} ${f1(y - 5)} Q${f1(tx - 4)} ${f1(y - 9)} ${f1(tx - 9)} ${f1(y - 6)}z"/>` + dot("h-ink", tx, y, 2.4, 2) : dot("p", tx, y, 3 * b, 4.4 * b, i * 10);
      });
    }
    if (id === "lavender") for (let i = -3; i <= 3; i += 1) {
      const k = 1 - Math.abs(i) * 0.07, tx = 30 + i * 7.4 * (0.35 + 0.65 * g), y = 88 - H * k;
      o += stem(30 + i * 1.6, tx, H * k, 1.2) + blade(30 + i * 1.6, 87, i * 4.4 - 1, -H * 0.36, 1.4);
      if (bud > 0) for (let j = 0; j < 6; j += 1) o += dot(h, tx + (j % 2 ? 1.5 : -1.5), y + 10 - j * 2.9 * bud, 2.1 * bud, 1.7 * bud);
    }
    if (!look) return o;
    return `<g transform="translate(30 88) scale(${look.wide ?? 1} ${look.tall ?? 1}) translate(-30 -88)">${o}</g>`;
  }
  function plantSvg(cropId, growth, ripe, strains = {}) {
    const days = cropAs(cropId, strains).days;
    return `<svg class="plant" viewBox="0 0 60 90" aria-hidden="true" focusable="false">${plant(cropId, Math.min(1, growth / days), ripe, strains[cropId])}</svg>`;
  }

  // src/house.ts
  function frostFerns(w, bench, step2, frost) {
    if (frost <= 0) return "";
    let d = "";
    for (let i = 0; i * step2 < w + 1; i += 1) for (const side of [-1, 1]) {
      const len = (bench - 14) * Math.min(1, frost * (0.72 + 0.34 * Math.abs(Math.sin(i * 2.3 + side))));
      const lean = side * step2 * 0.3 * Math.min(1, 0.4 + frost), x0 = i * step2 + side * 2;
      const at = (t) => [x0 + lean * t * t, 14 + len * t];
      d += `M${f1(x0)} 14 Q${f1(x0)} ${f1(14 + len * 0.6)} ${f1(at(1)[0])} ${f1(at(1)[1])}`;
      for (let t = 0.06; t < 0.97; t += 9 / Math.max(len, 9)) {
        const [x, y] = at(t), b = (1 - t) * step2 * 0.26 + 3;
        d += `M${f1(x)} ${f1(y)} l${f1(-b)} ${f1(b * 0.7)} M${f1(x)} ${f1(y)} l${f1(b)} ${f1(b * 0.7)}`;
      }
    }
    const veil = `<rect y="14" width="${w}" height="${f1((bench - 14) * Math.min(1, frost))}" fill="#EAF4F8" opacity="${(0.1 + frost * 0.22).toFixed(2)}"/>`;
    return `${veil}<path d="${d}" fill="none" stroke="#F4FAFC" stroke-width="${w < 620 ? 0.9 : 1.3}" stroke-linecap="round" opacity="${w < 620 ? 0.65 : 0.8}"/>`;
  }
  var SKY = {
    sun: ["#2F78A3", "#7FB6CC"],
    fair: ["#2A6A95", "#6FA6C0"],
    rain: ["#27506E", "#4F7C94"],
    frost: ["#1B3F66", "#7F9FC0"],
    drought: ["#8A5A3A", "#D9A566"],
    gale: ["#1C3346", "#486478"]
  };
  function outlook(at, w, bench) {
    const y = (up) => f1(bench - up), x = (part) => f1(w * part);
    const land = (d, o = 0.55) => `<path d="${d}" fill="#123A52" opacity="${o}"/>`;
    if (at === "sea") {
      let waves = "";
      for (let i = 0; i < 9; i += 1) waves += `M${x(0.03 + i * 0.115)} ${y(12 + i * 17 % 34)} q9 -5 18 0 t18 0 `;
      return `${land(`M0 ${y(0)} V${y(58)} H${w} V${y(0)}z`, 0.5)}<path d="${waves}" fill="none" stroke="#CFE3EA" stroke-width="1.6" opacity=".5"/><path d="M${x(0.7)} ${y(60)} v-34 l22 28z M${x(0.7)} ${y(60)} h-3 v-24 l-13 20z M${f1(w * 0.7 - 20)} ${y(58)} h46 l-7 9 h-31z" fill="#F3EDDC" opacity=".8"/>`;
    }
    if (at === "north") return land(`M0 ${y(0)} V${y(70)} L${x(0.2)} ${y(138)} L${x(0.36)} ${y(64)} L${x(0.5)} ${y(98)} L${x(0.74)} ${y(168)} L${x(0.92)} ${y(80)} L${w} ${y(104)} V${y(0)}z`, 0.5) + `<path d="M${x(0.2)} ${y(138)} L${x(0.16)} ${y(124.4)} L${x(0.192)} ${y(118)} L${x(0.21)} ${y(126)} L${x(0.232)} ${y(123.2)}z M${x(0.74)} ${y(168)} L${x(0.692)} ${y(154)} L${x(0.724)} ${y(146)} L${x(0.75)} ${y(156)} L${x(0.776)} ${y(150.4)}z" fill="#EAF2F2" opacity=".75"/>`;
    if (at === "ruin") {
      let trees = `M0 ${y(0)} `, ivy = "";
      for (let i = 0; i <= 12; i += 1) trees += `L${x((i - 0.5) / 12)} ${y(48)} L${x(i / 12)} ${y(96 + i * 37 % 46)} `;
      for (const [cx, n] of [[0.02, 9], [0.985, 11], [0.52, 5]]) for (let i = 0; i < n; i += 1) ivy += `<ellipse cx="${f1(w * cx + (i % 2 ? 7 : -7))}" cy="${20 + i * 15}" rx="7" ry="5" transform="rotate(${i % 2 ? 30 : -30} ${f1(w * cx + (i % 2 ? 7 : -7))} ${20 + i * 15})"/>`;
      return `${land(`${trees}L${w} ${y(0)}z`, 0.6)}<g fill="#3E6B4F">${ivy}</g>`;
    }
    let bricks = "";
    for (let row = 0; row < 3; row += 1) for (let i = 0; i < w / 30; i += 1) if ((i * 7 + row * 5) % 4) bricks += `M${f1(i * 30 + row % 2 * 15)} ${y(8 + row * 9)} h22 `;
    return `${land(`M0 ${y(0)} V${y(34)} Q${x(0.18)} ${y(66)} ${x(0.36)} ${y(36)} T${x(0.7)} ${y(42)} T${w} ${y(52)} V${y(0)}z`)}<rect y="${y(32)}" width="${w}" height="32" fill="#8A4A34" opacity=".55"/><rect y="${y(36)}" width="${w}" height="5" fill="#C98B66" opacity=".7"/><path d="${bricks}" stroke="#D9A07C" stroke-width="2" opacity=".3"/>`;
  }
  function glasshouse(w, h, weather, frost, uid = "sky", staging = 58, shelf = 0, at = "walled") {
    const [a, b] = SKY[weather], eave = Math.round(h * 0.3), ridge = 14, bench = h - staging;
    const bars = Math.max(6, Math.round(w / 88)), step2 = w / bars;
    let o = "", x = 0;
    o += `<defs><linearGradient id="${uid}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
    o += `<rect width="${w}" height="${h}" fill="url(#${uid})"/>`;
    if (weather === "sun" || weather === "drought" || weather === "fair") o += `<circle cx="${f1(w * 0.8)}" cy="${f1(eave * 0.72)}" r="${weather === "fair" ? 20 : 27}" fill="#F7E3A6"/><circle cx="${f1(w * 0.8)}" cy="${f1(eave * 0.72)}" r="44" fill="#F7E3A6" opacity=".22"/>`;
    if (weather === "fair" || weather === "rain" || weather === "gale") for (const [cx, cy, s] of [[0.24, 0.5, 1], [0.62, 0.34, 0.8], [0.88, 0.95, 1.1]]) o += `<path transform="translate(${f1(w * cx)} ${f1(eave * cy)}) scale(${s})" fill="#EAF2F2" opacity="${weather === "fair" ? 0.85 : 0.42}" d="M-44 12 q-2 -16 16 -16 q6 -18 26 -12 q16 -8 24 8 q20 0 20 20z"/>`;
    o += outlook(at, w, bench);
    if (weather === "rain") for (let i = 0; i < 46; i += 1) {
      x = i * 137.5 % w;
      const y = i * 71.3 % bench;
      o += `<path d="M${f1(x)} ${f1(y)} l-5 15" stroke="#CFE3EA" stroke-width="1.4" opacity=".6"/>`;
    }
    o += frostFerns(w, bench, step2, frost);
    o += `<g stroke="#F3EDDC" fill="none"><path stroke-width="3" d="M0 ${eave} H${w}"/><path stroke-width="5" d="M0 ${ridge} H${w}"/>`;
    for (let i = 0; i <= bars; i += 1) {
      x = i * step2;
      o += `<path stroke-width="${i % 2 ? 1.6 : 3.4}" d="M${f1(x)} ${ridge} V${f1(bench)}"/>`;
    }
    for (let y = eave + 62; y < bench - 20; y += 62) o += `<path stroke-width="1.4" d="M0 ${y} H${w}"/>`;
    o += `</g><path d="M${f1(w * 0.08)} ${ridge} L${f1(w * 0.3)} ${f1(bench)} h${f1(w * 0.09)} L${f1(w * 0.17)} ${ridge}z" fill="#fff" opacity=".10"/><path d="M${f1(w * 0.55)} ${ridge} L${f1(w * 0.77)} ${f1(bench)} h${f1(w * 0.03)} L${f1(w * 0.58)} ${ridge}z" fill="#fff" opacity=".10"/>`;
    o += `<rect y="${f1(bench)}" width="${w}" height="${staging}" fill="#4A3024"/><rect y="${f1(bench)}" width="${w}" height="7" fill="#8A6045"/><rect y="${f1(bench + 7)}" width="${w}" height="4" fill="#3B251B"/>`;
    if (shelf) o += `<rect y="${f1(shelf)}" width="${w}" height="8" fill="#8A6045"/><rect y="${f1(shelf + 8)}" width="${w}" height="4" fill="#3B251B"/>`;
    return `<svg class="house" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="none" aria-hidden="true">${o}</svg>`;
  }

  // src/save.ts
  var RUN_KEY = "sunhouse.run.v4";
  var WINS_KEY = "sunhouse.wins.v4";
  var BEST_KEY = "sunhouse.best.v1";
  function read2(storage2, key) {
    try {
      return JSON.parse(storage2?.getItem(key) ?? "null");
    } catch {
      return null;
    }
  }
  function write(storage2, key, value) {
    try {
      storage2?.setItem(key, JSON.stringify(value));
    } catch {
    }
  }
  function loadBest(storage2) {
    const won = read2(storage2, WINS_KEY);
    const raw = read2(storage2, BEST_KEY);
    const at = raw && typeof raw === "object" ? raw : {};
    const out = {};
    for (const id of HOUSE_IDS) {
      const n = at[id];
      if (typeof n === "number" && Number.isInteger(n) && n >= 1) out[id] = Math.min(topLevel(id), n);
      else if (Array.isArray(won) && won.includes(id)) out[id] = 1;
    }
    return out;
  }
  function addBest(storage2, mine, house2, level) {
    const kept = loadBest(storage2);
    const out = {};
    for (const id of HOUSE_IDS) {
      const n = Math.max(mine[id] ?? 0, kept[id] ?? 0, id === house2 ? Math.min(topLevel(id), level) : 0);
      if (n) out[id] = n;
    }
    write(storage2, BEST_KEY, out);
    write(storage2, WINS_KEY, winsOf(out));
    return out;
  }
  var winsOf = (best2) => HOUSE_IDS.filter((id) => (best2[id] ?? 0) > 0);
  var isOpen = (house2, best2) => winsOf(best2).length >= HOUSES[house2].needs;
  var levelFor = (house2, best2) => levelToTry(house2, best2[house2] ?? 0);
  function savedText(storage2) {
    try {
      return storage2?.getItem(RUN_KEY) ?? null;
    } catch {
      return null;
    }
  }
  function saveRun(storage2, run2) {
    if (!run2 || run2.phase !== "play") return write(storage2, RUN_KEY, null);
    const { rng, ...rest } = run2;
    write(storage2, RUN_KEY, { ...rest, rngState: rng.state() });
  }
  var known = (ids, table) => Array.isArray(ids) && ids.every((id) => typeof id === "string" && id in table);
  var wants = (w) => typeof w === "object" && w !== null && Object.entries(w).every(([g, n]) => GOODS.includes(g) && num(n));
  var order = (o) => num(o.id) && REGULARS.includes(o.regular) && num(o.bloom) && wants(o.wants);
  var offer = (o) => o.id in OCCASIONS && o.rule in YEAR_RULES && num(o.bloom) && wants(o.wants) && (o.prize === null || o.prize in PAGES);
  var choice = (c) => Array.isArray(c.options) && c.options.length > 0 && (c.kind === "occasion" ? c.options.every(offer) : c.kind === "draft" ? known(c.options, CARDS) : c.kind === "strain" && c.crop in STRAINS && c.options.every((id) => STRAINS[c.crop].some((s) => s.id === id)));
  var num = (n) => typeof n === "number" && Number.isFinite(n);
  function loadRun(storage2) {
    const raw = read2(storage2, RUN_KEY);
    if (!raw || typeof raw !== "object") return null;
    try {
      const ok = raw.house in HOUSES && raw.phase === "play" && num(raw.rngState) && num(raw.day) && raw.day >= 0 && raw.day < RUN_DAYS && [raw.bloom, raw.frost, raw.blight, raw.blightFloor, raw.plays, raw.nextId, raw.walkedDay, raw.stokedDay, raw.clearedYear, raw.seed].every(num) && [raw.deck, raw.draw, raw.hand, raw.discard].every((pile) => known(pile, CARDS)) && known(raw.pages, PAGES) && raw.planters.every((p) => (p.crop === null || p.crop in CROPS) && num(p.growth)) && raw.years.every((y) => offer(y) && wants(y.given)) && Object.entries(raw.strains).every(([crop, s]) => STRAINS[crop]?.some((x) => x.id === s)) && REGULARS.every((r) => Array.isArray(raw.offers[r]) && raw.offers[r].every(order) && num(raw.stats.deliveredTo[r].count)) && raw.held.every((o) => order(o) && num(o.filledDay)) && (raw.level === void 0 || num(raw.level) && Number.isInteger(raw.level) && raw.level >= 1) && (raw.catalogue === void 0 || num(raw.catalogue)) && (raw.lastServed === void 0 || raw.lastServed === null || REGULARS.includes(raw.lastServed)) && raw.pending.every(choice) && Array.isArray(raw.notes) && raw.weather.length === RUN_DAYS && GOODS.every((g) => num(raw.larder[g])) && Object.values(raw.picked).every(num);
      if (!ok) return null;
      const { rngState, ...run2 } = raw;
      const back = { ...run2, lastServed: run2.lastServed ?? null, level: Math.min(run2.level ?? 1, topLevel(run2.house)), rng: mulberry32(rngState) };
      if (!back.dealt) deal(back);
      return back;
    } catch {
      return null;
    }
  }

  // src/render.ts
  function plateSize(iw, ih) {
    const clamp = (lo, n, hi) => Math.round(Math.max(lo, Math.min(hi, n)));
    if (iw >= 900) {
      const w2 = Math.min(iw, 1320) - 48 - 24 - (iw < 1200 ? 340 : 384);
      return [w2, clamp(280, ih - 384, w2 * 0.6)];
    }
    if (ih < 480) return [Math.round((iw - 32) * 0.56), clamp(140, ih - 234, 240)];
    const w = iw - 32;
    return [w, clamp(248, ih - 588, w < 620 ? w * 0.9 : w * 0.5)];
  }
  var esc = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  var NB = "\xA0";
  var plural = (n, word) => `${n}${NB}${word}${n === 1 ? "" : "s"}`;
  var SHORT = {
    water: "+1\xA0growth, +2\xA0in rain",
    mulch: "beats cold and drought",
    cloche: "shelter from blight",
    feed: "+1\xA0of each good",
    prune: "Blight\xA0\u22122",
    compost: "Blight\xA0\u22121, lose a card",
    mill: "grain \u2192 flour",
    dry: "herbs \u2192 dried",
    press: "blooms \u2192 pressed"
  };
  function cardShort(card, strains = {}) {
    if (card.crop) {
      const c = cropAs(card.crop, strains);
      const yields = Object.entries(c.yields).map(([g, n]) => counted(n ?? 0, g, NB)).join(" + ");
      return `${c.days}\xA0growth \xB7 ${yields}`;
    }
    return SHORT[card.id] ?? "";
  }
  var NAME_BREAKS = { Chamomile: "Chamo\xADmile", Marigold: "Mari\xADgold", Lavender: "Laven\xADder", Compost: "Com\xADpost", Cloche: "Clo\xADche", Millwheat: "Mill\xADwheat", Longstraw: "Long\xADstraw", "Scented pea": "Scen\xADted pea", "Low lavender": "Low laven\xADder", "Tall lavender": "Tall laven\xADder" };
  var cardName = (name) => esc(NAME_BREAKS[name] ?? name);
  function cardHtml(card, opts = {}) {
    const strains = opts.strains ?? {};
    let data = "";
    if (opts.index !== void 0) data = ` data-card="${opts.index}"`;
    if (opts.choice !== void 0) data = ` data-pick="${opts.choice}" aria-pressed="${Boolean(opts.picked)}"`;
    const classes = ["card", `card--${card.kind}`];
    if (opts.selected) classes.push("is-selected");
    if (opts.picked) classes.push("is-picked");
    if (opts.dim) classes.push("is-dim");
    if (opts.target) classes.push("is-target");
    const art = card.crop ? plantSvg(card.crop, 99, true, strains) : toolSvg(card.id);
    const label = `${card.name}. ${card.text}`;
    const says = opts.choice === void 0 ? `<span class="card__short">${esc(cardShort(card, strains))}</span>` : `<span class="card__text">${esc(card.crop ? `${card.text} ${cropAs(card.crop, strains).uses}` : card.text)}</span>`;
    return `<button class="${classes.join(" ")}" type="button"${data} data-tip="card:${esc(card.id)}" aria-label="${esc(label)}"${opts.selected ? ' aria-current="true"' : ""}>
    <span class="card__art">${art}</span>
    <span class="card__name">${cardName(card.name)}</span>
    ${says}
  </button>`;
  }
  var hides = (v, part) => v.hidden?.includes(part) ?? false;
  function ribbon(name, label, value, max, note, pulse2, extra = "") {
    const pct = Math.max(0, Math.min(100, value / max * 100));
    return `<button class="ribbon ribbon--${name}${pulse2 ? " pulse" : ""}" type="button" data-tip="bar:${name}" data-coach="${name}" aria-label="${label}: ${value} of ${max}. ${esc(note)}">
    <span class="ribbon__head"><span class="ribbon__label">${label}</span> <span class="ribbon__value"><b>${value}</b>/${max}</span></span>
    <span class="ribbon__track"><span class="ribbon__fill" style="transform:scaleX(${(pct / 100).toFixed(4)})"></span>${extra}</span>
    <span class="ribbon__note">${esc(note)}</span>
  </button>`;
  }
  function ribbons(v) {
    const r = v.run;
    const info = today(r);
    const last = info.year === YEARS;
    const feeds = r.blight && !last ? `Gale +${r.blight * galePerBlight(r)}` : "";
    const blightNote = r.blight > BLIGHT_SAFE ? [`Harvests \u2212${r.blight - BLIGHT_SAFE}`, feeds].filter(Boolean).join(", ") : feeds || `Harvests safe to ${BLIGHT_SAFE}`;
    const f = frostSays(r);
    const coming = f.ahead === null ? "" : `<span class="ribbon__ahead${f.fatal ? " is-fatal" : ""}" style="left:${(r.frost / FROST_MAX * 100).toFixed(1)}%;width:${(Math.max(0, Math.min(f.end, FROST_MAX) - r.frost) / FROST_MAX * 100).toFixed(1)}%"></span>`;
    const due = PACE[info.year - 1];
    const bloomNote = last ? `${due} before the Gale` : r.bloom >= due ? `${due} by this Gale: there` : `${due} by this Gale`;
    const pace = PACE.slice(0, -1).map((n) => `<span class="ribbon__pace${r.bloom >= n ? " is-past" : ""}" style="left:${(n / BLOOM_GOAL * 100).toFixed(1)}%"></span>`).join("");
    const floor = r.blightFloor ? `<span class="ribbon__floor" style="width:${(r.blightFloor / BLIGHT_MAX * 100).toFixed(1)}%"></span>` : "";
    const safe = `<span class="ribbon__safe" style="left:${(BLIGHT_SAFE / BLIGHT_MAX * 100).toFixed(1)}%"></span>`;
    return `<section class="ribbons${v.wide ? "" : " tally"}" aria-label="The gauges">
    ${ribbon("bloom", "Bloom", r.bloom, BLOOM_GOAL, bloomNote, v.pulse.includes("bloom"), pace)}
    ${ribbon("frost", "Frost", r.frost, FROST_MAX, f.text, v.pulse.includes("frost"), coming)}
    ${hides(v, "blight") ? "" : ribbon("blight", "Blight", r.blight, BLIGHT_MAX, blightNote, v.pulse.includes("blight"), floor + safe)}
  </section>`;
  }
  var endButton = (v) => `<button class="primary" type="button" data-end>${v.passing ? `Skip ${plural(playsLeft(v.run), "play")}?` : "End the day"}</button>`;
  function almanacStrip(v) {
    const r = v.run;
    const days = forecast(r.weather, r.day).map((f, i) => {
      const label = i === 0 ? "Today" : `Day ${f.day + 1}`;
      const season = f.info.dayOfSeason === 0 && i > 0 ? `<span class="day__season">${SEASON_NAME[f.info.season]}</span>` : "";
      return `<button class="day day--${f.weather} day--in-${f.info.season}${i === 0 ? " day--today" : ""}${season ? " day--turn" : ""}" type="button" data-tip="weather:${f.day}" aria-label="${label}: ${WEATHER_NAME[f.weather]}, ${SEASON_NAME[f.info.season]}">
      ${weatherSvg(f.weather)}<span class="day__when">${label}${season}</span><span class="day__what">${WEATHER_NAME[f.weather]}</span>
    </button>`;
    }).join("");
    return `<section class="almanac" data-coach="almanac" aria-label="The almanac: the weather ahead">${days}${v.wide ? endButton(v) : ""}</section>`;
  }
  var tagsInHeader = (v) => v.wide === true && (v.plate?.[0] ?? 824) >= 824;
  function pageTags(r) {
    if (!r.pages.length) return "";
    return `<div class="pages" role="group" aria-label="Your almanac pages">${r.pages.map((p) => `<button class="page-chip" type="button" data-tip="page:${p}">${esc(PAGES[p].name)}</button>`).join("")}</div>`;
  }
  function planterHtml(r, p, i, targets, fate, dig = false) {
    const target = targets.includes(i);
    const ripe = isRipe(r, p);
    const classes = ["bed"];
    if (p.hedge) classes.push("bed--hedge");
    if (ripe) classes.push("is-ripe");
    if (target) classes.push("is-target");
    if (!p.crop) classes.push("is-empty");
    if (fate === "rots" || fate === "withers") classes.push("is-doomed");
    let art = "";
    let name = "Empty";
    let state = target ? "Sow here" : "Ready to sow";
    let stateHtml = "";
    let label = `Planter ${i + 1}${p.hedge ? " (hedge ground)" : ""}: empty.`;
    const boxMarks = `${p.mulch || p.straw ? '<span class="mark mark--mulch" aria-hidden="true"></span>' : ""}${p.fed ? `<span class="mark mark--feed" aria-hidden="true">+${p.fed}</span>` : ""}`;
    if (p.crop) {
      const crop = cropOf(r, p.crop);
      const show = showBloom(r, p);
      const flags = [p.mulch && "mulch", p.cloche && "cloche", p.fed && `fed +${p.fed}`].filter(Boolean).join(" \xB7 ");
      const yields = Object.entries(harvestYield(r, p)).map(([g, n]) => counted(n ?? 0, g)).join(" + ");
      name = crop.name;
      if (ripe && Object.keys(crop.yields).length > 1) stateHtml = `Harvest ${Object.entries(harvestYield(r, p)).map(([g, n]) => `${n}${goodSvg(g)}`).join(" ")}`;
      if (ripe && show) stateHtml = `${yields.replace(" ", NB)}, +${show}${NB}Bloom`;
      state = ripe ? `Harvest ${yields}${show ? ` and ${show} Bloom` : ""}` : `${Math.min(p.growth, crop.days)} of ${crop.days} growth`;
      if (ripe && crop.cleans && !Object.values(harvestYield(r, p)).some(Boolean)) stateHtml = `Pick it: Blight${NB}\u2212${crop.cleans}`;
      if (target && dig) {
        stateHtml = "Dig in: +1";
        state += ", dig the seed in here: it grows 1";
      } else if (fate === "rots") {
        stateHtml = "Rots tonight";
        state += ", rots tonight when the Gale lands";
      } else if (fate) {
        stateHtml = fate === "withers" ? "Withers tonight" : "May wither";
        state += `, ${fate === "withers" ? "withers" : "may wither"} tonight of Blight when the Gale lands`;
      }
      art = `<span class="bed__art">${plantSvg(p.crop, p.growth, ripe, r.strains)}${p.cloche ? '<span class="mark mark--cloche" aria-hidden="true"></span>' : ""}</span>`;
      label = `Planter ${i + 1}${p.hedge ? " (hedge ground)" : ""}: ${crop.name}, ${state}${flags ? `, ${flags}` : ""}.`;
    }
    return `<button class="${classes.join(" ")}" type="button" data-planter="${i}" data-tip="planter:${i}" aria-label="${esc(label)}">${art}<span class="bed__box">${boxMarks}<span class="bed__name">${esc(name)}</span><span class="bed__state">${stateHtml || esc(state)}</span></span></button>`;
  }
  var short = (html) => html.replace(/bed__state">Harvest /g, 'bed__state">').replace("Clear for a planter", "Clear it").replace("Cut back this year", "Cut back");
  var sceneKey = "";
  var sceneHtml = "";
  function garden(v) {
    const r = v.run;
    const [w, h] = v.plate ?? (v.wide ? [824, 416] : [358, 288]);
    const targets = v.selected !== null && CARDS[r.hand[v.selected]]?.target !== "hand" ? targetsFor(r, v.selected) : [];
    const { rots, withers, growing } = tonight(r);
    const fate = (i) => rots.includes(i) ? "rots" : withers && growing.includes(i) ? withers === growing.length ? "withers" : "risk" : "";
    const dig = v.selected !== null && digging(r, v.selected);
    const beds = r.planters.map((p, i) => planterHtml(r, p, i, targets, fate(i), dig)).join("");
    let hedge = "";
    if (hedgeLeft(r) && !hides(v, "hedge")) {
      const open = r.clearedYear < today(r).year;
      hedge = `<button class="bed bed--wild${open ? "" : " is-done"}" type="button" data-hedge data-coach="hedge" data-tip="hedge" aria-label="The hedge. ${open ? `${r.stats.cleared === 0 ? `Its wildlife adds ${HEDGE_POLLEN} to every harvest. ` : ""}Clear it for one more planter, raising Blight.` : "Already cleared this year."}">
      <span class="bed__art bed__art--hedge">${hedgeSvg(r.clearedYear === today(r).year)}</span><span class="bed__label"><span class="bed__name">The hedge</span><span class="bed__state">${hedgeStands(r) ? `Harvests +${HEDGE_POLLEN}` : open ? "Clear for a planter" : "Cut back this year"}</span></span></button>`;
    }
    const cells = r.planters.length + (hedge ? 1 : 0);
    const low = h < 245;
    const oneRow = low || (w - 32) / cells >= 104;
    const row = oneRow ? h - 24 : Math.floor((h - 16) / 2);
    const box = oneRow && !low ? 54 : 42, foot = oneRow ? 8 : 13;
    const art = Math.min(row - box - foot - 4, Math.round((h - 58) * 0.486));
    const weather = r.weather[r.day];
    const key = `${r.house}|${w}|${h}|${weather}|${r.frost}|${beds}${hedge}`;
    if (key !== sceneKey) {
      sceneKey = key;
      const plate2 = oneRow ? glasshouse(w, h, weather, r.frost / FROST_MAX, "sky", low ? 46 : 58, 0, r.house) : glasshouse(w, h, weather, r.frost / FROST_MAX, "sky", 13, h - row - 13, r.house);
      sceneHtml = `<section class="garden" data-coach="garden" aria-label="The planters">
      <div class="scene" style="height:${h}px">${plate2}<div class="scene__night"></div>
        <div class="beds${oneRow ? "" : " beds--two"}" style="--cols:${oneRow ? cells : 3};--row:${row}px;--art:${art}px;--box:${box}px;--foot:${foot}px">${low && cells > 5 ? short(beds + hedge) : beds + hedge}</div>
      </div></section>`;
    }
    return sceneHtml;
  }
  function orderHtml(r, o) {
    const ok = canFill(r.larder, o.wants);
    const want = Object.entries(o.wants).map(([g, n]) => {
      const have = r.larder[g];
      return `<span class="want${have >= (n ?? 0) ? " is-met" : ""}">${goodSvg(g)}<b>${have}${NB}of${NB}${n}</b></span>`;
    }).join("");
    const pays = orderBloom2(r, o);
    const open = canTrade(r);
    const fill = ok && open && !basketFull(r);
    return `<button class="order${fill ? " can-fill" : ""}${open ? "" : " is-shut"}" type="button" data-fill="${o.id}" data-tip="order:${o.id}" aria-label="${esc(`Order: ${goodsText(o.wants)} for ${pays} Bloom. ${!open ? "You can fill it from the Thaw." : ok ? basketFull(r) ? "The basket is full." : "Tap to fill." : "Not enough in the larder yet."}`)}">
    <span class="order__wants">${want}</span><span class="order__foot"><span class="order__pay">${ok && open && !fill ? "Basket full" : `${pays} Bloom`}</span>${fill ? '<span class="order__act">Fill</span>' : ""}</span>
  </button>`;
  }
  function heldHtml(r, o, wide) {
    const bloom = deliveryBloom(r, o);
    const relief = frostRelief(bloom, r.frost);
    const trading = canTrade(r);
    const walk = trading && walkCost(r) > 0;
    const act = `<span class="held__act">${wide ? "" : basketSvg()}${trading ? "Deliver" : "After the Gale"}${walk ? '<i class="play-dot" aria-hidden="true"></i>' : ""}</span>`;
    const effects = wide ? `+${bloom}${NB}Bloom, Frost${NB}\u2212${relief}, Blight${NB}+1` : `+${bloom}${NB}Bloom${trading ? `<br><small>Frost${NB}\u2212${relief} Blight${NB}+1</small>` : ""}`;
    return `<button class="held${trading ? "" : " is-shut"}${walk && playsLeft(r) === 0 ? " is-spent" : ""}" type="button" data-deliver="${o.id}" data-tip="held:${o.id}" aria-label="${esc(`Held for ${REGULAR_INFO[o.regular].name}: deliver for ${bloom} Bloom, Frost minus ${relief}, Blight plus 1.${walk ? " Takes one play." : ""}`)}">
    ${wide ? `<span class="held__who">${esc(REGULAR_INFO[o.regular].name)}</span>` : act}<span class="held__fx">${effects}</span>${wide ? act : ""}
  </button>`;
  }
  function upTop(r, id, held) {
    const info = REGULAR_INFO[id];
    if (!canTrade(r)) {
      const sum = held.reduce((n, o) => n + deliveryBloom(r, o), 0);
      return `<button class="regular__who" type="button" data-tip="regular:${id}" aria-label="${esc(`${info.name}, ${info.title}. ${plural(held.length, "filled order")} to deliver after the Gale, for ${sum} Bloom`)}">${portraitSvg(id)}<span class="regular__words"><span class="regular__name">${esc(info.name)}</span><span class="regular__title is-waiting">${basketSvg()}+${sum}</span></span></button>`;
    }
    const bloom = deliveryBloom(r, held[0]);
    const walk = walkCost(r) > 0;
    return `<button class="regular__who is-held${walk && playsLeft(r) === 0 ? " is-spent" : ""}" type="button" data-deliver="${held[0].id}" data-tip="held:${held[0].id}" aria-label="${esc(`Held for ${info.name}: deliver for ${bloom} Bloom, Frost minus ${frostRelief(bloom, r.frost)}, Blight plus 1.${walk ? " Takes one play." : ""}${held.length > 1 ? ` ${held.length} orders are waiting.` : ""}`)}">${portraitSvg(id)}<span class="regular__words"><span class="regular__act">Deliver${walk ? '<i class="play-dot" aria-hidden="true"></i>' : ""}</span><span class="regular__title">+${bloom}${held.length > 1 ? `, 1${NB}of${NB}${held.length}` : `${NB}Bloom`}</span></span></button>`;
  }
  var chips = (wants2, given) => Object.entries(wants2).map(([g, n]) => {
    const have = given?.[g] ?? 0;
    return `<span class="want${given && have >= (n ?? 0) ? " is-met" : ""}">${goodSvg(g)}<b>${given ? `${have}/${n}` : n}</b></span>`;
  }).join("");
  var YEAR_STATE = { open: "", done: "Done", missed: "Missed" };
  function occasionHtml(r, wide) {
    const ahead = today(r).season === "gale" ? planAhead(r) : null;
    const y = ahead ?? thisYear(r);
    if (!y) return `<button class="occasion" type="button" data-plan data-coach="year"><span class="occasion__name">The year\u2019s occasion</span><span class="occasion__wants">${r.pending.some((c) => c.kind === "occasion") ? "You choose one now" : "You choose one on day 3"}</span></button>`;
    const can = Object.keys(giveable(r)).length > 0;
    const name = OCCASIONS[y.id].name;
    const prize = y.prize ? PAGES[y.prize].name : "";
    const pays = `${y.bloom}${NB}Bloom${prize ? ` + ${prize}` : ""}`;
    const state = YEAR_STATE[y.state];
    const label = `${ahead ? "Next" : "This"} year\u2019s occasion: ${name}. ${y.state === "open" ? `Wants ${goodsText(y.wants)}; ${goodsText(y.given) || "nothing"} set aside. ${can ? "Tap to set aside what you have." : "Tap to read it."}` : state}`;
    return `<button class="occasion is-${y.state}${can ? " can-give" : ""}" type="button" ${can ? "data-give" : "data-plan"} data-tip="occasion" data-coach="year" aria-label="${esc(label)}">
    <span class="occasion__name">${ahead ? "<small>Next<i> year</i></small> " : ""}${esc(name)}</span>${wide ? `<span class="occasion__pays">${esc(pays)}</span>` : ""}
    <span class="occasion__wants">${y.state === "open" ? chips(y.wants, y.given) : `<b>${state}</b>`}</span>${wide && can ? '<span class="order__act">Set aside</span>' : ""}</button>`;
  }
  function galeReport(r, wide) {
    const info = today(r);
    if (info.season !== "gale" || info.dayOfSeason !== 0) return "";
    const lines = r.notes.filter((n) => (wide ? /^(The Gale|Blight withered|\d+ (ripe|fresh))|not enough set aside/ : /^(Blight withered|\d+ (ripe|fresh))/).test(n));
    return lines.length ? `<p class="report">${esc(lines.join(" "))}</p>` : "";
  }
  function village(v) {
    const r = v.run;
    const gale = today(r).season === "gale";
    const regs = REGULARS.map((id) => {
      const info = REGULAR_INFO[id];
      const list2 = r.offers[id].slice(0, hides(v, "second") ? 1 : 2);
      const orders = list2.map((o) => orderHtml(r, o));
      const theirs = v.wide ? [] : r.held.filter((o) => o.regular === id);
      const up = theirs.length > 0 && (gale || theirs.length + orders.length > 2);
      const waiting2 = up ? [] : theirs.map((o) => heldHtml(r, o, false));
      const note = gale ? waiting2.length || orders.length ? "" : r.day < LAST_DAY ? "Shut in. Orders come on the Gale\u2019s last day." : "Shut in by the Gale." : orders.length || waiting2.length ? "" : "Nothing more this season.";
      return `<article class="regular">
      ${up ? upTop(r, id, theirs) : `<button class="regular__who" type="button" data-tip="regular:${id}" aria-label="${esc(`${info.name}, ${info.title}. Likes ${info.likes}${orders.length && ordersGo(r) ? ". Last day for these orders" : ""}`)}">${portraitSvg(id)}<span class="regular__words"><span class="regular__name">${esc(info.name)}</span><span class="regular__title">${settingOn(r, "turns") && r.lastServed === id ? "served last" : orders.length && ordersGo(r) ? "<b>last day</b>" : esc(info.title.replace("the ", ""))}</span></span></button>`}
      <div class="regular__orders">${note ? `<p class="regular__note">${note}</p>` : ""}${waiting2.join("")}${orders.join("")}</div>
    </article>`;
    }).join("");
    const goods = GOODS.map((g) => `<button class="good${r.larder[g] ? "" : " is-none"}" type="button" data-tip="good:${g}" data-good="${g}" aria-label="${r.larder[g]} ${GOOD_NAME[g]}">${goodSvg(g)}<b>${r.larder[g]}</b><span>${g}</span></button>`).join("");
    const regulars = `<div class="regulars">${regs}</div>`;
    const larder = `<div class="larder"><h2 class="heading">Larder</h2><div class="larder__goods">${goods}</div></div>`;
    const report = galeReport(r, v.wide === true);
    if (!v.wide) return `<section class="village" data-coach="village" aria-label="The village">${larder}${report}${regulars}</section>`;
    const held = r.held.map((o) => heldHtml(r, o, true)).join("");
    const basket = `<div class="basket"><h2 class="heading">Basket <span class="heading__count">${r.held.length} of ${BASKET_MAX}</span></h2><div class="basket__list">${held || `<p class="basket__empty">Filled orders wait here. ${walkIsEach(r) ? "Each delivery" : "The walk to deliver them"} takes a play.</p>`}</div></div>`;
    return `<section class="village" data-coach="village" aria-label="The village">${hides(v, "year") ? "" : occasionHtml(r, true)}${regulars}${larder}${tagsInHeader(v) ? "" : pageTags(r)}${report}${basket}</section>`;
  }
  var ordersGo = (r) => canTrade(r) && today(r).dayOfSeason === today(r).seasonLength - 1 && REGULARS.some((id) => r.offers[id].length > 0);
  function warning(r) {
    if (r.day >= LAST_DAY && today(r).season !== "gale") return `The last day: ${BLOOM_GOAL} Bloom before you end it.`;
    if (freezesTonight(r)) return `Tonight adds ${tonightAdds(r)} Frost: at ${FROST_MAX} the run is lost.`;
    const { rots, spoils, withers } = tonight(r);
    const gale = daysToGale(r.day) === 1;
    const bare = gale ? bareFrost(r) : 0;
    const few = [bare, rots.length, withers, spoils].filter(Boolean).length < 2;
    const lost = [
      bare && (few ? `empty planters add ${bare}${NB}Frost` : `bare beds +${bare}${NB}Frost`),
      rots.length && (few ? `${plural(rots.length, "crop")} ${rots.length === 1 ? "rots" : "rot"}` : `${rots.length} ${rots.length === 1 ? "rots" : "rot"}`),
      withers && (few ? `Blight withers ${plural(withers, "crop")}` : `${withers} ${withers === 1 ? "withers" : "wither"}`),
      spoils && (few ? `${plural(spoils, "fresh good")} ${spoils === 1 ? "spoils" : "spoil"}` : `${plural(spoils, "good")} ${spoils === 1 ? "spoils" : "spoil"}`)
    ].filter(Boolean).join(", ");
    if (!lost && ordersGo(r)) return `Unfilled orders go tonight, with ${gale ? "High summer" : "the Thaw"}.`;
    return lost && `${gale ? "Gale" : "Salt air"} tonight: ${lost}.`;
  }
  var handRows = (n, narrow) => narrow && n > 5 ? [Math.ceil(n / 2), Math.floor(n / 2)] : [Math.max(5, n)];
  function rowHtml(cards, rows) {
    if (rows.length === 1) return cards.join("");
    let at = 0;
    return rows.map((size) => {
      const row = cards.slice(at, at + size);
      at += size;
      return `<div class="hand__row" style="--n:${size}">${row.join("")}</div>`;
    }).join("");
  }
  function handArea(v) {
    const r = v.run;
    const left = playsLeft(r);
    const sel = v.selected !== null ? CARDS[r.hand[v.selected]] : null;
    const compostPick = sel?.target === "hand";
    const cards = r.hand.map((id, i) => cardHtml(cardAs(id, r.strains, r.pages), {
      strains: r.strains,
      index: i,
      selected: v.selected === i,
      target: compostPick && i !== v.selected,
      dim: v.selected === null && left < playCost(r, id)
    }));
    const rows = handRows(cards.length, Boolean(v.narrow));
    const tap = v.finePointer ? "Click" : "Tap";
    let hint;
    const dig = v.selected !== null && digging(r, v.selected);
    const spare = left > 0 && r.hand.some((_, i) => digging(r, i) && !blockedReason(r, i));
    if (sel && dig) hint = `${tap} a glowing planter to dig the seed in: its crop grows 1.`;
    else if (sel) hint = compostPick ? `${tap} a card to compost it for good${v.wide ? ", or Compost again to cancel" : ""}.` : `${tap} a glowing planter for ${cardAs(sel.id, r.strains).name}${v.wide ? ", or the card again to cancel" : ""}.`;
    else if (warning(r)) hint = warning(r);
    else if (left === 0) hint = "No plays left. End the day when ready.";
    else if (spare) hint = "Planters full: dig a seed in, and a crop grows 1.";
    else hint = `${tap} a card to play it, hold it to read it.`;
    const news = Boolean(v.toast) && !r.pending.length && v.coach === null && v.screen === "play";
    const away = v.coach !== null && v.coach.step.target !== "hand";
    const dots = Array.from({ length: playsPerDay(r) }, (_, k) => `<i class="${k < left ? "on" : ""}"></i>`).join("");
    return `<footer class="hand-area${away ? " is-away" : ""}" data-coach="hand">
    <p class="hint${news ? " hint--news" : !sel && warning(r) ? " hint--warn" : ""}" aria-live="polite">${esc(news ? v.toast ?? "" : hint)}</p>
    <div class="hand${rows.length > 1 ? " hand--split" : r.hand.length > 6 ? " hand--full" : ""}" data-hand style="--n:${rows[0]}">${cards.length ? rowHtml(cards, rows) : `<p class="hand__empty">${r.pending.length ? "" : "No cards left in hand."}</p>`}</div>
    <div class="actions">
      <span class="plays" aria-label="${plural(left, "play")} left today"><span class="plays__dots" aria-hidden="true">${dots}</span><span class="plays__text">${plural(left, "play")}<span class="plays__left"> left</span></span></span>
      ${hides(v, "stove") ? "" : `<button class="stove${canStoke(r) ? "" : " is-out"}" type="button" data-stoke data-tip="stove" aria-label="Light the stove: takes one play, Frost minus ${STOVE_WARMTH}. Once a day.">${flameSvg()}<span class="stove__words"><b>Stove</b><span>Frost${NB}\u2212${STOVE_WARMTH}</span></span></button>`}
      ${v.wide ? "" : endButton(v)}
    </div>
  </footer>`;
  }
  function header(v) {
    const r = v.run;
    const info = dayInfo(r.day);
    const season = `${SEASON_NAME[info.season]}, day ${info.dayOfSeason + 1}/${info.seasonLength}`;
    const short2 = `${info.season === "summer" ? "Summer" : SEASON_NAME[info.season]} ${info.dayOfSeason + 1}/${info.seasonLength}`;
    const lvl = r.level > 1 ? `, level ${r.level}` : "";
    return `<header class="top">
    ${v.wide ? '<span class="title">Sunhouse</span>' : ""}
    <button class="when" type="button" data-plan data-tip="season:${info.season}" aria-label="Year ${info.year}, ${SEASON_NAME[info.season]}, day ${info.dayOfSeason + 1} of ${info.seasonLength}. See all three years.">
      <span class="when__year">Year ${info.year} of 3${v.wide ? `, ${HOUSES[r.house].name}` : ""}${lvl}</span><span class="when__season">${v.wide ? season : short2}</span>
    </button>
    ${v.wide || hides(v, "year") ? "" : occasionHtml(r, false)}
    ${tagsInHeader(v) ? pageTags(r) : ""}${v.wide ? ribbons(v) : ""}
    <span class="top__btns">
      <button class="top__btn" type="button" data-deck-list aria-label="Your seed tin: ${r.deck.length} cards">Tin <b>${r.deck.length}</b></button>
      <button class="top__btn" type="button" data-help aria-label="How to play">?</button>
    </span>
  </header>`;
  }
  var notes = (r) => r.notes.length ? `<p class="sheet__note">${esc(r.notes.join(" "))}</p>` : "";
  var CROPS_FOR = { grain: ["wheat", "rye"], herbs: ["chamomile", "sage"], blooms: ["sweetpea", "poppy"] };
  function occasionArt(o) {
    const raw = (g) => Object.keys(PROCESSED_FROM).find((x) => PROCESSED_FROM[x] === g) ?? g;
    const families = [...new Set(Object.keys(o.wants).map(raw))];
    const crops = families.length === 1 ? [...CROPS_FOR[families[0]], CROPS_FOR[families[0]][0]] : families.length === 2 ? families.flatMap((f) => CROPS_FOR[f]).slice(0, 3) : families.map((f) => CROPS_FOR[f][0]);
    return crops.map((c) => plantSvg(c, 99, true)).join("");
  }
  function occasionFacts(o, gets) {
    const rule = YEAR_RULES[o.rule];
    const none = gets ? Object.keys(o.wants).filter((g) => !gets.has(g)).map((g) => GOOD_NAME[g]) : [];
    return `<span class="fact"><b>Wants</b><span class="fact__wants">${Object.entries(o.wants).map(([g, n]) => `<span class="want">${goodSvg(g)}<b>${n}</b> ${esc(GOOD_NAME[g])}</span>`).join("")}${none.length ? `<span class="cost">Nothing you grow now gives ${esc(none.join(" or "))}.</span>` : ""}</span></span>
    <span class="fact"><b>The year</b><span><strong>${esc(rule.name)}.</strong> ${esc(rule.text)}</span></span>
    <span class="fact"><b>${"state" in o && o.state === "done" ? "Earned" : "Earns"}</b><span><strong>${o.bloom}${NB}Bloom.</strong>${o.prize ? ` <strong>${esc(PAGES[o.prize].name)}:</strong> ${esc(PAGES[o.prize].text)}` : ""}</span></span>`;
  }
  var takeButton = (picked2, name, ask) => picked2 === null ? `<button class="primary" type="button" disabled>${esc(ask)}</button>` : `<button class="primary" type="button" data-choose="${picked2}">Take ${esc(name(picked2).replace(/^The /, "the "))}</button>`;
  function choiceLayer(r, picked2) {
    const choice2 = r.pending[0];
    if (!choice2) return "";
    const post2 = today(r).season === "gale";
    if (choice2.kind === "occasion") {
      const gets = supply(r);
      return `<div class="layer"><div class="sheet sheet--choice sheet--occasion" role="dialog" aria-modal="true" aria-labelledby="choice-title">
      ${notes(r)}<h1 id="choice-title">Year ${planYear(r)}: which occasion?</h1>
      <p>${post2 ? "The post brings the village\u2019s plans for next year. Take one on: from the Thaw you can set its goods aside." : "Take one on. Set its goods aside before the Gale to earn it."}</p>
      <div class="invites">${choice2.options.map((o, i) => `<button class="invite${picked2 === i ? " is-picked" : ""}" type="button" data-pick="${i}" aria-pressed="${picked2 === i}">
        <span class="invite__art">${occasionArt(o)}</span><span class="invite__name">${esc(OCCASIONS[o.id].name)}</span><span class="invite__facts">${occasionFacts(o, gets)}</span></button>`).join("")}</div>
      <div class="sheet__btns">${takeButton(picked2, (i) => OCCASIONS[choice2.options[i].id].name, "Tap one to pick it")}</div></div></div>`;
    }
    if (choice2.kind === "strain") {
      const base = CROPS[choice2.crop];
      return `<div class="layer"><div class="sheet sheet--choice sheet--strain" role="dialog" aria-modal="true" aria-labelledby="choice-title">
      <h1 id="choice-title">Your ${esc(base.name.toLowerCase())} is changing</h1>
      <p>You have picked it ${STRAIN_AT} times. Choose what all of it becomes, sown or still to sow.</p>
      <div class="choices choices--two">${choice2.options.map((id, i) => {
        const as = { [choice2.crop]: id };
        const strain = STRAINS[choice2.crop].find((x) => x.id === id);
        const loses = strainLoses(choice2.crop, strain).map((g) => GOOD_NAME[g]).join(" or ");
        return `<button class="card card--seed${picked2 === i ? " is-picked" : ""}" type="button" data-pick="${i}" aria-pressed="${picked2 === i}"><span class="card__art">${plantSvg(choice2.crop, 99, true)}<span class="becomes" aria-hidden="true">\u2192</span>${plantSvg(choice2.crop, 99, true, as)}</span>
        <span class="card__name">${esc(strain.name)}</span><span class="card__text">${esc(strain.text)}${loses ? ` <b class="cost">No more ${esc(loses)} from it.</b>` : ""}<small>${cardShort(CARDS[choice2.crop], as)}</small></span></button>`;
      }).join("")}</div>
      <div class="sheet__btns">${takeButton(picked2, (i) => STRAINS[choice2.crop].find((x) => x.id === choice2.options[i]).name, "Tap one to pick it")}</div></div></div>`;
    }
    const info = dayInfo(r.day);
    const packets = choice2.options.map((id, i) => cardHtml(cardAs(id, r.strains, r.pages), { choice: i, picked: picked2 === i, strains: r.strains })).join("");
    return `<div class="layer"><div class="sheet sheet--choice" role="dialog" aria-modal="true" aria-labelledby="choice-title">
    ${notes(r)}<h1 id="choice-title">${post2 ? "The Gale post: a seed catalogue" : `${SEASON_NAME[info.season]} seed draft`}</h1>
    <p>Pick one packet for your tin. It goes straight into your hand.${post2 ? " What you sow now waits in the ground for the Thaw." : ""}</p>
    <div class="choices">${packets}</div>
    <div class="sheet__btns"><button class="quiet" type="button" data-skip-draft>Leave them</button>${takeButton(picked2, (i) => cardAs(choice2.options[i], r.strains, r.pages).name, "Tap one to pick it")}</div></div></div>`;
  }
  var cardPrint = (id, strains = {}) => `<span class="print print--${CARDS[id].kind}">${CARDS[id].crop ? plantSvg(CARDS[id].crop, 99, true, strains) : toolSvg(id)}</span>`;
  function sheetArt(key, r) {
    const [kind, value] = key.split(":");
    if (kind === "card") return cardPrint(value, r.strains);
    if (kind === "planter") {
      const crop = r.planters[Number(value)]?.crop;
      return crop ? cardPrint(crop, r.strains) : "";
    }
    if (kind === "page") return `<span class="print print--seed">${pageSvg(value)}</span>`;
    if (kind === "regular") return `<span class="print">${portraitSvg(value)}</span>`;
    if (kind === "good") return `<span class="print print--paper">${goodSvg(value)}</span>`;
    if (kind === "weather") return `<span class="print print--paper">${weatherSvg(r.weather[Number(value)])}</span>`;
    return "";
  }
  function sheetLayer(v) {
    const s = v.sheet;
    if (!s) return "";
    const kws = (s.keywords ?? []).map(([k, d]) => `<li><strong>${esc(k)}</strong>: ${esc(d)}</li>`).join("");
    const action = s.action ? `<button class="${s.back ? "quiet" : "primary"}" type="button" ${s.action}>${esc(s.actionLabel ?? "OK")}</button>` : "";
    return `<div class="layer" data-close-backdrop><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" data-sheet>
    <div class="sheet__head">${s.art ? sheetArt(s.art, v.run) : ""}<div><h1 id="sheet-title">${esc(s.title)}</h1><p>${esc(s.body)}</p></div></div>${kws ? `<ul class="kw">${kws}</ul>` : ""}
    <div class="sheet__btns">${action}<button class="${action && !s.back ? "quiet" : "primary"}" type="button" data-close>${esc(s.back ?? (action ? "Not now" : "Close"))}</button></div></div></div>`;
  }
  function rulesLayer(v) {
    const r = v.run;
    const mine = settingsAt(r.house, r.level);
    const level = mine.length ? `<div class="rules__level"><h2>${esc(levelName(r.level))} in the ${esc(HOUSES[r.house].name.toLowerCase())}</h2><ul>${mine.map((set) => `<li><b>${esc(set.name)}.</b> ${esc(set.text)}</li>`).join("")}</ul><p>Level 1 is the glasshouse as it came. The level is picked on the glasshouses page.</p></div>` : "";
    return `<div class="layer" data-close-backdrop><div class="sheet sheet--rules" role="dialog" aria-modal="true" aria-labelledby="rules-title">
    <h1 id="rules-title">How to play</h1>
    ${level}
    <dl class="rules">${ruleLines(r).map(([k, d]) => `<div><dt>${esc(k)}</dt><dd>${esc(d)}</dd></div>`).join("")}</dl>
    <p>${v.finePointer ? "Hover anything to read it, or click a gauge, a day or a planter." : "Hold anything to read it."}</p>
    <div class="sheet__btns"><button class="quiet" type="button" data-coach-start>Show me round</button><button class="primary" type="button" data-close>Close</button></div></div></div>`;
  }
  function deckLayer(r) {
    const counts = /* @__PURE__ */ new Map();
    for (const id of r.deck) counts.set(id, (counts.get(id) ?? 0) + 1);
    const order2 = ["seed", "practice", "process"];
    const prints = [...counts.entries()].sort((a, b) => order2.indexOf(CARDS[a[0]].kind) - order2.indexOf(CARDS[b[0]].kind) || a[0].localeCompare(b[0])).map(([id, n]) => `<li><button class="tin__card" type="button" data-tip="card:${id}" aria-label="${esc(`${n} \xD7 ${cardAs(id, r.strains).name}. ${cardAs(id, r.strains, r.pages).text}`)}">${cardPrint(id, r.strains)}${n > 1 ? `<span class="tin__count">\xD7${n}</span>` : ""}<span class="tin__name">${esc(cardAs(id, r.strains).name)}</span></button></li>`).join("");
    return `<div class="layer" data-close-backdrop><div class="sheet sheet--tin" role="dialog" aria-modal="true" aria-labelledby="deck-title">
    <h1 id="deck-title">Your seed tin</h1><p>${plural(r.deck.length, "card")}: ${r.draw.length} still to draw, ${r.discard.length} used. Pick one to read it.</p>
    <ul class="tin">${prints}</ul><div class="sheet__btns"><button class="primary" type="button" data-close>Close</button></div></div></div>`;
  }
  function planLayer(r) {
    const now = dayInfo(r.day);
    const y0 = thisYear(r);
    const rows = Array.from({ length: YEARS }, (_, i) => {
      const y = r.years.find((x) => x.year === i + 1);
      const here = now.year === i + 1;
      const head = y ? esc(OCCASIONS[y.id].name) : here ? "You choose an occasion on day 3" : "Its occasions come by post in the Gale before";
      const state = y && !here && i + 1 < now.year ? `<span class="plan__state is-${y.state}">${YEAR_STATE[y.state]}</span>` : here ? `<span class="plan__state">${y && y.state !== "open" ? `${YEAR_STATE[y.state]}. ` : ""}Now: ${SEASON_NAME[now.season]}</span>` : "";
      const gale = i < YEARS - 1 ? `Gale: Frost +${galeBase(r, i + 1)}, ${settingOn(r, "bare") ? "" : "and "}${galePerBlight(r)} per Blight${settingOn(r, "bare") ? ` and ${BARE_FROST} per empty planter` : ""}.` : "The third Gale ends the run.";
      const aim = i < YEARS - 1 ? `Aim for ${PACE[i]} Bloom by then.` : `${BLOOM_GOAL} Bloom before it arrives.`;
      const been = i + 1 < now.year;
      return `<li class="plan__year${here ? " is-now" : ""}${been ? " is-past" : ""}"><h2>Year ${i + 1}: ${head}${state}</h2>
      ${y && i + 1 >= now.year ? `<div class="plan__facts">${here && y.state === "open" ? `<span class="plan__given">Set aside: ${chips(y.wants, y.given)}</span>` : ""}${occasionFacts(y)}</div>` : ""}
      <p>${been ? `${r.stats.bloomByYear[i]} Bloom that year.${y?.state === "done" && y.prize ? ` <strong>${esc(PAGES[y.prize].name)}:</strong> ${esc(PAGES[y.prize].text)}` : ""}` : `${gale} ${aim}`}</p></li>`;
    }).join("");
    const give2 = y0 && Object.keys(giveable(r)).length ? '<button class="quiet" type="button" data-give>Set aside what you have</button>' : "";
    const house2 = HOUSES[r.house];
    const level = r.level > 1 ? `<p class="plan__level"><b>${esc(levelName(r.level))}</b> \xB7 ${settingsAt(r.house, r.level).map((x) => `<b>${esc(x.name)}</b>: ${esc(x.text)}`).join(" ")}</p>` : "";
    return `<div class="layer" data-close-backdrop><div class="sheet sheet--plan" role="dialog" aria-modal="true" aria-labelledby="plan-title">
    <h1 id="plan-title">Three years at the ${esc(house2.name.toLowerCase())}</h1>
    <p>Bring Bloom to ${BLOOM_GOAL} before the third Gale arrives, and keep Frost under ${FROST_MAX}.${r.house === "walled" ? "" : ` ${esc(house2.rule)}`}</p>
    ${level}
    <ol class="plan">${rows}</ol><div class="sheet__btns">${give2}<button class="primary" type="button" data-close>Close</button></div></div></div>`;
  }
  function coachLayer(v) {
    if (v.coach === null) return "";
    const { step: step2, at } = v.coach;
    const last = at === null || at === INTRO_STEPS.length - 1;
    const place = ["bloom", "frost", "blight", "year"].includes(step2.target) ? " coach--low" : ["garden", "hedge"].includes(step2.target) ? " coach--foot" : step2.target === "village" ? " coach--village" : "";
    return `<div class="coach${place}" role="dialog" aria-modal="true" aria-labelledby="coach-title">
    ${at === null ? "" : `<p class="coach__count caption">${at + 1} of ${INTRO_STEPS.length}</p>`}
    <h1 id="coach-title">${esc(step2.title)}</h1><p>${esc(inRun(step2.body, v.run))}</p>
    <div class="coach__btns">
      ${at === null ? "" : '<button class="quiet" type="button" data-coach-skip>Skip</button>'}
      ${at ? '<button class="quiet" type="button" data-coach-back>Back</button>' : ""}
      <button class="primary" type="button" data-coach-next>${at === null ? "Got it" : last ? "Start gardening" : "Next"}</button>
    </div></div>`;
  }
  function regularTally(r, id) {
    const info = REGULAR_INFO[id];
    const who = `<span class="tally-row__who">${esc(info.name)}, ${esc(info.title)}</span>`;
    const t = r.stats.deliveredTo[id];
    if (!t.count) return `<li class="tally-row is-none">${who}<span class="tally-row__count">no orders</span></li>`;
    const goods = GOODS.filter((g) => (t.goods[g] ?? 0) > 0).map((g) => esc(counted(t.goods[g] ?? 0, GOOD_NAME[g], NB))).join(" \xB7 ");
    return `<li class="tally-row">${who}<span class="tally-row__count">${plural(t.count, "order")}</span><span class="tally-row__goods">${goods}</span></li>`;
  }
  function yearChart(r) {
    const years = Array.from({ length: YEARS }, (_, i) => {
      const bloom = r.stats.bloomByYear[i] ?? 0;
      const frost = r.stats.frostByYear[i] ?? 0;
      const bar = Math.max(0, Math.min(100, bloom / BLOOM_GOAL * 100));
      const line = Math.max(0, Math.min(100, frost / FROST_MAX * 100));
      const label = `Year${NB}${i + 1}: ${bloom}${NB}Bloom banked, Frost ${frost}.`;
      return `<div class="year" role="img" aria-label="${esc(label)}">
      <span class="year__track" aria-hidden="true">
        <span class="year__bar" style="height:${bar.toFixed(1)}%"></span>
        <span class="year__mark" style="bottom:${bar.toFixed(1)}%">${pressedFlowerSvg()}</span>
        <span class="year__frost" style="bottom:${line.toFixed(1)}%"></span>
      </span>
      <span class="year__label" aria-hidden="true">Year${NB}${i + 1}</span>
      <span class="year__value" aria-hidden="true">${bloom}${NB}Bloom</span>
    </div>`;
    }).join("");
    return `<div class="years">${years}</div>`;
  }
  function endSummary(r) {
    return `<section class="summary" aria-label="The run's summary">
    <h2 class="summary__head">Orders delivered</h2>
    <ul class="tally-rows">${REGULARS.map((id) => regularTally(r, id)).join("")}</ul>
    <h2 class="summary__head">Bloom by year</h2>
    ${yearChart(r)}
    <p class="summary__key">The bars: Bloom banked each year. The broken line: how high the Frost stood.</p>
  </section>`;
  }
  function lastPlate(r) {
    const w = 504, h = 132;
    const plants = r.planters.map((p) => `<span>${p.crop ? plantSvg(p.crop, p.growth, isRipe(r, p), r.strains) : ""}</span>`).join("");
    return `<div class="last">${glasshouse(w, h, r.weather[r.day], r.frost / FROST_MAX, "last", 13, 0, r.house)}<div class="last__bench">${plants}</div></div>`;
  }
  function nextHouse(r, best2) {
    const left = HOUSE_IDS.filter((id) => !winsOf(best2).includes(id));
    if (!left.length) return "Every glasshouse is in flower. Each one opens a harder setting now.";
    const open = left.filter((id) => isOpen(id, best2));
    return `${HOUSES[r.house].name} is won. ${open.length ? `Next: ${open.map((id) => HOUSES[id].name).join(" or ")}.` : ""}`.trim();
  }
  function endLayer(v) {
    const r = v.run;
    const won = v.screen === "won";
    const info = dayInfo(r.day);
    const kept = r.years.filter((y) => y.state === "done").map((y) => OCCASIONS[y.id].name);
    const strains = Object.keys(r.strains).map((c) => cropAs(c, r.strains).name);
    const lines = [
      kept.length ? `Occasions kept: ${kept.join(", ")}` : "No occasion kept",
      strains.length ? `Grown into: ${strains.join(", ")}` : "No crop changed its strain",
      `${plural(r.stats.withered + r.stats.rotted, "crop")} lost to Gales, ${plural(r.stats.spoiled, "fresh good")} spoiled`
    ].map((l) => `<li>${esc(l)}</li>`).join("");
    return `<div class="layer"><div class="sheet sheet--end" role="dialog" aria-modal="true" aria-labelledby="end-title">
    <div class="sheet__body">${lastPlate(r)}<h1 id="end-title">${won ? "The village is in flower" : "The sunhouse sleeps"}</h1>
    <p>${won ? `Bloom reached ${BLOOM_GOAL} in year${NB}${info.year}, ${SEASON_NAME[info.season]}.` : esc(r.notes[r.notes.length - 1] ?? "Frost reached the glass.")}</p>
    ${won ? "" : `<p class="end__score">Bloom reached <b>${r.bloom}</b> of ${BLOOM_GOAL}: ${BLOOM_GOAL - r.bloom}${NB}short.</p>`}
    ${endSummary(r)}
    <ul class="kw">${lines}</ul>
    ${won ? `<p class="end__next">${esc(nextHouse(r, v.best ?? {}))}</p>` : ""}
    ${won && r.level < topLevel(r.house) ? `<p class="end__next">${levelName(r.level + 1)} adds one rule: ${esc(levelNews(r.house, r.level + 1))}</p>` : ""}
    </div>
    <div class="sheet__btns"><button class="quiet" type="button" data-houses>The glasshouses</button><button class="primary" type="button" data-restart>${won ? r.level < topLevel(r.house) ? `Try level ${r.level + 1}` : "Play it again" : "Try again"}</button></div></div></div>`;
  }
  function startScreen(v) {
    const [w, h] = v.plate ?? (v.wide ? [1280, 360] : [390, 300]);
    const best2 = v.best ?? {};
    const wins = winsOf(best2);
    const at = v.house ?? "walled";
    const house2 = HOUSES[at];
    const opens = levelFor(at, best2);
    const level = Math.min(Math.max(1, v.level ?? opens), opens);
    const rules = settingsAt(at, level);
    const news = rules[rules.length - 1];
    const crops = ["wheat", "chamomile", "poppy", "lavender", "sweetpea", "marigold", "sage", "rye"];
    const cols = w < 760 ? 4 : 8;
    const row = h - 30;
    const art = Math.round(Math.min(row - 60, w / cols * 1.6));
    const beds = crops.slice(0, cols).map((id) => `<span class="bed is-ripe"><span class="bed__art">${plantSvg(id, 99, true)}</span><span class="bed__box"><span class="bed__name">${CROPS[id].name}</span></span></span>`).join("");
    const picks2 = HOUSE_IDS.map((id, i) => {
      const open = isOpen(id, best2);
      const need = HOUSES[id].needs - wins.length;
      const state = wins.includes(id) ? `Level ${levelFor(id, best2)} \xB7 best ${best2[id]}` : open ? ["First", "Hard", "Harder", "Hardest"][i] : `Win ${need} more`;
      return `<button class="pick${id === at ? " is-picked" : ""}${wins.includes(id) ? " is-won" : ""}" type="button" data-house="${id}"${open ? "" : " disabled"}${id === at ? ' aria-current="true"' : ""}><span class="pick__name">${HOUSES[id].name}</span><span class="pick__state">${state}</span></button>`;
    }).join("");
    const s = v.saved;
    const carry2 = s ? `<button class="primary" type="button" data-carry-on>Carry on: ${HOUSES[s.house].name}, year ${dayInfo(s.day).year}</button>` : "";
    return `<main class="start${wins.length ? " start--levels" : ""}"${v.sheet ? " inert" : ""}>
    <div class="start__art" style="height:${h}px;--art:${art}px;--row:${row}px;--cols:${cols}">${glasshouse(w, Math.max(h, 120), "sun", 0, "sky", cols === 8 ? 58 : 13, 0, at)}${h >= 120 ? `<div class="start__bench" aria-hidden="true">${beds}</div>` : ""}</div>
    <h1 class="start__title">Sunhouse</h1>
    <p class="start__lede">Three years in a glasshouse. Grow for the village and keep the Frost off the glass.</p>
    <div class="picks" role="group" aria-label="Which glasshouse?">${picks2}</div>
    ${opens > 1 ? `<div class="levels" role="group" aria-label="Which level?"><span class="levels__word" aria-hidden="true">Level</span>${levelsOpen(at, best2[at] ?? 0).map((n) => `<button class="level${n === level ? " is-picked" : ""}" type="button" data-level="${n}" aria-pressed="${n === level}" aria-label="Level ${n}"><span class="level__word">Level&nbsp;</span>${n}</button>`).join("")}</div>` : ""}
    <p class="start__rule">${esc(house2.line)}${at !== "walled" || level === 1 ? ` <b>${esc(house2.rule)}</b>` : ""}</p>
    ${news ? `<p class="start__new"><b>${esc(news.name)}.</b> ${esc(news.text)}</p>` : ""}
    ${rules.length > 1 ? `<button class="quiet start__all" type="button" data-level-rules>Read all ${rules.length} rules of level ${level}</button>` : ""}
    <div class="start__btns${carry2 ? " start__btns--two" : ""}">${carry2}<button class="${carry2 ? "quiet" : "primary"}" type="button" data-start>${carry2 ? "Start afresh here" : "Open the journal"}</button></div>
  </main>`;
  }
  function renderShell(v) {
    if (v.screen === "start") return startScreen(v) + sheetLayer(v);
    const r = v.run;
    const layers = v.screen === "won" || v.screen === "lost" ? endLayer(v) : v.coach !== null ? coachLayer(v) : r.pending.length ? choiceLayer(r, v.picked) : v.rulesOpen ? rulesLayer(v) : v.deckOpen ? deckLayer(r) : v.planOpen ? planLayer(r) : "";
    const table = v.wide ? `${header(v)}<main class="page" data-scroll><div class="page__col">${almanacStrip(v)}${garden(v)}${handArea(v)}</div>${village(v)}</main>` : `${header(v)}<main class="page" data-scroll>${ribbons(v)}${almanacStrip(v)}${garden(v)}${village(v)}</main>${handArea(v)}`;
    const over = sheetLayer(v);
    return `<div class="table${v.wide ? " table--wide" : ""}"${layers || over ? " inert" : ""}>${table}</div>${over && layers ? `<div inert>${layers}</div>` : layers}${over}`;
  }

  // src/main.ts
  var root = document.getElementById("app");
  var tipBox = document.getElementById("tip");
  var run = newRun(1);
  var screen = "start";
  var sheet = null;
  var toast = null;
  var coach = null;
  var selected = null;
  var pick = null;
  var offered = null;
  var deckOpen = false;
  var planOpen = false;
  var rulesOpen = false;
  var pulse = [];
  var passing = -1;
  var storage = getStorage(() => window.localStorage);
  var seen = loadSeen(storage);
  var best = loadBest(storage);
  var saved = loadRun(storage);
  var slot = savedText(storage);
  var house = saved?.house ?? "walled";
  var picked = levelFor(house, best);
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  var wideView = window.matchMedia("(min-width: 900px)");
  var narrowView = window.matchMedia("(max-width: 599px) and (min-height: 480px)");
  var startShare = () => {
    const won = winsOf(best).length > 0;
    if (window.innerHeight < 480) return 0.36;
    return wideView.matches ? won ? 0.4 : 0.45 : won ? 0.25 : 0.35;
  };
  var startWords = () => {
    if (wideView.matches) return 0;
    if (window.innerHeight < 480) return 350;
    return window.innerWidth < 360 ? 470 : 460;
  };
  var startPlate = () => [window.innerWidth, Math.round(Math.max(36, Math.min(420, window.innerHeight * startShare(), window.innerHeight - startWords())))];
  var plate = () => screen === "start" ? startPlate() : plateSize(window.innerWidth, window.innerHeight);
  var laidOut = "";
  window.addEventListener("resize", () => {
    if (`${wideView.matches}|${plate()}` !== laidOut) render();
  });
  var seedFromUrl = () => {
    const raw = new URLSearchParams(location.search).get("seed");
    return raw ? hashSeed(raw) : null;
  };
  var view = () => ({ screen, run, sheet, toast, coach, selected, picked: pick !== null && run.pending[0] === offered ? pick : null, deckOpen, planOpen, rulesOpen, hidden: hiddenParts(run, seen), house, saved, pulse, best, level: picked, passing: passing === run.day, finePointer: finePointer.matches, wide: wideView.matches, narrow: narrowView.matches, plate: plate() });
  var lastDialog = "";
  var returnTo = null;
  function focusSelector(el) {
    if (!el || !root.contains(el)) return null;
    for (const attr of ["data-card", "data-planter", "data-fill", "data-deliver", "data-pick", "data-choose", "data-house", "data-level", "data-tip"]) {
      const v = el.getAttribute(attr);
      if (v !== null) return `[${attr}="${CSS.escape(v)}"]`;
    }
    for (const attr of ["data-end", "data-stoke", "data-hedge", "data-help", "data-deck-list", "data-plan", "data-give", "data-level-rules"]) if (el.hasAttribute(attr)) return `[${attr}]`;
    return null;
  }
  function render() {
    newcomerNotes();
    const focusSel = focusSelector(document.activeElement);
    const scroller = root.querySelector("[data-scroll]");
    const scrollTop = scroller ? scroller.scrollTop : 0;
    const sheets = root.querySelectorAll('[role="dialog"]');
    const sheetTop = sheets[sheets.length - 1]?.scrollTop ?? 0;
    const strips = [...root.querySelectorAll(".regular__orders")].map((el) => el.scrollLeft);
    laidOut = `${wideView.matches}|${narrowView.matches}|${plate()}`;
    fx.before();
    root.innerHTML = renderShell(view());
    hideTip();
    const newScroller = root.querySelector("[data-scroll]");
    if (newScroller) newScroller.scrollTop = backToTop ? 0 : scrollTop;
    root.querySelectorAll(".regular__orders").forEach((el, i) => {
      el.scrollLeft = strips[i] ?? 0;
    });
    backToTop = false;
    if (coach !== null && screen === "play") {
      const target = root.querySelector(`[data-coach="${coach.step.target}"]`);
      if (target) {
        target.classList.add("coach-target");
        const at = target.dataset.coach;
        target.scrollIntoView({ block: at === "garden" ? "start" : at === "village" ? "end" : "nearest" });
      }
    }
    const dialogs = root.querySelectorAll('[role="dialog"]');
    const dialog = dialogs[dialogs.length - 1];
    const dialogKey = dialog ? `${screen}|${dialog.querySelector("h1")?.textContent ?? ""}` : "";
    if (dialog && dialogKey === lastDialog) dialog.scrollTop = sheetTop;
    if (dialog && !lastDialog) returnTo = focusSel;
    if (!dialog && lastDialog) {
      const back = returnTo && returnTo !== "[data-end]" ? root.querySelector(returnTo) : null;
      (back ?? root.querySelector('[data-card="0"]') ?? root.querySelector("[data-end]"))?.focus({ preventScroll: true });
    } else if (dialog && dialogKey !== lastDialog) {
      (dialog.querySelector(".primary:not(:disabled)") ?? dialog.querySelector("button"))?.focus({ preventScroll: true });
    } else if (focusSel) {
      (dialog ?? root).querySelector(focusSel)?.focus({ preventScroll: true });
    }
    lastDialog = dialogKey;
    fx.after();
    if (pulse.length) {
      const mine = pulse;
      window.setTimeout(() => {
        if (pulse === mine) {
          pulse = [];
          root.querySelectorAll(".pulse").forEach((n) => n.classList.remove("pulse"));
        }
      }, 900);
    }
  }
  var fx = new FxLayer(root, () => screen === "start" ? null : run, () => selected);
  var toastTimer = 0;
  var backToTop = false;
  function setToast(message) {
    toast = message;
    window.clearTimeout(toastTimer);
    if (message) toastTimer = window.setTimeout(() => {
      toast = null;
      render();
    }, 3200);
  }
  function tipFor(key) {
    const tip = plainTip(key);
    return tip && tipIn(tip, run);
  }
  function plainTip(key) {
    const [kind, value] = key.split(":");
    const n = Number(value);
    switch (kind) {
      case "card":
        return cardTipById(value, run.strains, run.pages);
      case "stove":
        return STOVE_TIP;
      case "occasion": {
        const y = today(run).season === "gale" && planAhead(run) || thisYear(run);
        return y ? occasionTip(y) : null;
      }
      case "bar": {
        const tip = barTip(value);
        const says = value === "frost" ? frostSays(run).how : "";
        return says ? { ...tip, body: says, keywords: [[tip.title, tip.body], ...tip.keywords ?? []] } : tip;
      }
      case "season":
        return SEASON_TIP[value];
      case "weather": {
        const w = run.weather[n];
        const tip = weatherTip(w, dayInfo(n).season, n === run.day ? "Today" : `Day ${n + 1}`);
        const more = [
          w === "sun" && yearRule(run, "lowsun") && "Low sun: 1 less.",
          w === "sun" && run.pages.includes("bees") && "Bee skeps: 1 more.",
          (w === "frost" || w === "drought") && run.pages.includes("coldframe") && "Cold frames: every crop grows 1.",
          (w === "frost" || w === "drought") && yearRule(run, "hard") && "Hard weather: 2 more Frost."
        ].filter(Boolean).join(" ");
        return more ? { ...tip, body: `${tip.body} ${more}` } : tip;
      }
      case "regular":
        return regularTip(value);
      case "good":
        return GOOD_TIP(value, processMax(run));
      case "page":
        return pageTip(value);
      case "hedge":
        return HEDGE_TIP;
      case "order": {
        const o = Object.values(run.offers).flat().find((x) => x.id === n);
        return o ? orderTip({ ...o, bloom: orderBloom2(run, o) }, false) : null;
      }
      case "held": {
        const o = run.held.find((x) => x.id === n);
        return o ? orderTip({ ...o, bloom: deliveryBloom(run, o) }, true) : null;
      }
      case "planter": {
        const p = run.planters[n];
        if (!p) return null;
        const where = p.hedge ? " Hedge ground: grows faster and yields more." : "";
        if (!p.crop) return { title: `Planter ${n + 1}`, body: `Empty. Play a seed card, then tap this planter to sow it.${where}` };
        const tip = cropTip(p.crop, run.strains);
        const flags = [p.mulch && "Mulched.", p.cloche && "Under a cloche.", p.fed && `Fed: +${p.fed} of each good.`, p.dug && "A seed is dug in.", p.tired && yearRule(run, "tired") && "Tired soil: 1 less of each good."].filter(Boolean).join(" ");
        return { ...tip, body: `${tip.body} ${flags}${where}`.trim() };
      }
    }
    return null;
  }
  function showTip(el) {
    if (selected !== null && el.dataset.card !== void 0) return;
    if (el.closest(".layer")) return;
    const tip = tipFor(el.dataset.tip);
    if (!tip) return;
    tipBox.innerHTML = `<strong>${esc(tip.title)}</strong><span>${esc(tip.body)}</span>`;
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
  var mouseX = -1;
  var mouseY = -1;
  var waiting = false;
  root.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    const el = tipTarget(e);
    if (!el) return;
    waiting = e.clientX === mouseX && e.clientY === mouseY;
    if (!waiting) showTip(el);
  });
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || e.clientX === mouseX && e.clientY === mouseY) return;
    mouseX = e.clientX;
    mouseY = e.clientY;
    const el = waiting ? tipTarget(e) : null;
    waiting = false;
    if (el) showTip(el);
  });
  root.addEventListener("pointerout", (e) => {
    const el = tipTarget(e);
    if (el && !el.contains(e.relatedTarget)) hideTip();
  });
  var keyboard = false;
  document.addEventListener("keydown", (e) => {
    if (e.key === "Tab" || e.key.startsWith("Arrow")) keyboard = true;
  });
  document.addEventListener("pointerdown", () => {
    keyboard = false;
  }, true);
  root.addEventListener("focusin", (e) => {
    const el = tipTarget(e);
    if (el && keyboard) showTip(el);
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
  var touchCard = null;
  var touchX = 0;
  var touchY = 0;
  root.addEventListener("touchstart", (e) => {
    const card = e.target.closest("[data-hand] .card");
    if (!card || !e.cancelable || e.touches.length !== 1) return;
    e.preventDefault();
    touchCard = card;
    touchX = e.touches[0].clientX;
    touchY = e.touches[0].clientY;
  }, { passive: false });
  root.addEventListener("touchend", (e) => {
    const card = touchCard;
    touchCard = null;
    const t = e.changedTouches[0];
    if (!card || longPressed || !t || Math.hypot(t.clientX - touchX, t.clientY - touchY) > 12) return;
    card.click();
  });
  function openSheet(key) {
    const tip = tipFor(key);
    if (!tip) return;
    sheet = { ...tip, art: key };
    render();
  }
  function begin() {
    const seed2 = seedFromUrl() ?? Date.now() & 4294967295;
    enter(newRun(seed2 >>> 0, house, picked));
    keep();
  }
  function enter(next) {
    run = next;
    house = run.house;
    saved = null;
    screen = "play";
    planOpen = false;
    selected = null;
    sheet = null;
    deckOpen = false;
    rulesOpen = false;
    coach = seen.includes("start") ? null : { step: INTRO_STEPS[0], at: 0 };
    setToast(null);
    render();
  }
  function keep() {
    saveRun(storage, run);
    slot = savedText(storage);
  }
  function caughtUp() {
    const now = savedText(storage);
    if (now === slot || now === null) return false;
    slot = now;
    best = loadBest(storage);
    saved = loadRun(storage);
    if (screen === "play" && saved) {
      enter(saved);
      setToast("Carried on from your other tab.");
    } else screen = "start";
    sheet = null;
    render();
    return true;
  }
  window.addEventListener("storage", (e) => {
    if (e.key === RUN_KEY && (screen === "play" || screen === "start")) caughtUp();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && (screen === "play" || screen === "start")) caughtUp();
  });
  function withPulse(action) {
    const before = { bloom: run.bloom, frost: run.frost, blight: run.blight };
    action();
    pulse = ["bloom", "frost", "blight"].filter((k) => run[k] !== before[k]);
    if (run.phase !== "play") screen = run.phase;
    if (run.phase === "won") best = addBest(storage, best, run.house, run.level);
    render();
    keep();
  }
  function tapCard(i) {
    if (run.pending.length || coach !== null) return;
    const card = CARDS[run.hand[i]];
    if (!card) return;
    if (selected !== null && CARDS[run.hand[selected]].target === "hand" && i !== selected) {
      const gone = CARDS[run.hand[i]].name;
      const sel = selected;
      selected = null;
      withPulse(() => {
        if (playCard(run, sel, i)) setToast(`${gone} composted for good. Blight \u22121.`);
      });
      return;
    }
    if (selected === i) {
      selected = null;
      render();
      return;
    }
    const reason = blockedReason(run, i);
    if (reason) {
      selected = null;
      setToast(reason);
      render();
      return;
    }
    if (needsTarget(card, run, i)) {
      selected = i;
      render();
      return;
    }
    selected = null;
    withPulse(() => {
      const notes2 = run.notes.length;
      if (playCard(run, i)) setToast(run.notes.length > notes2 ? run.notes[run.notes.length - 1] : `${card.name} played.`);
    });
  }
  function tapPlanter(i) {
    if (run.pending.length || coach !== null) return;
    const p = run.planters[i];
    if (selected !== null) {
      const card = CARDS[run.hand[selected]];
      if (card.target === "hand") {
        setToast("Pick a card in your hand to compost.");
        render();
        return;
      }
      if (!targetsFor(run, selected).includes(i)) {
        setToast(card.target === "empty" ? digging(run, selected) ? p.dug ? "This crop has had its seed." : "Dig it in beside a growing crop." : "Seeds go in an empty planter." : `${card.name} goes on a growing crop.`);
        render();
        return;
      }
      const sel = selected;
      const dig = digging(run, sel);
      selected = null;
      withPulse(() => {
        playCard(run, sel, i);
        const grown = dig ? cropOf(run, p.crop) : null;
        setToast(grown ? `${cardAs(card.id, run.strains).name} dug in: ${grown.name} ${isRipe(run, p) ? "is ripe" : "grows 1"}.` : card.crop ? `${cardAs(card.id, run.strains).name} sown.` : `${card.name}: ${cropOf(run, p.crop).name}.`);
      });
      return;
    }
    if (isRipe(run, p)) {
      const got = goodsText(harvestYield(run, p));
      const name = cropOf(run, p.crop).name;
      const show = showBloom(run, p);
      withPulse(() => {
        if (harvest(run, i)) setToast(got ? `Harvested ${got}${show ? `, Bloom +${show}` : ""}.` : `${name} harvested: Blight took it all.`);
      });
      return;
    }
    openSheet(`planter:${i}`);
  }
  var SETTLE = 900;
  var filledAt = -SETTLE;
  function tapFill(id) {
    if (run.pending.length || coach !== null) return;
    const o = Object.values(run.offers).flat().find((x) => x.id === id);
    if (!o) return;
    if (today(run).season === "gale") {
      setToast("The lanes are shut. You can fill it from the Thaw.");
      render();
      return;
    }
    if (basketFull(run)) {
      setToast(`The basket is full. Deliver first: it holds ${BASKET_MAX}.`);
      render();
      return;
    }
    if (!fillOrder(run, id)) {
      const short2 = missing(run.larder, o.wants);
      setToast(Object.keys(short2).length ? `Still need ${goodsText(short2)}.` : "Not now.");
      render();
      return;
    }
    filledAt = performance.now();
    setToast(`In the basket. Deliver it for ${orderBloom2(run, o)} Bloom.`);
    render();
    keep();
  }
  function tapDeliver(id) {
    if (run.pending.length || coach !== null) return;
    const o = run.held.find((x) => x.id === id);
    if (!o || performance.now() - filledAt < SETTLE) return;
    if (today(run).season === "gale") {
      setToast("Nobody trades in a Gale. Deliver it in the Thaw.");
      render();
      return;
    }
    if (playsLeft(run) < walkCost(run)) {
      setToast("No plays left. The walk takes one.");
      render();
      return;
    }
    const bloom = deliveryBloom(run, o);
    const relief = frostRelief(bloom, run.frost);
    withPulse(() => {
      if (deliver(run, id)) setToast(`Delivered: Bloom +${bloom}, Frost \u2212${relief}${relief < bloom ? " to 0" : ""}, Blight +1.`);
    });
  }
  function tapGive() {
    if (run.pending.length || coach !== null) return;
    const y = thisYear(run);
    const goods = goodsText(giveable(run));
    if (!y || !goods) return;
    planOpen = false;
    withPulse(() => {
      if (!give(run)) return;
      setToast(y.state === "done" ? `${OCCASIONS[y.id].name}: Bloom +${y.bloom}${y.prize ? `, and ${PAGES[y.prize].name}` : ""}.` : `Set aside ${goods}.`);
    });
  }
  function tapStove() {
    if (run.pending.length || coach !== null) return;
    const why = run.stokedDay === run.day ? "The stove is lit already today." : run.frost === 0 ? "There is no Frost to melt." : playsLeft(run) === 0 ? "No plays left today. End the day." : "";
    if (why) {
      setToast(why);
      render();
      return;
    }
    const was = run.frost;
    withPulse(() => {
      if (stoke(run)) setToast(`The stove takes off ${Math.min(was, STOVE_WARMTH)} Frost.`);
    });
  }
  function askHedge() {
    if (run.pending.length || coach !== null) return;
    if (!hedgeAvailable(run)) {
      openSheet("hedge");
      return;
    }
    sheet = {
      ...hedgeAsk(run),
      action: "data-hedge-confirm",
      actionLabel: "Clear it"
    };
    render();
  }
  var untouched = (r) => playsLeft(r) === playsPerDay(r) && today(r).season !== "gale" && r.hand.some((_, i) => !blockedReason(r, i));
  function askEndDay() {
    if (run.pending.length || coach !== null) return;
    selected = null;
    const ends = endsTonight(run) && waysToday(run).length > 0;
    const takes = ends || endsTonight(run) ? null : galeTakes(run);
    if (ends) sheet = { title: "Tonight ends the run", body: lastChance(run), action: "data-end-confirm", actionLabel: "End it anyway", back: "Back to today" };
    else if (takes) sheet = { title: "Before the Gale", body: takes, action: "data-end-confirm", actionLabel: "End the day", back: "Back to today" };
    else if (passing !== run.day && untouched(run)) passing = run.day;
    else {
      doEndDay();
      return;
    }
    render();
  }
  function doEndDay() {
    if (run.pending.length || coach !== null) return;
    selected = null;
    const day = run.day;
    withPulse(() => {
      endDay(run);
      if (run.phase !== "play" || run.day === day) return;
      const info = dayInfo(run.day);
      const head = info.dayOfSeason === 0 && info.season !== "gale" ? `Year ${info.year}: ${info.season === "summer" ? "High summer" : "Thaw"} begins.` : "";
      setToast(head || run.notes[0] || null);
    });
  }
  function learn(...ids) {
    const more = ids.filter((id) => !seen.includes(id));
    if (more.length) saveSeen(storage, seen = [...seen, ...more]);
  }
  function newcomerNotes() {
    if (screen !== "play" || coach || run.phase !== "play" || run.pending.length || sheet || selected !== null || !seen.includes("start")) return;
    const parts = newParts(run, seen);
    const note = seen.includes("quiet") ? void 0 : parts.find((p) => p.step);
    learn(...parts.filter((p) => !p.step || !note).map((p) => p.id));
    if (note?.step) {
      coach = { step: note.step, at: null };
      learn(note.id);
    }
  }
  function step(at) {
    coach = { step: INTRO_STEPS[at], at };
    render();
  }
  function finishCoach(skipped = false) {
    if (coach?.at != null) backToTop = true;
    if (skipped && !seen.includes("start")) learn("quiet");
    learn("start");
    coach = null;
    render();
  }
  function closeLayer() {
    if (sheet) sheet = null;
    else if (rulesOpen) rulesOpen = false;
    else if (deckOpen) deckOpen = false;
    else if (planOpen) planOpen = false;
    else if (selected !== null) selected = null;
    else if (coach !== null) {
      finishCoach(true);
      return;
    } else return;
    render();
  }
  var DOUBLE = 450;
  var turned = -DOUBLE;
  function onClick(e) {
    const el = e.target.closest("button");
    if (!el) {
      if (e.target.matches("[data-close-backdrop]")) closeLayer();
      return;
    }
    if (el.disabled) return;
    const has2 = (attr) => el.hasAttribute(attr);
    const num2 = (attr) => Number(el.getAttribute(attr));
    if (caughtUp()) return;
    if (!has2("data-end")) passing = -1;
    if (["data-end", "data-choose", "data-skip-draft", "data-fill", "data-deliver"].some(has2)) {
      const now = performance.now();
      const again = now - turned < DOUBLE;
      turned = now;
      if (again) return;
    }
    if (has2("data-close")) {
      turned = performance.now();
      return closeLayer();
    }
    if (has2("data-start")) return begin();
    if (has2("data-restart")) {
      house = run.house;
      picked = run.phase === "won" ? levelToTry(house, run.level) : run.level;
      return begin();
    }
    if (has2("data-carry-on")) {
      if (saved) enter(saved);
      return;
    }
    if (has2("data-houses")) {
      screen = "start";
      saved = null;
      picked = levelFor(house, best);
      render();
      return;
    }
    if (has2("data-house")) {
      const id = el.getAttribute("data-house");
      if (HOUSES[id] && isOpen(id, best)) {
        house = id;
        picked = levelFor(id, best);
        render();
      }
      return;
    }
    if (has2("data-level")) {
      picked = Math.min(Math.max(1, num2("data-level")), levelFor(house, best));
      render();
      return;
    }
    if (has2("data-level-rules")) {
      sheet = levelSheet(house, picked);
      render();
      return;
    }
    if (has2("data-coach-next")) {
      if (coach?.at != null && coach.at < INTRO_STEPS.length - 1) step(coach.at + 1);
      else finishCoach();
      return;
    }
    if (has2("data-coach-back")) {
      if (coach?.at) step(coach.at - 1);
      return;
    }
    if (has2("data-coach-skip")) return finishCoach(true);
    if (has2("data-coach-start")) {
      rulesOpen = false;
      step(0);
      return;
    }
    if (coach !== null) return;
    if (has2("data-hedge-confirm")) {
      sheet = null;
      withPulse(() => {
        if (clearHedge(run)) setToast("Hedge cut back: a new planter on rich ground.");
      });
      return;
    }
    if (has2("data-end-confirm")) {
      sheet = null;
      return doEndDay();
    }
    if (sheet) return;
    if (has2("data-give")) return tapGive();
    if (has2("data-stoke")) return tapStove();
    if (has2("data-plan")) {
      planOpen = true;
      render();
      return;
    }
    if (has2("data-help")) {
      rulesOpen = true;
      selected = null;
      render();
      return;
    }
    if (has2("data-deck-list")) {
      deckOpen = true;
      render();
      return;
    }
    if (has2("data-pick")) {
      offered = run.pending[0] ?? null;
      pick = num2("data-pick");
      render();
      return;
    }
    if (has2("data-choose")) {
      const i = num2("data-choose");
      const choice2 = run.pending[0];
      const said = choice2?.kind === "draft" ? `${cardAs(choice2.options[i], run.strains).name} is in your hand.` : choice2?.kind === "strain" ? `All your ${cropOf(run, choice2.crop).name.toLowerCase()} is now ${STRAINS[choice2.crop][i].name}.` : null;
      withPulse(() => {
        if (choose(run, i) && said) setToast(said);
      });
      return;
    }
    if (has2("data-skip-draft")) {
      withPulse(() => {
        choose(run, null);
      });
      return;
    }
    if (has2("data-card")) return tapCard(num2("data-card"));
    if (has2("data-planter")) return tapPlanter(num2("data-planter"));
    if (has2("data-fill")) return tapFill(num2("data-fill"));
    if (has2("data-deliver")) return tapDeliver(num2("data-deliver"));
    if (has2("data-hedge")) return askHedge();
    if (has2("data-end")) return askEndDay();
    if (el.dataset.tip) openSheet(el.dataset.tip);
  }
  root.addEventListener("click", onClick);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLayer();
  });
  render();
})();
