function need(id) {
    const found = document.getElementById(id);
    if (found === null)
        throw new Error(`Lamplight: missing element #${id}`);
    return found;
}
export function collectUi() {
    return {
        board: need("board"),
        bg: need("bg"),
        level: need("level"),
        goal: need("goal"),
        hint: need("hint"),
        lit: need("lit"),
        banner: need("banner"),
        bannerText: need("banner-text"),
        next: need("next"),
        undo: need("undo"),
        restart: need("restart"),
        note: need("note"),
    };
}
export function setText(ui, bar) {
    ui.level.textContent = bar.level;
    ui.goal.textContent = bar.goal;
    ui.hint.textContent = bar.hint;
    ui.lit.textContent = bar.lit;
}
export function announce(ui, text) {
    ui.note.textContent = text;
}
export function showBanner(ui, text, label) {
    ui.bannerText.textContent = text;
    ui.next.textContent = label;
    ui.banner.hidden = false;
}
export function hideBanner(ui) {
    ui.banner.hidden = true;
}
