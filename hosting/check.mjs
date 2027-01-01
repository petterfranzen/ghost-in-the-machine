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
const SWITCHYARD = '/2026-12-07-switchyard/';
const SUNHOUSE = '/2026-12-06-sunhouse/';
const DEEPROOT = '/2026-11-24-deeproot/';

// 1. Every page loads under the headers of the image, and keeps only keys that will travel.
const folders = fs.readdirSync(plain).filter((f) => fs.existsSync(path.join(plain, f, 'index.html'))).sort();
const pages = ['/', ...folders.map((f) => `/${f}/`), '/crew/design/', '/crew/design/docs.html', '/crew/design/slides.html', '/crew/design/dashboard.html', '/crew/avatars/', '/saves/'];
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
    for (let i = 0; i < 10; i++) await v.page.mouse.click(40 + (i * 97) % (viewport.width - 80), 120 + (i * 173) % (viewport.height - 200));
    await v.page.waitForTimeout(300);
    const drawn = await v.page.evaluate(() => document.body.innerText.trim().length > 0 || document.querySelector('canvas, svg, img') !== null);
    const starts = SAVES[nameOf(url.split('/')[1] ?? '')] ?? [];
    const strays = Object.keys(await v.read(NEW)).filter((k) => !starts.some((s) => k.startsWith(s)));
    ok(drawn && wrong.length === 0 && strays.length === 0, `${url} at ${viewport.width}`, JSON.stringify({ drawn, wrong: wrong.slice(0, 3), strays }) + (strays.length ? ' (start its storage keys with its own name, or add it to hosting/saves.json)' : ''));
    await v.context.close();
  }
}));

// 2. Real saves, made by the games at the old address.
for (const url of [SWITCHYARD, SUNHOUSE]) {
  const start = `${nameOf(url.split('/')[1])}.`;
  const v = await visitor();
  v.moved = false;
  await v.go(OLD + BASE + url);
  for (let i = 0; i < 12; i++) { await v.page.mouse.click(40 + (i * 97) % 320, 120 + (i * 173) % 640); await v.page.waitForTimeout(100); }
  await v.write(OLD, { 'deeproot.progress': '7', 'somebody.else': 'not ours' });
  await v.page.goto('about:blank');
  const before = await v.read(OLD);
  v.moved = true; v.still = true;
  await v.go(`${OLD}${BASE}${url}?a=1#b`);
  ok(v.page.url() === `${NEW}${url}?a=1#b`, `${start} the address is the new one, clean, with its own ending`, v.page.url().slice(0, 120));
  const after = await v.read(NEW);
  ok(Object.keys(JSON.parse(only(before, start))).length > 0 && only(after, start) === only(before, start), `${start} the whole save came along`, JSON.stringify({ before, after }).slice(0, 400));
  ok(!('somebody.else' in after) && !JSON.stringify(after).includes('not ours'), `${start} keys that are not a game's stay behind`);
  ok(!('deeproot.progress' in after) && 'moved.deeproot' in after, `${start} another game's save waits for that game`);
  ok(JSON.stringify(await v.read(OLD)) === JSON.stringify(before), `${start} nothing changed at the old address`);
  await v.go(NEW + DEEPROOT);
  ok((await v.read(NEW))['deeproot.progress'] === '7', `${start} and is let in when that game is opened`);

  // Playing on at the new address, then the old address again.
  v.still = false;
  await v.go(NEW + url);
  await v.page.goto('about:blank');
  await v.write(NEW, { [`${start}best-of-check`]: 'played on' });
  const on = await v.read(NEW);
  v.still = true;
  await v.go(OLD + BASE + url);
  ok(v.page.url() === NEW + url, `${start} the old address again: straight to the game`, v.page.url().slice(0, 120));
  ok(only(await v.read(NEW), start) === only(on, start), `${start} and what was played since is untouched`);
  await v.context.close();
}

