// night-a11y-reach — the tap-reach rule, run in a real Chromium.
//
// A visible control must be tappable where a thumb actually lands: its box
// centre. `document.elementFromPoint` at that centre must return the control
// or an element inside it. When it returns something else, the control is
// painted but dead — an overlay swallows the tap. That is how Blossombough's
// Re-bloom/Grow buttons and Lantern Quay's canvas died: a `pointer-events:none`
// layer drawn on top, or a canvas left over them (LOG.md lessons, 2 and 3 Dec;
// section9-hq #493). A screenshot cannot show it; a hit test can.
//
// A control behind an open modal is not covered: it is meant to be unreachable
// until the modal closes (an intro panel over the HUD at load). An open modal
// is `[role=dialog]` or `[role=alertdialog]` with `aria-modal="true"`, or a
// <dialog> opened with showModal() (`dialog:modal`), and it must itself be
// visible (not opacity:0 or visibility:hidden). The controls inside the
// modal are still checked. An overlay not declared a modal still fails, so
// mark a modal overlay as one.
//
// It reads nothing static: a night that builds, moves or overlays its controls
// in JS is judged where they really are, in a real Chromium.

const SELECTOR = 'button, [role=button], a[href], input';

// Runs in the page (serialised by page.evaluate), so only its own parameter is
// in scope. Names an element the way night-a11y-browser's elName does.
function unreachableControls(selector) {
  const name = (el) => {
    const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '';
    return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + cls;
  };
  const covered = [];
  for (const el of document.querySelectorAll(selector)) {
    if (el.disabled) continue;
    // Skip what nobody can see: display:none, visibility:hidden, or a closed
    // fade-in (opacity:0 on the element or an ancestor — a hidden win/menu
    // panel). checkVisibility walks ancestors and covers all three.
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue; // no box
    const x = Math.round(r.left + r.width / 2);
    const y = Math.round(r.top + r.height / 2);
    // Only a control whose centre is on screen can be tapped there.
    if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight) continue;
    const hit = document.elementFromPoint(x, y);
    // Reachable: the control itself, something inside it, or a <label> that
    // wraps it — a visually hidden checkbox inside its label is tapped through
    // the label, so a hit on the label is a hit on the control.
    const viaLabel = [...(el.labels || [])].some((l) => l === hit || l.contains(hit));
    if (!hit || hit === el || el.contains(hit) || viaLabel) continue;
    // Behind an open modal the control is meant to be unreachable for now.
    const modal = hit.closest('[role=dialog][aria-modal=true], [role=alertdialog][aria-modal=true], dialog:modal');
    // Only a modal that is itself visible: one faded to opacity:0 or set to
    // visibility:hidden still swallows the tap with nothing shown.
    if (modal && !modal.contains(el) && modal.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    covered.push({ name: name(el), hit: name(hit) });
  }
  return covered;
}

export async function checkTapReach({ page, report }) {
  const covered = await page.evaluate(unreachableControls, SELECTOR);
  for (const c of covered) {
    report.fail('tap-reach', `${c.name} is covered at its centre by ${c.hit}`);
  }
}
