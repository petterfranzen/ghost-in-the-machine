// night-layout — the layout checks, run at phone and desktop size.
//
// A night can pass every accessibility rule and still be wrong on the page.
// A shared `button { flex: 1 }` that lays out a two-button bar also stretches
// any button dropped into another flex column — Switchyard's first-run tour
// card grew a Next button across the whole screen, and the portfolio thumbnail
// caught that dialog instead of the game (section9-hq #544). No accessibility
// rule sees it: the button is still 44 px tall and still reaches itself at its
// centre. So these are *layout* faults, and they are measured at two sizes,
// because a control that fills a 390 px phone and one that swallows a 1280 px
// desktop are different kinds of wrong.
//
// Four rules, each reported through the { fail, warn, note } report:
//
//   layout-stretch  a short-labelled button wider than half the viewport
//                   (fail), unless marked `data-wide` for a deliberate bar;
//   layout-overlay  a fixed/absolute element over a quarter of the viewport
//                   on the first frame — the frame a thumbnail would capture
//                   (warn: a one-time intro is a judgement call, not a defect);
//   layout-clip     visible text clipped by `overflow: hidden`/`clip` (fail);
//   layout-cover    a visible button whose centre hit-tests to something else
//                   (fail).
//
// The numeric limits are inlined into the page functions below because each is
// serialised by page.evaluate and cannot read a module constant.

// The three page functions. Each is serialised into the page, so it uses only
// its own parameters — no outer helper, no module constant.

// A `button`/`[role=button]` whose label is at most 20 characters yet is wider
// than half the viewport. `data-wide` marks a deliberate full-width control.
function stretched() {
  const name = (el) => {
    const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '';
    return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + cls;
  };
  const vis = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const out = [];
  for (const el of document.querySelectorAll('button, [role=button]')) {
    if (el.hasAttribute('data-wide') || el.closest('[data-wide]')) continue;
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    const label = (el.textContent || el.getAttribute('aria-label') || '').trim();
    if (label.length > 20) continue;
    if (r.width > window.innerWidth * 0.5) {
      out.push({ name: name(el), label: label.slice(0, 20), w: Math.round(r.width), vw: window.innerWidth });
    }
  }
  return out;
}

// A visible positioned element covering more than a quarter of the viewport on
// the first frame. The play canvas and its wrapper (the game root) are the
// scene, not an overlay, so both are skipped.
function overlays() {
  const name = (el) => {
    const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '';
    return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + cls;
  };
  const vis = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const area = window.innerWidth * window.innerHeight;
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
    if (el.tagName.toLowerCase() === 'canvas') continue; // the play canvas itself
    if (el.querySelector('canvas')) continue; // the game root that wraps it
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    const frac = (r.width * r.height) / area;
    if (frac <= 0.25) continue;
    out.push({ name: name(el), pct: Math.round(frac * 100) });
  }
  return out;
}

// Text clipped by its own box: a visible element with its own text whose
// scrollWidth runs past clientWidth while overflow-x hides the overflow.
function clipped() {
  const name = (el) => {
    const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '';
    return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + cls;
  };
  const vis = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    const cs = getComputedStyle(el);
    if (cs.overflowX !== 'hidden' && cs.overflowX !== 'clip') continue;
    if (!vis(el)) continue;
    // Skip a visually hidden box: the `.sr-only` / 1x1 pattern that clips a
    // live region on purpose. Its text is meant not to be read off the screen,
    // and the house rules require it, so it is not clipped *text*.
    if (el.clientWidth < 4 || el.clientHeight < 4) continue;
    if (el.scrollWidth > el.clientWidth + 1) {
      out.push({ name: name(el), sw: el.scrollWidth, cw: el.clientWidth });
    }
  }
  return out;
}

// Every visible button must be tappable where a thumb lands: its box centre.
// When elementFromPoint there returns something else, the control is painted
// but dead under an overlay.
function covered() {
  const name = (el) => {
    const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '';
    return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + cls;
  };
  const vis = (el) => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const out = [];
  for (const el of document.querySelectorAll('button, [role=button]')) {
    if (el.disabled) continue;
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    const x = Math.round(r.left + r.width / 2);
    const y = Math.round(r.top + r.height / 2);
    if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight) continue;
    const hit = document.elementFromPoint(x, y);
    if (!hit || hit === el || el.contains(hit)) continue;
    out.push({ name: name(el), hit: name(hit) });
  }
  return out;
}

// One row per rule: the check name, its severity, the page function, and how
// to phrase a finding. The viewport is appended by layoutChecks.
const CHECKS = [
  {
    name: 'layout-stretch',
    mode: 'fail',
    run: stretched,
    say: (f) => `${f.name} "${f.label}" is ${f.w} px wide, over half the ${f.vw} px viewport`,
  },
  {
    name: 'layout-overlay',
    mode: 'warn',
    run: overlays,
    say: (f) => `${f.name} covers ${f.pct}% of the first frame over the game`,
  },
  {
    name: 'layout-clip',
    mode: 'fail',
    run: clipped,
    say: (f) => `${f.name} hides text (scrollWidth ${f.sw} > clientWidth ${f.cw})`,
  },
  {
    name: 'layout-cover',
    mode: 'fail',
    run: covered,
    say: (f) => `${f.name} is covered at its centre by ${f.hit}`,
  },
];

// Run every layout rule on a loaded page. `viewport` labels the finding
// ("390x844", "1280x800") so a reviewer knows where it was seen.
export async function layoutChecks(page, report, viewport) {
  for (const c of CHECKS) {
    const found = await page.evaluate(c.run);
    for (const f of found) {
      const msg = `${c.say(f)} (at ${viewport})`;
      if (c.mode === 'fail') report.fail(c.name, msg);
      else report.warn(c.name, msg);
    }
  }
}
