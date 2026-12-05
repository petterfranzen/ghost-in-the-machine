// Phone playtest for Rampworks: the hint must clear the pebble a player is
// aiming at, Reset must work while the pebble rolls, and the hill-1 solution
// must still carry the pebble home. Run against a served dist/.
const { chromium } = require('playwright');

const URL = process.env.URL || 'http://127.0.0.1:8231/';
const VIEW = { w: 900, h: 760, off: 200 };
const HILL1 = { start: { x: 70, y: 180 }, stroke: [[312, 432], [788, 516]] };
const VIEWPORTS = [{ width: 390, height: 844 }, { width: 375, height: 667 }];

const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

async function boot(browser, viewport) {
  const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForTimeout(400);
  const box = await page.evaluate(() => {
    const r = document.getElementById('game').getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
  const at = (vx, vy) => [box.x + (vx / VIEW.w) * box.w, box.y + ((vy + VIEW.off) / VIEW.h) * box.h];
  return { page, errors, at };
}

async function drag(page, at, stroke) {
  const [s, e] = stroke.map(([x, y]) => at(x, y));
  await page.mouse.move(s[0], s[1]);
  await page.mouse.down();
  await page.mouse.move((s[0] + e[0]) / 2, (s[1] + e[1]) / 2, { steps: 6 });
  await page.mouse.move(e[0], e[1], { steps: 6 });
  await page.mouse.up();
}

function rectOf(hint) {
  return { left: hint.left, top: hint.top, right: hint.right, bottom: hint.bottom };
}

/** The hint box must not sit on the pebble the player is aiming. */
async function hintClearsPebble(page, at) {
  const box = await page.evaluate(() => {
    const el = document.getElementById('hint');
    if (el.hidden || !el.textContent.trim()) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
  });
  if (!box) return null;
  const [px, py] = at(HILL1.start.x, HILL1.start.y);
  const ball = { left: px - 12, top: py - 12, right: px + 12, bottom: py + 12 };
  return overlaps(rectOf(box), ball) ? `the hint ${JSON.stringify(rectOf(box))} covers the pebble at ${px},${py}` : null;
}

/** Release, then Reset mid-run: enabled, relabelled, and it returns to plan. */
async function resetMidRun(page, at) {
  await drag(page, at, HILL1.stroke);
  await page.click('#btnRoll');
  await page.waitForTimeout(700);
  const during = await page.evaluate(() => {
    const b = document.getElementById('btnRoll');
    return { disabled: b.disabled, label: b.textContent };
  });
  if (during.disabled || during.label !== 'Reset') return `mid-run button is ${JSON.stringify(during)}`;
  await page.click('#btnRoll');
  await page.waitForTimeout(300);
  const after = await page.textContent('#btnRoll');
  if (after !== 'Release') return `after Reset the button says ${after}`;
  await page.click('#btnClear');
  await page.waitForTimeout(150);
  return null;
}

async function coveredControls(page) {
  return page.evaluate(() => ['btnUndo', 'btnClear', 'btnRoll', 'btnHelp'].map((id) => {
    const el = document.getElementById(id);
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return { id, ok: hit === el || el.contains(hit) };
  }).filter((h) => !h.ok).map((h) => h.id));
}

async function oneViewport(browser, viewport) {
  const tag = `${viewport.width}x${viewport.height}`;
  const { page, errors, at } = await boot(browser, viewport);
  const findings = [];
  const hint = await hintClearsPebble(page, at);
  if (hint) findings.push(`${tag}: ${hint}`);
  const reset = await resetMidRun(page, at);
  if (reset) findings.push(`${tag}: ${reset}`);
  await drag(page, at, HILL1.stroke);
  await page.click('#btnRoll');
  await page.waitForTimeout(14000);
  const level = await page.textContent('#level');
  if (!/Hill 2/.test(level)) findings.push(`${tag}: pebble did not get home (level "${level}")`);
  const covered = await coveredControls(page);
  if (covered.length) findings.push(`${tag}: covered controls ${covered.join(', ')}`);
  const scrolls = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (scrolls) findings.push(`${tag}: sideways scroll`);
  if (errors.length) findings.push(`${tag}: console errors ${errors.join(' | ')}`);
  if (process.env.TAP_PHOTO) await page.screenshot({ path: process.env.TAP_PHOTO });
  await page.close();
  return findings;
}

(async () => {
  const browser = await chromium.launch();
  const problems = [];
  for (const viewport of VIEWPORTS) problems.push(...(await oneViewport(browser, viewport)));
  await browser.close();
  for (const p of problems) console.log('FAIL', p);
  console.log(problems.length ? 'PHONE CHECK FAIL' : 'PHONE CHECK PASS');
  process.exit(problems.length ? 1 : 0);
})();
