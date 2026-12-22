// What moves. The page is rebuilt as HTML on every render, so CSS transitions
// never run; instead this layer remembers the page as it was, compares it with
// the one just drawn, and plays the difference with the Web Animations API.
//
// It never holds anything up: the new page is complete and live before the
// first frame, everything that flies ignores the pointer, and the next render
// ends whatever is still moving. Only transform and opacity change, so the
// compositor can carry it on a slow phone. With reduced motion it does nothing.
import { GOODS } from './cards.ts';
import type { Good } from './cards.ts';
import { BLIGHT_MAX, BLOOM_GOAL, FROST_MAX, cropOf, isRipe } from './garden.ts';
import type { Run } from './garden.ts';

const GROW = 'cubic-bezier(.2,.7,.2,1)';
const OUT = 'ease-out';

interface Bed { crop: string | null; days: number; growth: number; ripe: boolean; mark: string }

// The run in the few numbers the page shows.
interface Shown {
  seed: number;
  day: number;
  over: boolean;
  bars: Record<'bloom' | 'frost' | 'blight', number>;
  larder: Record<Good, number>;
  beds: Bed[];
  held: number[];
}

export interface Box { left: number; top: number; width: number; height: number }

const read = (run: Run): Shown => ({
  seed: run.seed, day: run.day, over: run.phase !== 'play',
  bars: { bloom: run.bloom, frost: run.frost, blight: run.blight },
  larder: { ...run.larder },
  beds: run.planters.map((p) => ({ crop: p.crop, days: p.crop ? cropOf(run, p.crop).days : 1, growth: p.growth, ripe: isRipe(run, p), mark: `${p.mulch}${p.cloche}${p.fed}` })),
  held: run.held.map((o) => o.id),
});

// How tall a plant is drawn (plants.ts: 14 + 60 of its 90 units when ripe).
export const drawnHeight = (days: number, growth: number): number =>
  growth <= 0 ? 8 : 14 + 60 * Math.min(1, growth / days);

// The goods a harvest sends to the larder: one icon a unit, six at most, every
// good that came in represented.
export function harvestIcons(before: Record<Good, number>, after: Record<Good, number>, most = 6): Good[] {
  const gained = GOODS.map((g) => ({ g, n: Math.max(0, after[g] - before[g]) })).filter((x) => x.n > 0);
  const out: Good[] = [];
  while (out.length < most && gained.some((x) => x.n > 0)) for (const x of gained) if (x.n > 0 && out.length < most) { out.push(x.g); x.n -= 1; }
  return out;
}

export class FxLayer {
  private readonly root: HTMLElement;
  private readonly run: () => Run | null;
  private readonly selected: () => number | null;
  private readonly still = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly air: HTMLElement; // what flies between places
  private was: Shown | null = null;
  private picked: number | null = null;
  private running: Animation[] = [];
  private ghosts: Element[] = [];
  private counting = 0;
  // Taken from the old page just before it goes.
  private flown: { art: HTMLElement; box: Box } | null = null;
  private bedBoxes: Box[] = [];
  private heldOld = new Map<number, { node: HTMLElement; box: Box }>();
  private house: Element | null = null;

  constructor(root: HTMLElement, run: () => Run | null, selected: () => number | null) {
    this.root = root;
    this.run = run;
    this.selected = selected;
    this.air = document.createElement('div');
    this.air.className = 'air';
    this.air.setAttribute('aria-hidden', 'true');
    document.body.append(this.air);
  }

  // End everything that is moving, at once, and clear up after it.
  private finish(): void {
    cancelAnimationFrame(this.counting);
    for (const a of this.running) a.cancel();
    for (const g of this.ghosts) g.remove();
    this.running = [];
    this.ghosts = [];
  }

  before(): void {
    this.finish();
    this.flown = null;
    this.heldOld.clear();
    this.house = null;
    if (this.still.matches || !this.was) return;
    const now = this.run();
    if (!now || now.seed !== this.was.seed) return;
    const next = read(now);
    if (JSON.stringify(next) === JSON.stringify(this.was)) return; // only words changed
    const box = (el: Element): Box => { const { left, top, width, height } = el.getBoundingClientRect(); return { left, top, width, height }; };
    if (this.picked !== null) {
      const art = this.root.querySelector<HTMLElement>(`[data-card="${this.picked}"] .card__art`);
      if (art) this.flown = { art, box: box(art) };
    }
    this.bedBoxes = [...this.root.querySelectorAll('[data-planter]')].map(box);
    this.root.querySelectorAll<HTMLElement>('[data-deliver]').forEach((node) => this.heldOld.set(Number(node.dataset.deliver), { node, box: box(node) }));
    this.house = this.root.querySelector('.scene > .house');
  }

