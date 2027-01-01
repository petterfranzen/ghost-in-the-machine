// Saves on the move from the old address to this one. Runs first on every page, before
// the game reads its save. hosting/README.md says how it works; the rule behind all of it
// is that nothing is ever thrown away: what arrives and what it replaces are both kept.
(function () {
  'use strict';
  var GAMES = /*GAMES*/{}/*END*/;
  var OLD = 'https://petterfranzen.github.io';
  var SHELF = 'moved.';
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

  // The shelf of a game: the save that waits to be let in, and every one that was set aside.
  function readShelf(store, game) {
    var got = null;
    try { got = JSON.parse(store.getItem(SHELF + game)); } catch (e) { /* damaged: an empty shelf */ }
    got = got && typeof got === 'object' ? got : {};
    return {
      waiting: got.waiting ? clean(game, got.waiting) : null,
      ask: got.ask === true,
      kept: (Array.isArray(got.kept) ? got.kept : []).map(function (save) { return clean(game, save); }),
    };
  }
  function put(store, key, value) {
    store.setItem(key, value);
    if (store.getItem(key) !== value) throw new Error('not kept');
  }
  function writeShelf(store, game, shelf) { put(store, SHELF + game, JSON.stringify(shelf)); }
  function keep(shelf, save) {
    if (Object.keys(save).length && !shelf.kept.some(function (k) { return same(k, save); })) shelf.kept.push(save);
  }

  // Puts what arrived on the shelves. Throws if the browser will not store it.
  function receive(store, saves, trusted) {
    Object.keys(saves).forEach(function (game) {
      var shelf = readShelf(store, game);
      var save = saves[game];
      if (shelf.waiting && same(shelf.waiting, save)) return;
      if (shelf.kept.some(function (k) { return same(k, save); })) return;
      if (shelf.waiting) keep(shelf, shelf.waiting);
      writeShelf(store, game, { waiting: save, ask: !trusted, kept: shelf.kept });
    });
  }

  // Makes `save` the game's own. Both it and the one it replaces are on the shelf before
  // anything is touched, and the old one is put back if the new one does not fit.
  function use(store, game, save) {
    var before = readGame(store, game);
    var shelf = readShelf(store, game);
    keep(shelf, before);
    keep(shelf, save);
    writeShelf(store, game, { waiting: shelf.waiting, ask: shelf.ask, kept: shelf.kept });
    try {
      Object.keys(before).forEach(function (key) { if (!own(save, key)) store.removeItem(key); });
      Object.keys(save).forEach(function (key) { put(store, key, save[key]); });
    } catch (e) {
      Object.keys(save).forEach(function (key) { store.removeItem(key); });
      Object.keys(before).forEach(function (key) { store.setItem(key, before[key]); });
      throw e;
    }
    writeShelf(store, game, { waiting: null, ask: false, kept: shelf.kept });
  }
  function leave(store, game) {
    var shelf = readShelf(store, game);
    if (shelf.waiting) keep(shelf, shelf.waiting);
    writeShelf(store, game, { waiting: null, ask: false, kept: shelf.kept });
  }

  // Lets a waiting save in if the game has none of its own. True if the player has to choose.
  function settle(store, game) {
    var shelf = readShelf(store, game);
    if (!shelf.waiting) return false;
    var mine = readGame(store, game);
    if (same(mine, shelf.waiting)) { leave(store, game); return false; }
    if (shelf.ask) return true;
    if (!isStarted(mine)) { use(store, game, shelf.waiting); return false; }
    if (!isStarted(shelf.waiting)) { leave(store, game); return false; }
    return true;
  }

  function gameAt(path) {
    var folder = path.split('/')[1] || '';
    var name = folder.replace(/^\d{4}-\d\d-\d\d-/, '');
    return own(GAMES, name) ? name : null;
  }

  var api = {
    GAMES: GAMES, readGame: readGame, readAll: readAll, isStarted: isStarted, same: same, pack: pack, unpack: unpack,
    readShelf: readShelf, receive: receive, use: use, leave: leave, settle: settle, gameAt: gameAt,
  };
  if (typeof module === 'object' && module.exports) { module.exports = api; return; }
  window.movedSaves = api;
  if (document.currentScript && document.currentScript.hasAttribute('data-only-tools')) return;

  // From here on: a page at the new address.
  var store;
  try { store = window.localStorage; store.getItem(SHELF); } catch (e) { return; } // no storage: the game plays without, the old address still has the save
  if (location.hash.indexOf('#save=') === 0) {
    var got = unpack(location.hash.slice(6));
    var from = '';
    try { from = new URL(document.referrer).origin; } catch (e) { /* not told: the player is asked */ }
    try {
      if (got) receive(store, got.saves, from === OLD);
      history.replaceState(history.state, '', location.pathname + location.search + (got ? got.hash : ''));
    } catch (e) { return; } // not stored: the save stays in the address, for the next try
  }
  var game = gameAt(location.pathname);
  var choose = game !== null && location.hash === '#other-save';
  try { if (game && settle(store, game)) choose = true; } catch (e) { /* no room: it goes on waiting */ }
  if (choose) {
    window.stop(); // the game must not start, and save, behind the question
    location.replace('/saves/?back=' + encodeURIComponent(location.pathname + location.search));
  }
})();
