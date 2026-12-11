// The HUD: how far along the route you are, how much height is left, and where
// the next ring sits. It never owns a control the game needs — the whole screen
// is the stick — so it stays out of the tap-reach way and reads calmly.

import type { Flight } from './flight.ts';

const chip = (id: string): HTMLElement => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing #${id}`);
  return el;
};

const REQUIRED_ALT = 300;

export class Hud {
  private readonly flight = chip('flight-chip');
  private readonly progress = chip('progress-chip');
  private readonly alt = chip('alt-fill');
  private readonly lift = chip('lift-chip');
  private readonly arrow = chip('compass-arrow');
  private readonly dist = chip('compass-dist');

  update(flight: Flight, index: number): void {
    const g = flight.glider;
    this.flight.textContent = `Flight ${index + 1}`;
    this.progress.textContent = flight.passed >= flight.total
      ? `All ${flight.total} rings`
      : `Ring ${flight.passed + 1} of ${flight.total}`;

    const pct = Math.max(0, Math.min(1, (g.y - 10) / REQUIRED_ALT));
    this.alt.style.height = `${Math.round(pct * 100)}%`;

    const l = flight.lift;
    this.lift.textContent = l > 2 ? 'Rising air' : l > 0.4 ? 'Warm air' : 'Still air';
    this.lift.className = `chip chip--lift${l > 2 ? ' is-rising' : ''}`;

    const ring = flight.nextRing;
    if (!ring) {
      this.arrow.style.transform = 'rotate(0deg)';
      this.dist.textContent = 'Home';
      return;
    }
    const bearing = Math.atan2(ring.x - g.x, ring.z - g.z);
    let delta = bearing - g.heading;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    this.arrow.style.transform = `rotate(${(-delta * 180) / Math.PI}deg)`;
    const away = Math.hypot(ring.x - g.x, ring.z - g.z);
    this.dist.textContent = `${Math.round(away)} m`;
  }
}
