function byId(id) {
    const el = document.getElementById(id);
    if (!el)
        throw new Error(`missing #${id}`);
    return el;
}
// Small DOM wrapper for the HUD: level line, goal, hint, progress and banner.
export class HudView {
    level = byId('level');
    goal = byId('goal');
    hint = byId('hint');
    bar = byId('bar-fill');
    note = byId('note');
    banner = byId('banner');
    bannerText = byId('banner-text');
    next;
    constructor(action, restart) {
        this.next = byId('next');
        this.next.addEventListener('click', () => action(this.next.textContent ?? 'Continue'));
        const again = byId('restart');
        again.addEventListener('click', restart);
    }
    update(hud) {
        this.level.textContent = hud.level;
        this.goal.textContent = hud.goal;
        this.hint.textContent = hud.hint;
        this.bar.style.transform = `scaleX(${hud.progress.toFixed(3)})`;
    }
    announce(text) {
        this.note.textContent = text;
    }
    showBanner(text, label) {
        this.bannerText.textContent = text;
        this.next.textContent = label;
        this.banner.hidden = false;
        this.next.focus();
    }
    hideBanner() {
        this.banner.hidden = true;
    }
    bannerOpen() {
        return !this.banner.hidden;
    }
}
