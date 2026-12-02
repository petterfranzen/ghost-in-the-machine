// The night behind the harbour: sky, moon, stars, a gull, and a seal that
// surfaces only when the player is still. Purely decorative.

interface Star {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly phase: number;
}

interface Drifter {
  x: number;
  y: number;
  active: boolean;
}

const STAR_COUNT = 90;

/** A tiny deterministic generator so the sky looks the same on every load. */
function mulberry(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Ambient {
  private readonly motion: boolean;
  private readonly stars: Star[];
  private w = 0;
  private h = 0;
  private time = 0;
  private idle = 0;
  private nextGull = 14;
  private readonly gull: Drifter = { x: 0, y: 0, active: false };
  private seal = 0;

  constructor(motion: boolean) {
    this.motion = motion;
    const rng = mulberry(9081);
    this.stars = Array.from({ length: STAR_COUNT }, () => ({
      x: rng(),
      y: rng() * 0.62,
      r: 0.6 + rng() * 1.3,
      phase: rng() * Math.PI * 2,
    }));
  }

  resize(w: number, h: number): void {
    this.w = w;
    this.h = h;
  }

  /** Called on any interaction: the seal slips away and the idle clock resets. */
  poke(): void {
    this.idle = 0;
    this.seal = 0;
  }

  update(dt: number): void {
    this.time += this.motion ? dt : 0;
    this.idle += dt;
    this.advanceGull(dt);
    const want = this.idle > 22 ? Math.min(1, this.seal + dt * 0.5) : 0;
    this.seal = Math.max(0, want === 0 ? this.seal - dt * 0.8 : want);
  }

  private advanceGull(dt: number): void {
    if (!this.motion) return;
    if (this.gull.active) {
      this.gull.x += dt * 0.06;
      if (this.gull.x > 1.2) this.gull.active = false;
      return;
    }
    this.nextGull -= dt;
    if (this.nextGull <= 0) {
      this.nextGull = 20 + Math.random() * 20;
      this.gull.active = true;
      this.gull.x = -0.15;
      this.gull.y = 0.12 + Math.random() * 0.18;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    if (this.w === 0) return;
    this.drawSky(ctx);
    this.drawStars(ctx);
    this.drawMoon(ctx);
    this.drawDrifters(ctx);
  }

  private drawSky(ctx: CanvasRenderingContext2D): void {
    const grad = ctx.createLinearGradient(0, 0, 0, this.h);
    grad.addColorStop(0, "#050b14");
    grad.addColorStop(0.55, "#081827");
    grad.addColorStop(1, "#0b2135");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.w, this.h);
  }

  private drawStars(ctx: CanvasRenderingContext2D): void {
    for (const star of this.stars) {
      const twinkle = this.motion ? 0.6 + 0.4 * Math.sin(this.time * 0.8 + star.phase) : 0.8;
      ctx.fillStyle = `rgba(210,230,255,${(0.25 + 0.5 * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(star.x * this.w, star.y * this.h, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawMoon(ctx: CanvasRenderingContext2D): void {
    const x = this.w * 0.82;
    const y = this.h * 0.16;
    const r = Math.max(18, Math.min(this.w, this.h) * 0.05);
    const halo = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 5);
    halo.addColorStop(0, "rgba(226,238,255,0.24)");
    halo.addColorStop(1, "rgba(226,238,255,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, r * 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e9f1ff";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawDrifters(ctx: CanvasRenderingContext2D): void {
    if (this.gull.active) this.drawGull(ctx);
    if (this.seal > 0.02) this.drawSeal(ctx);
  }

  private drawGull(ctx: CanvasRenderingContext2D): void {
    const x = this.gull.x * this.w;
    const y = this.gull.y * this.h;
    const s = Math.max(6, this.w * 0.012);
    ctx.strokeStyle = "rgba(200,215,235,0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - s, y);
    ctx.quadraticCurveTo(x - s * 0.4, y - s * 0.6, x, y);
    ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.6, x + s, y);
    ctx.stroke();
  }

  private drawSeal(ctx: CanvasRenderingContext2D): void {
    const x = this.w * 0.74;
    const base = this.h * 0.9;
    const y = base - this.seal * this.h * 0.03;
    const r = Math.max(10, this.w * 0.02);
    ctx.fillStyle = "rgba(90,110,130,0.55)";
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.4, r, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + r, y - r * 0.9, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
}
