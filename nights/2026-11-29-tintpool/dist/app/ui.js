import { toCss } from "./colour.js";
function need(id) {
    const found = document.getElementById(id);
    if (found === null)
        throw new Error(`Tintpool: missing #${id}`);
    return found;
}
export function collectUi() {
    return {
        bg: need("bg"),
        board: need("board"),
        level: need("level"),
        goal: need("goal"),
        hint: need("hint"),
        jars: need("jars"),
        undo: need("undo"),
        restart: need("restart"),
        banner: need("banner"),
        bannerText: need("banner-text"),
        next: need("next"),
        note: need("note"),
    };
}
export function setText(ui, text) {
    ui.level.textContent = text.level;
    ui.goal.textContent = text.goal;
    ui.hint.textContent = text.hint;
}
export function announce(ui, text) { ui.note.textContent = text; }
export function showBanner(ui, banner) {
    ui.bannerText.textContent = banner.text;
    ui.next.textContent = banner.label;
    ui.banner.hidden = false;
}
export function hideBanner(ui) { ui.banner.hidden = true; }
export function renderJars(ui, jars, onPour) {
    ui.jars.replaceChildren(...jars.map((jar) => makeJar(jar, onPour)));
}
function makeJar(jar, onPour) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "jar";
    button.setAttribute("aria-label", `Pour ${jar.name}`);
    const dot = document.createElement("span");
    dot.className = "dot";
    dot.style.background = toCss(jar.colour);
    dot.style.color = toCss(jar.colour);
    const name = document.createElement("span");
    name.textContent = jar.name;
    button.append(dot, name);
    bindHold(button, jar, onPour);
    return button;
}
// A quick tap pours one measure; holding the jar for a moment pours a deep one.
function bindHold(button, jar, onPour) {
    let timer = 0;
    let held = false;
    const stop = () => { if (timer) {
        window.clearTimeout(timer);
        timer = 0;
    } };
    button.addEventListener("pointerdown", () => {
        held = false;
        timer = window.setTimeout(() => { held = true; onPour(jar, true); }, 320);
    });
    button.addEventListener("pointerup", () => {
        stop();
        if (held) {
            held = false;
            return;
        }
        onPour(jar, false);
    });
    button.addEventListener("pointerleave", () => { stop(); held = false; });
    button.addEventListener("pointercancel", () => { stop(); held = false; });
    button.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ")
            return;
        event.preventDefault();
        onPour(jar, false);
    });
}
