import { goldenAwake, goldenTotal } from './field.js';
export function grabHud(root) {
    const pick = (id) => {
        const el = root.getElementById(id);
        if (el === null)
            throw new Error(`missing #${id}`);
        return el;
    };
    return {
        level: pick('level'),
        goal: pick('goal'),
        pollen: pick('pollen'),
        meter: pick('meter'),
        message: pick('message'),
        banner: pick('banner'),
        bannerText: pick('banner-text'),
        note: pick('note'),
    };
}
function setText(el, text) {
    if (el.textContent !== text)
        el.textContent = text;
}
export function refresh(hud, state) {
    const awake = goldenAwake(state.bough);
    const total = goldenTotal(state.bough);
    setText(hud.level, `Bough ${state.boughIndex + 1}`);
    setText(hud.goal, `Golden blossoms ${awake} of ${total}`);
    setText(hud.pollen, `Pollen ${state.pollen}`);
    hud.meter.style.width = `${Math.min(100, state.meter)}%`;
    setText(hud.message, state.phase === 'cleared' ? '' : state.message);
    setText(hud.note, state.phase === 'cleared' ? `Bough ${state.boughIndex + 1} cleared. ${state.pollen} pollen left.` : '');
    const cleared = state.phase === 'cleared';
    if (hud.banner.hidden === cleared) {
        hud.banner.hidden = !cleared;
        setText(hud.bannerText, cleared ? `Bough ${state.boughIndex + 1} is in full bloom!` : '');
    }
}
