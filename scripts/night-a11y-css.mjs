// night-a11y-css — the small CSS reader night-a11y's long-press checks use.
//
// It is not a parser. It strips comments, splits a sheet into rules by the
// braces, and reads one declaration by property name. An @media / @supports
// prelude carries a brace of its own, so it never matches a rule; the rules
// inside it are read on their own. That is enough for the "did the night
// suppress selection, callout and double-tap zoom" questions.

const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, ' ');

// Every "selector { declarations }" pair, selectors split on the comma.
export function cssRules(cssText) {
  const out = [];
  for (const m of stripComments(cssText).matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = m[1].split(',').map((s) => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
    if (selectors.length) out.push({ selectors, decls: m[2] });
  }
  return out;
}

// The value declared for prop, lower-cased with any !important dropped, or null.
// When a rule declares it twice, the last one wins.
export function declaration(decls, prop) {
  const all = [...decls.matchAll(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, 'gi'))];
  const m = all[all.length - 1];
  return m ? m[1].replace(/!important\s*$/i, '').trim().toLowerCase() : null;
}

// Does decls set one of these property spellings to "none"?
export const setsNone = (decls, ...props) => props.some((p) => declaration(decls, p) === 'none');

// Selectors that cover the whole document, so a rule on one reaches every
// element (and so every text overlay).
const PAGE_WIDE = new Set(['html', 'body', ':root', '*']);
export const isPageWide = (selector) => PAGE_WIDE.has(selector.toLowerCase());

// True when the sheet applies both of the long-press declarations somewhere.
// The -webkit- spellings are the iOS ones; the plain spelling is accepted for
// user-select so a prefixed-only rule still counts.
export const suppressesSelection = (decls) =>
  setsNone(decls, '-webkit-touch-callout', 'touch-callout') &&
  setsNone(decls, 'user-select', '-webkit-user-select', '-moz-user-select', '-ms-user-select');