// 3. Both addresses have a save.
const A = { 'switchyard.career': '{"old":1}', 'switchyard.shift': 'old shift', 'switchyard.best2.tunnel': '9' };
const B = { 'switchyard.career': '{"new":1}', 'switchyard.shift': 'new shift' };
for (const pick of ['here', 'arrived']) {
  const v = await visitor(pick === 'here' ? SIZES[0] : SIZES[1]);
  v.still = true;
  await v.write(OLD, A); await v.write(NEW, B);
  await v.go(OLD + BASE + SWITCHYARD);
  ok(v.page.url().startsWith(`${NEW}/saves/`), `both, ${pick}: the player is asked`, v.page.url().slice(0, 120));
  ok(only(await v.read(NEW), 'switchyard.') === JSON.stringify(B), `both, ${pick}: nothing changes before the answer`);
  await v.go(NEW + SWITCHYARD);
  ok(v.page.url().startsWith(`${NEW}/saves/`), `both, ${pick}: leaving without an answer asks again`);
  if (process.env.SHOTS) await v.page.screenshot({ path: `${process.env.SHOTS}/saves-${pick}.png` });
  const sizes = await v.page.$$eval('button', (bs) => bs.map((b) => b.getBoundingClientRect().height));
  ok(sizes.length === 2 && sizes.every((h) => h >= 44), `both, ${pick}: two buttons, big enough`);
  await v.page.click(pick === 'here' ? 'button:nth-of-type(1)' : 'button:nth-of-type(2)');
  await v.page.waitForURL(NEW + SWITCHYARD);
  const sorted = (o) => JSON.stringify(Object.fromEntries(Object.entries(o).sort()));
  const [has, other] = pick === 'here' ? [B, A] : [A, B];
  ok(only(await v.read(NEW), 'switchyard.') === sorted(has), `both, ${pick}: it is the save that was picked, whole`);
  await v.go(OLD + BASE + SWITCHYARD);
  ok(v.page.url() === NEW + SWITCHYARD, `both, ${pick}: not asked a second time`);
  await v.go(`${NEW}/`);
  await v.go(`${NEW}${SWITCHYARD}#other-save`);
  await v.page.click('button:nth-of-type(2)');
  await v.page.waitForURL(NEW + SWITCHYARD);
  ok(only(await v.read(NEW), 'switchyard.') === sorted(other), `both, ${pick}: #other-save brings the other one back`);
  await v.context.close();
}
{
  const v = await visitor();
  v.still = true;
  await v.write(OLD, A); await v.write(NEW, { 'switchyard.sound': 'on', 'switchyard.yard-now': '' });
  await v.go(OLD + BASE + SWITCHYARD);
  ok(v.page.url() === NEW + SWITCHYARD && (await v.read(NEW))['switchyard.shift'] === 'old shift', 'only a sound setting here: the save comes in without a question');
  await v.context.close();
}

// 4. Browsers that keep nothing, or have no room.
{
  const block = (origin) => `if (location.origin === '${origin}') Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });`;
  for (const origin of [OLD, NEW]) {
    const v = await visitor(SIZES[0], block(origin));
    const wrong = [];
    v.page.on('pageerror', (e) => wrong.push(e.message));
    await v.go(OLD + BASE + SWITCHYARD);
    await v.page.waitForTimeout(800);
    ok(v.page.url().startsWith(NEW + SWITCHYARD) && wrong.length === 0, `no storage at ${origin}: the game still opens`, `${v.page.url().slice(0, 100)} ${wrong}`);
    await v.context.close();
  }
  for (const [what, own] of [['no save here', {}], ['a save here', B]]) {
    const v = await visitor();
    v.still = true;
    await v.write(OLD, { ...A, 'switchyard.yard-now': 'x'.repeat(40000) });
    await v.write(NEW, own);
    await v.at(NEW, () => { let n = 1 << 20; let i = 0; while (n > 8) { try { localStorage.setItem(`fill${i}`, 'x'.repeat(n)); i++; } catch { n >>= 1; } } });
    await v.go(OLD + BASE + SWITCHYARD);
    ok(v.page.url().startsWith(`${NEW}${SWITCHYARD}#save=`), `full, ${what}: the save stays in the address`);
    ok(only(await v.read(NEW), 'switchyard.') === JSON.stringify(own), `full, ${what}: what was here is untouched`);
    await v.at(NEW, () => { for (const k of Object.keys(localStorage)) if (k.startsWith('fill')) localStorage.removeItem(k); });
    await v.page.reload(); await v.page.waitForTimeout(500);
    if (Object.keys(own).length) ok(v.page.url().startsWith(`${NEW}/saves/`), `full, ${what}: with room again, the player is asked`, v.page.url().slice(0, 100));
    else ok((await v.read(NEW))['switchyard.shift'] === 'old shift' && v.page.url() === NEW + SWITCHYARD, `full, ${what}: with room again, it comes in`);
    await v.context.close();
  }
}

