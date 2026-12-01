// night-a11y-longpress — the iOS long-press rules as static checks.
//
// iOS selects the text under a long press and magnifies it unless a page says
// otherwise (LOG.md lessons: Dune Drift, 8 Nov; Seedfall, 27 Nov). Moonmoth
// shipped without them, so these checks look for the four things a press
// gesture needs, and for the viewport rule that used to stand in for them:
//
//   viewport      — the viewport meta must not set user-scalable=no (always on);
//   touchstart    — a non-passive touchstart handler that calls preventDefault();
//   long-press    — a long press must not select: user-select and
//                   -webkit-touch-callout:none over the play surface and every
//                   text overlay;
//   touch-action  — the play surface owns the gesture (touch-action:none) and
//                   every button stays tappable (touch-action:manipulation).
//
// The last three apply only to a night that registers a press gesture (a
// pointerdown or touchstart listener); a night that never reads a press has
// nothing to guard. Anything JS creates later is the browser check's job.
//
// A night is judged on what its elements *inherit*, not just on the rule that
// names them: user-select and -webkit-touch-callout are inherited, and a
// touch-action:none on a wrapper limits every gesture inside it, so a rule on
// .scene reaches the canvas and the text under it. A button is the exception:
// it needs touch-action:manipulation from a rule that names it (LOG.md, 27 Nov).

import { cssRules, declaration } from './night-a11y-css.mjs';

// A press gesture: a pointerdown/touchstart listener. Read from the raw source,
// not the scope-masked one: the mask blanks a big single-line bundle whole when
// a stray quote confuses it, and would then miss a night that does listen.
const PRESS = /addEventListener\s*\(\s*['"`](?:pointerdown|touchstart)['"`]|\.\s*on(?:pointerdown|touchstart)\s*=/;

// ---------------------------------------------------------------- elements
// A tiny HTML reader, enough to know which text sits in which element and what
// that element inherits. Not a parser: script/style/head and comments are
// dropped, void and self-closing tags never open, and a text node belongs to
// the open element. Each element carries its parent, so inheritance can be read.

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const TAG = /<([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>])*)>|<\/([a-zA-Z][\w-]*)\s*>|([^<]+)/g;

function attrMap(attrs) {
  const map = {};
  const re = /([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]*)))?/g;
  for (const m of attrs.matchAll(re)) map[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  return map;
}

function openElement(tag, attrs, parent) {
  const a = attrMap(attrs);
  return { tag, attrs: a, id: a.id || '', classes: (a.class || '').split(/\s+/).filter(Boolean), text: '', parent };
}

// Every element the built HTML ships, each carrying the text it holds directly
// and a link to its parent.
export function elements(html) {
  const body = html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|head)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  const open = [];
  const done = [];
  for (const m of body.matchAll(TAG)) {
    if (m[1]) {
      const tag = m[1].toLowerCase();
      const attrs = m[2] || '';
      const el = openElement(tag, attrs, open[open.length - 1] || null);
      if (VOID.has(tag) || /\/\s*$/.test(attrs)) done.push(el);
      else open.push(el);
    } else if (m[3]) {
      const tag = m[3].toLowerCase();
      let at = open.length - 1;
      while (at >= 0 && open[at].tag !== tag) at -= 1;
      if (at >= 0) done.push(...open.splice(at));
    } else if (m[4] && open.length) {
      open[open.length - 1].text += m[4];
    }
  }
  return [...done, ...open];
}