  after(): void {
    const run = this.run();
    const was = this.was;
    const now = run ? read(run) : null;
    this.was = now;
    this.picked = this.selected();
    if (this.still.matches || !was || !now || was.seed !== now.seed || JSON.stringify(was) === JSON.stringify(now)) return;
    this.gauges(was, now);
    if (now.day !== was.day) this.dayPasses(was, now);
    else {
      this.planters(was, now);
      this.basket(was, now);
    }
  }

  private play(el: Element | null, frames: Keyframe[], options: KeyframeAnimationOptions): Animation | null {
    if (!el) return null;
    const a = el.animate(frames, { fill: 'backwards', ...options });
    this.running.push(a);
    return a;
  }

  // Something that exists only while it moves.
  private ghost(node: Element, into: Element, frames: Keyframe[], options: KeyframeAnimationOptions, done?: () => void): void {
    into.append(node);
    this.ghosts.push(node);
    const a = this.play(node, frames, { fill: 'both', ...options });
    a?.addEventListener('finish', () => { node.remove(); done?.(); });
  }

  private place(node: HTMLElement, b: Box): HTMLElement {
    node.style.cssText += `;position:absolute;margin:0;left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`;
    return node;
  }

  // The bars slide to their new length and the numbers count along. The page
  // already holds the true number; the counting one is drawn over it.
  private gauges(was: Shown, now: Shown): void {
    const max = { bloom: BLOOM_GOAL, frost: FROST_MAX, blight: BLIGHT_MAX };
    const moved: { el: HTMLElement; from: number; to: number }[] = [];
    for (const k of ['bloom', 'frost', 'blight'] as const) {
      if (was.bars[k] === now.bars[k]) continue;
      this.play(this.root.querySelector(`.ribbon--${k} .ribbon__fill`), [{ transform: `scaleX(${was.bars[k] / max[k]})` }, { transform: `scaleX(${now.bars[k] / max[k]})` }], { duration: 500, easing: OUT });
      const el = this.root.querySelector<HTMLElement>(`.ribbon--${k} .ribbon__value b`);
      if (el) moved.push({ el, from: was.bars[k], to: now.bars[k] });
    }
    if (!moved.length) return;
    const start = performance.now();
    const step = (t: number): void => {
      const q = Math.min(1, Math.max(0, (t - start) / 500));
      for (const m of moved) {
        if (q < 1) m.el.dataset.count = String(Math.round(m.from + (m.to - m.from) * (1 - (1 - q) ** 2)));
        else delete m.el.dataset.count;
      }
      if (q < 1) this.counting = requestAnimationFrame(step);
    };
    step(start);
  }