// Room for the shelf but not for the game: what was here is put back.
{
  const v = await visitor(SIZES[0], `if (location.origin === '${NEW}') { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, x) { if (k === 'switchyard.shift' && x === 'old shift') throw new Error('full'); return set.call(this, k, x); }; }`);
  v.still = true;
  await v.write(OLD, A); await v.write(NEW, B);
  await v.go(OLD + BASE + SWITCHYARD);
  await v.page.click('button:nth-of-type(2)');
  ok(/Nothing was changed/.test(await v.page.innerText('#text')) && only(await v.read(NEW), 'switchyard.') === JSON.stringify(B), 'a swap that fails half way leaves the save that was here');
  await v.context.close();
}

// 5. Addresses that are damaged, made up, or too long.
{
  const pack = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const v = await visitor();
  v.still = true;
  await v.write(NEW, B);
  for (const bad of ['', '%%%', 'e30', pack({ v: 1, saves: { switchyard: 'x', __proto__x: {}, nobody: { a: 'b' } } }), pack({ v: 1, saves: { switchyard: { 'sunhouse.run.v4': 'x', 'moved.switchyard': 'x', 'switchyard.shift': 5 } } })]) {
    await v.go(`${NEW}/`); await v.go(`${NEW}${SWITCHYARD}#save=${bad}`);
    ok(v.page.url() === NEW + SWITCHYARD && JSON.stringify(await v.read(NEW)) === JSON.stringify(B), `damaged address "${bad.slice(0, 12)}": cleaned, nothing taken`, v.page.url());
  }
  await v.context.close();
  const w = await visitor();
  w.still = true;
  await w.go(`${NEW}${SWITCHYARD}#save=${pack({ v: 1, saves: { switchyard: A } })}`);
  ok(w.page.url().startsWith(`${NEW}/saves/`) && !('switchyard.shift' in await w.read(NEW)), 'a save in a link from somewhere else is never let in without asking');
  await w.context.close();
  const big = await visitor();
  big.still = true;
  await big.write(OLD, { 'switchyard.shift': 'x'.repeat(900000), 'sunhouse.run.v4': 'small' });
  await big.go(OLD + BASE + SWITCHYARD);
  ok(big.page.url().startsWith(OLD) && /too big/.test(await big.page.innerText('#text')), 'a save too big to carry: told, not forwarded without it');
  await big.go(OLD + BASE + SUNHOUSE);
  ok((await big.read(NEW))['sunhouse.run.v4'] === 'small', 'and the other games still bring theirs');
  await big.context.close();
}

// 6. Every old page has its forward, and one that never was goes along too.
for (const at of ['/', '/crew/', '/crew/design/docs.html', '/not-a-page/']) {
  const v = await visitor();
  await v.go(OLD + BASE + at);
  ok(v.page.url() === NEW + at, `${at} forwards to itself`, v.page.url());
  await v.context.close();
}

await browser.close();
console.log(failed ? `${failed} failed` : 'all ok');
process.exit(failed ? 1 : 0);
