interface Star { x: number; y: number; r: number; phase: number; }

export class Sky {
  private stars: Star[] = [];
  private w = 0;
  private h = 0;
  private lastSpawn = 0;
  private flashAge = 1e9;
  private flashX = 0;
  private flashY = 0;

  resize(w: number, h: number): void {
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.stars = Array.from({ length: 90 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h * 0.7,
      r: 0.6 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
    }));
  }

  update(dt: number, time: number): void {
    this.flashAge += dt;
    if (time - this.lastSpawn < 24000 || Math.random() > 0.01) return;
    this.lastSpawn = time;
    this.flashAge = 0;
    this.flashX = this.w * (0.2 + Math.random() * 0.6);
    this.flashY = this.h * (0.05 + Math.random() * 0.2);
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number, time: number): void {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#0a1730");
    sky.addColorStop(0.6, "#08101f");
    sky.addColorStop(1, "#05080f");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    this.drawStars(ctx, time);
    this.drawFlash(ctx);
  }

  private drawStars(ctx: CanvasRenderingContext2D, time: number): void {
    for (const star of this.stars) {
      const twinkle = 0.35 + 0.35 * Math.sin(time / 1100 + star.phase);
      ctx.fillStyle = `rgba(214, 228, 250, ${twinkle})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawFlash(ctx: CanvasRenderingContext2D): void {
    const t = this.flashAge / 1200;
    if (t >= 1) return;
    ctx.save();
    ctx.globalAlpha = Math.sin(t * Math.PI) * 0.8;
    ctx.strokeStyle = "rgba(220, 235, 255, 0.9)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.flashX, this.flashY);
    ctx.lineTo(this.flashX + 90, this.flashY + 34);
    ctx.stroke();
    ctx.restore();
  }
}
