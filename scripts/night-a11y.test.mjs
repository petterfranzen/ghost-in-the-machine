#!/usr/bin/env node
// Tests for the night-a11y checks a real night does not exercise:
//
//   * sound turned on inside an inline <script> (the inline body must be read);
//   * aria-pressed="true" that lives in a CSS selector, not on an element
//     (must not be a false FAIL);
//   * audio created behind a real addEventListener('keydown', …) (the event
//     name is a string, which the scope reader masks: must not be a false FAIL),
//     and audio created at page load with no listener (must still FAIL).
//
// Each case builds a throwaway "night" in a temp dir, runs night-a11y over it
// and asserts on the one-line output. Static half only — a bogus
// PW_CHROMIUM_PATH keeps the browser check out of it — so it needs nothing but
// Node and runs the same everywhere.
//
//   node scripts/night-a11y.test.mjs
//
// Exit status is 0 when every case passes, 1 otherwise.

import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'night-a11y.mjs');

let failures = 0;
const check = (name, cond, extra = '') => {
  console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${name}${!cond && extra ? ' — ' + extra : ''}`);
  if (!cond) failures += 1;
};

function makeNight(html) {
  const dir = mkdtempSync(join(tmpdir(), 'night-a11y-'));
  mkdirSync(join(dir, 'dist'));
  writeFileSync(join(dir, 'dist', 'index.html'), html);
  return dir;
}

function run(dir) {
  const env = { ...process.env, PW_CHROMIUM_PATH: join(dir, 'no-such-chromium') };
  const r = spawnSync(process.execPath, [SCRIPT, dir], { encoding: 'utf8', env });
  return { code: r.status, out: `${r.stdout || ''}${r.stderr || ''}` };
}

const page = (body, style, script) => `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>${style}</style></head><body>${body}
<script>${script}</script></body></html>`;

const REDUCED = '@media (prefers-reduced-motion: reduce){*{animation:none}}';

// A night with a chosen viewport meta, so the viewport rule can be exercised.
const VP_OK = '<meta name="viewport" content="width=device-width,initial-scale=1">';
const VP_NO_SCALE = '<meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">';
const pageMeta = (meta, body, style, script) => `<!doctype html><html lang="en"><head>
<meta charset="utf-8">${meta}
<style>${style}</style></head><body>${body}
<script>${script}</script></body></html>`;
// No viewport meta at all: a phone lays the page out at 980 px and scales it
// down, so a real Chromium reports visualViewport.scale != 1 — the browser
// long-press check's failing side.
const pageNoMeta = (body, style, script) => `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><style>${style}</style></head><body>${body}
<script>${script}</script></body></html>`;

// A night that satisfies every long-press rule, and the pieces to break one.
const GOOD_STYLE = `${REDUCED}
html, body { user-select: none; -webkit-touch-callout: none; }
button { touch-action: manipulation; }`;
const PRESS_JS = "var soundOn = false;"
  + " document.body.addEventListener('pointerdown', function () {});"
  + " document.body.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });";
const BUTTON = '<button id="b">tap</button>';

// Run night-a11y with the real browser environment (no bogus PW_CHROMIUM_PATH),
// and say when the browser half was skipped because no Chromium is reachable.
function runReal(dir) {
  const r = spawnSync(process.execPath, [SCRIPT, dir], { encoding: 'utf8' });
  const out = `${r.stdout || ''}${r.stderr || ''}`;
  return { code: r.status, out, skipped: /WARN\s+browser\s+skipped/.test(out) };
}

// 1. Sound on at load, set in an inline <script>. The inline regex used to have
//    no capture group, so neither of the two lines below was ever scanned.
{
  const dir = makeNight(page(
    '<button id="sound" aria-pressed="false">sound: off</button>',
    REDUCED,
    'var ctx = new AudioContext(); var soundOn = true;'));
  const { code, out } = run(dir);
  check('inline script: soundOn = true is seen',
    /FAIL\s+sound-default\s+sound starts on: soundOn = true/.test(out), out.trim());
  check('inline script: top-level new AudioContext() is seen',
    /FAIL\s+audio\s+AudioContext\/Audio is created but the page never listens/.test(out), out.trim());
  check('inline script: the run fails', code === 1, `exit ${code}`);
  rmSync(dir, { recursive: true, force: true });
}

// 2. aria-pressed="true" only inside a CSS selector; the button ships
//    aria-pressed="false", so there is no defect and the night passes.
{
  const dir = makeNight(page(
    '<button id="sound" aria-pressed="false">sound: off</button>',
    `${REDUCED}\n#sound[aria-pressed="true"]{opacity:.42}\n.other[aria-pressed="true"]{}`,
    'var soundOn = false;'));
  const { code, out } = run(dir);
  check('CSS selector: aria-pressed="true" in <style> is not a finding',
    !/FAIL\s+sound-default\s+.*aria-pressed/.test(out), out.trim());
  check('CSS selector: the clean night passes', code === 0, `exit ${code}\n${out.trim()}`);
  rmSync(dir, { recursive: true, force: true });
}

