import { Sky } from "./background.js";
import { closeness } from "./colour.js";
import { Ripples } from "./effects.js";
import { bindPond } from "./input.js";
import { JARS, LEVELS } from "./levels.js";
import { drawBoard, pondShape } from "./render.js";
import { Session } from "./session.js";
import { announce, collectUi, hideBanner, renderJars, setText, showBanner } from "./ui.js";
import type { Firefly, Jar } from "./types.js";

interface FlySpec { nx: number; ny: number; phase: number; }

interface TintpoolHandle {
  read(): { pond: number; matched: boolean; history: number; water: string };
  pour(jarId: string, held?: boolean): void;
  next(): void;
}

declare global {
  interface Window { tintpool: TintpoolHandle }
}

const FLIES: FlySpec[] = Array.from({ length: 14 }, (_, i) => ({
  nx: ((i * 0.618) % 1) * 0.9 + 0.05,
  ny: ((i * 0.37) % 1) * 0.5 + 0.03,
  phase: i * 0.9,
}));

function contextOf(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d");
  if (ctx === null) throw new Error("Tintpool: no 2d canvas context");
  return ctx;
}

const ui = collectUi();
const boardCtx = contextOf(ui.board);
const bgCtx = contextOf(ui.bg);

const session = new Session();
const ripples = new Ripples();
const sky = new Sky();
let dpr = 1;
let celebrated = false;
let last = performance.now();

function flyField(w: number, h: number): Firefly[] {
  return FLIES.map((fly) => ({ x: fly.nx * w, y: fly.ny * h, phase: fly.phase, bob: 4 + (fly.phase % 3) }));
}

function sizeCanvas(canvas: HTMLCanvasElement, w: number, h: number): void {
  const pw = Math.round(w * dpr);
  const ph = Math.round(h * dpr);
  if (canvas.width === pw && canvas.height === ph) return;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.width = pw;
  canvas.height = ph;
}

function fit(): void {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  const stage = ui.board.parentElement?.getBoundingClientRect();
  const w = Math.max(260, Math.floor((stage?.width ?? 360) - 2));
  const h = Math.max(220, Math.floor((stage?.height ?? 360) - 2));
  sizeCanvas(ui.board, w, h);
  sizeCanvas(ui.bg, window.innerWidth, window.innerHeight);
}

function watchMatch(): void {
  if (!session.matched || celebrated) return;
  celebrated = true;
  const lastPond = !session.hasNext;
  const label = lastPond ? "First pond" : "Next pond";
  const text = lastPond ? "Every pond is lit." : `${session.level.name} settled.`;
  showBanner(ui, { text, label });
  announce(ui, lastPond ? "Every pond is lit." : `Pond matched: ${session.level.name}`);
}

function pourJar(jar: Jar, held = false): void {
  if (session.matched) return;
  session.pour(jar.id, held);
  const pond = pondShape(ui.board.clientWidth, ui.board.clientHeight);
  ripples.spawn(pond.cx, pond.cy, held ? 0.3 : 0.18);
  announce(ui, held ? `${jar.name}, a deep pour` : `${jar.name} poured`);
  watchMatch();
}

function doUndo(): void {
  if (session.matched) return;
  session.undo();
  announce(ui, "The last pour is skimmed back");
}

function doRestart(): void {
  session.restart();
  celebrated = false;
  ripples.clear();
  hideBanner(ui);
  announce(ui, "The pond is clear again");
}

function doNext(): void {
  if (session.hasNext) session.advance();
  else session.toStart();
  celebrated = false;
  ripples.clear();
  hideBanner(ui);
  showPond();
}

function showPond(): void {
  const level = session.level;
  setText(ui, { level: `Pond ${session.index + 1} of ${LEVELS.length}`, goal: "Match the lantern", hint: level.hint });
  renderJars(ui, level.jars.map((id) => JARS[id]), pourJar);
  announce(ui, `${level.name}. ${level.hint}`);
}

function frame(now: number): void {
  const dt = Math.min(64, now - last);
  last = now;
  ripples.update(dt);
  sky.update(dt, now);
  const w = ui.board.clientWidth;
  const h = ui.board.clientHeight;
  bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  sky.draw(bgCtx, window.innerWidth, window.innerHeight, now);
  boardCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawBoard(boardCtx, w, h, {
    water: session.water,
    target: session.level.target,
    closeness: closeness(session.water, session.level.target),
    matched: session.matched,
    time: now,
    ripples: ripples.list,
    fireflies: flyField(w, h),
  });
  watchMatch();
  requestAnimationFrame(frame);
}

bindPond(ui.board, {
  stir: (x, y) => { ripples.spawn(x, y, 0.3); },
  wake: (x, y) => { ripples.spawn(x, y, 0.08); },
});
ui.undo.addEventListener("click", doUndo);
ui.restart.addEventListener("click", doRestart);
ui.next.addEventListener("click", doNext);
window.addEventListener("resize", fit);
if (typeof ResizeObserver !== "undefined" && ui.board.parentElement) {
  new ResizeObserver(fit).observe(ui.board.parentElement);
}

window.tintpool = {
  read: () => ({
    pond: session.index,
    matched: session.matched,
    history: session.history.length,
    water: `${session.water.r.toFixed(2)},${session.water.g.toFixed(2)},${session.water.b.toFixed(2)}`,
  }),
  pour: (jarId: string, held = false) => pourJar(JARS[jarId], held),
  next: doNext,
};

showPond();
fit();
requestAnimationFrame(frame);
