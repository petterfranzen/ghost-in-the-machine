// Two things in one page. With saves in its address it asks, once, whether to bring them.
// Without, it lists the saves that were set aside, to swap back. No game runs here, so
// nothing can write a save while the player decides.
(function () {
  'use strict';
  var moved = window.movedSaves;
  var back = new URLSearchParams(location.search).get('back') || '/';
  if (!/^\/(?![\/\\])[^\s\\#\x00-\x1f]*$/.test(back)) back = '/'; // never to another site
  var title = document.getElementById('title');
  var text = document.getElementById('text');
  var list = document.getElementById('list');
  var choices = document.getElementById('choices');

  function nameOf(game) { return game.split('-').map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' '); }
  function add(to, tag, words) {
    var el = document.createElement(tag);
    el.textContent = words;
    to.appendChild(el);
    return el;
  }
  function button(to, label, act) {
    var b = add(to, 'button', label);
    b.type = 'button';
    b.disabled = true; // for a moment: the second tap of a double tap must not answer what was just drawn
    setTimeout(function () { b.disabled = false; }, 1000);
    b.addEventListener('click', function () {
      try { act(); } catch (e) { text.textContent = 'The browser has no room for it. Nothing was changed.'; text.scrollIntoView(); }
    });
  }
  function link(label, href) { add(choices, 'a', label).href = href; }

  // How far a save is, for the games that write it down. Made-up saves give no more than a number.
  function far(game, save) {
    function read(key) { try { return JSON.parse(save[key]) || {}; } catch (e) { return {}; } }
    function n(v) { return typeof v === 'number' && v >= 0 && v < 1e6 ? Math.floor(v) : 0; }
    var said = [];
    if (game === 'switchyard') {
      var career = read('switchyard.career'), shift = read('switchyard.shift');
      if (n(career.shifts)) said.push(n(career.shifts) + (n(career.shifts) === 1 ? ' shift' : ' shifts') + ' played, ' + n(career.wins) + ' won');
      if (shift.seed) said.push('a shift on yard ' + (n(shift.leg) + 1));
    } else if (game === 'sunhouse') {
      var run = read('sunhouse.run.v4'), wins = read('sunhouse.wins.v4');
      if (n(wins.length)) said.push(n(wins.length) + (n(wins.length) === 1 ? ' glasshouse' : ' glasshouses') + ' won');
      if (run.house) said.push('a garden on day ' + (n(run.day) + 1));
    } else if (game === 'rampworks') said.push('hill ' + n(read('rampworks.best').hill));
    else if (game === 'lantern-quay') said.push('quay ' + (n(Number(save['lantern-quay-furthest'])) + 1));
    else if (game === 'vim-quest') {
      var areas = n((read('vim-quest.maze').been || '').length), levels = n((read('vim-quest.levels').completed || '').length);
      if (areas) said.push(areas + (areas === 1 ? ' area' : ' areas') + ' of the maze seen');
      if (levels) said.push(levels + (levels === 1 ? ' level' : ' levels') + ' done');
    }
    return said.join(', ') || 'a save';
  }

  // `before` has the games that were named the first time, when this page asks again.
  function question(store, got, games, before) {
    var named = before || games;
    var shown = { here: {}, settings: moved.settings(store, got.saves) }; // what an answer is about
    list.textContent = choices.textContent = '';
    title.textContent = 'Bring your saved games?';
    text.textContent = (before ? 'Nothing was changed yet: a save here is not the same as when you opened this page. Please look again. ' : '')
      + (moved.cameFromOld(location.hash.slice(6)) ? 'These are from the games\u2019 old address:'
      : 'These came with the link you opened. Say yes only if you just came from the games\u2019 old address:');
    var clash = false;
    games.forEach(function (game) {
      var li = add(list, 'li', '');
      add(li, 'b', nameOf(game));
      add(li, 'span', far(game, got.saves[game]));
      var mine = shown.here[game] = moved.readGame(store, game);
      if (moved.isStarted(mine)) { clash = true; add(li, 'span', 'Replaces the one here: ' + far(game, mine)); }
    });
    if (shown.settings.length) add(list, 'li', 'With a yes, settings such as sound come too: ' + shown.settings.map(nameOf).join(', ') + '.');
    add(list, 'li', (clash ? 'What is replaced is kept, and a no can be changed later: both' : 'A no can be changed later,')
      + ' under \u201cSaved games\u201d on the front page.');
    function play() { location.replace(back + got.hash); }
    button(choices, 'Yes, bring them', function () {
      var waiting = moved.waiting(store, got.saves, named);
      var changed = moved.answer(store, got.saves, shown, true);
      if (changed.length) {
        question(store, got, changed, named);
        title.scrollIntoView();
        return;
      }
      // Came through another tab meanwhile, and was swapped back or played on since: say so.
      var left = named.filter(function (game) { return waiting.indexOf(game) < 0 && !moved.same(moved.readGame(store, game), got.saves[game]); });
      if (!left.length) { play(); return; }
      history.replaceState(null, '', location.pathname);
      shelf(store);
      text.textContent = left.map(nameOf).join(', ') + ': already brought here earlier, and what is in play now is different, so it was left alone. You can swap below.';
      if (back !== '/') link('Back to the game', back + got.hash);
      title.scrollIntoView();
    });
    button(choices, 'No, leave them', function () {
      try { moved.answer(store, got.saves, shown, false); } catch (e) { /* no room to note the no: it is asked again next time */ }
      play();
    });
  }

  function shelf(store) {
    title.textContent = 'Saved games';
    list.textContent = choices.textContent = '';
    var any = false;
    Object.keys(moved.GAMES).sort().forEach(function (game) {
      var mine = moved.readGame(store, game);
      var others = moved.readAside(store, game).filter(function (one) { return moved.isStarted(one.save) && !moved.same(one.save, mine); });
      if (!others.length) return;
      any = true;
      var li = add(list, 'li', '');
      add(li, 'b', nameOf(game));
      add(li, 'span', moved.isStarted(mine) ? 'In play: ' + far(game, mine) : 'Nothing in play');
      others.forEach(function (one) {
        button(li, 'Swap to: ' + far(game, one.save) + (one.at ? ' (set aside ' + new Date(one.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) + ')' : ''), function () {
          moved.swap(store, game, one.save);
          shelf(store);
          text.textContent = nameOf(game) + ': swapped. Reload the game if it is open in another tab.';
        });
      });
    });
    text.textContent = any ? 'These were set aside when another save took their place. Swapping keeps both.' : 'No saves have been set aside.';
    if (moved.readList(store, moved.ANSWERED).length) {
      button(choices, 'Ask me again about saves from the old address', function () {
        store.removeItem(moved.ANSWERED);
        shelf(store);
        text.textContent = 'Now open any game from its old address.';
      });
    }
    link('All games', '/');
  }

  function start() {
    list.textContent = choices.textContent = '';
    var store;
    try { store = window.localStorage; store.getItem('x'); } catch (e) {
      title.textContent = 'Saved games';
      text.textContent = 'This browser does not keep saves.';
      link('All games', '/');
      return;
    }
    var got = location.hash.indexOf('#save=') === 0 ? moved.unpack(location.hash.slice(6)) : null;
    var games = got ? moved.news(store, got.saves) : [];
    if (games.length) { question(store, got, games); return; }
    if (location.hash) history.replaceState(null, '', location.pathname);
    shelf(store);
  }
  window.addEventListener('hashchange', start);
  start();
})();
