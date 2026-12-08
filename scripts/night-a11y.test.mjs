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
html, body { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
button { touch-action: manipulation; }`;
const PRESS_JS = "var soundOn = false;"
  + " document.body.addEventListener('pointerdown', function () {});"
  + " document.body.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });";
const BUTTON = '<button id="b">tap</button>';

// A night shaped like Dune Drift: one wrapper over the canvas and the text, with
// the long-press declarations on the wrapper rather than on every element.
const WRAP_BODY = '<main class="scene"><canvas id="stage"></canvas><p class="hint">hold</p></main>';
const WRAP_STYLE = `${REDUCED}
.scene { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; touch-action: none; }`;

// A canvas that is also a button (Glowworm Hollow), plus a plain button.
const SURFACE_BODY = '<canvas id="stage" role="button"></canvas><button id="b">tap</button>';
const SURFACE_STYLE = `${REDUCED}
html, body { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
canvas { touch-action: none; }
button { touch-action: manipulation; }`;
const SURFACE_NO_TA = `${REDUCED}
html, body { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
button { touch-action: manipulation; }`;

// Run night-a11y with the real browser environment (no bogus PW_CHROMIUM_PATH),
// and say when the browser half was skipped because no Chromium is reachable.
function runReal(dir) {
  const r = spawnSync(process.execPath, [SCRIPT, dir], { encoding: 'utf8' });
  const out = `${r.stdout || ''}${r.stderr || ''}`;
  return { code: r.status, out, skipped: /WARN\s+browser\s+skipped/.test(out) };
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

// 7b. minified: { passive: !1 } and a handler passed by name (low-tide's shape).
{
  const MIN_JS = 'var soundOn=!1;var Bn=r=>r.preventDefault();'
    + 'document.body.addEventListener("pointerdown",function(){});'
    + 'document.body.addEventListener("touchstart",Bn,{passive:!1});';
  const dir = makeNight(pageMeta(VP_OK, BUTTON, GOOD_STYLE, MIN_JS));
  const { code, out } = run(dir);
  check('touchstart: a minified {passive:!1} listener with a named handler passes',
    !/FAIL\s+touchstart/.test(out) && code === 0, out.trim());
  rmSync(dir, { recursive: true, force: true });
}
{
  const NAMED_NO_PD = 'var soundOn=!1;var Bn=r=>r.stopPropagation();'
    + 'document.body.addEventListener("pointerdown",function(){});'
    + 'document.body.addEventListener("touchstart",Bn,{passive:!1});';
  const dir = makeNight(pageMeta(VP_OK, BUTTON, GOOD_STYLE, NAMED_NO_PD));
  const { code, out } = run(dir);
  check('touchstart: a named handler without preventDefault() fails',
    /FAIL\s+touchstart/.test(out) && code === 1, out.trim());
  rmSync(dir, { recursive: true, force: true });
}

{
  // the name only appears as an arrow parameter elsewhere: not its definition.
  const PARAM_ONLY = 'var soundOn=!1;function h(e){}var f=e=>e.preventDefault();'
    + 'document.body.addEventListener("pointerdown",function(){});'
    + 'document.body.addEventListener("touchstart",e,{passive:!1});';
  const dir = makeNight(pageMeta(VP_OK, BUTTON, GOOD_STYLE, PARAM_ONLY));
  const { code, out } = run(dir);
  check('touchstart: an arrow parameter of the same name is not the handler',
    /FAIL\s+touchstart/.test(out) && code === 1, out.trim());
  rmSync(dir, { recursive: true, force: true });
}

// 8. long-press select: user-select and -webkit-touch-callout must reach the
//    play surface and every text overlay.
{
  const NO_SELECT = `${REDUCED}\nbutton { touch-action: manipulation; }`;
  const dir = makeNight(pageMeta(VP_OK, BUTTON, NO_SELECT, PRESS_JS));
  const { code, out } = run(dir);
  check('long-press: no user-select/callout on the text fails',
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
{
  const dir = makeNight(pageMeta(VP_OK, WRAP_BODY, WRAP_STYLE, PRESS_JS));
  const { code, out } = run(dir);
  check('long-press: a rule on a wrapper covers the canvas and the text',
    !/FAIL\s+long-press/.test(out) && code === 0, out.trim());
  rmSync(dir, { recursive: true, force: true });
}

// 9. touch-action: the surface owns the gesture, the buttons stay tappable.
{
  const NO_TA = `${REDUCED}\nhtml, body { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }\nbutton { color: #333; }`;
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
{
  const dir = makeNight(pageMeta(VP_OK, SURFACE_BODY, SURFACE_STYLE, PRESS_JS));
  const { code, out } = run(dir);
  check('touch-action: a surface with none and a button with manipulation passes',
    !/FAIL\s+touch-action/.test(out) && code === 0, out.trim());
  rmSync(dir, { recursive: true, force: true });
}
{
  const dir = makeNight(pageMeta(VP_OK, SURFACE_BODY, SURFACE_NO_TA, PRESS_JS));
  const { code, out } = run(dir);
  check('touch-action: a play surface without none fails',
    /FAIL\s+touch-action/.test(out) && code === 1, out.trim());
  rmSync(dir, { recursive: true, force: true });
}

// 9b. touch-action on html/body does not reach a button (LOG.md, 27 Nov).
{
  const PAGE_TA = `${REDUCED}\nhtml, body { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; touch-action: manipulation; }`;
  const dir = makeNight(pageMeta(VP_OK, BUTTON, PAGE_TA, PRESS_JS));
  const { code, out } = run(dir);
  check('touch-action: a page-wide html/body rule does not cover a button',
    /FAIL\s+touch-action/.test(out) && code === 1, out.trim());
  rmSync(dir, { recursive: true, force: true });
}

{
  const ROOT_TA = `${REDUCED}\nhtml, body { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }\n:root { touch-action: manipulation; }`;
  const dir = makeNight(pageMeta(VP_OK, BUTTON, ROOT_TA, PRESS_JS));
  const { code, out } = run(dir);
  check('touch-action: a :root rule does not cover a button',
    /FAIL\s+touch-action/.test(out) && code === 1, out.trim());
  rmSync(dir, { recursive: true, force: true });
}

// 9d. a decorative aria-hidden canvas beside the play canvas is not a surface
//     (Seedfall's #bg); a lone aria-hidden canvas still is (Stillspring).
{
  const BG_BODY = '<canvas id="bg" aria-hidden="true"></canvas><canvas id="board"></canvas><button id="b">tap</button>';
  const BG_STYLE = `${GOOD_STYLE}\n#board { touch-action: none; }`;
  const dir = makeNight(pageMeta(VP_OK, BG_BODY, BG_STYLE, PRESS_JS));
  const { code, out } = run(dir);
  check('touch-action: a decorative aria-hidden background canvas is skipped',
    !/FAIL\s+touch-action/.test(out) && code === 0, out.trim());
  rmSync(dir, { recursive: true, force: true });
}
{
  const LONE_BODY = '<canvas id="stage" aria-hidden="true"></canvas><button id="b">tap</button>';
  const dir = makeNight(pageMeta(VP_OK, LONE_BODY, GOOD_STYLE, PRESS_JS));
  const { code, out } = run(dir);
  check('touch-action: a lone aria-hidden canvas is still the play surface',
    /FAIL\s+touch-action/.test(out) && code === 1, out.trim());
  rmSync(dir, { recursive: true, force: true });
}

// 9c. the last rule that sets a property wins.
{
  const LATER_AUTO = `${GOOD_STYLE}\nbutton { touch-action: auto; }`;
  const dir = makeNight(pageMeta(VP_OK, BUTTON, LATER_AUTO, PRESS_JS));
  const { code, out } = run(dir);
  check('cascade: a later button { touch-action: auto } overrides manipulation',
    /FAIL\s+touch-action/.test(out) && code === 1, out.trim());
  rmSync(dir, { recursive: true, force: true });
}
{
  const LATER_OK = `${REDUCED}\nhtml, body { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }\nbutton { touch-action: auto; }\nbutton { touch-action: manipulation; }`;
  const dir = makeNight(pageMeta(VP_OK, BUTTON, LATER_OK, PRESS_JS));
  const { code, out } = run(dir);
  check('cascade: a later button { touch-action: manipulation } wins',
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

// 12. browser tap-reach: a visible control whose centre hit-tests to an
//     overlay is dead where a thumb lands (Blossombough, Lantern Quay;
//     section9-hq #493). A screenshot cannot show it, elementFromPoint can.
const OVERLAY_BODY = '<canvas id="stage"></canvas>'
  + '<div id="hud" style="pointer-events:none"><button id="b">tap</button></div>';
const OVERLAY_STYLE = `${REDUCED}
html, body { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
#stage { position: fixed; inset: 0; touch-action: none; }
#hud { position: fixed; inset: 0; }
#b { position: absolute; left: 16px; top: 16px; width: 48px; height: 48px; font-size: 16px; touch-action: manipulation; }`;
{
  const dir = makeNight(pageMeta(VP_OK, OVERLAY_BODY, OVERLAY_STYLE, ''));
  const { code, out, skipped } = runReal(dir);
  check('browser tap-reach: a control under a pointer-events:none overlay fails',
    skipped || (/FAIL\s+tap-reach/.test(out) && code === 1), skipped ? 'skipped: no Chromium' : out.trim());
  rmSync(dir, { recursive: true, force: true });
}
{
  const REACHABLE = `${OVERLAY_STYLE}\n#b { pointer-events: auto; }`;
  const dir = makeNight(pageMeta(VP_OK, OVERLAY_BODY, REACHABLE, ''));
  const { out, skipped } = runReal(dir);
  check('browser tap-reach: the same control with pointer-events:auto passes',
    skipped || !/FAIL\s+tap-reach/.test(out), skipped ? 'skipped: no Chromium' : out.trim());
  rmSync(dir, { recursive: true, force: true });
}

// 13. tap-reach must not fire on a control nobody can see: a button inside a
//     closed (opacity:0) fade-in panel is skipped, not reported as covered.
{
  const MODAL_BODY = '<canvas id="stage"></canvas>'
    + '<div id="hud" style="opacity:0;pointer-events:none"><button id="b">tap</button></div>';
  const dir = makeNight(pageMeta(VP_OK, MODAL_BODY, OVERLAY_STYLE, ''));
  const { out, skipped } = runReal(dir);
  check('browser tap-reach: a button inside a closed opacity:0 panel is skipped',
    skipped || !/FAIL\s+tap-reach/.test(out), skipped ? 'skipped: no Chromium' : out.trim());
  rmSync(dir, { recursive: true, force: true });
}

// 14. tap-reach: a visually hidden checkbox inside its own <label> is reachable
//     through the label, not "covered by label".
{
  const LABEL_BODY = '<canvas id="stage"></canvas>'
    + '<label id="lab"><input id="cb" type="checkbox" style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0"><span>sound on</span></label>';
  const LABEL_STYLE = `${OVERLAY_STYLE}\n#lab { position: absolute; left: 16px; top: 16px; }`;
  const dir = makeNight(pageMeta(VP_OK, LABEL_BODY, LABEL_STYLE, ''));
  const { out, skipped } = runReal(dir);
  check('browser tap-reach: a visually hidden checkbox inside its label passes',
    skipped || !/FAIL\s+tap-reach/.test(out), skipped ? 'skipped: no Chromium' : out.trim());
  rmSync(dir, { recursive: true, force: true });
}

// 15. tap-reach: a control behind an open modal is meant to be unreachable
//     until the modal closes, so it is skipped. Only a declared modal counts
//     (role=dialog/alertdialog with aria-modal="true", or <dialog> opened with
//     showModal()); a plain overlay still fails, and controls inside the modal
//     are still checked.
const HUD_BTN = '<canvas id="stage"></canvas><div id="hud"><button id="b">tap</button></div>';
const MODAL_STYLE = `${OVERLAY_STYLE}
#overlay { position: fixed; inset: 0; background: #000c; }
#ok { position: absolute; left: 50%; top: 50%; width: 96px; height: 48px; font-size: 16px; touch-action: manipulation; }`;
const reachCase = (label, body, style, script, wantFail) => {
  const dir = makeNight(pageMeta(VP_OK, body, style, script));
  const { code, out, skipped } = runReal(dir);
  const failed = /FAIL\s+tap-reach/.test(out);
  check(label, skipped || (wantFail ? failed && code === 1 : !failed), skipped ? 'skipped: no Chromium' : out.trim());
  rmSync(dir, { recursive: true, force: true });
};
reachCase('browser tap-reach: a control behind an open aria-modal dialog passes',
  `${HUD_BTN}<div id="overlay" role="dialog" aria-modal="true" aria-label="intro"><button id="ok">start</button></div>`,
  MODAL_STYLE, '', false);
reachCase('browser tap-reach: a control behind a <dialog> opened with showModal() passes',
  `${HUD_BTN}<dialog id="dlg"><button id="ok">start</button></dialog>`,
  `${OVERLAY_STYLE}\n#ok { width: 96px; height: 48px; font-size: 16px; touch-action: manipulation; }`,
  "document.getElementById('dlg').showModal();", false);
reachCase('browser tap-reach: a control behind a plain overlay with no role still fails',
  `${HUD_BTN}<div id="overlay"><button id="ok">start</button></div>`,
  MODAL_STYLE, '', true);
reachCase('browser tap-reach: a control inside an open modal that is itself covered fails',
  `${HUD_BTN}<div id="overlay" role="dialog" aria-modal="true" aria-label="intro"><button id="ok">start</button><div id="veil"></div></div>`,
  `${MODAL_STYLE}\n#veil { position: absolute; inset: 0; }`, '', true);
reachCase('browser tap-reach: a control behind an invisible opacity:0 modal still fails',
  `${HUD_BTN}<div id="overlay" role="dialog" aria-modal="true" aria-label="intro" style="opacity:0"></div>`,
  MODAL_STYLE, '', true);
reachCase('browser tap-reach: a control behind a visibility:hidden modal with a visible veil still fails',
  `${HUD_BTN}<div id="overlay" role="dialog" aria-modal="true" aria-label="intro" style="visibility:hidden"><div id="veil" style="visibility:visible"></div></div>`,
  `${MODAL_STYLE}\n#veil { position: absolute; inset: 0; }`, '', true);

// 16. layout rules (section9-hq #544). A short-labelled control stretched
//     across the frame, a first-load overlay that fills it (what the portfolio
//     thumbnail captured), text clipped by its own box, and a button painted
//     under an overlay. One fixture triggers each; one clean fixture — whose
//     wide bar is exempt because it is data-wide — triggers none. Run at both
//     390x844 and 1280x800 by the browser half.
const LAYOUT_BASE = `${REDUCED}
html, body { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
#stage { position: fixed; inset: 0; touch-action: none; }`;
const LAYOUT_GOOD_BODY = '<canvas id="stage"></canvas>'
  + '<button id="wide" data-wide>send it</button><button id="b">tap</button>';
const LAYOUT_GOOD_STYLE = `${LAYOUT_BASE}
#wide { position: absolute; left: 8px; top: 8px; width: 80%; height: 48px; font-size: 16px; touch-action: manipulation; }
#b { position: absolute; left: 8px; top: 64px; width: 120px; height: 48px; font-size: 16px; touch-action: manipulation; }`;
const LAYOUT_STRETCH_BODY = '<canvas id="stage"></canvas><button id="w">next</button>';
const LAYOUT_STRETCH_STYLE = `${LAYOUT_BASE}
#w { position: absolute; left: 0; top: 0; width: 80%; height: 48px; font-size: 16px; touch-action: manipulation; }`;
const LAYOUT_OVERLAY_BODY = '<canvas id="stage"></canvas><div id="tour">welcome</div>';
const LAYOUT_OVERLAY_STYLE = `${LAYOUT_BASE}
#tour { position: fixed; left: 10%; top: 15%; width: 70%; height: 70%; font-size: 16px; }`;
const LAYOUT_CLIP_BODY = '<canvas id="stage"></canvas><p id="cut">this line is far too long to fit</p>';
const LAYOUT_CLIP_STYLE = `${LAYOUT_BASE}
#cut { position: absolute; left: 8px; top: 8px; width: 60px; overflow: hidden; white-space: nowrap; font-size: 16px; }`;
const LAYOUT_COVER_BODY = '<canvas id="stage"></canvas><button id="b">tap</button><div id="veil"></div>';
const LAYOUT_COVER_STYLE = `${LAYOUT_BASE}
#veil { position: absolute; inset: 0; }
#b { position: absolute; left: 8px; top: 8px; width: 96px; height: 48px; font-size: 16px; touch-action: manipulation; }`;

function layoutCase(label, body, style, want) {
  const dir = makeNight(pageMeta(VP_OK, body, style, ''));
  const { out, skipped } = runReal(dir);
  const hit = new RegExp(`${want}\\s+layout-`).test(out);
  check(label, skipped || hit, skipped ? 'skipped: no Chromium' : out.trim());
  rmSync(dir, { recursive: true, force: true });
}

layoutCase('layout: a short-labelled button over half the width fails',
  LAYOUT_STRETCH_BODY, LAYOUT_STRETCH_STYLE, 'FAIL');
layoutCase('layout: a first-load overlay over a quarter of the frame warns',
  LAYOUT_OVERLAY_BODY, LAYOUT_OVERLAY_STYLE, 'WARN');
layoutCase('layout: text clipped by overflow:hidden fails',
  LAYOUT_CLIP_BODY, LAYOUT_CLIP_STYLE, 'FAIL');
layoutCase('layout: a button covered at its centre fails',
  LAYOUT_COVER_BODY, LAYOUT_COVER_STYLE, 'FAIL');
{
  const dir = makeNight(pageMeta(VP_OK, LAYOUT_GOOD_BODY, LAYOUT_GOOD_STYLE, ''));
  const { out, skipped } = runReal(dir);
  const clean = !/FAIL\s+layout-/.test(out) && !/WARN\s+layout-/.test(out);
  check('layout: a clean page, with a data-wide bar, triggers nothing',
    skipped || clean, skipped ? 'skipped: no Chromium' : out.trim());
  rmSync(dir, { recursive: true, force: true });
}

console.log(`\nnight-a11y tests: ${failures ? `${failures} failed` : 'all passed'}`);
process.exit(failures ? 1 : 0);
