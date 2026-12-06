import type { Game, HudState } from './game.js';

export interface HudEls {
  level: HTMLElement;
  ink: HTMLElement;
  inkbar: HTMLElement;
  inkdraft: HTMLElement;
  hint: HTMLElement;
  undo: HTMLButtonElement;
  clear: HTMLButtonElement;
  roll: HTMLButtonElement;
  help: HTMLButtonElement;
  overlay: HTMLElement;
  panelTitle: HTMLElement;
  panelText: HTMLElement;
  panelBtn: HTMLButtonElement;
}

export function grabEls(doc: Document): HudEls {
  const q = <T extends HTMLElement>(id: string): T => {
    const el = doc.getElementById(id);
    if (!el) throw new Error(`missing #${id}`);
    return el as T;
  };
  return {
    level: q('level'),
    ink: q('ink'),
    inkbar: q('inkbar'),
    inkdraft: q('inkdraft'),
    hint: q('hint'),
    undo: q<HTMLButtonElement>('btnUndo'),
    clear: q<HTMLButtonElement>('btnClear'),
    roll: q<HTMLButtonElement>('btnRoll'),
    help: q<HTMLButtonElement>('btnHelp'),
    overlay: q('overlay'),
    panelTitle: q('panelTitle'),
    panelText: q('panelText'),
    panelBtn: q<HTMLButtonElement>('panelBtn'),
  };
}

export function renderHud(els: HudEls, s: HudState): void {
  els.level.textContent = s.levelLabel;
  // The bar is the ink left; while drafting, the draft's cost is carved off its end live.
  const left = Math.max(0, s.budget - s.inkUsed - s.draftCost);
  const pct = (v: number): string => `${((v / s.budget) * 100).toFixed(1)}%`;
  els.inkbar.style.width = pct(left);
  els.inkdraft.style.width = pct(s.draftCost);
  els.ink.classList.toggle('over', s.draftOver);
  els.ink.setAttribute('aria-label', `Ink: ${Math.round(left)} of ${s.budget} left`);
  els.hint.hidden = s.message.length === 0 && s.hint.length === 0;
  els.hint.textContent = s.message || s.hint;
  els.undo.disabled = !s.canEdit;
  els.clear.disabled = !s.canEdit || s.inkUsed === 0;
  els.roll.disabled = !s.canEdit && s.phase !== 'run';
  els.roll.textContent = s.canEdit ? 'Release' : 'Reset';
}

export function bindControls(els: HudEls, game: Game, onHelp: () => void): void {
  els.undo.addEventListener('click', () => game.undo());
  els.clear.addEventListener('click', () => game.clear());
  els.help.addEventListener('click', onHelp);
  els.roll.addEventListener('click', () => {
    if (game.phase === 'plan') game.release();
    else game.reset();
  });
}
