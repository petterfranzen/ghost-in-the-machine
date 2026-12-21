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
  var CROPS = {
    wheat: { id: "wheat", name: "Wheat", days: 6, yields: { grain: 4 }, uses: "Sell as grain, or mill it into flour." },
    rye: { id: "rye", name: "Rye", days: 4, yields: { grain: 3 }, hardy: true, uses: "Sell as grain, or mill it into flour. Cold nights do not stop it." },
    chamomile: { id: "chamomile", name: "Chamomile", days: 4, yields: { herbs: 3 }, uses: "Sell as fresh herbs, or dry them for the apothecary." },
    sage: { id: "sage", name: "Sage", days: 6, yields: { herbs: 4 }, hardy: true, uses: "Sell as fresh herbs, or dry them. Cold nights do not stop it." },
    sweetpea: { id: "sweetpea", name: "Sweet pea", days: 4, yields: { blooms: 3 }, uses: "Sell as cut blooms, or press them." },
    poppy: { id: "poppy", name: "Poppy", days: 6, yields: { blooms: 5 }, uses: "Sell as cut blooms, or press them." },
    marigold: { id: "marigold", name: "Marigold", days: 3, yields: { blooms: 2 }, cleansing: true, uses: "Cut blooms, and its harvest lowers Blight by 1." },
    lavender: { id: "lavender", name: "Lavender", days: 7, yields: { herbs: 3, blooms: 3 }, uses: "Gives both herbs and blooms: dry one, press the other." }
  };
  var seed = (crop) => ({
    id: crop.id,
    name: crop.name,
    kind: "seed",
    target: "empty",
    crop: crop.id,
    text: `Sow in an empty planter. Ripe in ${crop.days} growth. ${yieldText(crop)}.`
  });
  function yieldText(crop) {
    return Object.entries(crop.yields).map(([g, n]) => `${n} ${GOOD_NAME[g]}`).join(" and ");
  }
  var PROCESS_MAX = 3;
  var CARDS = {
    ...Object.fromEntries(Object.values(CROPS).map((c) => [c.id, seed(c)])),
    water: { id: "water", name: "Water", kind: "practice", target: "crop", text: "A growing crop gains 1 growth now, or 2 on a rainy day." },
    mulch: { id: "mulch", name: "Mulch", kind: "practice", target: "crop", text: "Until harvest, cold nights and drought still grow this crop 1." },
    cloche: { id: "cloche", name: "Cloche", kind: "practice", target: "crop", text: "Until harvest, Blight cannot wither or slow this crop." },
    feed: { id: "feed", name: "Feed", kind: "practice", target: "crop", text: "This crop yields 1 more of each good at harvest." },
    prune: { id: "prune", name: "Prune", kind: "practice", target: "none", text: "Cut out the blight: Blight \u22122." },
    compost: { id: "compost", name: "Compost", kind: "practice", target: "hand", text: "Blight \u22121, and compost another card in your hand: it leaves your deck for good." },
    mill: { id: "mill", name: "Mill", kind: "process", target: "none", process: "grain", text: `Mill up to ${PROCESS_MAX} grain into flour.` },
    dry: { id: "dry", name: "Dry", kind: "process", target: "none", process: "herbs", text: `Dry up to ${PROCESS_MAX} fresh herbs.` },
    press: { id: "press", name: "Press", kind: "process", target: "none", process: "blooms", text: `Press up to ${PROCESS_MAX} cut blooms.` }
  };
  var STARTING_DECK = ["wheat", "wheat", "chamomile", "chamomile", "sweetpea", "sweetpea", "water", "water", "mill", "compost"];
  var DRAFT_SEEDS = ["wheat", "rye", "chamomile", "sage", "sweetpea", "poppy", "marigold", "lavender"];
  var DRAFT_TOOLS = ["water", "mulch", "cloche", "feed", "prune", "compost", "mill", "dry", "press"];
  var PAGES = {
    longlight: { id: "longlight", name: "Long light", text: "Draw 6 cards a day. Each Gale day adds 1 more Frost." },
    manyhands: { id: "manyhands", name: "Many hands", text: "Play 3 cards a day. Blight +2 now, and its floor rises 1." },
    millwheel: { id: "millwheel", name: "Mill wheel", text: "Mill, Dry and Press turn up to 5 goods." },
    patience: { id: "patience", name: "Patient village", text: "A held order pays 2 more Bloom when you deliver it." },
    coldframe: { id: "coldframe", name: "Cold frames", text: "Cold nights grow every crop 1." },
    hardy: { id: "hardy", name: "Hardy stock", text: "The Gale\u2019s blight strike withers 1 fewer crop." },
    bees: { id: "bees", name: "Bee skeps", text: "Sunny days grow crops 3. Blight +1 now." },
    cellar: { id: "cellar", name: "Root cellar", text: "Fresh goods no longer spoil when the Gale comes." },
    barrel: { id: "barrel", name: "Rain barrel", text: "Water is free: it does not count as one of your plays." },
    earlythaw: { id: "earlythaw", name: "Early thaw", text: "Frost \u22125 now. Every Gale from now on jumps 2 more." }
  };

  // src/rng.ts
  function mulberry32(seed2) {
    let a = seed2 >>> 0;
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
  function dayInfo(day) {
    const d = Math.min(Math.max(day, 0), RUN_DAYS - 1);
    const year = Math.floor(d / YEAR_DAYS) + 1;
    let rest = d % YEAR_DAYS;
    for (const season of SEASONS) {
      if (rest < SEASON_DAYS[season]) return { day: d, year, season, dayOfSeason: rest, seasonLength: SEASON_DAYS[season] };
      rest -= SEASON_DAYS[season];
    }
    throw new Error("unreachable");
  }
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

  // src/orders.ts
  var REGULARS = ["baker", "apothecary", "florist"];
  var REGULAR_INFO = {
    baker: { id: "baker", name: "Mrs Pell", title: "the baker", raw: "grain", processed: "flour", likes: "Grain and flour." },
    apothecary: { id: "apothecary", name: "Mr Aske", title: "the apothecary", raw: "herbs", processed: "dried", likes: "Fresh and dried herbs." },
    florist: { id: "florist", name: "Wren", title: "the florist", raw: "blooms", processed: "pressed", likes: "Cut blooms and pressed flowers." }
  };
  function orderBloom(wants) {
    return 1 + Object.entries(wants).reduce((s, [g, n]) => s + (n ?? 0) * (isRaw(g) ? 1 : 2), 0);
  }
  function makeOffers(regular, year, rng, nextId) {
    const r = REGULAR_INFO[regular];
    const extra = rng() < 0.5 ? 0 : 1;
    const rawWants = { [r.raw]: 3 + year + extra };
    const procWants = year === 1 ? { [r.processed]: 3 } : { [r.processed]: 1 + year, [r.raw]: year - 1 + (1 - extra) };
    return [rawWants, procWants].map((wants, i) => ({ id: nextId + i, regular, wants, bloom: orderBloom(wants) }));
  }
  var emptyLarder = () => Object.fromEntries(GOODS.map((g) => [g, 0]));
  function canFill(larder, wants) {
    return Object.entries(wants).every(([g, n]) => larder[g] >= (n ?? 0));
  }
  function missing(larder, wants) {
    const out = {};
    for (const [g, n] of Object.entries(wants)) {
      const short = (n ?? 0) - larder[g];
      if (short > 0) out[g] = short;
    }
    return out;
  }

  // src/garden.ts
  var BLOOM_GOAL = 96;
  var FROST_MAX = 30;
  var FROST_PER_DAY = 2;
  var GALE_JUMP = 3;
  var GALE_JUMP_PER_BLIGHT = 3;
  var BLIGHT_MAX = 6;
  var BLIGHT_SAFE = 2;
  var BLIGHT_SEASON_DROP = 1;
  var frostRelief = (bloom, frost) => Math.min(frost, bloom);
  var HEDGE_YIELD = 2;
  var HEDGE_GROWTH = 2;
  var HEDGE_FLOOR = [1, 4];
  var HEDGE_POLLEN = 1;
  var hedgeStands = (run2) => run2.stats.cleared === 0;
  var HAND_SIZE = 5;
  var PLAYS_PER_DAY = 2;
  var PLANTERS_START = 4;
  var PLANTERS_MAX = 6;
  var emptyTallies = () => Object.fromEntries(REGULARS.map((r) => [r, { count: 0, goods: {} }]));
  var emptyPlanter = (hedge = false) => ({ crop: null, growth: 0, mulch: false, cloche: false, fed: 0, hedge });
  function newRun(seed2) {
    const rng = mulberry32(seed2);
    const run2 = {
      seed: seed2,
      rng,
      day: 0,
      bloom: 0,
      frost: 0,
      blight: 0,
      blightFloor: 0,
      deck: [...STARTING_DECK],
      draw: shuffle(STARTING_DECK, rng),
      hand: [],
      discard: [],
      plays: 0,
      planters: Array.from({ length: PLANTERS_START }, () => emptyPlanter()),
      clearedYear: 0,
      larder: emptyLarder(),
      offers: { baker: [], apothecary: [], florist: [] },
      held: [],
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
        frostByYear: Array(YEARS).fill(0)
      },
      nextId: 1
    };
    beginDay(run2);
    return run2;
  }
  var has = (run2, page) => run2.pages.includes(page);
  var handSize = (run2) => HAND_SIZE + (has(run2, "longlight") ? 1 : 0);
  var playsPerDay = (run2) => PLAYS_PER_DAY + (has(run2, "manyhands") ? 1 : 0);
  var playsLeft = (run2) => Math.max(0, playsPerDay(run2) - run2.plays);
  var processMax = (run2) => has(run2, "millwheel") ? 5 : PROCESS_MAX;
  var today = (run2) => dayInfo(run2.day);
  var isRipe = (p) => p.crop !== null && p.growth >= CROPS[p.crop].days;
  var isGrowing = (p) => p.crop !== null && !isRipe(p);
  var canTrade = (run2) => run2.phase === "play" && today(run2).season !== "gale";
  var busy = (run2) => run2.phase !== "play" || run2.pending.length > 0;
  function setBlight(run2, value) {
    run2.blight = Math.min(BLIGHT_MAX, Math.max(run2.blightFloor, value));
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
  function blockedReason(run2, index) {
    const card = CARDS[run2.hand[index]];
    if (!card || busy(run2)) return "Not now.";
    const free = card.id === "water" && has(run2, "barrel");
    if (!free && playsLeft(run2) === 0) return `You have played ${playsPerDay(run2)} cards today. End the day.`;
    if (card.target === "empty" && !run2.planters.some((p) => p.crop === null)) return "Every planter is full. Harvest one first.";
    if (card.target === "crop" && !run2.planters.some(isGrowing)) return "Nothing is growing to tend.";
    if (card.process && run2.larder[card.process] === 0) return `You have no ${card.process === "herbs" ? "fresh herbs" : card.process === "blooms" ? "cut blooms" : "grain"} to ${card.name.toLowerCase()}.`;
    if (card.id === "prune" && run2.blight <= run2.blightFloor) return "There is no blight to cut out.";
    return null;
  }
  function targetsFor(run2, index) {
    const card = CARDS[run2.hand[index]];
    if (!card) return [];
    if (card.target === "empty") return run2.planters.flatMap((p, i) => p.crop === null ? [i] : []);
    if (card.target === "crop") return run2.planters.flatMap((p, i) => isGrowing(p) ? [i] : []);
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
        if (card.kind === "seed") Object.assign(planter, emptyPlanter(planter.hedge), { crop: card.crop, growth: 0 });
        if (card.process) {
          const n = Math.min(run2.larder[card.process], processMax(run2));
          const into = PROCESSED_FROM[card.process];
          run2.larder[card.process] -= n;
          run2.larder[into] += n;
          run2.notes.push(`${card.name}: ${n} ${card.process} \u2192 ${n} ${into}.`);
        }
    }
    if (!(card.id === "water" && has(run2, "barrel"))) run2.plays += 1;
    run2.hand.splice(index, 1);
    run2.discard.push(card.id);
    return true;
  }
  var blightPenalty = (run2) => Math.max(0, run2.blight - BLIGHT_SAFE);
  function harvestYield(run2, p) {
    if (!p.crop) return {};
    const out = {};
    for (const [g, n] of Object.entries(CROPS[p.crop].yields)) {
      out[g] = Math.max(0, (n ?? 0) + p.fed + (p.hedge ? HEDGE_YIELD : 0) + (hedgeStands(run2) ? HEDGE_POLLEN : 0) - blightPenalty(run2));
    }
    return out;
  }
  function harvest(run2, index) {
    const p = run2.planters[index];
    if (!p || !isRipe(p) || busy(run2)) return false;
    const crop = CROPS[p.crop];
    for (const [g, n] of Object.entries(harvestYield(run2, p))) run2.larder[g] += n ?? 0;
    if (crop.cleansing) setBlight(run2, run2.blight - 1);
    Object.assign(p, emptyPlanter(p.hedge));
    return true;
  }
  var hedgeAvailable = (run2) => !busy(run2) && run2.clearedYear < today(run2).year && run2.planters.length < PLANTERS_MAX;
  function clearHedge(run2) {
    if (!hedgeAvailable(run2)) return false;
    run2.planters.push(emptyPlanter(true));
    run2.clearedYear = today(run2).year;
    run2.blightFloor += HEDGE_FLOOR[run2.stats.cleared];
    setBlight(run2, run2.blight + 1);
    run2.stats.cleared += 1;
    return true;
  }
  function fillOrder(run2, id) {
    if (!canTrade(run2) || busy(run2)) return false;
    for (const regular of REGULARS) {
      const order = run2.offers[regular].find((o) => o.id === id);
      if (!order) continue;
      if (!canFill(run2.larder, order.wants)) return false;
      for (const [g, n] of Object.entries(order.wants)) run2.larder[g] -= n ?? 0;
      run2.offers[regular] = run2.offers[regular].filter((o) => o.id !== id);
      run2.held.push({ ...order, filledDay: run2.day });
      return true;
    }
    return false;
  }
  var deliveryBloom = (run2, order) => order.bloom + (has(run2, "patience") && order.filledDay < run2.day ? 2 : 0);
  function deliver(run2, id) {
    const i = run2.held.findIndex((o) => o.id === id);
    if (i < 0 || !canTrade(run2) || busy(run2)) return false;
    const order = run2.held[i];
    const bloom = deliveryBloom(run2, order);
    run2.held.splice(i, 1);
    const before = run2.bloom;
    run2.bloom = Math.min(BLOOM_GOAL, run2.bloom + bloom);
    run2.frost -= frostRelief(bloom, run2.frost);
    setBlight(run2, run2.blight + 1);
    run2.stats.delivered += 1;
    if (order.filledDay < run2.day) run2.stats.heldDeliveries += 1;
    const tally2 = run2.stats.deliveredTo[order.regular];
    tally2.count += 1;
    for (const [g, n] of Object.entries(order.wants)) tally2.goods[g] = (tally2.goods[g] ?? 0) + (n ?? 0);
    const year = today(run2).year;
    run2.stats.bloomByYear[year - 1] += run2.bloom - before;
    run2.stats.frostByYear[year - 1] = run2.frost;
    checkEnd(run2);
    return true;
  }
  function choose(run2, option) {
    const choice = run2.pending[0];
    if (!choice || run2.phase !== "play") return false;
    if (choice.kind === "almanac") {
      const page = choice.options[option ?? -1];
      if (!page) return false;
      run2.pages.push(page);
      if (page === "manyhands") {
        run2.blightFloor += 1;
        setBlight(run2, run2.blight + 2);
      }
      if (page === "bees") setBlight(run2, run2.blight + 1);
      if (page === "earlythaw") run2.frost = Math.max(0, run2.frost - 5);
    } else if (option !== null) {
      const card = choice.options[option];
      if (!card) return false;
      run2.deck.push(card);
      run2.draw.push(card);
    }
    run2.pending.shift();
    if (run2.pending.length === 0 && run2.hand.length === 0) drawCards(run2, handSize(run2));
    return true;
  }
  function draftOptions(rng) {
    const seeds = pickN(DRAFT_SEEDS, 2, rng);
    return shuffle([...seeds, pickN(DRAFT_TOOLS, 1, rng)[0]], rng);
  }
  function almanacOptions(run2) {
    return pickN(Object.keys(PAGES).filter((p) => !run2.pages.includes(p)), 3, run2.rng);
  }
  var galeJump = (run2) => GALE_JUMP + run2.blight * GALE_JUMP_PER_BLIGHT + (has(run2, "earlythaw") ? 2 : 0);
  function beginDay(run2) {
    const info = today(run2);
    if (isSeasonStart(run2.day)) {
      if (run2.day > 0 && info.season !== "gale") setBlight(run2, run2.blight - BLIGHT_SEASON_DROP);
      if (isYearStart(run2.day)) {
        run2.pending.push({ kind: "almanac", options: almanacOptions(run2) });
      }
      if (info.season === "gale") galeArrives(run2);
      else {
        for (const r of REGULARS) {
          run2.offers[r] = makeOffers(r, info.year, run2.rng, run2.nextId);
          run2.nextId += 2;
        }
        run2.pending.push({ kind: "draft", options: draftOptions(run2.rng) });
      }
    }
    checkEnd(run2);
    if (run2.pending.length === 0 && run2.phase === "play") drawCards(run2, handSize(run2));
  }
  function galeArrives(run2) {
    run2.frost += galeJump(run2);
    for (const r of REGULARS) run2.offers[r] = [];
    let rotted = 0;
    for (const p of run2.planters) if (isRipe(p) && !p.cloche) {
      Object.assign(p, emptyPlanter(p.hedge));
      rotted += 1;
    }
    let spoiled = 0;
    if (!has(run2, "cellar")) for (const g of RAW) {
      spoiled += run2.larder[g];
      run2.larder[g] = 0;
    }
    const strike = Math.max(0, run2.blight - (has(run2, "hardy") ? 1 : 0));
    const exposed = shuffle(run2.planters.filter((p) => isGrowing(p) && !p.cloche), run2.rng).slice(0, strike);
    for (const p of exposed) Object.assign(p, emptyPlanter(p.hedge));
    run2.stats.rotted += rotted;
    run2.stats.spoiled += spoiled;
    run2.stats.withered += exposed.length;
    run2.notes.push(`The Gale arrives: Frost +${galeJump(run2)}.`);
    if (rotted) run2.notes.push(`${rotted} ripe crop${rotted > 1 ? "s" : ""} left out rotted.`);
    if (spoiled) run2.notes.push(`${spoiled} fresh good${spoiled > 1 ? "s" : ""} spoiled.`);
    if (exposed.length) run2.notes.push(`Blight withered ${exposed.length} growing crop${exposed.length > 1 ? "s" : ""}.`);
  }
  function growthToday(run2, p, weather) {
    if (!isGrowing(p)) return 0;
    const crop = CROPS[p.crop];
    let g = { fair: 1, sun: has(run2, "bees") ? 3 : 2, rain: 1, frost: 0, drought: 0, gale: 0 }[weather];
    if (weather === "frost" && (crop.hardy || p.mulch || has(run2, "coldframe"))) g = 1;
    if (weather === "drought" && p.mulch) g = 1;
    if (p.hedge && weather !== "gale") g += HEDGE_GROWTH;
    return Math.max(0, g);
  }
  function frostToday(run2, weather) {
    return FROST_PER_DAY + (weather === "gale" && has(run2, "longlight") ? 1 : 0);
  }
  function endDay(run2) {
    if (busy(run2)) return false;
    run2.notes = [];
    const weather = run2.weather[run2.day];
    const info = dayInfo(run2.day);
    for (const p of run2.planters) p.growth += growthToday(run2, p, weather);
    run2.frost += frostToday(run2, weather);
    run2.stats.frostByYear[info.year - 1] = run2.frost;
    run2.discard.push(...run2.hand);
    run2.hand = [];
    run2.plays = 0;
    run2.day += 1;
    if (run2.day >= RUN_DAYS) {
      run2.phase = "lost";
      run2.notes.push("The third winter came before the village was in flower.");
      return true;
    }
    checkEnd(run2);
    if (run2.phase === "play") beginDay(run2);
    return true;
  }

  // src/glossary.ts
  var KEYWORDS = {
    Bloom: `The village\u2019s goodwill. Delivered orders fill it. Fill it to ${BLOOM_GOAL} before the third winter and the run is won.`,
    Frost: `The clock. It rises ${FROST_PER_DAY} every day and jumps when a Gale arrives. Every Bloom you deliver pushes it back 1 (never below 0). At ${FROST_MAX} the sunhouse sleeps and the run is lost.`,
    Blight: `Rises 1 with every delivery and with the hedge. Above ${BLIGHT_SAFE}, every harvest yields 1 less of each good per level. When a Gale comes, each level withers one growing crop and adds ${GALE_JUMP_PER_BLIGHT} Frost.`,
    Gale: `A short, bad season. On arrival Frost jumps ${GALE_JUMP} (plus ${GALE_JUMP_PER_BLIGHT} per Blight), ripe crops left in the ground rot, fresh goods spoil, and Blight withers growing crops. Nothing grows and nobody trades.`,
    Hold: "A filled order waits in your basket until you deliver it. Deliver when Frost is high enough to use the relief, and when Blight can take it.",
    Fresh: "Grain, fresh herbs and cut blooms. They spoil when the Gale comes.",
    Processed: "Flour, dried herbs and pressed flowers. They keep through the Gale and pay 2 Bloom each instead of 1.",
    Hedge: `While it stands uncut, its wildlife pollinates the sunhouse: every harvest yields ${HEDGE_POLLEN} more of each good. Or, once a year, clear it for a new planter (up to ${PLANTERS_MAX}). Its ground grows crops ${HEDGE_GROWTH} faster a day and yields ${HEDGE_YIELD} more of each good. But old blight comes up: the first clearing raises Blight\u2019s floor by ${HEDGE_FLOOR[0]}, the second by ${HEDGE_FLOOR[1]}, and the first cut drives the wildlife off for good.`,
    Compost: "Removes a card from your deck for good.",
    Growth: "A crop ripens when its growth reaches the number on its seed. A fair or rainy day gives 1, sun 2; cold nights and drought give 0."
  };
  var KEYWORD_ORDER = ["Bloom", "Frost", "Blight", "Gale", "Growth", "Fresh", "Processed", "Compost", "Hold", "Hedge"];
  function keywordsIn(text) {
    return KEYWORD_ORDER.filter((k) => new RegExp(`\\b${k}`, "i").test(text)).map((k) => [k, KEYWORDS[k]]);
  }
  function cardTip(card) {
    let body = card.text;
    if (card.crop) body += ` ${CROPS[card.crop].uses}`;
    const kind = card.kind === "seed" ? "Seed packet." : card.kind === "process" ? "Processing." : "Practice.";
    return { title: card.name, body: `${kind} ${body}`, keywords: keywordsIn(`${body} ${card.crop ? "growth" : ""}`) };
  }
  var cardTipById = (id) => cardTip(CARDS[id]);
  function barTip(bar) {
    const title = { bloom: "Bloom", frost: "Frost", blight: "Blight" }[bar];
    const extra = bar === "blight" ? ` It fades ${BLIGHT_SEASON_DROP} each new Thaw and High summer; Prune, Compost and marigolds cut it. It never falls below its floor (the hedge raises it). Max ${BLIGHT_MAX}.` : "";
    return { title, body: KEYWORDS[title] + extra };
  }
  var SEASON_TIP = {
    thaw: { title: "Thaw", body: `${SEASON_DAYS.thaw} days. Gentle weather, cold nights now and then. A seed draft, and the regulars write new orders. Each new year starts here with an almanac page.` },
    summer: { title: "High summer", body: `${SEASON_DAYS.summer} days. Sun ripens crops fast; drought stops them. A seed draft and new orders.` },
    gale: { title: "Gale", body: `${SEASON_DAYS.gale} days. ${KEYWORDS.Gale}` }
  };
  var WEATHER_BODY = {
    fair: "Crops grow 1.",
    sun: "Crops grow 2.",
    rain: "Crops grow 1, and Water gives 2 today.",
    frost: "Crops do not grow, unless hardy or mulched (then 1).",
    drought: "Crops do not grow, unless mulched (then 1).",
    gale: "Nothing grows, and nobody trades."
  };
  function weatherTip(weather, season, dayLabel) {
    return { title: `${dayLabel}: ${WEATHER_NAME[weather]}`, body: `${SEASON_NAME[season]}. ${WEATHER_BODY[weather]}` };
  }
  var goodsText = (wants) => Object.entries(wants).map(([g, n]) => `${n} ${GOOD_NAME[g]}`).join(" and ");
  function regularTip(id) {
    const r = REGULAR_INFO[id];
    return { title: `${r.name}, ${r.title}`, body: `Likes ${r.likes.toLowerCase()} Writes two orders each Thaw and High summer, a little bigger each year. Fill either or both from your larder; the rest are gone when the season ends.`, keywords: [["Hold", KEYWORDS.Hold]] };
  }
  function orderTip(order, held) {
    const r = REGULAR_INFO[order.regular];
    const body = held ? `Filled and waiting in your basket. Deliver it for ${order.bloom} Bloom: Frost falls by as much (not below 0), and Blight rises 1. Nobody trades in a Gale.` : `${r.name} wants ${goodsText(order.wants)}. Fill it to put it in your basket; deliver it now or later for ${order.bloom} Bloom.`;
    return { title: held ? `Held: ${order.bloom} Bloom` : `Order: ${order.bloom} Bloom`, body, keywords: keywordsIn("Bloom Frost Blight Hold") };
  }
  function cropTip(cropId) {
    const c = CROPS[cropId];
    return { title: c.name, body: `Ripe at ${c.days} growth: ${yieldText(c)}. ${c.uses}`, keywords: keywordsIn("Growth") };
  }
  function pageTip(id) {
    return { title: `Almanac: ${PAGES[id].name}`, body: PAGES[id].text };
  }
  var HEDGE_TIP = { title: "The hedge", body: KEYWORDS.Hedge, keywords: keywordsIn("Blight") };
  var GOOD_TIP = (g) => ({
    title: GOOD_NAME[g][0].toUpperCase() + GOOD_NAME[g].slice(1),
    body: ["grain", "herbs", "blooms"].includes(g) ? `${KEYWORDS.Fresh} Mill, Dry or Press turn up to ${PROCESS_MAX} into keeping goods.` : KEYWORDS.Processed
  });

  // src/intro.ts
  var INTRO_KEY = "sunhouse.intro.v2";
  var INTRO_STEPS = [
    { target: "bloom", title: "Bloom: the goal", body: "The village\u2019s goodwill. Every order you deliver adds to it. Fill this ribbon before the third winter." },
    { target: "frost", title: "Frost: the clock", body: "It creeps up every day and leaps when a Gale comes. Each Bloom you deliver pushes it back. If it fills, the sunhouse sleeps." },
    { target: "blight", title: "Blight: the catch", body: "Every delivery feeds it. Too much and harvests shrink, and the Gale hits harder. So deliver when you need the warmth, not all at once." },
    { target: "almanac", title: "The almanac strip", body: "Today\u2019s weather and the next three days. Watch for the Gale: ripe crops left out rot, and fresh goods spoil." },
    { target: "garden", title: "Your planters", body: "Sow seeds here. Crops grow each evening with the weather. Tap a ripe one to harvest it. Left standing, the hedge\u2019s wildlife adds to every harvest; cleared, it gives one more bed." },
    { target: "village", title: "The regulars", body: "Fill an order from your larder and it goes in your basket. Deliver it now, or hold it for when Frost presses." },
    { target: "hand", title: "Your hand", body: "Play up to two cards a day: tap one, then the planter it goes on. Hold any card, bar or order to read it. Then end the day." }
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

  // src/art.ts
  var svg = (box, body, cls = "ink") => `<svg class="${cls}" viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;
  function portraitSvg(id) {
    const face = '<circle class="wash-cream" cx="30" cy="25" r="11"/><path d="M26 25 h.1 M34 25 h.1" class="dots"/><path d="M27 30 q3 2 6 0"/>';
    const shoulders = (wash) => `<path class="wash-${wash}" d="M10 58 q2 -18 20 -20 q18 2 20 20z"/>`;
    if (id === "baker") {
      return svg("0 0 60 60", `${shoulders("cream")}<path class="wash-ochre" d="M18 44 h24 v14 h-24z"/>${face}<path class="wash-rust" d="M18 20 q12 -14 24 0 q-12 -5 -24 0z"/><circle class="wash-rust" cx="30" cy="10" r="4"/>`);
    }
    if (id === "apothecary") {
      return svg("0 0 60 60", `${shoulders("slate")}<path d="M27 40 l3 6 l3 -6"/>${face}<circle cx="25.5" cy="25" r="3"/><circle cx="34.5" cy="25" r="3"/><path d="M28.5 25 h3"/><path class="wash-cream" d="M21 31 q9 12 18 0 q-9 4 -18 0z"/><path d="M20 19 q10 -9 20 0"/>`);
    }
    return svg("0 0 60 60", `${shoulders("sage")}${face}<path class="wash-ochre" d="M12 18 q18 -8 36 0 q-18 4 -36 0z"/><path class="wash-ochre" d="M21 16 q9 -12 18 0z"/><circle class="wash-rose" cx="40" cy="13" r="3.4"/><path d="M38 15 l-3 3"/>`);
  }
  function weatherSvg(w) {
    const sun = (cx, cy, r) => {
      let rays = "";
      for (let a = 0; a < 360; a += 45) {
        const rad = a * Math.PI / 180;
        rays += `<path d="M${(cx + Math.cos(rad) * (r + 2)).toFixed(1)} ${(cy + Math.sin(rad) * (r + 2)).toFixed(1)} L${(cx + Math.cos(rad) * (r + 5)).toFixed(1)} ${(cy + Math.sin(rad) * (r + 5)).toFixed(1)}"/>`;
      }
      return `<circle class="wash-ochre" cx="${cx}" cy="${cy}" r="${r}"/>${rays}`;
    };
    const cloud = (dx, dy) => `<path class="wash-cloud" transform="translate(${dx} ${dy})" d="M8 22 q-5 0 -5 -4 q0 -4 5 -4 q1 -6 8 -6 q6 0 8 5 q5 0 5 5 q0 4 -5 4z"/>`;
    const body = {
      sun: sun(16, 16, 6),
      fair: sun(11, 11, 4.5) + cloud(2, 4),
      rain: cloud(0, -2) + '<path d="M10 24 l-2 5 M16 24 l-2 5 M22 24 l-2 5" class="rain"/>',
      frost: '<path d="M16 4 v24 M5.6 10 l20.8 12 M5.6 22 l20.8 -12" class="frostline"/><path d="M13 6 l3 3 l3 -3 M13 26 l3 -3 l3 3" class="frostline"/>',
      drought: sun(16, 11, 5) + '<path d="M4 26 h24 M10 26 l2 -3 l3 3 M19 26 l2 -2 l2 2" class="crack"/>',
      gale: '<path d="M3 10 h16 q5 0 5 -4 q0 -3 -3 -3" /><path d="M3 17 h22 q4 0 4 4 q0 3 -3 3"/><path d="M6 24 h10"/><path class="wash-slate" d="M20 8 q4 4 0 8 q6 -2 6 -4z"/>'
    };
    return svg("0 0 32 32", body[w], `ink weather weather--${w}`);
  }
  function goodSvg(g) {
    const body = {
      grain: '<path d="M12 22 V6"/><ellipse class="wash-ochre" cx="10" cy="9" rx="1.6" ry="2.6"/><ellipse class="wash-ochre" cx="14" cy="9" rx="1.6" ry="2.6"/><ellipse class="wash-ochre" cx="10" cy="14" rx="1.6" ry="2.6"/><ellipse class="wash-ochre" cx="14" cy="14" rx="1.6" ry="2.6"/>',
      flour: '<path class="wash-cream" d="M6 21 q-1 -10 3 -13 l-1 -3 h8 l-1 3 q4 3 3 13z"/><path d="M8 8 h8"/>',
      herbs: '<path d="M12 22 V8"/><path class="wash-sage" d="M12 12 q-6 -1 -6 -6 q5 1 6 6z"/><path class="wash-sage" d="M12 16 q6 -1 6 -6 q-5 1 -6 6z"/>',
      dried: '<path d="M9 22 L12 6 M12 22 V6 M15 22 L12 6"/><path class="wash-ochre" d="M8 14 h8 v2 h-8z"/><path class="wash-sage" d="M12 6 q-4 1 -5 4 M12 6 q4 1 5 4"/>',
      blooms: '<path d="M12 22 V12"/><circle class="wash-rose" cx="12" cy="8" r="4"/><circle class="wash-ochre" cx="12" cy="8" r="1.4"/>',
      pressed: '<path class="wash-cream" d="M4 4 h16 v16 h-16z"/><circle class="wash-rose" cx="12" cy="11" r="3.4"/><path d="M12 14 v4"/>'
    };
    return svg("0 0 24 24", body[g], "ink good");
  }
  function hedgeSvg() {
    let bush = "";
    for (let i = 0; i < 7; i += 1) bush += `<circle cx="${10 + i * 12}" cy="${26 - i % 2 * 5}" r="9"/>`;
    return `<svg class="hedge" viewBox="0 0 92 44" aria-hidden="true" focusable="false"><g fill="#2E5D4B">${bush}</g><path d="M2 40 q46 -6 88 0" fill="none" stroke="#8A6045" stroke-width="3"/></svg>`;
  }
  function pressedFlowerSvg(wash) {
    let petals = "";
    for (let a = 0; a < 360; a += 72) petals += `<ellipse class="wash-${wash}" cx="10" cy="5.5" rx="3" ry="4.4" transform="rotate(${a} 10 10)"/>`;
    return svg("0 0 20 20", `${petals}<circle class="wash-ochre" cx="10" cy="10" r="2"/>`, "ink pressed");
  }
  function basketSvg() {
    return svg("0 0 32 24", '<path class="wash-ochre" d="M3 9 h26 l-3 13 h-20z"/><path d="M8 9 q8 -12 16 0"/><path d="M6 14 h20 M7 18 h18"/>', "ink basket-art");
  }
  function toolSvg(id) {
    const body = {
      water: '<path class="wash-slate" d="M8 14 h14 v14 h-14z"/><path d="M22 18 l8 -6 l1 2 M8 17 q-5 0 -5 5 M10 14 q5 -6 10 0"/><path d="M31 15 l2 1 M31 13 l2 -1" class="rain"/>',
      mulch: '<path class="wash-ochre" d="M3 28 q15 -14 30 0z"/><path d="M8 25 l5 -3 M14 22 l6 2 M20 20 l5 4 M10 27 l7 -2 M18 26 l8 -1"/>',
      cloche: '<path class="wash-cloud" d="M7 28 q0 -20 11 -20 q11 0 11 20z"/><path d="M18 8 v-3 M15 5 h6 M4 28 h28"/><path d="M18 26 v-6" /><path class="wash-sage" d="M18 22 q-4 -1 -4 -4 q4 1 4 4z"/>',
      feed: '<path class="wash-cream" d="M9 30 q-3 -12 2 -18 l-1 -4 h14 l-1 4 q5 6 2 18z"/><path d="M11 12 h12 M14 20 h6 M17 17 v6"/>',
      prune: '<circle cx="11" cy="26" r="4"/><circle cx="23" cy="26" r="4"/><path d="M13 23 L24 6 M21 23 L10 6"/><path class="wash-rust" d="M24 6 l-3 6 l2 1z"/>',
      compost: '<path class="wash-ochre" d="M4 30 q14 -22 28 0z"/><path d="M10 26 q2 -3 4 0 M18 22 q2 -3 4 0 M22 27 q2 -3 4 0"/><path class="wash-sage" d="M16 14 q-3 -4 0 -7 q3 3 0 7z"/>'
    };
    return svg("0 0 36 34", body[id] ?? "", "ink tool");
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
  function plant(id, g, ripe) {
    const H = 14 + 60 * g, h = ripe ? `h-${HEAD_COLOUR[id]}` : "p", bud = ripe ? 1 : Math.max(0, (g - 0.5) * 1.3);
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
          o += dot(ripe ? m ? "h-rust" : "h-gold" : "p", tx, y, r * 0.42, r * 0.36);
        }
      }
    }
    if (id === "sage") {
      for (const [x, d, k] of [[27, -14, 0.7], [29, -5, 0.95], [31, 6, 0.9], [33, 15, 0.66]]) {
        const tx = 30 + d * (0.4 + 0.6 * g);
        o += stem(x, tx, H * k, 2);
        for (let i = 1; i <= 5; i += 1) {
          const t = i / 5, lx = x + (tx - x) * t * t, ly = 88 - H * k * t, s = (11 - i) * (0.5 + 0.5 * g);
          o += blade(lx, ly, -s, -s * 0.55, 3.4).replace('"p"', `"${ripe && i > 2 ? "h-leaf" : "p"}"`) + blade(lx, ly, s, -s * 0.55, 3.4).replace('"p"', `"${ripe && i > 2 ? "h-leaf" : "p"}"`);
        }
        if (ripe) o += dot("h-violet", tx, 88 - H * k - 4, 1.8, 4);
      }
    }
    if (id === "sweetpea") {
      o += '<path class="s cane" stroke-width="1.4" d="M20 88 L30 8 M40 88 L30 8 M24 56 H36"/>';
      const n = Math.round(3 + 6 * g);
      for (let i = 0; i < n; i += 1) {
        const y = 84 - i * 8, s = i % 2 ? 1 : -1, x = 30 + s * (9 - i * 0.8);
        o += `<path class="s" stroke-width="1.5" d="M${f1(30 - s * (9 - i * 0.8))} ${y + 8} Q30 ${y + 2} ${f1(x)} ${y}"/>` + blade(x, y, s * 9, -5, 2.6) + blade(x, y, s * 7, 4, 2.4);
        if (bud > 0 && i > 1 && i % 2 === n % 2) {
          const fx = x + s * 5, fy = y - 5;
          o += dot(h, fx - 2.6, fy, 3.6 * bud, 4.6 * bud, -28) + dot(h, fx + 2.6, fy, 3.6 * bud, 4.6 * bud, 28) + dot(ripe ? "h-white" : "p", fx, fy + 2.4, 1.8 * bud, 2.4 * bud);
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
    return o;
  }
  function plantSvg(cropId, growth, ripe) {
    const days = CROPS[cropId]?.days ?? 1;
    return `<svg class="plant" viewBox="0 0 60 90" aria-hidden="true" focusable="false">${plant(cropId, Math.min(1, growth / days), ripe)}</svg>`;
  }

  // src/house.ts
  function frostFerns(w, bench, step, frost) {
    if (frost <= 0) return "";
    let d = "";
    for (let i = 0; i * step < w + 1; i += 1) for (const side of [-1, 1]) {
      const len = (bench - 14) * Math.min(1, frost * (0.72 + 0.34 * Math.abs(Math.sin(i * 2.3 + side))));
      const lean = side * step * 0.3 * Math.min(1, 0.4 + frost), x0 = i * step + side * 2;
      const at = (t) => [x0 + lean * t * t, 14 + len * t];
      d += `M${f1(x0)} 14 Q${f1(x0)} ${f1(14 + len * 0.6)} ${f1(at(1)[0])} ${f1(at(1)[1])}`;
      for (let t = 0.06; t < 0.97; t += 9 / Math.max(len, 9)) {
        const [x, y] = at(t), b = (1 - t) * step * 0.26 + 3;
        d += `M${f1(x)} ${f1(y)} l${f1(-b)} ${f1(b * 0.7)} M${f1(x)} ${f1(y)} l${f1(b)} ${f1(b * 0.7)}`;
      }
    }
    const veil = `<rect y="14" width="${w}" height="${f1((bench - 14) * Math.min(1, frost))}" fill="#EAF4F8" opacity="${(0.1 + frost * 0.22).toFixed(2)}"/>`;
    return `${veil}<path d="${d}" fill="none" stroke="#F4FAFC" stroke-width="1.3" stroke-linecap="round" opacity=".9"/>`;
  }
  var SKY = {
    sun: ["#2F78A3", "#7FB6CC"],
    fair: ["#2A6A95", "#6FA6C0"],
    rain: ["#27506E", "#4F7C94"],
    frost: ["#1B3F66", "#7F9FC0"],
    drought: ["#8A5A3A", "#D9A566"],
    gale: ["#1C3346", "#486478"]
  };
  function glasshouse(w, h, weather, frost, uid = "sky") {
    const [a, b] = SKY[weather], eave = Math.round(h * 0.3), ridge = 14, bench = h - 58;
    const bars = Math.max(6, Math.round(w / 88)), step = w / bars;
    let o = "", x = 0;
    o += `<defs><linearGradient id="${uid}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
    o += `<rect width="${w}" height="${h}" fill="url(#${uid})"/>`;
    if (weather === "sun" || weather === "drought" || weather === "fair") o += `<circle cx="${f1(w * 0.8)}" cy="${f1(eave * 0.72)}" r="${weather === "fair" ? 20 : 27}" fill="#F7E3A6"/><circle cx="${f1(w * 0.8)}" cy="${f1(eave * 0.72)}" r="44" fill="#F7E3A6" opacity=".22"/>`;
    if (weather === "fair" || weather === "rain" || weather === "gale") for (const [cx, cy, s] of [[0.24, 0.5, 1], [0.62, 0.34, 0.8], [0.88, 0.95, 1.1]]) o += `<path transform="translate(${f1(w * cx)} ${f1(eave * cy)}) scale(${s})" fill="#EAF2F2" opacity="${weather === "fair" ? 0.85 : 0.42}" d="M-44 12 q-2 -16 16 -16 q6 -18 26 -12 q16 -8 24 8 q20 0 20 20z"/>`;
    o += `<path d="M0 ${f1(bench)} V${f1(bench - 34)} Q${f1(w * 0.18)} ${f1(bench - 66)} ${f1(w * 0.36)} ${f1(bench - 36)} T${f1(w * 0.7)} ${f1(bench - 42)} T${w} ${f1(bench - 52)} V${f1(bench)}z" fill="#123A52" opacity=".55"/>`;
    if (weather === "rain") for (let i = 0; i < 46; i += 1) {
      x = i * 137.5 % w;
      const y = i * 71.3 % bench;
      o += `<path d="M${f1(x)} ${f1(y)} l-5 15" stroke="#CFE3EA" stroke-width="1.4" opacity=".6"/>`;
    }
    o += frostFerns(w, bench, step, frost);
    o += `<g stroke="#F3EDDC" fill="none"><path stroke-width="3" d="M0 ${eave} H${w}"/><path stroke-width="5" d="M0 ${ridge} H${w}"/>`;
    for (let i = 0; i <= bars; i += 1) {
      x = i * step;
      o += `<path stroke-width="${i % 2 ? 1.6 : 3.4}" d="M${f1(x)} ${ridge} V${f1(bench)}"/>`;
    }
    for (let y = eave + 62; y < bench - 20; y += 62) o += `<path stroke-width="1.4" d="M0 ${y} H${w}"/>`;
    o += `</g><path d="M${f1(w * 0.08)} ${ridge} L${f1(w * 0.3)} ${f1(bench)} h${f1(w * 0.09)} L${f1(w * 0.17)} ${ridge}z" fill="#fff" opacity=".10"/><path d="M${f1(w * 0.55)} ${ridge} L${f1(w * 0.77)} ${f1(bench)} h${f1(w * 0.03)} L${f1(w * 0.58)} ${ridge}z" fill="#fff" opacity=".10"/>`;
    o += `<rect y="${f1(bench)}" width="${w}" height="58" fill="#4A3024"/><rect y="${f1(bench)}" width="${w}" height="7" fill="#8A6045"/><rect y="${f1(bench + 7)}" width="${w}" height="4" fill="#3B251B"/>`;
    return `<svg class="house" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="none" aria-hidden="true">${o}</svg>`;
  }

  // src/render.ts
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
  function cardShort(card) {
    if (card.crop) {
      const c = CROPS[card.crop];
      const yields = Object.entries(c.yields).map(([g, n]) => `${n}\xA0${g}`).join(" + ");
      return `${c.days}\xA0growth \xB7 ${yields}`;
    }
    return SHORT[card.id] ?? "";
  }
  var NAME_BREAKS = { Chamomile: "Chamo\xADmile", Marigold: "Mari\xADgold", Lavender: "Laven\xADder", Compost: "Com\xADpost", Cloche: "Clo\xADche" };
  var cardName = (name) => esc(NAME_BREAKS[name] ?? name);
  function cardHtml(card, opts = {}) {
    let data = "";
    if (opts.index !== void 0) data = ` data-card="${opts.index}"`;
    if (opts.choice !== void 0) data = ` data-choose="${opts.choice}"`;
    const classes = ["card", `card--${card.kind}`];
    if (opts.selected) classes.push("is-selected");
    if (opts.dim) classes.push("is-dim");
    if (opts.target) classes.push("is-target");
    let art = "";
    if (card.crop) art = plantSvg(card.crop, 99, true);
    else if (card.process) art = goodSvg(card.process === "grain" ? "flour" : card.process === "herbs" ? "dried" : "pressed");
    else art = toolSvg(card.id);
    const label = `${card.name}. ${card.text}`;
    return `<button class="${classes.join(" ")}" type="button"${data} data-tip="card:${esc(card.id)}" aria-label="${esc(label)}"${opts.selected ? ' aria-current="true"' : ""}>
    <span class="card__art">${art}</span>
    <span class="card__name">${cardName(card.name)}</span>
    <span class="card__short">${esc(cardShort(card))}</span>
  </button>`;
  }
  function ribbon(name, label, value, max, note, pulse2, extra = "") {
    const pct = Math.max(0, Math.min(100, value / max * 100));
    const wash = { bloom: "sage", frost: "slate", blight: "rust" }[name];
    return `<button class="ribbon ribbon--${name}${pulse2 ? " pulse" : ""}" type="button" data-tip="bar:${name}" data-coach="${name}" aria-label="${label}: ${value} of ${max}. ${esc(note)}">
    <span class="ribbon__head"><span class="ribbon__label">${label}</span><span class="ribbon__value">${value}<small> / ${max}</small></span></span>
    <span class="ribbon__track">${extra}<span class="ribbon__fill" style="width:${pct.toFixed(1)}%"></span><span class="ribbon__flower" style="left:${pct.toFixed(1)}%">${pressedFlowerSvg(wash)}</span></span>
    <span class="ribbon__note">${esc(note)}</span>
  </button>`;
  }
  function ribbons(v) {
    const r = v.run;
    const info = today(r);
    const nextGale = r.weather.findIndex((w, d) => d >= r.day && w === "gale");
    const frostNote = info.season === "gale" ? `The Gale blows: +${frostToday(r, "gale")} a day` : nextGale > 0 ? `Gale in ${plural(nextGale - r.day, "day")}: +${galeJump(r)} on arrival` : `+${frostToday(r, "fair")} a day`;
    const blightNote = r.blight > BLIGHT_SAFE ? `Harvests \u2212${r.blight - BLIGHT_SAFE} each` : r.blightFloor ? `Floor ${r.blightFloor} \xB7 safe up to ${BLIGHT_SAFE}` : `Safe up to ${BLIGHT_SAFE}`;
    const floor = r.blightFloor ? `<span class="ribbon__floor" style="width:${(r.blightFloor / BLIGHT_MAX * 100).toFixed(1)}%"></span>` : "";
    const safe = `<span class="ribbon__safe" style="left:${(BLIGHT_SAFE / BLIGHT_MAX * 100).toFixed(1)}%"></span>`;
    return `<section class="ribbons" aria-label="The three bars">
    ${ribbon("bloom", "Bloom", r.bloom, BLOOM_GOAL, `${BLOOM_GOAL - r.bloom} to go`, v.pulse.includes("bloom"))}
    ${ribbon("frost", "Frost", r.frost, FROST_MAX, frostNote, v.pulse.includes("frost"))}
    ${ribbon("blight", "Blight", r.blight, BLIGHT_MAX, blightNote, v.pulse.includes("blight"), floor + safe)}
  </section>`;
  }
  function almanacStrip(r) {
    const days = forecast(r.weather, r.day).map((f, i) => {
      const label = i === 0 ? "Today" : `Day ${f.day + 1}`;
      const season = f.info.dayOfSeason === 0 && i > 0 ? `<span class="day__season">${SEASON_NAME[f.info.season]}</span>` : "";
      return `<button class="day day--${f.weather}${i === 0 ? " day--today" : ""}" type="button" data-tip="weather:${f.day}" aria-label="${label}: ${WEATHER_NAME[f.weather]}, ${SEASON_NAME[f.info.season]}">
      ${season}<span class="day__when">${label}</span>${weatherSvg(f.weather)}<span class="day__what">${WEATHER_NAME[f.weather]}</span>
    </button>`;
    }).join("");
    const pages = r.pages.map((p) => `<button class="page-chip" type="button" data-tip="page:${p}">${esc(PAGES[p].name)}</button>`).join("");
    return `<section class="almanac" data-coach="almanac" aria-label="The almanac: the weather ahead">
    <div class="almanac__days">${days}</div>
    ${pages ? `<div class="almanac__pages"><span class="caption">Almanac pages</span>${pages}</div>` : ""}
  </section>`;
  }
  function planterHtml(r, p, i, targets) {
    const target = targets.includes(i);
    const ripe = isRipe(p);
    const classes = ["bed"];
    if (p.hedge) classes.push("bed--hedge");
    if (ripe) classes.push("is-ripe");
    if (target) classes.push("is-target");
    if (!p.crop) classes.push("is-empty");
    let art = "";
    let name = "Empty";
    let state = target ? "Sow here" : "Ready to sow";
    let label = `Planter ${i + 1}${p.hedge ? " (hedge ground)" : ""}: empty.`;
    const boxMarks = `${p.mulch ? '<span class="mark mark--mulch" aria-hidden="true"></span>' : ""}${p.fed ? `<span class="mark mark--feed" aria-hidden="true">+${p.fed}</span>` : ""}`;
    if (p.crop) {
      const crop = CROPS[p.crop];
      const flags = [p.mulch && "mulch", p.cloche && "cloche", p.fed && `fed +${p.fed}`].filter(Boolean).join(" \xB7 ");
      const yields = Object.entries(harvestYield(r, p)).map(([g, n]) => `${n} ${g}`).join(" + ");
      name = crop.name;
      state = ripe ? `Harvest ${yields}` : `${Math.min(p.growth, crop.days)} of ${crop.days} growth`;
      art = `<span class="bed__art">${plantSvg(p.crop, p.growth, ripe)}${p.cloche ? '<span class="mark mark--cloche" aria-hidden="true"></span>' : ""}</span>`;
      label = `Planter ${i + 1}${p.hedge ? " (hedge ground)" : ""}: ${crop.name}, ${state}${flags ? `, ${flags}` : ""}.`;
    }
    return `<button class="${classes.join(" ")}" type="button" data-planter="${i}" data-tip="planter:${i}" aria-label="${esc(label)}">${art}<span class="bed__box">${boxMarks}<span class="bed__name">${esc(name)}</span><span class="bed__state">${esc(state)}</span></span></button>`;
  }
  var sceneKey = "";
  var sceneHtml = "";
  function garden(v) {
    const r = v.run;
    const wide = v.wide === true;
    const w = wide ? 824 : 358, h = wide ? 416 : 288;
    const targets = v.selected !== null && CARDS[r.hand[v.selected]]?.target !== "hand" ? targetsFor(r, v.selected) : [];
    const beds = r.planters.map((p, i) => planterHtml(r, p, i, targets)).join("");
    let hedge = "";
    if (r.planters.length < PLANTERS_MAX) {
      const open = hedgeAvailable(r);
      hedge = `<button class="bed bed--wild${open ? "" : " is-done"}" type="button" data-hedge data-tip="hedge" aria-label="The hedge. ${open ? `${r.stats.cleared === 0 ? `Its wildlife adds ${HEDGE_POLLEN} to every harvest. ` : ""}Clear it for one more planter, raising Blight.` : "Already cleared this year."}">
      <span class="bed__art bed__art--hedge">${hedgeSvg()}</span><span class="bed__label"><span class="bed__name">The hedge</span><span class="bed__state">${hedgeStands(r) ? `Uncut: harvests +${HEDGE_POLLEN}` : open ? "Clear for a planter" : "Cut back this year"}</span></span></button>`;
    }
    const cols = r.planters.length + (hedge ? 1 : 0);
    const weather = r.weather[r.day];
    const key = `${w}|${h}|${weather}|${r.frost}|${beds}${hedge}`;
    if (key !== sceneKey) {
      sceneKey = key;
      sceneHtml = `<section class="garden" data-coach="garden" aria-label="The planters"><h2 class="heading">The sunhouse</h2>
      <div class="scene" style="width:${w}px;height:${h}px">${glasshouse(w, h, weather, r.frost / FROST_MAX)}
        <div class="beds" style="--cols:${cols}">${beds}${hedge}</div>
      </div></section>`;
    }
    return sceneHtml;
  }
  function orderHtml(r, o) {
    const ok = canFill(r.larder, o.wants);
    const want = Object.entries(o.wants).map(([g, n]) => {
      const short = (missing(r.larder, o.wants)[g] ?? 0) > 0;
      return `<span class="want${short ? " want--short" : ""}">${goodSvg(g)}<span>${n}</span></span>`;
    }).join("");
    return `<button class="order${ok ? " can-fill" : ""}" type="button" data-fill="${o.id}" data-tip="order:${o.id}" aria-label="${esc(`Order: ${goodsText(o.wants)} for ${o.bloom} Bloom. ${ok ? "Tap to fill." : "Not enough in the larder yet."}`)}">
    <span class="order__wants">${want}</span><span class="order__foot"><span class="order__pay">${o.bloom} Bloom</span><span class="order__act">${ok ? "Fill" : "need more"}</span></span>
  </button>`;
  }
  function village(v) {
    const r = v.run;
    const trading = canTrade(r);
    const gale = today(r).season === "gale";
    const regs = REGULARS.map((id) => {
      const info = REGULAR_INFO[id];
      const orders = r.offers[id];
      const body = gale ? '<p class="regular__note">Shut in by the Gale.</p>' : orders.length ? orders.map((o) => orderHtml(r, o)).join("") : '<p class="regular__note">Nothing more this season.</p>';
      return `<article class="regular">
      <button class="regular__who" type="button" data-tip="regular:${id}" aria-label="${esc(`${info.name}, ${info.title}. Likes ${info.likes}`)}">${portraitSvg(id)}<span class="regular__name">${esc(info.name)}</span><span class="regular__title">${esc(info.title)}</span></button>
      <div class="regular__orders">${body}</div>
    </article>`;
    }).join("");
    const held = r.held.map((o) => {
      const bloom = deliveryBloom(r, o);
      const relief = frostRelief(bloom, r.frost);
      return `<button class="held${trading ? "" : " is-shut"}" type="button" data-deliver="${o.id}" data-tip="held:${o.id}" aria-label="${esc(`Held for ${REGULAR_INFO[o.regular].name}: deliver for ${bloom} Bloom, Frost minus ${relief}, Blight plus 1.`)}">
      <span class="held__who">${esc(REGULAR_INFO[o.regular].name)}</span><span class="held__pay">+${bloom} Bloom</span><span class="held__fx">Frost \u2212${relief} \xB7 Blight +1</span><span class="held__act">${trading ? "Deliver" : "After the Gale"}</span>
    </button>`;
    }).join("");
    const larder = GOODS.map((g) => `<button class="good${r.larder[g] ? "" : " is-none"}" type="button" data-tip="good:${g}" aria-label="${r.larder[g]} ${GOOD_NAME[g]}">${goodSvg(g)}<span>${r.larder[g]}</span></button>`).join("");
    return `<section class="village" data-coach="village" aria-label="The village">
    <h2 class="heading">The regulars</h2>
    <div class="regulars">${regs}</div>
    <div class="store">
      <div class="basket"><h3 class="subheading">${basketSvg()} Basket</h3>${held || '<p class="basket__empty">Filled orders wait here until you deliver them.</p>'}</div>
      <div class="larder"><h3 class="subheading">Larder</h3><div class="larder__goods">${larder}</div></div>
    </div>
  </section>`;
  }
  function handArea(v) {
    const r = v.run;
    const left = playsLeft(r);
    const sel = v.selected !== null ? CARDS[r.hand[v.selected]] : null;
    const compostPick = sel?.target === "hand";
    const cards = r.hand.map((id, i) => cardHtml(CARDS[id], {
      index: i,
      selected: v.selected === i,
      target: compostPick && i !== v.selected,
      dim: v.selected === null && left === 0 && !(id === "water" && r.pages.includes("barrel"))
    })).join("");
    const tap = v.finePointer ? "Click" : "Tap";
    let hint;
    if (sel) hint = compostPick ? `${tap} a card to compost it for good, or ${tap.toLowerCase()} Compost again to cancel.` : `${tap} a glowing planter for ${sel.name}, or ${tap.toLowerCase()} the card again to cancel.`;
    else if (left === 0) hint = "No plays left. End the day when ready.";
    else hint = `${tap} a card to play it \xB7 hold it to read it`;
    const news = Boolean(v.toast) && !r.pending.length && v.coach === null && v.screen === "play";
    const away = v.coach !== null && INTRO_STEPS[v.coach].target !== "hand";
    const dots = Array.from({ length: playsPerDay(r) }, (_, k) => `<i class="${k < left ? "on" : ""}"></i>`).join("");
    return `<footer class="hand-area${away ? " is-away" : ""}" data-coach="hand">
    <p class="hint${news ? " hint--news" : ""}" aria-live="polite">${esc(news ? v.toast ?? "" : hint)}</p>
    <div class="hand" data-hand>${cards || '<p class="hand__empty">No cards left in hand.</p>'}</div>
    <div class="actions">
      <span class="plays" aria-label="${plural(left, "play")} left today"><span class="plays__dots" aria-hidden="true">${dots}</span><span class="caption">${plural(left, "play")} left</span></span>
      <button class="primary" type="button" data-end>End the day</button>
    </div>
  </footer>`;
  }
  function tally(r) {
    return `<p class="tally" aria-hidden="true"><span class="tally__bloom">Bloom <b>${r.bloom}</b>/${BLOOM_GOAL}</span><span class="tally__frost">Frost <b>${r.frost}</b>/${FROST_MAX}</span><span class="tally__blight">Blight <b>${r.blight}</b>/${BLIGHT_MAX}</span></p>`;
  }
  function header(r) {
    const info = dayInfo(r.day);
    return `<header class="top">
    <span class="title">Sunhouse</span>
    <button class="when" type="button" data-tip="season:${info.season}" aria-label="Year ${info.year}, ${SEASON_NAME[info.season]}, day ${info.dayOfSeason + 1} of ${info.seasonLength}">
      <span class="when__year">Year ${info.year} of 3</span><span class="when__season">${SEASON_NAME[info.season]} \xB7 day ${info.dayOfSeason + 1}/${info.seasonLength}</span>
    </button>
    <span class="top__btns">
      <button class="top__btn" type="button" data-deck-list aria-label="Your seed tin: ${r.deck.length} cards">Tin ${r.deck.length}</button>
      <button class="top__btn" type="button" data-help aria-label="How to play">?</button>
    </span>
  </header>`;
  }
  var notes = (r) => r.notes.length ? `<p class="sheet__note">${esc(r.notes.join(" "))}</p>` : "";
  function choiceLayer(r) {
    const choice = r.pending[0];
    if (!choice) return "";
    if (choice.kind === "almanac") {
      const year = dayInfo(r.day).year;
      const pages = choice.options.map((id, i) => `<button class="leaf" type="button" data-choose="${i}" data-tip="page:${id}">
      <span class="leaf__name">${esc(PAGES[id].name)}</span><span class="leaf__text">${esc(PAGES[id].text)}</span></button>`).join("");
      return `<div class="layer"><div class="sheet sheet--choice" role="dialog" aria-modal="true" aria-labelledby="choice-title">
      ${notes(r)}<h1 id="choice-title">Year ${year}: an almanac page</h1>
      <p>Choose one rule for the rest of the run. Some carry a cost.</p>
      <div class="leaves">${pages}</div></div></div>`;
    }
    const info = dayInfo(r.day);
    const packets = choice.options.map((id, i) => cardHtml(CARDS[id], { choice: i })).join("");
    return `<div class="layer"><div class="sheet sheet--choice" role="dialog" aria-modal="true" aria-labelledby="choice-title">
    ${notes(r)}<h1 id="choice-title">${SEASON_NAME[info.season]} seed draft</h1>
    <p>Pick one packet for your tin. It goes on top, so you draw it today.</p>
    <div class="choices">${packets}</div>
    <button class="quiet" type="button" data-skip-draft>Leave them</button></div></div>`;
  }
  function sheetLayer(v) {
    const s = v.sheet;
    if (!s) return "";
    const kws = (s.keywords ?? []).map(([k, d]) => `<li><strong>${esc(k)}</strong>: ${esc(d)}</li>`).join("");
    const action = s.action ? `<button class="primary" type="button" ${s.action}>${esc(s.actionLabel ?? "OK")}</button>` : "";
    return `<div class="layer" data-close-backdrop><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" data-sheet>
    <h1 id="sheet-title">${esc(s.title)}</h1><p>${esc(s.body)}</p>${kws ? `<ul class="kw">${kws}</ul>` : ""}
    <div class="sheet__btns">${action}<button class="${action ? "quiet" : "primary"}" type="button" data-close>${action ? "Not now" : "Close"}</button></div></div></div>`;
  }
  function deckLayer(r) {
    const counts = /* @__PURE__ */ new Map();
    for (const id of r.deck) counts.set(id, (counts.get(id) ?? 0) + 1);
    const rows = [...counts.entries()].sort((a, b) => CARDS[a[0]].kind.localeCompare(CARDS[b[0]].kind) || a[0].localeCompare(b[0])).map(([id, n]) => `<li><strong>${n} \xD7 ${esc(CARDS[id].name)}</strong> <span>${esc(CARDS[id].text)}</span></li>`).join("");
    return `<div class="layer" data-close-backdrop><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="deck-title">
    <h1 id="deck-title">Your seed tin</h1><p>${plural(r.deck.length, "card")}: ${r.draw.length} still to draw, ${r.discard.length} used.</p>
    <ul class="tin">${rows}</ul><div class="sheet__btns"><button class="primary" type="button" data-close>Close</button></div></div></div>`;
  }
  function coachLayer(v) {
    if (v.coach === null) return "";
    const step = INTRO_STEPS[v.coach];
    const last = v.coach === INTRO_STEPS.length - 1;
    const place = ["bloom", "frost", "blight", "almanac"].includes(step.target) ? " coach--low" : step.target === "garden" ? " coach--foot" : step.target === "village" ? " coach--village" : "";
    return `<div class="coach${place}" role="dialog" aria-modal="true" aria-labelledby="coach-title">
    <p class="coach__count caption">${v.coach + 1} of ${INTRO_STEPS.length}</p>
    <h1 id="coach-title">${esc(step.title)}</h1><p>${esc(step.body)}</p>
    <div class="coach__btns">
      <button class="quiet" type="button" data-coach-skip>Skip</button>
      ${v.coach > 0 ? '<button class="quiet" type="button" data-coach-back>Back</button>' : ""}
      <button class="primary" type="button" data-coach-next>${last ? "Start gardening" : "Next"}</button>
    </div></div>`;
  }
  function regularTally(r, id) {
    const info = REGULAR_INFO[id];
    const who = `<span class="tally-row__who">${esc(info.name)}, ${esc(info.title)}</span>`;
    const t = r.stats.deliveredTo[id];
    if (!t.count) return `<li class="tally-row is-none">${who}<span class="tally-row__count">no orders</span></li>`;
    const goods = GOODS.filter((g) => (t.goods[g] ?? 0) > 0).map((g) => `${t.goods[g]}${NB}${esc(GOOD_NAME[g])}`).join(" \xB7 ");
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
        <span class="year__mark" style="bottom:${bar.toFixed(1)}%">${pressedFlowerSvg("rose")}</span>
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
  function endLayer(v) {
    const r = v.run;
    const won = v.screen === "won";
    const info = dayInfo(Math.min(r.day, RUN_DAYS - 1));
    const lines = [
      r.stats.cleared ? `Hedge cleared ${r.stats.cleared === 1 ? "once" : "twice"}` : "Hedge never cleared",
      `${plural(r.stats.withered, "crop")} withered, ${plural(r.stats.spoiled, "fresh good")} spoiled`
    ].map((l) => `<li>${esc(l)}</li>`).join("");
    return `<div class="layer"><div class="sheet sheet--end" role="dialog" aria-modal="true" aria-labelledby="end-title">
    <h1 id="end-title">${won ? "The village is in flower" : "The sunhouse sleeps"}</h1>
    <p>${won ? `Bloom reached ${BLOOM_GOAL} in year${NB}${info.year}, ${SEASON_NAME[info.season]}.` : esc(r.notes[r.notes.length - 1] ?? "Frost reached the glass.")}</p>
    ${won ? "" : `<p class="end__score">Bloom reached <b>${r.bloom}</b> of ${BLOOM_GOAL}: ${BLOOM_GOAL - r.bloom}${NB}short.</p>`}
    ${endSummary(r)}
    <ul class="kw">${lines}</ul>
    <div class="sheet__btns"><button class="primary" type="button" data-restart>New season</button></div></div></div>`;
  }
  function startScreen() {
    return `<main class="start">
    <div class="start__art">${plantSvg("lavender", 9, true)}${plantSvg("wheat", 9, true)}${plantSvg("poppy", 9, true)}</div>
    <h1 class="start__title">Sunhouse</h1>
    <p class="start__lede">A field journal of three years in a small glasshouse. Grow for the village, keep the Frost off the glass, and mind the Blight.</p>
    <p class="start__how">Bloom against Frost: every order you deliver warms the sunhouse, and feeds the blight.</p>
    <button class="primary" type="button" data-start>Open the journal</button>
  </main>`;
  }
  function renderShell(v) {
    if (v.screen === "start") return startScreen() + sheetLayer(v);
    const r = v.run;
    const layers = v.screen === "won" || v.screen === "lost" ? endLayer(v) : v.coach !== null ? coachLayer(v) : r.pending.length ? choiceLayer(r) : v.deckOpen ? deckLayer(r) : "";
    return `${header(r)}${tally(r)}<main class="page" data-scroll><div class="page__col">${ribbons(v)}${almanacStrip(r)}${garden(v)}</div><div class="page__col">${village(v)}</div></main>${handArea(v)}${layers}${sheetLayer(v)}`;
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
  var deckOpen = false;
  var pulse = [];
  var storage = getStorage(() => window.localStorage);
  var introDone = introSeen(storage);
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  var wideView = window.matchMedia("(min-width: 900px)");
  wideView.addEventListener("change", () => render());
  var seedFromUrl = () => {
    const raw = new URLSearchParams(location.search).get("seed");
    return raw ? hashSeed(raw) : null;
  };
  var view = () => ({ screen, run, sheet, toast, coach, selected, deckOpen, pulse, finePointer: finePointer.matches, wide: wideView.matches });
  var lastDialog = "";
  function focusSelector(el) {
    if (!el || !root.contains(el)) return null;
    for (const attr of ["data-card", "data-planter", "data-fill", "data-deliver", "data-choose", "data-tip"]) {
      const v = el.getAttribute(attr);
      if (v !== null) return `[${attr}="${CSS.escape(v)}"]`;
    }
    for (const attr of ["data-end", "data-hedge", "data-help", "data-deck-list"]) if (el.hasAttribute(attr)) return `[${attr}]`;
    return null;
  }
  function render() {
    const focusSel = focusSelector(document.activeElement);
    const scroller = root.querySelector("[data-scroll]");
    const scrollTop = scroller ? scroller.scrollTop : 0;
    root.innerHTML = renderShell(view());
    hideTip();
    const newScroller = root.querySelector("[data-scroll]");
    if (newScroller) newScroller.scrollTop = backToTop ? 0 : scrollTop;
    backToTop = false;
    if (coach !== null && screen === "play") {
      const target = root.querySelector(`[data-coach="${INTRO_STEPS[coach].target}"]`);
      if (target) {
        target.classList.add("coach-target");
        const at = target.dataset.coach;
        target.scrollIntoView({ block: at === "garden" ? "start" : at === "village" ? "end" : "nearest" });
      }
    }
    const dialogs = root.querySelectorAll('[role="dialog"]');
    const dialog = dialogs[dialogs.length - 1];
    const dialogKey = dialog ? `${screen}|${dialog.querySelector("h1")?.textContent ?? ""}` : "";
    if (dialog && dialogKey !== lastDialog) {
      (dialog.querySelector(".primary") ?? dialog.querySelector("button"))?.focus({ preventScroll: true });
    } else if (focusSel && !dialog) {
      root.querySelector(focusSel)?.focus({ preventScroll: true });
    }
    lastDialog = dialogKey;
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
    const [kind, value] = key.split(":");
    const n = Number(value);
    switch (kind) {
      case "card":
        return cardTipById(value);
      case "bar":
        return barTip(value);
      case "season":
        return SEASON_TIP[value];
      case "weather":
        return weatherTip(run.weather[n], dayInfo(n).season, n === run.day ? "Today" : `Day ${n + 1}`);
      case "regular":
        return regularTip(value);
      case "good":
        return GOOD_TIP(value);
      case "page":
        return pageTip(value);
      case "hedge":
        return HEDGE_TIP;
      case "order": {
        const o = Object.values(run.offers).flat().find((x) => x.id === n);
        return o ? orderTip(o, false) : null;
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
        const tip = cropTip(p.crop);
        const flags = [p.mulch && "Mulched.", p.cloche && "Under a cloche.", p.fed && `Fed: +${p.fed} of each good.`].filter(Boolean).join(" ");
        return { ...tip, body: `${tip.body} ${flags}${where}`.trim() };
      }
    }
    return null;
  }
  function showTip(el) {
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
  root.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    const el = tipTarget(e);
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
    sheet = tip;
    render();
  }
  function begin() {
    const seed2 = seedFromUrl() ?? Date.now() & 4294967295;
    run = newRun(seed2 >>> 0);
    screen = "play";
    selected = null;
    sheet = null;
    deckOpen = false;
    coach = introDone ? null : 0;
    setToast(null);
    render();
  }
  function withPulse(action) {
    const before = { bloom: run.bloom, frost: run.frost, blight: run.blight };
    action();
    pulse = ["bloom", "frost", "blight"].filter((k) => run[k] !== before[k]);
    if (run.phase !== "play") screen = run.phase;
    render();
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
        if (playCard(run, sel, i)) setToast(`${gone} composted: it leaves your tin for good. Blight \u22121.`);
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
        setToast(card.target === "empty" ? "Seeds go in an empty planter." : `${card.name} goes on a growing crop.`);
        render();
        return;
      }
      const sel = selected;
      selected = null;
      withPulse(() => {
        playCard(run, sel, i);
        setToast(card.crop ? `${card.name} sown.` : `${card.name}: ${CROPS[p.crop].name}.`);
      });
      return;
    }
    if (isRipe(p)) {
      const got = goodsText(harvestYield(run, p));
      const name = CROPS[p.crop].name;
      withPulse(() => {
        if (harvest(run, i)) setToast(`${name} harvested: ${got || "nothing (Blight took it all)"}.`);
      });
      return;
    }
    openSheet(`planter:${i}`);
  }
  function tapFill(id) {
    if (run.pending.length || coach !== null) return;
    const o = Object.values(run.offers).flat().find((x) => x.id === id);
    if (!o) return;
    if (!fillOrder(run, id)) {
      const short = missing(run.larder, o.wants);
      setToast(Object.keys(short).length ? `Still need ${goodsText(short)}.` : "Not now.");
      render();
      return;
    }
    setToast(`Order filled: in your basket. Deliver it now or later for ${o.bloom} Bloom.`);
    render();
  }
  function tapDeliver(id) {
    if (run.pending.length || coach !== null) return;
    const o = run.held.find((x) => x.id === id);
    if (!o) return;
    if (today(run).season === "gale") {
      setToast("Nobody trades in a Gale. Deliver it in the Thaw.");
      render();
      return;
    }
    const bloom = deliveryBloom(run, o);
    const relief = frostRelief(bloom, run.frost);
    withPulse(() => {
      if (deliver(run, id)) setToast(`Delivered: Bloom +${bloom}, Frost \u2212${relief}${relief < bloom ? " (it could not go lower)" : ""}, Blight +1.`);
    });
  }
  function askHedge() {
    if (run.pending.length || coach !== null) return;
    if (!hedgeAvailable(run)) {
      openSheet("hedge");
      return;
    }
    const floor = HEDGE_FLOOR[run.stats.cleared];
    sheet = {
      ...HEDGE_TIP,
      title: "Clear the hedge?",
      body: `You gain a planter on rich hedge ground. Blight rises 1 now, and its floor rises ${floor} for the rest of the run.${run.stats.cleared === 0 ? ` The hedge\u2019s wildlife leaves for good: harvests lose their +${HEDGE_POLLEN}.` : ""} Once a year.`,
      action: "data-hedge-confirm",
      actionLabel: "Clear it"
    };
    render();
  }
  function doEndDay() {
    if (run.pending.length || coach !== null) return;
    selected = null;
    const day = run.day;
    withPulse(() => {
      endDay(run);
    });
    if (run.phase === "play" && run.day > day) {
      const info = dayInfo(run.day);
      const head = info.dayOfSeason === 0 ? `Year ${info.year}: ${info.season === "summer" ? "High summer" : info.season === "thaw" ? "Thaw" : "the Gale"} begins.` : "";
      setToast([head, ...run.notes].filter(Boolean).join(" ") || null);
      render();
    }
  }
  function finishCoach() {
    coach = null;
    backToTop = true;
    introDone = true;
    markIntroSeen(storage);
    render();
  }
  function closeLayer() {
    if (sheet) sheet = null;
    else if (deckOpen) deckOpen = false;
    else if (selected !== null) selected = null;
    else if (coach !== null) {
      finishCoach();
      return;
    } else return;
    render();
  }
  function onClick(e) {
    const el = e.target.closest("button");
    if (!el) {
      if (e.target.matches("[data-close-backdrop]")) closeLayer();
      return;
    }
    if (el.disabled) return;
    const has2 = (attr) => el.hasAttribute(attr);
    const num = (attr) => Number(el.getAttribute(attr));
    if (has2("data-close")) return closeLayer();
    if (has2("data-start") || has2("data-restart")) return begin();
    if (has2("data-coach-next")) {
      if (coach !== null && coach < INTRO_STEPS.length - 1) {
        coach += 1;
        render();
      } else finishCoach();
      return;
    }
    if (has2("data-coach-back")) {
      if (coach) {
        coach -= 1;
        render();
      }
      return;
    }
    if (has2("data-coach-skip")) return finishCoach();
    if (coach !== null) return;
    if (has2("data-hedge-confirm")) {
      sheet = null;
      withPulse(() => {
        if (clearHedge(run)) setToast("The hedge is cut back: a new planter on rich ground.");
      });
      return;
    }
    if (sheet) return;
    if (has2("data-help")) {
      coach = 0;
      selected = null;
      deckOpen = false;
      render();
      return;
    }
    if (has2("data-deck-list")) {
      deckOpen = true;
      render();
      return;
    }
    if (has2("data-choose")) {
      const i = num("data-choose");
      const choice = run.pending[0];
      const name = choice?.kind === "draft" ? CARDS[choice.options[i]]?.name : null;
      withPulse(() => {
        if (choose(run, i) && name) setToast(`${name} joins your tin, on top.`);
      });
      return;
    }
    if (has2("data-skip-draft")) {
      choose(run, null);
      render();
      return;
    }
    if (has2("data-card")) return tapCard(num("data-card"));
    if (has2("data-planter")) return tapPlanter(num("data-planter"));
    if (has2("data-fill")) return tapFill(num("data-fill"));
    if (has2("data-deliver")) return tapDeliver(num("data-deliver"));
    if (has2("data-hedge")) return askHedge();
    if (has2("data-end")) return doEndDay();
    if (el.dataset.tip) openSheet(el.dataset.tip);
  }
  root.addEventListener("click", onClick);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLayer();
  });
  render();
})();
