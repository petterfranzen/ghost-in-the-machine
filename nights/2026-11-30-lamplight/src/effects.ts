import type { Ripple } from "./types.js";

export interface RippleSpec { warm?: boolean; size?: number; life?: number; }

/** A short expanding ring drawn where a lantern is hung or taken down. */
export class Ripples {
  list: Ripple[] = [];

  spawn(x: number, y: number, spec: RippleSpec = {}): void {
    this.list.push({
      x,
      y,
      age: 0,
      life: spec.life ?? 720,
      size: spec.size ?? 12,
      warm: spec.warm ?? true,
    });
  }

  update(dt: number): void {
    for (const ripple of this.list) ripple.age += dt;
    this.list = this.list.filter((ripple) => ripple.age < ripple.life);
  }

  clear(): void { this.list = []; }
}
