interface Star { x: number; y: number; r: number; phase: number; }

const frac = (n: number): number => n - Math.floor(n);

function starAt(i: number): Star {
  return {
    x: frac(Math.sin(i * 12.9898) * 43758.5453) * 0.94 + 0.03,
    y: frac(Math.sin(i * 78.233) * 12345.6789) * 0.55 + 0.03,
    r: 0.6 + frac(Math.sin(i * 3.17) * 2718.28) * 1.2,
    phase: i * 0.7,
  };
}

/** A calm night sky: a soft gradient, a low moon, sparse stars and far hills. */
export class Sky {
  private readonly stars: Star[] = Array.from({ length: 64 }, (_, i) => starAt(i));

  draw(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, reduced: boolean): void {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, "#0a1226");
    sky.addColorStop(0.6, "#0d1930");
    sky.addColorStop(1, "#101d34");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    this.drawStars(ctx, w, h, time, reduced);
    this.drawMoon(ctx, w, h);
    this.drawHills(ctx, w, h);
  }

  private drawStars(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, reduced: boolean): void {
    for (const star of this.stars) {
      const twinkle = reduced ? 1 : 0.72 + 0.28 * Math.sin(time * 0.0011 + star.phase);
      ctx.globalAlpha = 0.28 + 0.5 * twinkle;
      ctx.fillStyle = "#cdddf6";
      ctx.beginPath();
      ctx.arc(star.x * w, star.y * h, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawMoon(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const mx = w * 0.78;
    const my = h * 0.14;
    const halo = ctx.createRadialGradient(mx, my, 4, mx, my, 90);
    halo.addColorStop(0, "rgba(226,236,255,0.30)");
    halo.addColorStop(1, "rgba(226,236,255,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(mx - 90, my - 90, 180, 180);
    ctx.fillStyle = "#eaf0ff";
    ctx.beginPath();
    ctx.arc(mx, my, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawHills(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const base = h * 0.9;
    ctx.fillStyle = "#0a1424";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, base - 30);
    ctx.quadraticCurveTo(w * 0.28, base - 78, w * 0.55, base - 34);
    ctx.quadraticCurveTo(w * 0.8, base - 2, w, base - 46);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  }
}
