import { toCss } from "./colour.js";
import type { Jar } from "./types.js";

export type PourFn = (jar: Jar, held: boolean) => void;

export interface Ui {
  bg: HTMLCanvasElement;
  board: HTMLCanvasElement;
  level: HTMLElement;
  goal: HTMLElement;
  hint: HTMLElement;
  jars: HTMLElement;
  undo: HTMLButtonElement;
  restart: HTMLButtonElement;
  banner: HTMLElement;
  bannerText: HTMLElement;
  next: HTMLButtonElement;
  note: HTMLElement;
}

function need<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (found === null) throw new Error(`Tintpool: missing #${id}`);
  return found as T;
}

export function collectUi(): Ui {
  return {
    bg: need<HTMLCanvasElement>("bg"),
    board: need<HTMLCanvasElement>("board"),
    level: need("level"),
    goal: need("goal"),
    hint: need("hint"),
    jars: need("jars"),
    undo: need<HTMLButtonElement>("undo"),
    restart: need<HTMLButtonElement>("restart"),
    banner: need("banner"),
    bannerText: need("banner-text"),
    next: need<HTMLButtonElement>("next"),
    note: need("note"),
  };
}

export interface PondText { level: string; goal: string; hint: string; }
export interface BannerText { text: string; label: string; }

export function setText(ui: Ui, text: PondText): void {
  ui.level.textContent = text.level;
  ui.goal.textContent = text.goal;
  ui.hint.textContent = text.hint;
}

export function announce(ui: Ui, text: string): void { ui.note.textContent = text; }

export function showBanner(ui: Ui, banner: BannerText): void {
  ui.bannerText.textContent = banner.text;
  ui.next.textContent = banner.label;
  ui.banner.hidden = false;
}

export function hideBanner(ui: Ui): void { ui.banner.hidden = true; }

export function renderJars(ui: Ui, jars: Jar[], onPour: PourFn): void {
  ui.jars.replaceChildren(...jars.map((jar) => makeJar(jar, onPour)));
}

function makeJar(jar: Jar, onPour: PourFn): HTMLButtonElement {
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
function bindHold(button: HTMLButtonElement, jar: Jar, onPour: PourFn): void {
  let timer = 0;
  let held = false;
  const stop = () => { if (timer) { window.clearTimeout(timer); timer = 0; } };
  button.addEventListener("pointerdown", () => {
    held = false;
    timer = window.setTimeout(() => { held = true; onPour(jar, true); }, 320);
  });
  button.addEventListener("pointerup", () => {
    stop();
    if (held) { held = false; return; }
    onPour(jar, false);
  });
  button.addEventListener("pointerleave", () => { stop(); held = false; });
  button.addEventListener("pointercancel", () => { stop(); held = false; });
  button.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    onPour(jar, false);
  });
}
