// Phone playtest: draw the hill-1 solution as a real drag, release, and confirm the pebble gets home.
const { chromium } = require('playwright');

const URL = process.env.URL || 'http://127.0.0.1:8231/';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.goto(URL, { waitUntil: 'load' });
  // The page is playable at once: no intro overlay covers the controls.
  await page.waitForTimeout(400);
  const rect = await page.evaluate(() => {
    const r = document.getElementById('game').getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
  const at = (vx, vy) => [rect.x + (vx / 900) * rect.w, rect.y + ((vy + 200) / 760) * rect.h];

  const [x1, y1] = at(312, 432);
  const [x2, y2] = at(788, 516);
  await page.mouse.move(x1, y1);
  await page.mouse.down();
  await page.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, { steps: 6 });
  await page.mouse.move(x2, y2, { steps: 6 });
  await page.mouse.up();
  await page.screenshot({ path: '/tmp/rw-phone.png' });

  const inkWidth = await page.evaluate(() => document.getElementById('inkbar').style.width);
  await page.click('#btnRoll');
  await page.waitForTimeout(14000);

  const level = await page.textContent('#level');
  const message = await page.textContent('#hint');
  const noScrollX = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const hits = await page.evaluate(() => ['btnUndo', 'btnClear', 'btnRoll', 'btnHelp'].map((id) => {
    const el = document.getElementById(id);
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { id, ok: hit === el || el.contains(hit), w: Math.round(r.width), h: Math.round(r.height) };
  }));

  console.log('level after run:', level);
  console.log('hint:', message);
  console.log('inkbar width after draw:', inkWidth);
  console.log('no horizontal scroll:', noScrollX);
  console.log('control hit-test:', JSON.stringify(hits));
  console.log('console errors:', errors.length ? errors : 'none');
  const ok = /Hill 2/.test(level) && noScrollX && errors.length === 0 && hits.every((h) => h.ok);
  await browser.close();
  console.log(ok ? 'PHONE CHECK PASS' : 'PHONE CHECK FAIL');
  process.exit(ok ? 0 : 1);
})();
