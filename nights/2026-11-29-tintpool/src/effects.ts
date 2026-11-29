import type { Ripple } from "./types.js";

export class Ripples {
  private readonly items: Ripple[] = [];

  get list(): Ripple[] { return this.items; }

  spawn(x: number, y: number, size: number): void {
    this.items.push({ x, y, age: 0, life: 1200, size });
    if (this.items.length > 80) this.items.shift();
  }

  update(dt: number): void {
    for (const ripple of this.items) ripple.age += dt;
    for (let i = this.items.length - 1; i >= 0; i -= 1) {
      if (this.items[i].age >= this.items[i].life) this.items.splice(i, 1);
    }
  }

  clear(): void { this.items.length = 0; }
}
