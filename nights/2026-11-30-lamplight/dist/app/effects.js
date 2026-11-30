/** A short expanding ring drawn where a lantern is hung or taken down. */
export class Ripples {
    list = [];
    spawn(x, y, spec = {}) {
        this.list.push({
            x,
            y,
            age: 0,
            life: spec.life ?? 720,
            size: spec.size ?? 12,
            warm: spec.warm ?? true,
        });
    }
    update(dt) {
        for (const ripple of this.list)
            ripple.age += dt;
        this.list = this.list.filter((ripple) => ripple.age < ripple.life);
    }
    clear() { this.list = []; }
}
