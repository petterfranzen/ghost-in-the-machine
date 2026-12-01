// Browser smoke check for Moonmoth. Run against a served dist/:
//   NODE_PATH=/usr/local/lib/node_modules node tools/check.cjs http://127.0.0.1:PORT
const { chromium } = require('playwright');

const BASE = process.argv[2] || 'http://127.0.0.1:8175';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
const fail = (m) => { failures += 1; console.log('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);

async function state(page) { return page.evaluate(() => window.Moonmoth.read()); }

async function noLoadErrors(page, label) {
  const bad = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bad.push(`console ${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => bad.push(`pageerror: ${e.message}`));
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('file:')) bad.push(`external request ${u}`);
  });
  page.on('requestfailed', (r) => bad.push(`request failed ${r.url()}`));
  // Call again after interacting to cover the console since load, too.
  return (as = label) => {
    if (bad.length) fail(`${as}: ${bad.slice(0, 6).join(' | ')}`);
    else ok(`${as}: quiet console, no external requests`);
  };
}

async function noScroll(page) {
  const s = await page.evaluate(() => ({
    w: document.documentElement.scrollWidth, iw: window.innerWidth,
    h: document.documentElement.scrollHeight, ih: window.innerHeight,
  }));
  if (s.w > s.iw || s.h > s.ih) fail(`page scrolls (${s.w}x${s.h} vs ${s.iw}x${s.ih})`);
  else ok('no page scroll');
}

async function textSizes(page) {
  const sizes = await page.evaluate(() => {
    const ids = ['level', 'goal', 'hint', 'note'];
    return ids.map((id) => [id, parseFloat(getComputedStyle(document.getElementById(id)).fontSize)]);
  });
  const small = sizes.filter(([, s]) => s < 16);
  if (small.length) fail(`text under 16px: ${small.map(([i, s]) => `${i}=${s}`).join(', ')}`);
  else ok('all HUD text >= 16px');
}

async function tapTargets(page) {
  await page.evaluate(() => document.getElementById('next'));
  const touch = await page.evaluate(() => {
    const b = document.getElementById('next');
    return { touch: getComputedStyle(b).touchAction, min: getComputedStyle(b).minHeight };
  });
  if (touch.touch !== 'manipulation') fail(`next button touch-action=${touch.touch}`);
  else ok('next button touch-action manipulation');
  const absent = await page.evaluate(() => !!document.querySelector('button[aria-pressed]'));
  if (absent) fail('found an aria-pressed control (sound toggle should not exist)');
  else ok('no sound toggle (no aria-pressed control)');
}


async function touchGuard(page) {
  const g = await page.evaluate(() => ({
    bodySelect: getComputedStyle(document.body).userSelect,
    skyTouch: getComputedStyle(document.getElementById('sky')).touchAction,
    btnTouch: getComputedStyle(document.getElementById('next')).touchAction,
  }));
  if (g.bodySelect !== 'none') fail(`body user-select=${g.bodySelect}`); else ok('body text is not selectable');
  if (g.skyTouch !== 'none') fail(`canvas touch-action=${g.skyTouch}`); else ok('canvas touch-action none');
  if (g.btnTouch !== 'manipulation') fail(`button touch-action=${g.btnTouch}`); else ok('buttons touch-action manipulation');
  const cancelled = await page.evaluate(() => {
    const el = document.getElementById('sky');
    const ev = new TouchEvent('touchstart', { bubbles: true, cancelable: true });
    el.dispatchEvent(ev);
    return ev.defaultPrevented;
  });
  if (!cancelled) fail('canvas touchstart is not cancelable (missing non-passive preventDefault)');
  else ok('canvas touchstart calls preventDefault');
}

async function touchLongPress(page, x, y, ms) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await sleep(ms);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

async function selectionAfterLongPress(page, label, pt) {
  await touchLongPress(page, pt[0], pt[1], 800);
  await sleep(60);
  const r = await page.evaluate(() => ({
    sel: String(window.getSelection() || ''),
    scale: window.visualViewport ? window.visualViewport.scale : 1,
  }));
  if (r.sel) fail(`${label}: long press selected "${r.sel}"`);
  else if (r.scale !== 1) fail(`${label}: visual viewport scale ${r.scale}`);
  else ok(`${label}: nothing selected, scale 1`);
}

async function bannerClearsRestart(page) {
  const b = await page.locator('#banner').boundingBox();
  const r = await page.locator('#restart').boundingBox();
  const ox = Math.min(b.x + b.width, r.x + r.width) - Math.max(b.x, r.x);
  const oy = Math.min(b.y + b.height, r.y + r.height) - Math.max(b.y, r.y);
  if (ox > 0 && oy > 0) fail(`banner overlaps Restart by ${Math.min(ox, oy).toFixed(0)}px`);
  else ok('banner clears the Restart button');
}

async function flyToMoon(page, label) {
  // drag-vs-tap: a quick tap is a flutter (rises), not a drag.
  const before = await state(page);
  await page.keyboard.down('ArrowUp');
  for (let i = 0; i < 90; i += 1) {
    await page.keyboard.press('Space');
    await sleep(70);
    const s = await state(page);
    if (s.completed) { await page.keyboard.up('ArrowUp'); ok(`${label}: reached the moon (y=${s.y.toFixed(2)})`); return true; }
  }
  await page.keyboard.up('ArrowUp');
  fail(`${label}: never reached the moon (y=${(await state(page)).y.toFixed(2)}, started ${before.y.toFixed(2)})`);
  return false;
}

async function fractionalTap(page) {
  const s = await state(page);
  const pt = await page.evaluate(() => window.Moonmoth.toScreen(0.5, 0.5));
  await page.mouse.click(pt[0] + 0.5, pt[1] + 0.5);
  await sleep(60);
  const after = await state(page);
  if (!Number.isFinite(after.y) || after.y < s.y) fail('fractional tap did not flutter (y did not rise)');
  else ok('fractional pointer tap flutters');
}

async function longPressHover(page) {
  const pt = await page.evaluate(() => window.Moonmoth.toScreen(0.5, 0.4));
  await page.mouse.move(pt[0], pt[1]);
  await page.mouse.down();
  await sleep(600);
  const s1 = await state(page);
  await sleep(300);
  const s2 = await state(page);
  await page.mouse.up();
  const drift = Math.hypot(s2.x - s1.x, s2.y - s1.y);
  if (drift > 0.08) fail(`long press did not hover still (drift ${drift.toFixed(3)})`);
  else ok('long press holds the moth still');
}

// Real touch input (CDP touch events, as a phone sends them): taps and drags
// on the canvas. Chromium logs an intervention warning if a handler cancels a
// non-cancelable touch, which the console check above then catches.
async function touchGestures(page) {
  const cdp = await page.context().newCDPSession(page);
  const [x, y] = await page.evaluate(() => window.Moonmoth.toScreen(0.5, 0.3));
  for (let i = 0; i < 3; i += 1) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await sleep(60);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(250);
  }
  for (let i = 0; i < 2; i += 1) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let k = 1; k <= 8; k += 1) {
      await sleep(30);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + k * 12 * (i ? -1 : 1), y: y - k * 6 }] });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(250);
  }
  await cdp.detach();
  await sleep(300);
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const report = await noLoadErrors(page, 'mobile');
  await page.goto(BASE + '/index.html', { waitUntil: 'load' });
  await sleep(400);
  report();
  await touchGestures(page);
  report('mobile after taps and drags');
  if (await page.isVisible('#banner')) fail('banner is visible before the sky is cleared');
  else ok('banner hidden until the sky is cleared');
  await noScroll(page);
  await textSizes(page);
  await fractionalTap(page);
  await longPressHover(page);
  await flyToMoon(page, 'sky 1');
  await sleep(1100);
  const s = await state(page);
  if (!s.banner || !(await page.isVisible('#banner'))) fail('banner did not appear after clearing');
  else ok('clear banner appears');
  await tapTargets(page);
  await touchGuard(page);
  const canvasPt = await page.evaluate(() => window.Moonmoth.toScreen(0.5, 0.5));
  await selectionAfterLongPress(page, 'long press on canvas', canvasPt);
  await selectionAfterLongPress(page, 'long press on HUD', [195, 40]);
  const bannerBox = await page.locator('#banner').boundingBox();
  await selectionAfterLongPress(page, 'long press on banner', [bannerBox.x + bannerBox.width / 2, bannerBox.y + 18]);
  await bannerClearsRestart(page);
  await page.click('#restart');
  await sleep(300);
  const r0 = await state(page);
  if (r0.sky !== 0 || r0.banner) fail(`restart did not return to sky 1 (sky ${r0.sky}, banner ${r0.banner})`);
  else ok('restart returns to sky 1');

  const desktop = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const drep = await noLoadErrors(desktop, 'desktop');
  await desktop.goto(BASE + '/index.html', { waitUntil: 'load' });
  await sleep(400);
  drep();
  await noScroll(desktop);

  const rm = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const rmpage = await rm.newPage();
  const rmrep = await noLoadErrors(rmpage, 'reduced-motion');
  await rmpage.goto(BASE + '/index.html', { waitUntil: 'load' });
  await sleep(400);
  rmrep();
  await noScroll(rmpage);

  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed.` : '\nAll browser checks passed.');
  process.exit(failures ? 1 : 0);
})();