  // The evening. Night dips over the plate while the next day comes down the
  // glass from the ridge, bringing its sky and the longer frost; then the crops
  // that grew, grow. All done in 900ms.
  private dayPasses(was: Shown, now: Shown): void {
    const scene = this.root.querySelector('.scene');
    if (!scene) return;
    this.play(scene.querySelector('.scene__night'), [{ opacity: 0 }, { opacity: 0.45, offset: 0.4 }, { opacity: 0 }], { duration: 500, easing: 'ease-in-out' });
    if (this.house) {
      // The old plate stays below a falling edge: the frame slides down and its
      // picture slides up by as much, so the picture itself holds still.
      const pane = document.createElement('div');
      pane.className = 'scene__old';
      pane.append(this.house);
      const how = { duration: 600, easing: 'ease-in-out' };
      this.play(this.house, [{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], { ...how, fill: 'both' });
      this.ghost(pane, scene, [{ transform: 'translateY(0)' }, { transform: 'translateY(100%)' }], how);
    }
    now.beds.forEach((b, i) => {
      const old = was.beds[i];
      if (!old || !b.crop || old.crop !== b.crop || old.growth === b.growth) return;
      this.grow(i, old, b, 250 + i * 10);
    });
    // A new season's draft may already be up: it fades in, live from the start.
    this.play(this.root.querySelector('.layer'), [{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: OUT });
    [...this.root.querySelectorAll('[data-hand] .card')].forEach((c, i) => this.play(c, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 180, delay: i * 25, easing: OUT }));
  }

  private grow(i: number, old: Bed, b: Bed, delay: number): void {
    const plant = this.root.querySelector(`[data-planter="${i}"] .plant`);
    const from = drawnHeight(b.days, old.growth) / drawnHeight(b.days, b.growth);
    const ripened = b.ripe && !old.ripe;
    this.play(plant, ripened
      ? [{ transform: `scale(${from})`, opacity: 0.3 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.65 }, { transform: 'scale(1)', opacity: 1 }]
      : [{ transform: `scale(${from})` }, { transform: 'scale(1)' }], { duration: 600, delay, easing: GROW });
  }

  // Within a day: a card lands on a planter, or a crop goes to the larder.
  private planters(was: Shown, now: Shown): void {
    // Picked: the bed is empty, or a crop that grows back starts again lower.
    const cut = now.beds.findIndex((b, i) => was.beds[i]?.crop && (!b.crop || b.growth < was.beds[i].growth));
    const target = cut >= 0 ? -1 : now.beds.findIndex((b, i) => was.beds[i] && b.crop && (b.crop !== was.beds[i].crop || b.growth !== was.beds[i].growth || b.mark !== was.beds[i].mark));
    if (target >= 0) {
      const b = now.beds[target], old = was.beds[target];
      const to = this.root.querySelector(`[data-planter="${target}"] .bed__box`)?.getBoundingClientRect();
      if (this.flown && to) {
        const f = this.flown.box;
        const dx = to.left + to.width / 2 - (f.left + f.width / 2), dy = to.top - (f.top + f.height / 2);
        this.ghost(this.place(this.flown.art, f), this.air, [
          { transform: 'none', opacity: 1 }, { transform: `translate(${dx * 0.8}px, ${dy * 0.86}px) scale(.5)`, opacity: 1, offset: 0.75 },
          { transform: `translate(${dx}px, ${dy}px) scale(.3)`, opacity: 0 },
        ], { duration: 260, easing: 'ease-in' });
      }
      if (!old.crop) this.play(this.root.querySelector(`[data-planter="${target}"] .plant`), [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 260, delay: 200, easing: GROW });
      else if (old.growth !== b.growth) this.grow(target, old, b, 200);
      else this.play(this.root.querySelector(`[data-planter="${target}"] .mark`), [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 200 });
      return;
    }
    const from = this.bedBoxes[cut];
    if (cut < 0 || !from) return;
    const arrived = new Set<Good>();
    harvestIcons(was.larder, now.larder).forEach((g, i) => {
      const cell = this.root.querySelector<HTMLElement>(`[data-good="${g}"]`);
      const icon = cell?.querySelector('.good-art');
      if (!cell || !icon) return;
      const at = icon.getBoundingClientRect(), size = 28;
      const x = from.left + from.width / 2 - size / 2 + ((i % 3) - 1) * 14, y = from.top + from.height * 0.45;
      const dx = at.left + at.width / 2 - size / 2 - x, dy = at.top + at.height / 2 - size / 2 - y;
      const lift = 60 + Math.abs(dx) * 0.08;
      // A thrown arc: even across, and up before it comes down.
      const arc: Keyframe[] = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => ({ transform: `translate(${(dx * t).toFixed(1)}px, ${(dy * t - 4 * lift * t * (1 - t)).toFixed(1)}px)`, opacity: t === 1 ? 0.4 : 1 }));
      const first = !arrived.has(g);
      arrived.add(g);
      this.ghost(this.place(icon.cloneNode(true) as HTMLElement, { left: x, top: y, width: size, height: size }), this.air, arc, { duration: 380, delay: i * 50 });
      if (first) this.play(cell.querySelector('b'), [{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 220, delay: i * 50 + 340 });
      if (first) this.play(cell, [{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 220, delay: i * 50 + 340 });
    });
  }

  // A filled order settles in; a delivered one slides away and fades.
  private basket(was: Shown, now: Shown): void {
    for (const id of now.held) if (!was.held.includes(id)) {
      this.play(this.root.querySelector(`[data-deliver="${id}"]`), [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: OUT });
    }
    for (const id of was.held) if (!now.held.includes(id)) {
      const old = this.heldOld.get(id);
      if (!old) continue;
      old.node.removeAttribute('data-deliver');
      old.node.tabIndex = -1;
      this.ghost(this.place(old.node, old.box), this.air, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(70px)', opacity: 0 }], { duration: 300, easing: 'ease-in' });
    }
  }
}
