import { Hud } from './session.js';

function byId(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing #${id}`);
  return el;
}

// Small DOM wrapper for the HUD: level line, goal, hint, progress and banner.
export class HudView {
  private level = byId('level');
  private goal = byId('goal');
  private hint = byId('hint');
  private bar = byId('bar-fill');
  private note = byId('note');
  private banner = byId('banner');
  private bannerText = byId('banner-text');
  private next: HTMLButtonElement;

  constructor(action: (label: string) => void, restart: () => void) {
    this.next = byId('next') as HTMLButtonElement;
    this.next.addEventListener('click', () => action(this.next.textContent ?? 'Continue'));
    const again = byId('restart') as HTMLButtonElement;
    again.addEventListener('click', restart);
  }

  update(hud: Hud): void {
    this.level.textContent = hud.level;
    this.goal.textContent = hud.goal;
    this.hint.textContent = hud.hint;
    this.bar.style.transform = `scaleX(${hud.progress.toFixed(3)})`;
  }

  announce(text: string): void {
    this.note.textContent = text;
  }

  showBanner(text: string, label: string): void {
    this.bannerText.textContent = text;
    this.next.textContent = label;
    this.banner.hidden = false;
    this.next.focus();
  }

  hideBanner(): void {
    this.banner.hidden = true;
  }

  bannerOpen(): boolean {
    return !this.banner.hidden;
  }
}
