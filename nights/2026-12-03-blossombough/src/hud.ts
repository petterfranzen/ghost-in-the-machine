import { goldenAwake, goldenTotal } from './field.js';
import type { GameState } from './types.js';

export interface Hud {
  level: HTMLElement;
  goal: HTMLElement;
  pollen: HTMLElement;
  meter: HTMLElement;
  message: HTMLElement;
  banner: HTMLElement;
  bannerText: HTMLElement;
  note: HTMLElement;
}

export function grabHud(root: Document): Hud {
  const pick = (id: string): HTMLElement => {
    const el = root.getElementById(id);
    if (el === null) throw new Error(`missing #${id}`);
    return el;
  };
  return {
    level: pick('level'),
    goal: pick('goal'),
    pollen: pick('pollen'),
    meter: pick('meter'),
    message: pick('message'),
    banner: pick('banner'),
    bannerText: pick('banner-text'),
    note: pick('note'),
  };
}

function setText(el: HTMLElement, text: string): void {
  if (el.textContent !== text) el.textContent = text;
}

export function refresh(hud: Hud, state: GameState): void {
  const awake = goldenAwake(state.bough);
  const total = goldenTotal(state.bough);
  setText(hud.level, `Bough ${state.boughIndex + 1}`);
  setText(hud.goal, `Golden blossoms ${awake} of ${total}`);
  setText(hud.pollen, `Pollen ${state.pollen}`);
  hud.meter.style.width = `${Math.min(100, state.meter)}%`;
  setText(hud.message, state.phase === 'cleared' ? '' : state.message);
  setText(hud.note, state.phase === 'cleared' ? `Bough ${state.boughIndex + 1} cleared. ${state.pollen} pollen left.` : '');
  const cleared = state.phase === 'cleared';
  if (hud.banner.hidden === cleared) {
    hud.banner.hidden = !cleared;
    setText(hud.bannerText, cleared ? `Bough ${state.boughIndex + 1} is in full bloom!` : '');
  }
}
