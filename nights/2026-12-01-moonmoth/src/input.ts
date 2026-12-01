import { Drag, Intent, Vec } from './types.js';
import * as C from './config.js';

export type Mapper = (clientX: number, clientY: number) => Vec;

// Turns pointer, touch and keyboard input into one Intent per frame.
export class Input {
  private drag: Drag = { x: 0.5, y: 0.5, active: false };
  private down = false;
  private downT = 0;
  private downPos: Vec = { x: 0.5, y: 0.5 };
  private moved = false;
  private flutter = false;
  private dart: Vec | null = null;
  private keys = { x: 0, y: 0, hold: false };
  private map: Mapper = (x, y) => ({ x, y });
  used = false;
  // Set by the shell: false while the completion banner is showing, so the
  // banner button keeps Space/Enter to itself.
  gate: () => boolean = () => true;

  attach(el: HTMLElement, map: Mapper): void {
    this.map = map;
    el.addEventListener('pointerdown', (e) => this.onDown(e));
    el.addEventListener('pointermove', (e) => this.onMove(e));
    el.addEventListener('pointerup', (e) => this.onUp(e));
    el.addEventListener('pointercancel', (e) => this.onUp(e));
    // Keyboard lives on the window so focus on the banner button (or the
    // body) never cuts the arrow/Space route off from the moth.
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    // iOS Safari still runs its magnifier, long-press selection and double-tap
    // zoom on a canvas even with touch-action/user-select set, so cancel the raw
    // touch stream too. Non-passive: preventDefault() is ignored otherwise.
    // Only cancel what can be cancelled: with touch-action:none Chromium sends
    // non-cancelable touches and logs a warning for every attempt.
    const cancelTouch = (e: TouchEvent): void => {
      if (e.cancelable) e.preventDefault();
    };
    el.addEventListener('touchstart', cancelTouch, { passive: false });
    el.addEventListener('touchmove', cancelTouch, { passive: false });
    el.addEventListener('touchend', cancelTouch, { passive: false });
    for (const name of ['contextmenu', 'selectstart', 'dragstart']) {
      el.addEventListener(name, (e) => e.preventDefault());
    }
  }

  private onDown(e: PointerEvent): void {
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    this.down = true;
    this.moved = false;
    this.downT = performance.now() / 1000;
    this.downPos = this.map(e.clientX, e.clientY);
    this.drag = { ...this.downPos, active: false };
  }

  private onMove(e: PointerEvent): void {
    if (!this.down) return;
    const p = this.map(e.clientX, e.clientY);
    this.drag.x = p.x;
    this.drag.y = p.y;
    if (Math.hypot(p.x - this.downPos.x, p.y - this.downPos.y) > C.FLICK_DIST) this.moved = true;
    this.drag.active = this.moved;
  }

  private onUp(e: PointerEvent): void {
    if (!this.down) return;
    const p = this.map(e.clientX, e.clientY);
    const dur = performance.now() / 1000 - this.downT;
    const d: Vec = { x: p.x - this.downPos.x, y: p.y - this.downPos.y };
    const dist = Math.hypot(d.x, d.y);
    if (dur < C.FLICK_TIME && dist > C.FLICK_DIST) {
      this.dart = { x: d.x / dist, y: d.y / dist };
    } else if (dur < 0.30 && dist <= C.FLICK_DIST) {
      this.flutter = true;
    }
    this.down = false;
    this.drag.active = false;
  }

  private onKey(e: KeyboardEvent, down: boolean): void {
    if (!this.gate()) return;
    const k = e.key;
    if (k === ' ' || k === 'Enter') {
      // One press, one flutter: a held key's auto-repeat must not refire it
      // after every cooldown, or holding Space climbs a sky on its own.
      if (down && !e.repeat) this.flutter = true;
      e.preventDefault();
      return;
    }
    const step = 1;
    if (k === 'ArrowLeft' || k === 'a') this.keys.x = down ? -step : 0;
    else if (k === 'ArrowRight' || k === 'd') this.keys.x = down ? step : 0;
    else if (k === 'ArrowUp' || k === 'w') this.keys.y = down ? step : 0;
    else if (k === 'ArrowDown' || k === 's') this.keys.y = down ? -step : 0;
    else if (k === 'Shift') this.keys.hold = down;
    else return;
    e.preventDefault();
    this.used = true;
  }

  busy(): boolean {
    return this.down || this.flutter || this.dart !== null || this.keys.x !== 0 || this.keys.y !== 0;
  }

  // Snapshot the frame's intent and clear the one-shot edges.
  take(mothX: number, mothY: number): Intent {
    const keyboard = this.keys.x !== 0 || this.keys.y !== 0;
    let drag: Drag | null = this.drag.active ? { ...this.drag } : null;
    if (keyboard) {
      drag = { x: mothX + this.keys.x * 0.25, y: mothY + this.keys.y * 0.25, active: true };
    }
    const hold = (this.down && !this.moved && performance.now() / 1000 - this.downT > C.HOLD_TIME) || this.keys.hold;
    const intent: Intent = { drag, flutter: this.flutter, dart: this.dart, hold };
    this.flutter = false;
    this.dart = null;
    return intent;
  }
}
