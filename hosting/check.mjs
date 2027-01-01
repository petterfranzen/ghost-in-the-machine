// Checks the image in a real browser, with the old and the new address side by side.
//   node hosting/check.mjs <url of the running image> <dir from "build.py plain"> <dir from "build.py forward">
// Both addresses are answered from here under their real names, so the browser keeps their
// storage apart and tells where a visitor came from just as it will when this is live.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)('playwright');
const [image, plain, forward] = process.argv.slice(2);
const OLD = 'https://petterfranzen.github.io';
const BASE = '/ghost-in-the-machine';
const NEW = 'https://games.marblehouse.tech';
const SAVES = JSON.parse(/var GAMES = (.*);/.exec(await (await fetch(`${image.replace(/\/$/, '')}/saves.js`)).text())[1]);
const TYPES = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', wasm: 'application/wasm', json: 'application/json', svg: 'image/svg+xml', png: 'image/png' };
const SIZES = [{ width: 390, height: 844 }, { width: 1280, height: 800 }];
const nameOf = (folder) => folder.replace(/^\d{4}-\d\d-\d\d-/, '');

let failed = 0;
const ok = (is, what, more = '') => { if (!is) failed++; console.log(`${is ? 'ok  ' : 'FAIL'} ${what}${is ? '' : ` ${more}`}`); };

const browser = await chromium.launch();

