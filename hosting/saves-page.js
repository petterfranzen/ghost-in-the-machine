// The page that asks which save to play on, when a game has one here and another arrived.
// No game runs on this page, so nothing can write a save while the player chooses.
(function () {
  'use strict';
  var moved = window.movedSaves;
  var back = new URLSearchParams(location.search).get('back') || '/';
  if (!/^\/(?![\/\\])[\w\-.\/?=&%]*$/.test(back)) back = '/';
  var game = moved.gameAt(back);
  var title = document.getElementById('title');
  var text = document.getElementById('text');
  var choices = document.getElementById('choices');
  var name = (game || '').split('-').map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' ');

  function button(label, act) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', function () {
      try { act(); } catch (e) { text.textContent = 'The browser has no room for it. Nothing was changed.'; return; }
      location.replace(back);
    });
    choices.appendChild(b);
  }
  function only(message) {
    text.textContent = message;
    var a = document.createElement('a');
    a.href = back;
    a.textContent = game ? 'Play ' + name : 'All games';
    choices.appendChild(a);
  }

  var store;
  try { store = window.localStorage; store.getItem('x'); } catch (e) { only('This browser does not keep saves.'); return; }
  if (!game) { only('There is nothing to choose.'); return; }
  var mine = moved.readGame(store, game);
  var shelf = moved.readShelf(store, game);
  var others = shelf.waiting ? [shelf.waiting] : shelf.kept.filter(function (s) { return !moved.same(s, mine); });
  if (!others.length) { only('There is only one save of ' + name + '.'); return; }

  title.textContent = name + ': which save?';
  var where = shelf.ask ? 'the link you opened' : 'the old address';
  text.textContent = !shelf.waiting ? 'These were set aside. All of them stay kept.'
    : (moved.isStarted(mine) ? 'You have one here and one from ' + where + '.' : 'One came from ' + where + '.') + ' The one you don\u2019t pick is kept too.';
  button(moved.isStarted(mine) ? 'Keep playing the one here' : 'Play without it', function () { if (shelf.waiting) moved.leave(store, game); });
  others.forEach(function (save, i) {
    button(shelf.waiting ? 'Play the one from ' + where : 'Play save ' + (i + 1) + ' of ' + others.length, function () { moved.use(store, game, save); });
  });
})();