// Does a CSS selector (its last compound) match this element? Simple selectors
// only — tag, #id, .class, [attr] and [attr=value]; a descendant selector is
// matched by its last compound, which is the part that names the element.
// :root is read as html; a compound that is only pseudo-classes (":hover")
// matches nothing, rather than everything.
export function selectorMatches(selector, el) {
  const last = (selector.split(/[\s>+~]+/).pop() || selector).replace(/:root\b/gi, 'html');
  const base = last.replace(/::?[\w-]+(\([^)]*\))?/g, '');
  if (!base) return false;
  const tag = (base.match(/^[a-zA-Z][\w-]*/) || [''])[0].toLowerCase();
  const id = (base.match(/#([\w-]+)/) || [])[1];
  const classes = [...base.matchAll(/\.([\w-]+)/g)].map((m) => m[1]);
  const attrs = [...base.matchAll(/\[([\w-]+)(?:\s*=\s*["']?([^\]"']*)["']?)?\]/g)];
  if (tag && tag !== el.tag) return false;
  if (id && id !== el.id) return false;
  if (!classes.every((c) => el.classes.includes(c))) return false;
  return attrs.every(([, name, value]) => (value === undefined ? name in el.attrs : el.attrs[name] === value));
}

const isText = (el) => el.text.trim().length > 0;
const isButton = (el) => el.tag === 'button' || el.attrs.role === 'button'
  || (el.tag === 'input' && ['button', 'submit', 'reset'].includes(el.attrs.type));
// The play surfaces: each canvas, and any element a night marks data-play*.
// A night that draws a decorative background canvas marks it aria-hidden; when
// the page also has a canvas that is not hidden, the hidden one is skipped. A
// lone aria-hidden canvas still counts: it can be the press target (Stillspring).
const isHidden = (el) => el.attrs['aria-hidden'] === 'true';
function surfaces(els) {
  const canvases = els.filter((el) => el.tag === 'canvas');
  const skipHidden = canvases.some((el) => !isHidden(el));
  return els.filter((el) => (el.tag === 'canvas' && !(skipHidden && isHidden(el)))
    || Object.keys(el.attrs).some((k) => k.startsWith('data-play')));
}
const describe = (el) => `<${el.tag}${el.id ? `#${el.id}` : ''}${el.classes[0] ? `.${el.classes[0]}` : ''}>`;

// A rule matches an element when one of its selectors names it.
const matches = (rule, el) => rule.selectors.some((s) => selectorMatches(s, el));

// The value a property gets on one element from its own rules, or null. When
// several rules set it, the last one in the sheet wins, as in the cascade.
// Specificity and !important are ignored: a night's sheet is small and flat,
// and its later rules are the ones meant to win.
function ownValue(el, rules, prop) {
  let value = null;
  for (const r of rules) {
    const v = declaration(r.decls, prop);
    if (v !== null && matches(r, el)) value = v;
  }
  return value;
}

// The value an element gets for a property: its own, or else the nearest
// ancestor's. user-select and -webkit-touch-callout are inherited, and a
// touch-action on a wrapper limits every gesture inside it (a drag surface under
// a touch-action:none wrapper is covered), so both are read up the tree.
function effective(el, rules, prop) {
  for (let node = el; node; node = node.parent) {
    const value = ownValue(node, rules, prop);
    if (value !== null) return value;
  }
  return null;
}

const SELECT_PROPS = ['-webkit-user-select', 'user-select', '-moz-user-select', '-ms-user-select'];
const firstSet = (el, rules, props) => {
  for (const p of props) {
    const value = effective(el, rules, p);
    if (value !== null) return value;
  }
  return null;
};

// --------------------------------------------------------------- the checks

// 1. The viewport must not forbid zooming. Always on: it is a page fact, not a
//    gesture one, and it used to stand in for the long-press rules.
export function checkViewport({ html, report }) {
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    if (/\bname\s*=\s*["']?viewport["']?/i.test(m[0]) && /user-scalable\s*=\s*["']?(?:no|0|false)\b/i.test(m[0])) {
      report.fail('viewport', 'the viewport meta sets user-scalable=no — it stops the player zooming and the long-press rules make it unnecessary');
      return;
    }
  }
}

// Minifiers write false as !1, so { passive: !1 } counts as { passive: false }.
const NON_PASSIVE = /passive\s*:\s*(?:false|!\s*1)\b/;

// The text from i to the end of the statement or declaration that starts
// there: the first ";" or "," outside brackets, or the "}" that closes a body.
// Enough to read "h=e=>e.preventDefault()" or "function h(e){...}".
function statementFrom(src, i) {
  let depth = 0;
  for (let j = i; j < src.length; j += 1) {
    const c = src[j];
    if ('([{'.includes(c)) depth += 1;
    else if (')]}'.includes(c)) {
      depth -= 1;
      if (depth < 0 || (c === '}' && depth === 0)) return src.slice(i, j + 1);
    } else if ((c === ';' || c === ',') && depth === 0) return src.slice(i, j);
  }
  return src.slice(i, i + 400);
}