// 3. A gesture listener is a quoted event name, which masking blanks. Audio made
//    inside a keydown handler passes; audio made at the top level, or in a
//    function nothing calls, still fails.
{
  const body = '<button id="sound" aria-pressed="false">sound: off</button>';
  const ok = makeNight(page(body, REDUCED,
    "var ctx; addEventListener('keydown', function () { ctx = new AudioContext(); });"));
  const a = run(ok);
  check('gesture listener: audio behind addEventListener(\'keydown\') is not a finding',
    !/FAIL\s+audio/.test(a.out), a.out.trim());
  check('gesture listener: that night passes', a.code === 0, `exit ${a.code}\n${a.out.trim()}`);
  rmSync(ok, { recursive: true, force: true });

  const helper = makeNight(page(body, REDUCED,
    'var ctx; function wake() { ctx = new AudioContext(); }\n' +
    'document.addEventListener("click", wake);'));
  const h = run(helper);
  check('gesture listener: audio in a named click handler is not a finding',
    !/FAIL\s+audio/.test(h.out), h.out.trim());
  rmSync(helper, { recursive: true, force: true });

  const none = makeNight(page(body, REDUCED,
    "var ctx = new AudioContext(); // addEventListener('keydown', f) only in a comment\n" +
    "var s = \"addEventListener('click', g)\";"));
  const n = run(none);
  check('no listener: audio at load still fails',
    /FAIL\s+audio\s+AudioContext\/Audio is created but the page never listens/.test(n.out), n.out.trim());
  check('no listener: the run fails', n.code === 1, `exit ${n.code}`);
  rmSync(none, { recursive: true, force: true });
}

// ---------------------------------------------------------------------------
// The iOS long-press rules: one passing and one failing fixture for each.

// 6. viewport: user-scalable=no fails; the plain viewport passes.
{
  const dir = makeNight(pageMeta(VP_NO_SCALE, BUTTON, GOOD_STYLE, PRESS_JS));
  const { code, out } = run(dir);
  check('viewport: user-scalable=no fails', /FAIL\s+viewport/.test(out) && code === 1, out.trim());
  rmSync(dir, { recursive: true, force: true });
}
{
  const dir = makeNight(pageMeta(VP_OK, BUTTON, GOOD_STYLE, PRESS_JS));
  const { code, out } = run(dir);
  check('viewport: a plain viewport passes', !/FAIL\s+viewport/.test(out) && code === 0, out.trim());
  rmSync(dir, { recursive: true, force: true });
}

// 7. touchstart: a press gesture needs a non-passive preventDefault listener.
{
  const dir = makeNight(pageMeta(VP_OK, BUTTON, GOOD_STYLE,
    "var soundOn = false; document.body.addEventListener('pointerdown', function () {});"));
  const { code, out } = run(dir);
  check('touchstart: a press with no non-passive touchstart fails',
    /FAIL\s+touchstart/.test(out) && code === 1, out.trim());
  rmSync(dir, { recursive: true, force: true });
}
{
  const dir = makeNight(pageMeta(VP_OK, BUTTON, GOOD_STYLE, PRESS_JS));
  const { code, out } = run(dir);
  check('touchstart: a non-passive preventDefault listener passes',
    !/FAIL\s+touchstart/.test(out) && code === 0, out.trim());
  rmSync(dir, { recursive: true, force: true });
}

// 8. long-press select: user-select/-webkit-touch-callout must be page-wide
//    (or cover the play surface and every text overlay).
{
  const NO_SELECT = `${REDUCED}\nbutton { touch-action: manipulation; }`;
  const dir = makeNight(pageMeta(VP_OK, BUTTON, NO_SELECT, PRESS_JS));
  const { code, out } = run(dir);
  check('long-press: no page-wide user-select/callout fails',
    /FAIL\s+long-press/.test(out) && code === 1, out.trim());
  rmSync(dir, { recursive: true, force: true });
}
{
  const dir = makeNight(pageMeta(VP_OK, BUTTON, GOOD_STYLE, PRESS_JS));
  const { code, out } = run(dir);
  check('long-press: page-wide user-select/callout passes',
    !/FAIL\s+long-press/.test(out) && code === 0, out.trim());
  rmSync(dir, { recursive: true, force: true });
}

// 9. touch-action: every button needs manipulation.
{
  const NO_TA = `${REDUCED}\nhtml, body { user-select: none; -webkit-touch-callout: none; }\nbutton { color: #333; }`;
  const dir = makeNight(pageMeta(VP_OK, BUTTON, NO_TA, PRESS_JS));
  const { code, out } = run(dir);
  check('touch-action: a button without manipulation fails',
    /FAIL\s+touch-action/.test(out) && code === 1, out.trim());
  rmSync(dir, { recursive: true, force: true });
}
{
  const dir = makeNight(pageMeta(VP_OK, BUTTON, GOOD_STYLE, PRESS_JS));
  const { code, out } = run(dir);
  check('touch-action: a button with manipulation passes',
    !/FAIL\s+touch-action/.test(out) && code === 0, out.trim());
  rmSync(dir, { recursive: true, force: true });
}

// 10. a night with no press gesture at all is not held to the three rules.
{
  const dir = makeNight(pageMeta(VP_OK, BUTTON, REDUCED, 'var soundOn = false;'));
  const { code, out } = run(dir);
  check('no press gesture: the long-press rules are skipped', code === 0, out.trim());
  rmSync(dir, { recursive: true, force: true });
}

// 11. the browser long-press rule, only when a real Chromium is reachable.
{
  const dir = makeNight(pageNoMeta(BUTTON, GOOD_STYLE, PRESS_JS));
  const { out, skipped } = runReal(dir);
  check('browser long-press: a page that zooms on a long press fails',
    skipped || /FAIL\s+long-press/.test(out), skipped ? 'skipped: no Chromium' : out.trim());
  rmSync(dir, { recursive: true, force: true });
}
{
  const dir = makeNight(pageMeta(VP_OK, BUTTON, GOOD_STYLE, PRESS_JS));
  const { out, skipped } = runReal(dir);
  check('browser long-press: a fixed-scale page does not fail',
    skipped || !/FAIL\s+long-press/.test(out), skipped ? 'skipped: no Chromium' : out.trim());
  rmSync(dir, { recursive: true, force: true });
}

console.log(`\nnight-a11y tests: ${failures ? `${failures} failed` : 'all passed'}`);
process.exit(failures ? 1 : 0);
