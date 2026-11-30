export interface Ui {
  board: HTMLCanvasElement;
  bg: HTMLCanvasElement;
  level: HTMLElement;
  goal: HTMLElement;
  hint: HTMLElement;
  lit: HTMLElement;
  banner: HTMLElement;
  bannerText: HTMLElement;
  next: HTMLButtonElement;
  undo: HTMLButtonElement;
  restart: HTMLButtonElement;
  note: HTMLElement;
}

function need<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (found === null) throw new Error(`Lamplight: missing element #${id}`);
  return found as T;
}

export function collectUi(): Ui {
  return {
    board: need("board"),
    bg: need("bg"),
    level: need("level"),
    goal: need("goal"),
    hint: need("hint"),
    lit: need("lit"),
    banner: need("banner"),
    bannerText: need("banner-text"),
    next: need("next"),
    undo: need("undo"),
    restart: need("restart"),
    note: need("note"),
  };
}

export interface Bar { level: string; goal: string; hint: string; lit: string; }

export function setText(ui: Ui, bar: Bar): void {
  ui.level.textContent = bar.level;
  ui.goal.textContent = bar.goal;
  ui.hint.textContent = bar.hint;
  ui.lit.textContent = bar.lit;
}

export function announce(ui: Ui, text: string): void {
  ui.note.textContent = text;
}

export function showBanner(ui: Ui, text: string, label: string): void {
  ui.bannerText.textContent = text;
  ui.next.textContent = label;
  ui.banner.hidden = false;
}

export function hideBanner(ui: Ui): void {
  ui.banner.hidden = true;
}