// Does the handler call preventDefault()? Either inline in the call's
// arguments, or — when the handler is passed by name, as minified bundles do —
// in that name's definition ("h=…" or "function h("). "h=>" is an arrow's
// parameter, not a definition, so it does not count.
function handlerPrevents(src, args) {
  if (/preventDefault\s*\(/.test(args)) return true;
  const name = (args.match(/^\(\s*['"`]touchstart['"`]\s*,\s*([\w$]+)\s*[,)]/) || [])[1];
  if (!name) return false;
  const esc = name.replace(/\$/g, '\\$');
  const defs = new RegExp(`(?:function\\s+${esc}\\s*\\(|(?<![\\w$.])${esc}\\s*=(?![=>]))`, 'g');
  return [...src.matchAll(defs)].some((d) => /preventDefault\s*\(/.test(statementFrom(src, d.index)));
}

// The text between the "(" at open and its matching ")".
function callArgs(src, open) {
  let depth = 0;
  for (let i = open; i < src.length; i += 1) {
    if (src[i] === '(') depth += 1;
    else if (src[i] === ')' && (depth -= 1) === 0) return src.slice(open, i + 1);
  }
  return src.slice(open, open + 400);
}

const TOUCHSTART = /addEventListener\s*\(\s*['"`]touchstart['"`]/g;

// 2. A non-passive touchstart handler that calls preventDefault().
export function checkTouchStart({ jsText, report }) {
  if (!PRESS.test(jsText)) return;
  for (const m of jsText.matchAll(TOUCHSTART)) {
    const args = callArgs(jsText, jsText.indexOf('(', m.index));
    if (NON_PASSIVE.test(args) && handlerPrevents(jsText, args)) {
      report.note('touchstart: a non-passive touchstart handler calls preventDefault()');
      return;
    }
  }
  report.fail('touchstart', 'a press gesture is registered but no touchstart listener uses { passive: false } with preventDefault() — iOS selects and magnifies on a long press');
}

// 3. The play surface and every text overlay must not select: both user-select
//    and -webkit-touch-callout resolve to none.
export function checkLongPressSelect({ cssText, html, jsText, report }) {
  if (!PRESS.test(jsText)) return;
  const rules = cssRules(cssText);
  const covered = (el) => firstSet(el, rules, SELECT_PROPS) === 'none'
    && effective(el, rules, '-webkit-touch-callout') === 'none';
  const els = elements(html);
  const uncovered = [...els.filter(isText), ...surfaces(els)].filter((el) => !covered(el));
  if (uncovered.length) {
    const where = [...new Set(uncovered.map(describe))].slice(0, 6).join(', ');
    report.fail('long-press', `a press gesture is registered but user-select and -webkit-touch-callout:none do not reach ${where} — set them on html/body, or on a wrapper over the play surface and every text overlay`);
    return;
  }
  report.note('long-press: user-select and -webkit-touch-callout:none cover the play surface and every text overlay');
}

// 4. The play surface owns the gesture (touch-action:none, on itself or a
//    wrapper) and every button stays tappable (touch-action:manipulation). A
//    button must get it from a rule that matches the button itself: the 27 Nov
//    lesson found html/body rules do not reach buttons, so no ancestor counts.
//    A canvas that is also a button is a surface first.
export function checkTouchAction({ cssText, html, jsText, report }) {
  if (!PRESS.test(jsText)) return;
  const rules = cssRules(cssText);
  const els = elements(html);
  const surfaceSet = new Set(surfaces(els));
  for (const el of surfaceSet) {
    if (effective(el, rules, 'touch-action') !== 'none') {
      report.fail('touch-action', `the play surface ${describe(el)} does not set touch-action: none — a drag on it must not scroll or zoom the page`);
    }
  }
  for (const el of els.filter(isButton).filter((e) => e.tag !== 'canvas' && !surfaceSet.has(e))) {
    const value = ownValue(el, rules, 'touch-action');
    if (value !== 'manipulation' && value !== 'none') {
      report.fail('touch-action', `the button ${describe(el)} does not get touch-action: manipulation — iOS double-tap-zooms quick repeated taps`);
    }
  }
}

export const LONGPRESS_CHECKS = [checkViewport, checkTouchStart, checkLongPressSelect, checkTouchAction];