async function visitor(viewport = SIZES[0], init) {
  const context = await browser.newContext({ viewport });
  const world = { context, moved: true, still: false };
  await context.route(`${OLD}/**`, (route) => {
    let file = decodeURIComponent(new URL(route.request().url()).pathname).slice(BASE.length);
    if (file.endsWith('/')) file += 'index.html';
    const root = world.moved ? forward : plain;
    let full = path.join(root, file);
    let status = 200;
    if (!fs.existsSync(full) || fs.statSync(full).isDirectory()) { status = 404; full = path.join(forward, '404.html'); }
    return route.fulfill({ status, body: fs.readFileSync(full), contentType: TYPES[full.split('.').pop()] ?? 'application/octet-stream' });
  });
  await context.route(`${NEW}/**`, async (route) => {
    const url = new URL(route.request().url());
    // `still`: the game itself does not run, so that the save can be looked at as it arrived.
    if (world.still && /\.m?js$/.test(url.pathname) && !/^\/saves/.test(url.pathname)) return route.fulfill({ status: 200, body: '', contentType: 'text/javascript' });
    const got = await fetch(image.replace(/\/$/, '') + url.pathname + url.search, { redirect: 'manual' });
    const headers = Object.fromEntries(got.headers);
    delete headers['content-encoding']; delete headers['content-length'];
    return route.fulfill({ status: got.status, headers, body: Buffer.from(await got.arrayBuffer()) });
  });
  if (init) await context.addInitScript(init);
  world.page = await context.newPage();
  world.go = async (url) => {
    await world.page.goto(url, { waitUntil: 'load' }).catch((e) => { if (!/interrupted|ERR_ABORTED/.test(String(e))) throw e; });
    await world.page.waitForTimeout(700);
  };
  // Reading and writing storage is done on a page without any script of ours.
  const quiet = { [OLD]: `${OLD}${BASE}/crew/avatars/quiet.txt`, [NEW]: `${NEW}/healthz` };
  world.at = async (origin, fn, arg) => {
    const page = await context.newPage();
    if (origin === OLD) await page.route(quiet[OLD], (r) => r.fulfill({ body: 'quiet', contentType: 'text/plain' }));
    await page.goto(quiet[origin]);
    const out = await page.evaluate(fn, arg);
    await page.close();
    return out;
  };
  world.read = (origin) => world.at(origin, () => Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
  world.write = (origin, save) => world.at(origin, (s) => { for (const k in s) localStorage.setItem(k, s[k]); }, save);
  return world;
}
const only = (all, start) => JSON.stringify(Object.fromEntries(Object.entries(all).filter(([k]) => k.startsWith(start))));
const SWITCHYARD = '/switchyard/';
const SUNHOUSE = '/sunhouse/';
const DEEPROOT = '/deeproot/';
const VIM = '/vim-quest/'; // from its own repo, and never at the old address
const dated = (url) => `/${fs.readdirSync(plain).find((f) => nameOf(f) === url.split('/')[1])}/`;

// 1. Every page loads under the headers of the image, and keeps only keys that will travel.
const folders = fs.readdirSync(plain).filter((f) => fs.existsSync(path.join(plain, f, 'index.html'))).sort();
const pages = ['/', ...folders.map((f) => `/${nameOf(f)}/`), VIM, `${VIM}levels.html`, '/crew/design/', '/crew/design/docs.html', '/crew/design/slides.html', '/crew/design/dashboard.html', '/crew/avatars/', '/saves/'];
const loads = SIZES.flatMap((viewport) => pages.map((url) => ({ viewport, url })));
await Promise.all([1, 2, 3, 4].map(async () => {
  for (let load = loads.shift(); load; load = loads.shift()) {
    const { viewport, url } = load;
    const v = await visitor(viewport);
    const wrong = [];
    v.page.on('console', (m) => { if (m.type() === 'error') wrong.push(m.text()); });
    v.page.on('pageerror', (e) => wrong.push(e.message));
    v.page.on('response', (r) => { if (r.status() >= 400) wrong.push(`${r.status()} ${r.url()}`); });
    await v.page.route('https://fonts.g*/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
    await v.go(NEW + url);
    await v.page.waitForTimeout(1500);
    // No click may follow a link: another page would then be checked as if it were this one.
    await v.page.evaluate(() => addEventListener('click', (e) => { if (e.composedPath().some((el) => el.tagName === 'A')) e.preventDefault(); }, true));
    for (let i = 0; i < 10; i++) await v.page.mouse.click(40 + (i * 97) % (viewport.width - 80), 120 + (i * 173) % (viewport.height - 200));
    await v.page.waitForTimeout(300);
    ok(new URL(v.page.url()).pathname === url, `${url} at ${viewport.width} is still open after the clicks`, v.page.url());
    const drawn = await v.page.evaluate(() => document.body.innerText.trim().length > 0 || document.querySelector('canvas, svg, img') !== null);
    const starts = SAVES[nameOf(url.split('/')[1] ?? '')] ?? [];
    const strays = Object.keys(await v.read(NEW)).filter((k) => !starts.some((s) => k.startsWith(s)));
    ok(drawn && wrong.length === 0 && strays.length === 0, `${url} at ${viewport.width}`, JSON.stringify({ drawn, wrong: wrong.slice(0, 3), strays }) + (strays.length ? ' (start its storage keys with its own name, or add it to hosting/saves.json)' : ''));
    await v.context.close();
  }
}));

const isAsked = (v) => v.page.url().startsWith(`${NEW}/saves/`);
const yes = async (v, then) => { await v.page.click('text=Yes, bring them'); await v.page.waitForURL(then); await v.page.waitForTimeout(300); };
const no = async (v, then) => { await v.page.click('text=No, leave them'); await v.page.waitForURL(then); await v.page.waitForTimeout(300); };
const pack = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const sent = (saves, hash = '') => `#save=${pack({ v: 1, saves, hash })}`;
const shot = async (v, name) => { if (process.env.SHOTS) await v.page.screenshot({ path: `${process.env.SHOTS}/${name}.png`, fullPage: true }); };

// 2. Real saves, made by the games at the old address, and nothing at the new one.
for (const url of [SWITCHYARD, SUNHOUSE]) {
  const start = `${nameOf(url.split('/')[1])}.`;
  const v = await visitor();
  v.moved = false;
  await v.go(OLD + BASE + dated(url));
  for (let i = 0; i < 12; i++) { await v.page.mouse.click(40 + (i * 97) % 320, 120 + (i * 173) % 640); await v.page.waitForTimeout(100); }
  await v.write(OLD, { 'deeproot.progress': '7', 'somebody.else': 'not ours' });
  await v.page.goto('about:blank');
  const before = await v.read(OLD);
  v.moved = true;
  await v.go(`${OLD}${BASE}${dated(url)}?a=1#b`);
  ok(isAsked(v) && /old address:$/.test(await v.page.innerText('#text')), `${start} the player is asked`, v.page.url().slice(0, 120));
  const listed = await v.page.innerText('#list');
  ok(/Deeproot/.test(listed) && new RegExp(start.slice(0, -1), 'i').test(listed), `${start} both games are named`, listed);
  ok(JSON.stringify(await v.read(NEW)) === '{}', `${start} nothing is stored before the answer, and no game runs`);
  v.still = true;
  await yes(v, `${NEW}${url}?a=1#b`);
  ok(v.page.url() === `${NEW}${url}?a=1#b`, `${start} then the game, with the address's own ending`);
  const after = await v.read(NEW);
  ok(Object.keys(JSON.parse(only(before, start))).length > 0 && only(after, start) === only(before, start), `${start} the whole save came along`, JSON.stringify({ before, after }).slice(0, 400));
  ok(after['deeproot.progress'] === '7', `${start} and the other game's, with the same yes`);
  ok(!JSON.stringify(after).includes('not ours'), `${start} keys that are not a game's stay behind`);
  ok(JSON.stringify(await v.read(OLD)) === JSON.stringify(before), `${start} nothing changed at the old address`);

  // Playing on at the new address, then the old address again.
  v.still = false;
  await v.go(NEW + url);
  await v.page.goto('about:blank');
  await v.write(NEW, { [`${start}best-of-check`]: 'played on' });
  const on = await v.read(NEW);
  v.still = true;
  await v.go(OLD + BASE + dated(url));
  ok(v.page.url() === NEW + url, `${start} the old address again: straight to the game`, v.page.url().slice(0, 120));
  ok(only(await v.read(NEW), start) === only(on, start), `${start} and what was played since is untouched`);
  await v.context.close();
}

// 3. Both addresses have a save.
const A = { 'switchyard.best2.tunnel': '9', 'switchyard.career': '{"shifts":12,"wins":2}', 'switchyard.shift': '{"seed":"old","leg":3}' };
const B = { 'switchyard.career': '{"shifts":1,"wins":0}', 'switchyard.shift': '{"seed":"new","leg":0}' };
const plays = async (v) => only(await v.read(NEW), 'switchyard.');
for (const viewport of SIZES) {
  const at = `both, ${viewport.width}:`;
  const v = await visitor(viewport);
  await v.write(OLD, { ...A, 'rampworks.best': '{"hill":4,"pass":2}' }); await v.write(NEW, B);
  await v.go(OLD + BASE + dated(SWITCHYARD));
  await v.page.waitForTimeout(2000);
  ok(isAsked(v) && JSON.stringify(await v.read(NEW)) === JSON.stringify(B), `${at} asked, nothing stored, and the game does not play on behind the question`);
  const words = await v.page.innerText('main');
  ok(/12 shifts played, 2 won, a shift on yard 4/.test(words) && /Replaces the one here: 1 shift played/.test(words) && /hill 4/.test(words), `${at} how far each save is`, words);
  const sizes = await v.page.$$eval('button', (bs) => bs.map((b) => b.getBoundingClientRect().height));
  ok(sizes.length === 2 && sizes.every((h) => h >= 44), `${at} two buttons, big enough`);
  await shot(v, `question-${viewport.width}`);
  v.still = true;
  await yes(v, NEW + SWITCHYARD);
  ok(await plays(v) === JSON.stringify(A), `${at} yes: the old save, whole`);
  await v.go(OLD + BASE + dated(SWITCHYARD));
  ok(v.page.url() === NEW + SWITCHYARD, `${at} not asked a second time`);
  await v.write(NEW, { 'switchyard.shift': '{"seed":"later","leg":5}' });
  const later = await plays(v);
  v.still = false;
  await v.go(`${NEW}/`);
  await v.page.click('text=Saved games');
  await v.page.waitForURL(`${NEW}/saves/`);
  await v.page.waitForSelector('text=In play');
  await shot(v, `kept-${viewport.width}`);
  await v.page.click('button:has-text("1 shift played")');
  ok(await plays(v) === JSON.stringify(B), `${at} the front page leads to the one that was replaced, and it comes back whole`);
  await v.page.click('button:has-text("on yard 6")');
  ok(await plays(v) === later, `${at} and the other way again, with what was played since`);
  await v.context.close();
}
{
  const v = await visitor();
  v.still = true;
  await v.write(OLD, A); await v.write(NEW, B);
  await v.go(OLD + BASE + dated(SWITCHYARD));
  await no(v, NEW + SWITCHYARD);
  ok(await plays(v) === JSON.stringify(B) && !('moved.aside.switchyard' in await v.read(NEW)), 'no: what was here stays, and nothing came in');
  await v.go(OLD + BASE + dated(SWITCHYARD));
  ok(v.page.url() === NEW + SWITCHYARD, 'no: not asked again');
  await v.go(`${NEW}/saves/`);
  await v.page.click('text=Ask me again');
  await v.go(OLD + BASE + dated(SWITCHYARD));
  ok(isAsked(v), 'no: unless the player wants to be');
  await no(v, NEW + SWITCHYARD);
  await v.write(OLD, { 'switchyard.best2.tunnel': '10' });
  await v.go(OLD + BASE + dated(SWITCHYARD));
  ok(isAsked(v), 'no: a save that has changed is a new question');
  await v.context.close();
}
{
  const v = await visitor();
  v.still = true;
  await v.write(OLD, A); await v.write(NEW, A);
  await v.go(OLD + BASE + dated(SWITCHYARD));
  ok(v.page.url() === NEW + SWITCHYARD, 'the same save at both: no question');
  await v.context.close();
  const w = await visitor();
  await w.write(OLD, { 'switchyard.sound': 'on', 'switchyard.yard-now': '' });
  w.still = true;
  await w.go(OLD + BASE + dated(SWITCHYARD));
  ok(w.page.url() === NEW + SWITCHYARD, 'only a sound setting at the old address: no question');
  await w.context.close();
}

{
  // The same question in two tabs, with different answers.
  const v = await visitor();
  v.still = true;
  await v.write(OLD, { ...A, 'sunhouse.sound': 'on', 'rampworks.sound': 'on' }); await v.write(NEW, { ...B, 'rampworks.best': '{"hill":1}' });
  const ask = async () => { const page = await v.context.newPage(); await page.goto(`${OLD}${BASE}${dated(SWITCHYARD)}?t=10:30+1`).catch(() => {}); await page.waitForSelector('text=Yes, bring them'); return page; };
  const [one, two, three] = [await ask(), await ask(), await ask()];
  await one.reload(); await one.waitForSelector('text=Yes, bring them');
  ok(/old address:$/.test(await one.innerText('#text')), 'reloaded: still said to come from the old address');
  await one.goto(`${NEW}/saves/${sent({ switchyard: { 'switchyard.shift': '{"seed":"x"}' } })}`); await one.waitForSelector('text=Yes, bring them');
  ok(/^These came with the link/.test(await one.innerText('#text')), 'another link in the same tab is not');
  await two.click('text=No, leave them'); await two.waitForURL(`${NEW}${SWITCHYARD}?t=10:30+1`);
  ok(await plays(v) === JSON.stringify(B), 'two tabs: a no in one, back in the game with its whole address');
  await three.click('text=Yes, bring them'); await three.waitForURL(`${NEW}${SWITCHYARD}?t=10:30+1`);
  const now = await v.read(NEW);
  ok(await plays(v) === JSON.stringify(A), 'two tabs: then a yes in the other, and the save is here');
  ok(now['sunhouse.sound'] === 'on' && !('rampworks.sound' in now), 'settings come with a yes, where the game had nothing here');
  await v.go(OLD + BASE + dated(SWITCHYARD));
  ok(v.page.url() === NEW + SWITCHYARD, 'two tabs: answered now');
  await v.context.close();
  for (const back of ['//example.com', '/\\example.com', '/%09/example.com', 'https://example.com', 'javascript:alert(1)']) {
    const w = await visitor();
    w.still = true;
    await w.go(`${NEW}/saves/?back=${back}${sent({ switchyard: A })}`);
    await no(w, (url) => url.pathname !== '/saves/');
    ok(w.page.url() === `${NEW}/`, `back to ${back} leads to the front page`, w.page.url());
    await w.context.close();
  }
}

{
  // A yes is about what the page showed, and nothing else.
  const shifts = (n) => ({ 'switchyard.career': `{"shifts":${n},"wins":0}` });
  const glass = { 'sunhouse.wins.v4': '[1]' };
  const game = async (v, start) => only(await v.read(NEW), start);
  const open = async (v, saves) => { const page = await v.context.newPage(); await page.goto(`${NEW}/saves/${sent(saves)}`); await page.waitForSelector('text=Yes, bring them'); return page; };
  const press = async (page, label) => { await page.click(`text=${label}`); await page.waitForTimeout(400); };
  const asks = async (page) => await page.locator('text=Yes, bring them').count() === 1;
  const names = (page) => page.locator('#list b').allInnerTexts().then((t) => t.join());

  // A no, then played on here, then a yes to a question about another game.
  const v = await visitor();
  v.still = true;
  await v.write(NEW, shifts(1));
  await v.write(OLD, shifts(3));
  await v.go(OLD + BASE + dated(SWITCHYARD));
  await no(v, NEW + SWITCHYARD);
  await v.write(NEW, shifts(50));
  await v.write(OLD, glass);
  await v.go(OLD + BASE + dated(SUNHOUSE));
  ok(await names(v.page) === 'Sunhouse', 'after a no to Switchyard, only Sunhouse is asked about');
  await yes(v, NEW + SUNHOUSE);
  ok(await game(v, 'switchyard.') === JSON.stringify(shifts(50)), 'a yes to Sunhouse leaves Switchyard alone', await game(v, 'switchyard.'));
  ok(await game(v, 'sunhouse.') === JSON.stringify(glass), 'and brings Sunhouse');
  await v.context.close();

  // The same with a stranger's link.
  const w = await visitor();
  w.still = true;
  await w.write(NEW, shifts(50));
  await press(await open(w, { switchyard: shifts(3) }), 'No, leave them');
  const lure = await open(w, { switchyard: shifts(3), rampworks: { 'rampworks.best': '{"hill":4}' }, sunhouse: { 'sunhouse.sound': 'on' } });
  ok(await names(lure) === 'Rampworks' && /settings such as sound come too: Sunhouse\./.test(await lure.innerText('#list')), 'a link: what is asked about is named, settings too');
  await press(lure, 'Yes, bring them');
  ok(await game(w, 'switchyard.') === JSON.stringify(shifts(50)), 'a link: a save that got a no stays out', await game(w, 'switchyard.'));
  ok(await game(w, 'rampworks.') === '{"rampworks.best":"{\\"hill\\":4}"}', 'a link: the one that was named is here', await game(w, 'rampworks.'));
  await w.context.close();

  // Two tabs with different saves for the same game.
  const x = await visitor();
  x.still = true;
  await x.write(NEW, shifts(1));
  const [one, two] = [await open(x, { switchyard: shifts(3) }), await open(x, { switchyard: shifts(7), sunhouse: glass })];
  await press(one, 'Yes, bring them');
  const spot = await two.locator('text=Yes, bring them').boundingBox();
  await two.waitForTimeout(1200); // ready by now
  await two.mouse.click(spot.x + 40, spot.y + 26);
  await two.waitForTimeout(60);
  const next = await two.locator('text=Yes, bring them').boundingBox(); // where the page has it now
  await two.mouse.click(next.x + 40, next.y + 26);
  await two.waitForTimeout(400);
  ok(await asks(two) && await game(x, 'switchyard.') === JSON.stringify(shifts(3)) && await game(x, 'sunhouse.') === '{}', 'two saves for one game: a double tap on the second yes changes nothing and asks again');
  ok(/^Nothing was changed yet/.test(await two.innerText('#text')) && /Replaces the one here: 3 shifts/.test(await two.innerText('#list')), 'and names the save that is here now', await two.innerText('#list'));
  await shot({ page: two }, 'again-390');
  await press(two, 'Yes, bring them');
  ok(!await asks(two) && await game(x, 'switchyard.') === JSON.stringify(shifts(7)) && await game(x, 'sunhouse.') === JSON.stringify(glass), 'then a yes brings what is shown');
  const kept = JSON.parse((await x.read(NEW))['moved.aside.switchyard']).map((k) => JSON.parse(k.save['switchyard.career']).shifts);
  ok([1, 3, 7].every((n) => kept.includes(n)), 'and all three saves are kept', kept.join());

  // Played on here while the question was open; and a yes in two tabs with play in between.
  const [late, again] = [await open(x, { switchyard: shifts(9) }), await open(x, { switchyard: shifts(9) })];
  await x.write(NEW, { ...(await x.read(NEW)), ...shifts(8) });
  await press(late, 'Yes, bring them');
  ok(await asks(late) && await game(x, 'switchyard.') === JSON.stringify(shifts(8)), 'played on meanwhile: asked again');
  await press(late, 'Yes, bring them');
  await x.write(NEW, { ...(await x.read(NEW)), ...shifts(10) });
  await press(again, 'Yes, bring them');
  ok(!await asks(again) && await game(x, 'switchyard.') === JSON.stringify(shifts(10)), 'a yes in two tabs: what was played in between stays');
  ok(/^Switchyard: already brought here/.test(await again.innerText('#text')), 'and the page says so', await again.innerText('#text'));

  // Came through another tab and was swapped back; then a yes to the question that was still open.
  const back = await x.context.newPage();
  await back.goto(`${NEW}/saves/?back=${SWITCHYARD}${sent({ switchyard: shifts(20), rampworks: { 'rampworks.best': '{"hill":4}' } })}`);
  await press(await open(x, { switchyard: shifts(20) }), 'Yes, bring them');
  const shelf = await x.context.newPage();
  await shelf.goto(`${NEW}/saves/`);
  await press(shelf, 'Swap to: 10 shifts');
  await press(back, 'Yes, bring them');
  ok(await game(x, 'switchyard.') === JSON.stringify(shifts(10)) && await game(x, 'rampworks.') !== '{}', 'swapped back, then a late yes: left alone, and the other game comes');
  ok(/^Switchyard: already brought here/.test(await back.innerText('#text')) && await back.locator('text=Swap to: 20 shifts').count() === 1, 'the page says so, with the swap at hand');
  await shot({ page: back }, 'late-390');
  await press(back, 'Back to the game');
  ok(new URL(back.url()).pathname === SWITCHYARD, 'and leads back to the game', back.url());
  await x.context.close();
}

// 4. Browsers that keep nothing, or have no room.
{
  const block = (origin) => `if (location.origin === '${origin}') Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });`;
  for (const origin of [OLD, NEW]) {
    const v = await visitor(SIZES[0], block(origin));
    if (origin === NEW) await v.write(OLD, A);
    const wrong = [];
    v.page.on('pageerror', (e) => wrong.push(e.message));
    await v.go(OLD + BASE + dated(SWITCHYARD));
    await v.page.waitForTimeout(800);
    ok(v.page.url() === NEW + SWITCHYARD && wrong.length === 0, `no storage at ${origin}: the game still opens`, `${v.page.url().slice(0, 100)} ${wrong}`);
    await v.context.close();
  }
  for (const [what, own] of [['no save here', {}], ['a save here', B]]) {
    const v = await visitor();
    v.still = true;
    await v.write(OLD, { ...A, 'switchyard.yard-now': 'x'.repeat(40000) });
    await v.write(NEW, own);
    await v.at(NEW, () => { let n = 1 << 20; let i = 0; while (n) { try { localStorage.setItem(`fill${i}`, 'x'.repeat(n)); i++; } catch { n >>= 1; } } });
    await v.go(OLD + BASE + dated(SWITCHYARD));
    await v.page.click('text=Yes, bring them');
    ok(/Nothing was changed/.test(await v.page.innerText('#text')) && await plays(v) === JSON.stringify(own), `full, ${what}: told, and nothing changed`);
    await v.at(NEW, () => { for (const k of Object.keys(localStorage)) if (k.startsWith('fill')) localStorage.removeItem(k); });
    await yes(v, NEW + SWITCHYARD);
    ok(JSON.parse(await plays(v))['switchyard.shift'] === A['switchyard.shift'], `full, ${what}: with room again, yes works`);
    await v.context.close();
  }
  const v = await visitor();
  v.still = true;
  await v.write(OLD, A);
  await v.at(NEW, () => { let n = 1 << 20; let i = 0; while (n) { try { localStorage.setItem(`fill${i}`, 'x'.repeat(n)); i++; } catch { n >>= 1; } } });
  await v.go(OLD + BASE + dated(SWITCHYARD));
  await no(v, NEW + SWITCHYARD);
  ok(v.page.url() === NEW + SWITCHYARD, 'full: no still leads to the game');
  await v.context.close();
}
{
  const v = await visitor(SIZES[0], `if (location.origin === '${NEW}') { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, x) { if (k === 'switchyard.shift' && x.includes('old')) throw new Error('full'); return set.call(this, k, x); }; }`);
  v.still = true;
  await v.write(OLD, { ...A, 'deeproot.progress': '7' }); await v.write(NEW, B);
  await v.go(OLD + BASE + dated(SWITCHYARD));
  await v.page.click('text=Yes, bring them');
  ok(/Nothing was changed/.test(await v.page.innerText('#text')) && JSON.stringify(await v.read(NEW)) === JSON.stringify(B), 'a yes that fails half way leaves everything as it was');
  await v.context.close();
}

// 5. Links made by somebody else, damaged or not.
{
  const X = (n) => ({ switchyard: { 'switchyard.shift': `{"seed":"x${n}"}` } });
  const v = await visitor();
  v.still = true;
  await v.write(NEW, B);
  const here = JSON.stringify(B);
  for (const bad of ['', '%%%', 'e30', pack({ v: 1, saves: { switchyard: 'x', __proto__x: {}, nobody: { a: 'b' } } }), pack({ v: 1, saves: { switchyard: { 'sunhouse.run.v4': 'x', 'moved.answered': 'x', 'switchyard.shift': 5 } } })]) {
    await v.go(`${NEW}/`); await v.go(`${NEW}${SWITCHYARD}#save=${bad}`);
    ok(v.page.url() === NEW + SWITCHYARD && JSON.stringify(await v.read(NEW)) === here, `damaged address "${bad.slice(0, 12)}": cleaned, nothing taken`, v.page.url());
  }
  for (const [way, link] of [['a game page', `${NEW}${SWITCHYARD}`], ['the front page', `${NEW}/`], ['the page that asks', `${NEW}/saves/`]]) {
    await v.go('about:blank'); await v.go(link + sent(X(0)));
    ok(isAsked(v) && /^These came with the link/.test(await v.page.innerText('#text')) && JSON.stringify(await v.read(NEW)) === here, `a made-up save to ${way}: asked with a warning, nothing stored`);
  }
  await v.go('about:blank'); await v.go(`${OLD}${BASE}${dated(SWITCHYARD)}${sent(X(0))}`);
  ok(v.page.url() === NEW + SWITCHYARD && JSON.stringify(await v.read(NEW)) === here, 'a made-up save through the old address is dropped there', v.page.url().slice(0, 120));
  for (let i = 1; i <= 12; i++) { await v.go('about:blank'); await v.go(`${NEW}${SWITCHYARD}${sent({ switchyard: { 'switchyard.shift': `${i}`.repeat(50000) } })}`); }
  ok(JSON.stringify(await v.read(NEW)) === here, 'many big links: nothing stored');
  await v.go('about:blank'); await v.go(`${NEW}${SWITCHYARD}${sent({ switchyard: { 'switchyard.shift': 'x'.repeat(150000) } })}`);
  ok(v.page.url() === NEW + SWITCHYARD && JSON.stringify(await v.read(NEW)) === here, 'one past the limit: thrown away, not asked about');

  // The player's own save is still on its way while all of that happens.
  await v.write(OLD, A);
  await v.go(OLD + BASE + dated(SWITCHYARD));
  await v.go('about:blank'); await v.go(`${NEW}${SWITCHYARD}${sent(X(1))}`);
  await no(v, NEW + SWITCHYARD);
  await v.go(OLD + BASE + dated(SWITCHYARD));
  ok(isAsked(v) && /old address:$/.test(await v.page.innerText('#text')), "a link in between: the player's own save is still asked about");
  await yes(v, NEW + SWITCHYARD);
  ok(await plays(v) === JSON.stringify(A), 'and comes in whole');
  await v.go('about:blank'); await v.go(`${NEW}${SWITCHYARD}${sent(X(2))}`);
  await yes(v, NEW + SWITCHYARD);
  await v.go(`${NEW}/saves/`);
  await v.page.click('button:has-text("12 shifts")');
  ok(await plays(v) === JSON.stringify(A), 'even a yes to a made-up save can be undone');
  await v.context.close();

  const big = await visitor();
  big.still = true;
  await big.write(OLD, { 'switchyard.shift': 'x'.repeat(200000), 'sunhouse.run.v4': 'small' });
  await big.go(OLD + BASE + dated(SWITCHYARD));
  ok(big.page.url().startsWith(OLD) && /too big to go along. It stays/.test(await big.page.innerText('#text')), 'a save too big to carry: told, not forwarded without it');
  await big.go(OLD + BASE + dated(SUNHOUSE));
  ok(big.page.url().startsWith(OLD) && /open each game/.test(await big.page.innerText('#text')), 'another game: told that only its own goes along');
  await big.page.click('#go'); await big.page.waitForURL(`${NEW}/saves/**`);
  await yes(big, NEW + SUNHOUSE);
  ok((await big.read(NEW))['sunhouse.run.v4'] === 'small', 'and it does');
  await big.context.close();
}

// 6. The dated names still work at the new address, and bring what is after them.
for (const folder of folders.filter((f) => f !== nameOf(f))) {
  const got = await fetch(`${image.replace(/\/$/, '')}/${folder}/index.html?a=1`, { redirect: 'manual' });
  ok(got.status === 301 && got.headers.get('location') === `/${nameOf(folder)}/index.html?a=1`, `/${folder}/ forwards to its short name`, `${got.status} ${got.headers.get('location')}`);
}
{
  const got = await fetch(`${image.replace(/\/$/, '')}/2026-12-07-/example.com/`, { redirect: 'manual' });
  ok(got.status === 404, 'a made-up dated address leads nowhere else', `${got.status} ${got.headers.get('location')}`);
  // Straight to the image: a redirect answered from here would not be followed.
  const v = await visitor();
  const at = new URL(image).origin;
  const save = sent({ switchyard: A });
  await v.go(`${at}${dated(SWITCHYARD)}?a=1${save}`);
  await v.page.waitForURL(`${at}/saves/**`, { timeout: 5000 }).catch(() => {});
  ok(v.page.url() === `${at}/saves/?back=${encodeURIComponent(`${SWITCHYARD}?a=1`)}${save}`, 'a save sent to a dated address arrives at the short one', v.page.url().slice(0, 100));
  await yes(v, `${at}${SWITCHYARD}?a=1`);
  ok(await v.page.evaluate(() => localStorage.getItem('switchyard.best2.tunnel')) === '9', 'and is the game\'s own after a yes');
  await v.go(`${NEW}/`);
  const links = await v.page.$$eval('li a', (as) => as.map((a) => a.pathname));
  ok(links.length === folders.filter((f) => f !== nameOf(f)).length + 1 && links.includes(VIM) && links.every((l) => pages.includes(l)), 'the front door leads to every game', JSON.stringify(links));
  await v.context.close();
}

// 7. Every old page has its forward, and one that never was goes along too.
for (const at of ['/', '/crew/', '/crew/design/docs.html', '/not-a-page/']) {
  const v = await visitor();
  await v.go(OLD + BASE + at);
  ok(v.page.url() === NEW + at, `${at} forwards to itself`, v.page.url());
  await v.context.close();
}

// 8. Vim Quest plays, its saves are its own, and it goes on where it was left.
for (const [page, key] of [[VIM, 'vim-quest.maze'], [`${VIM}levels.html`, 'vim-quest.levels']]) {
  const v = await visitor();
  await v.go(NEW + page);
  const title = await v.page.innerText('#app');
  await v.page.keyboard.press('Enter');
  for (let i = 0; i < 3; i++) { await v.page.keyboard.press('l'); await v.page.waitForTimeout(150); }
  ok(await v.page.innerText('#app') !== title, `${page} starts and takes keys`);
  if (key === 'vim-quest.maze') {
    const save = (await v.read(NEW))[key];
    ok(save !== undefined, `${page} keeps its save as ${key}`);
    v.still = true;
    await v.go(`${NEW}/`); await v.go(`${NEW}${page}${sent({ 'vim-quest': { [key]: 'another' } })}`);
    const listed = await v.page.innerText('#list');
    ok(/Vim Quest/.test(listed) && /1 area of the maze seen/.test(listed), `${page} is among the games with saves`, listed);
    await yes(v, NEW + page);
    await v.go(`${NEW}/saves/`);
    await v.page.click('button:has-text("Swap to")');
    ok((await v.read(NEW))[key] === save, `${page} and a replaced save comes back whole`);
  }
  await v.context.close();
}

await browser.close();
console.log(failed ? `${failed} failed` : 'all ok');
process.exit(failed ? 1 : 0);
