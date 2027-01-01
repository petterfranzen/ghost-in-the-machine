// Saves on the move from the old address to this one. Runs first on every page, before
// the game reads its save. hosting/README.md says how it works. The two rules behind it:
// nothing that came with an address is stored before the player says yes, and a save that
// is replaced is set aside, never thrown away.
(function () {
  'use strict';
  var GAMES = /*GAMES*/{}/*END*/;
  var OLD = 'https://petterfranzen.github.io';
  var ASIDE = 'moved.aside.'; // + the game: its saves that are not in play, [{ at, save }]
  var ANSWERED = 'moved.answered'; // marks of the saves the player has said yes to, and, with NO after it, no to
  var NO = '-';
  var FROM = 'moved.from'; // for this tab only: a mark of the address that came from the old address
  var MOST = 150000; // characters in the address. Every save there is, several times over.
  // Settings and marks that come by themselves. A game with only these has no save yet.
  var SMALL = /[.-](sound|fast|theme|mode|seed|toured|seen)$/;

  function own(object, key) { return Object.prototype.hasOwnProperty.call(object, key); }
  function belongs(game, key) {
    return own(GAMES, game) && GAMES[game].some(function (start) { return key.indexOf(start) === 0; });
  }
  function readGame(store, game) {
    var save = {};
    for (var i = 0; i < store.length; i++) {
      var key = store.key(i);
      if (key !== null && belongs(game, key)) save[key] = store.getItem(key);
    }
    return save;
  }
  function readAll(store) {
    var all = {};
    Object.keys(GAMES).forEach(function (game) {
      var save = readGame(store, game);
      if (Object.keys(save).length) all[game] = save;
    });
    return all;
  }
  function text(save) { return JSON.stringify(Object.keys(save).sort().map(function (key) { return [key, save[key]]; })); }
  function same(a, b) { return text(a) === text(b); }
  function isStarted(save) {
    return Object.keys(save).some(function (key) { return save[key] !== '' && !SMALL.test(key); });
  }

  // Only known keys with text in them come in; anything else in the address is left out.
  function clean(game, raw) {
    var save = {};
    if (raw && typeof raw === 'object') {
      Object.keys(raw).forEach(function (key) {
        if (belongs(game, key) && typeof raw[key] === 'string') save[key] = raw[key];
      });
    }
    return save;
  }

  function pack(saves, hash) {
    var bytes = new TextEncoder().encode(JSON.stringify({ v: 1, saves: saves, hash: hash || '' }));
    var out = '';
    for (var i = 0; i < bytes.length; i += 8192) out += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    return btoa(out).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unpack(packed) {
    if (packed.length > MOST) return null; // thrown away unread
    try {
      var raw = atob(packed.replace(/-/g, '+').replace(/_/g, '/'));
      var bytes = Uint8Array.from(raw, function (c) { return c.charCodeAt(0); });
      var got = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
      if (!got || got.v !== 1 || !got.saves || typeof got.saves !== 'object') return null;
      var saves = {};
      Object.keys(got.saves).forEach(function (game) {
        if (!own(GAMES, game)) return;
        var save = clean(game, got.saves[game]);
        if (Object.keys(save).length) saves[game] = save;
      });
      return { saves: saves, hash: typeof got.hash === 'string' && /^#(?!save=)/.test(got.hash) ? got.hash : '' };
    } catch (e) { return null; }
  }

  // A short mark that tells one save from another.
  function mark(game, save) {
    var all = game + text(save), a = 5381, b = 52711;
    for (var i = 0; i < all.length; i++) { a = (a * 33) ^ all.charCodeAt(i); b = (b * 31) ^ all.charCodeAt(i); }
    return (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36);
  }
  function readList(store, key) {
    try { var got = JSON.parse(store.getItem(key)); return Array.isArray(got) ? got : []; } catch (e) { return []; }
  }
  function readAside(store, game) {
    return readList(store, ASIDE + game).filter(function (one) { return one && typeof one === 'object'; })
      .map(function (one) { return { at: Number(one.at) || 0, save: clean(game, one.save) }; });
  }
  function aside(list, save) {
    if (isStarted(save) && !list.some(function (one) { return same(one.save, save); })) list.push({ at: Date.now(), save: save });
  }

  // All of the changes or none of them: [key, value], where null takes the key away.
  function change(store, changes) {
    var before = changes.map(function (c) { return [c[0], store.getItem(c[0])]; });
    function put(c) { if (c[1] === null) store.removeItem(c[0]); else store.setItem(c[0], c[1]); }
    try { changes.forEach(put); } catch (e) {
      changes.forEach(function (c) { store.removeItem(c[0]); });
      before.forEach(put);
      throw e;
    }
  }
  // Puts `save` in play. The one it replaces is set aside first, and so is `save` itself,
  // in case the game is open in another tab and writes over it.
  function swapped(store, game, save) {
    var mine = readGame(store, game), list = readAside(store, game), changes = [];
    if (same(mine, save)) return changes;
    if (isStarted(mine)) {
      aside(list, mine);
      aside(list, save);
      changes.push([ASIDE + game, JSON.stringify(list)]);
    }
    Object.keys(mine).forEach(function (key) { if (!own(save, key)) changes.push([key, null]); });
    Object.keys(save).forEach(function (key) { changes.push([key, save[key]]); });
    return changes;
  }
  function swap(store, game, save) { change(store, swapped(store, game, save)); }

  // Of these games, the ones whose save is not here yet, in play or aside, and never got a yes.
  function waiting(store, saves, games) {
    var answered = readList(store, ANSWERED);
    return games.filter(function (game) {
      var save = saves[game];
      return !same(save, readGame(store, game)) && answered.indexOf(mark(game, save)) < 0
        && !readAside(store, game).some(function (one) { return same(one.save, save); });
    });
  }
  // The games that came with something to ask about: also never got a no.
  function news(store, saves) {
    var answered = readList(store, ANSWERED);
    return waiting(store, saves, Object.keys(saves)).filter(function (game) {
      return isStarted(saves[game]) && answered.indexOf(mark(game, saves[game]) + NO) < 0;
    });
  }
  // Games that came with settings only, and have nothing here. Not worth a question of their own.
  function settings(store, saves) {
    return Object.keys(saves).filter(function (game) {
      return !isStarted(saves[game]) && !Object.keys(readGame(store, game)).length;
    });
  }
  // `shown` is what the player saw when answering: { here: { game: the save that was here }, settings: [game] }.
  // An answer is about that and nothing else. If a save here is no longer the one that was shown,
  // a yes changes nothing, and the games to ask about again are returned.
  function answer(store, saves, shown, yes) {
    var games = waiting(store, saves, Object.keys(shown.here)), changes = [];
    if (yes && games.some(function (game) { return !same(readGame(store, game), shown.here[game]); })) return games;
    var answered = readList(store, ANSWERED).concat(games.map(function (game) { return mark(game, saves[game]) + (yes ? '' : NO); })).slice(-200);
    if (yes) {
      var quiet = settings(store, saves).filter(function (game) { return shown.settings.indexOf(game) >= 0; });
      games.concat(quiet).forEach(function (game) { changes = changes.concat(swapped(store, game, saves[game])); });
    }
    change(store, changes.concat([[ANSWERED, JSON.stringify(answered)]]));
    return [];
  }

  // Whether this very address, and no other, came from the old address in this tab.
  function markFrom(packed) { return mark(FROM, { packed: packed }); }
  function cameFromOld(packed) {
    try { return sessionStorage.getItem(FROM) === markFrom(packed); } catch (e) { return false; }
  }

  function gameAt(path) {
    var folder = path.split('/')[1] || '';
    var name = folder.replace(/^\d{4}-\d\d-\d\d-/, '');
    return own(GAMES, name) ? name : null;
  }

  var api = {
    GAMES: GAMES, MOST: MOST, ANSWERED: ANSWERED, cameFromOld: cameFromOld, readGame: readGame, readAll: readAll, isStarted: isStarted, same: same,
    pack: pack, unpack: unpack, readList: readList, readAside: readAside, swap: swap, waiting: waiting, news: news, settings: settings, answer: answer, gameAt: gameAt,
  };
  window.movedSaves = api;
  if (document.currentScript && document.currentScript.hasAttribute('data-only-tools')) return;

  // From here on: a page at the new address, opened with saves in its address.
  if (location.hash.indexOf('#save=') !== 0) return;
  var packed = location.hash.slice(6), got = unpack(packed), ask = false;
  try { ask = got !== null && news(window.localStorage, got.saves).length > 0; } catch (e) { /* no storage: the game plays without, the old address still has the saves */ }
  if (!ask) { history.replaceState(history.state, '', location.pathname + location.search + (got ? got.hash : '')); return; }
  var from = '';
  try { from = new URL(document.referrer).origin; } catch (e) { /* not told */ }
  try { if (from === OLD) sessionStorage.setItem(FROM, markFrom(packed)); } catch (e) { /* the page then says it does not know */ }
  window.stop(); // the game must not start, and save, behind the question
  location.replace('/saves/?back=' + encodeURIComponent(location.pathname + location.search) + '#save=' + packed);
})();
