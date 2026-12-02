// Ripples and the warm glow that spreads when a quay opens. No sound.
const LIFE = 1.4;
export class Effects {
    ripples = [];
    glowValue = 0;
    target = 0;
    ripple(x, y, strength = 1) {
        if (this.ripples.length > 40)
            this.ripples.shift();
        this.ripples.push({ x, y, t: 0, life: LIFE, strength });
    }
    open() {
        this.target = 1;
    }
    close() {
        this.target = 0;
        this.glowValue = 0;
    }
    get glow() {
        return this.glowValue;
    }
    update(dt) {
        this.ripples.forEach((r) => { r.t += dt; });
        this.ripples = this.ripples.filter((r) => r.t < r.life);
        this.glowValue += (this.target - this.glowValue) * Math.min(1, dt * 2);
    }
    draw(ctx) {
        for (const r of this.ripples) {
            const p = r.t / r.life;
            const radius = 6 + p * 46 * r.strength;
            ctx.strokeStyle = `rgba(184,224,255,${(0.4 * (1 - p)).toFixed(3)})`;
            ctx.lineWidth = 2 - p;
            ctx.beginPath();
            ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
}
