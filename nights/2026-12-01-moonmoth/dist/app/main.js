import { makeStars, makeView, screenX, screenY } from './background.js';
import { Input } from './input.js';
import { World } from './world.js';
import { HudView } from './ui.js';
import { clearedAction, clearedText, endingText, hudFor } from './session.js';
import { drawScene } from './render.js';
import { DT } from './config.js';
function rig() {
    const canvas = document.getElementById('sky');
    const ctx = canvas.getContext('2d');
    if (!ctx)
        throw new Error('no 2d context');
    return { canvas, ctx, view: makeView(canvas.clientWidth, canvas.clientHeight) };
}
function fit(r, dpr) {
    r.canvas.width = Math.round(r.canvas.clientWidth * dpr);
    r.canvas.height = Math.round(r.canvas.clientHeight * dpr);
    r.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    r.view = makeView(r.canvas.clientWidth, r.canvas.clientHeight);
}
export function boot() {
    const r = rig();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const stars = makeStars(150);
    const world = new World();
    const input = new Input();
    const hud = new HudView((label) => onAction(label), () => startOver());
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let cleared = -1;
    const mapper = (cx, cy) => {
        const b = r.canvas.getBoundingClientRect();
        return {
            x: (cx - b.left - r.view.padX) / r.view.spanX,
            y: (b.height - (cy - b.top) - r.view.padY) / r.view.spanY,
        };
    };
    input.gate = () => !hud.bannerOpen();
    input.attach(r.canvas, mapper);
    function startOver() {
        world.reset(0);
        world.finished = false;
        cleared = -1;
        hud.hideBanner();
        hud.announce(`Sky 1: ${world.sky.name}. ${world.sky.hint}`);
    }
    function onAction(label) {
        if (label === 'Start over') {
            startOver();
            return;
        }
        if (label === 'Drift on') {
            hud.showBanner(endingText(), 'Start over');
            return;
        }
        if (world.advance()) {
            hud.hideBanner();
            hud.announce(`Sky ${world.skyIndex + 1}: ${world.sky.name}. ${world.sky.hint}`);
        }
        else {
            hud.showBanner(endingText(), 'Start over');
        }
    }
    function sync() {
        if (world.completed && world.clearDelay > 0.7 && !hud.bannerOpen()) {
            hud.showBanner(clearedText(world), clearedAction(world));
            if (cleared !== world.skyIndex) {
                hud.announce(clearedText(world));
                cleared = world.skyIndex;
            }
        }
        hud.update(hudFor(world));
    }
    let last = performance.now() / 1000;
    let acc = 0;
    let clock = 0;
    function frame(now) {
        const t = now / 1000;
        const dt = Math.min(0.1, t - last);
        last = t;
        acc += dt;
        const intent = input.take(world.moth.x, world.moth.y);
        const rest = { ...intent, flutter: false, dart: null };
        let n = 0;
        while (acc >= DT && n < 5) {
            world.update(DT, n === 0 ? intent : rest, input.busy());
            acc -= DT;
            n += 1;
        }
        clock += dt;
        drawScene({ ctx: r.ctx, view: r.view, world, stars, clock, reduced });
        sync();
        requestAnimationFrame(frame);
    }
    function stage(n) {
        world.reset(n);
        world.finished = false;
        cleared = -1;
        hud.hideBanner();
        hud.announce(`Sky ${n + 1}: ${world.sky.name}. ${world.sky.hint}`);
    }
    window.addEventListener('resize', () => fit(r, dpr));
    fit(r, dpr);
    expose(world, r, input, fit, stage);
    hud.update(hudFor(world));
    hud.announce(`Sky 1: ${world.sky.name}. ${world.sky.hint}`);
    requestAnimationFrame(frame);
}
// Read-only handle so a smoke check can fly the moth and read the state.
function expose(world, r, input, fitFn, stage) {
    window.Moonmoth = {
        read: () => ({
            sky: world.skyIndex,
            name: world.sky.name,
            x: world.moth.x,
            y: world.moth.y,
            progress: world.progress,
            completed: world.completed,
            finished: world.finished,
            idle: world.idle,
            visitor: world.visitor,
            inThermal: world.inThermalNow(),
            leaves: world.leaves.length,
            banner: !document.getElementById('banner').hidden,
            w: r.canvas.clientWidth,
            h: r.canvas.clientHeight,
        }),
        toScreen: (x, y) => [screenX(r.view, x), screenY(r.view, y)],
        holdSolid: () => input,
        refit: () => fitFn(r, Math.min(window.devicePixelRatio || 1, 2)),
        // Debug hooks for the smoke check and screenshots: jump to a sky, no more.
        stage,
    };
}
boot();
