// One thumb, one drag: the drag's horizontal travel banks the wing, its
// vertical travel trims the nose. Arrow keys give a desktop player the same
// two axes. Everything eases back to neutral the moment the thumb lifts.

import { clamp, type Control } from './physics.ts';

const DEAD_ZONE = 9;

export class Steering {
  readonly ctrl: Control = { bank: 0, pitch: 0 };
  private pointer: number | null = null;
  private ox = 0;
  private oy = 0;
  private readonly keys = new Set<string>();

  constructor(private readonly surface: HTMLElement) {
    surface.addEventListener('pointerdown', (e) => this.down(e));
    surface.addEventListener('pointermove', (e) => this.move(e));
    surface.addEventListener('pointerup', (e) => this.up(e));
    surface.addEventListener('pointercancel', (e) => this.up(e));
    // iOS selects and magnifies on a long press unless a non-passive touch
    // listener refuses the default; pointer events alone are not enough.
    surface.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    surface.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => this.keys.add(e.key));
    window.addEventListener('keyup', (e) => this.keys.delete(e.key));
    window.addEventListener('blur', () => this.keys.clear());
  }

  private down(e: PointerEvent): void {
    if (this.pointer !== null) return;
    this.pointer = e.pointerId;
    this.ox = e.clientX;
    this.oy = e.clientY;
    this.surface.setPointerCapture?.(e.pointerId);
  }

  private move(e: PointerEvent): void {
    if (e.pointerId !== this.pointer) return;
    this.apply(e.clientX - this.ox, e.clientY - this.oy);
  }

  private up(e: PointerEvent): void {
    if (e.pointerId !== this.pointer) return;
    this.pointer = null;
    this.ctrl.bank = 0;
    this.ctrl.pitch = 0;
  }

  private apply(dx: number, dy: number): void {
    const band = Math.max(60, Math.min(window.innerWidth, window.innerHeight) * 0.22);
    const live = (d: number) => (Math.abs(d) <= DEAD_ZONE ? 0 : d - Math.sign(d) * DEAD_ZONE);
    this.ctrl.bank = clamp(live(dx) / band, -1, 1);
    this.ctrl.pitch = clamp(-live(dy) / band, -1, 1);
  }

  // Fold keyboard input into the control each step, without fighting the drag.
  sample(): Control {
    let { bank, pitch } = this.ctrl;
    if (this.keys.has('ArrowLeft') || this.keys.has('a')) bank -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('d')) bank += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('w')) pitch += 1;
    if (this.keys.has('ArrowDown') || this.keys.has('s')) pitch -= 1;
    return { bank: clamp(bank, -1, 1), pitch: clamp(pitch, -1, 1) };
  }
}
