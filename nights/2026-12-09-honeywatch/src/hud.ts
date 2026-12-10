// The thin DOM layer: month, jar, hives, pause, and the three cards a
// full jar brings. Kept out of the canvas so the numbers are readable.

import { SUMMER } from './config.ts';
import { summerFraction } from './spawn.ts';
import { UPGRADES, level } from './upgrades.ts';
import type { World } from './types.ts';

export const HINT_KEY = 'honeywatch.hint.seen';

export interface Host {
  togglePause(): void;
  pick(id: string): void;
  restart(): void;
  hintSeen(): boolean;
  hintSeenMark(): void;
}

function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Honeywatch is missing #${id}`);
  return node as T;
}

const pct = (v: number): string => `${Math.max(0, Math.min(100, v * 100)).toFixed(1)}%`;

const honeyColour = (frac: number): string => (frac > 0.6 ? '#7fb04a' : frac > 0.3 ? '#e0a63a' : '#d4553f');

export class Hud {
  private readonly monthName = byId('month-name');
  private readonly summerFill = byId('summer-fill');
  private readonly jarFill = byId('jar-fill');
  private readonly jarCount = byId('jar-count');
  private readonly hives = [byId('hive-fill-0'), byId('hive-fill-1'), byId('hive-fill-2')];
  private readonly pauseBtn = byId<HTMLButtonElement>('pause');
  private readonly helpBtn = byId('help');
  private readonly pausedChip = byId('paused-chip');
  private readonly hint = byId('hint');
  private readonly hintGo = byId('hint-go');
  private readonly offer = byId('offer');
  private readonly offerList = byId('offer-list');
  private readonly summary = byId('summary');
  private readonly summaryTitle = byId('summary-title');
  private readonly summaryLine = byId('summary-line');
  private readonly summaryBody = byId('summary-body');
  private readonly newSummer = byId('new-summer');
  private offerKey = '';
  private summaryShown = false;
  private hintChecked = false;

  constructor(private readonly host: Host) {
    this.pauseBtn.addEventListener('click', () => this.host.togglePause());
    this.helpBtn.addEventListener('click', () => this.openHint());
    this.hintGo.addEventListener('click', () => {
      this.hint.hidden = true;
      this.host.hintSeenMark();
    });
    this.newSummer.addEventListener('click', () => {
      this.summaryShown = false;
      this.host.restart();
    });
  }

  private openHint(): void {
    this.hint.hidden = false;
  }

  reset(): void {
    this.offerKey = '';
    this.summaryShown = false;
    this.offer.hidden = true;
    this.summary.hidden = true;
  }

  render(world: World): void {
    if (!this.hintChecked) {
      this.hintChecked = true;
      this.hint.hidden = this.host.hintSeen();
    }
    this.monthName.textContent = SUMMER[world.month].name;
    this.summerFill.style.width = pct(summerFraction(world));
    this.jarFill.style.width = pct(world.jar / world.jarMax);
    this.jarCount.textContent = `${Math.round(world.jar)} of ${world.jarMax}`;
    world.hives.forEach((hive, i) => {
      const fill = this.hives[i];
      if (!fill) return;
      const frac = hive.honey / hive.max;
      fill.style.width = pct(frac);
      fill.style.background = honeyColour(frac);
    });
    const inOffer = world.offer.length > 0;
    // While the offer or the summary is up, the button does nothing: leave it as "Pause".
    const blocked = inOffer || world.over;
    this.pauseBtn.textContent = world.paused && !blocked ? 'Resume' : 'Pause';
    this.pauseBtn.disabled = blocked;
    this.pausedChip.hidden = !(world.paused && !blocked);

    const key = world.offer.join(',');
    if (key !== this.offerKey) {
      this.offerKey = key;
      if (inOffer) this.buildOffer(world);
      this.offer.hidden = !inOffer;
    }
    if (world.over && !this.summaryShown) {
      this.summaryShown = true;
      this.buildSummary(world);
      this.summary.hidden = false;
    }
  }

  private buildOffer(world: World): void {
    this.offerList.replaceChildren();
    for (const id of world.offer) {
      const upgrade = UPGRADES.find((u) => u.id === id);
      if (!upgrade) continue;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'btn';
      const name = document.createElement('span');
      const lv = level(world, id) + 1;
      name.textContent = upgrade.max < 9 ? `${upgrade.name} · ${lv} of ${upgrade.max}` : upgrade.name;
      const what = document.createElement('small');
      what.textContent = upgrade.what;
      card.append(name, what);
      card.addEventListener('click', () => this.host.pick(id));
      this.offerList.append(card);
    }
  }

  private buildSummary(world: World): void {
    const days = Math.round(summerFraction(world) * 90);
    const honey = Math.round(world.hives.reduce((sum, hive) => sum + hive.honey, 0));
    const taken = UPGRADES.filter((u) => level(world, u.id) > 0).map(
      (u) => `${u.name} ${level(world, u.id)}`,
    );
    this.summaryTitle.textContent = world.won ? 'You kept the summer' : 'The hives ran dry';
    this.summaryLine.textContent = `${days} of 90 days gone, ${honey} honey still in the hives.`;
    this.summaryBody.textContent = taken.length
      ? `Upgrades taken: ${taken.join(', ')}.`
      : 'No upgrades taken this summer.';
  }
}
