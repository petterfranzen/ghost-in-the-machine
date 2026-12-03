import { generateBough, goldenTotal, goldenAwake } from './field.js';
import { stepMote, speed, resting, pushTrail } from './physics.js';
import { LAUNCHER, LAUNCH_SPEED, MOTE_R, MAX_ANGLE, WIND_MAX, SUBSTEP } from './world.js';
const GAIN = { petal: 7, golden: 15, white: 10 };
const METER_FULL = 100;
const START_POLLEN = 8;
const GUST_BOUNCES = 5;
const MAX_AGE = 8.5;
const HIT_SPEED = 42;
export function makeMote() {
    return { x: LAUNCHER.x, y: LAUNCHER.y, vx: 0, vy: 0, r: MOTE_R, active: false, age: 0, rest: 0, bounces: 0, trail: [] };
}
export function newGame(seed, reduced) {
    return {
        bough: generateBough(seed, 0),
        boughIndex: 0,
        pollen: START_POLLEN,
        meter: 0,
        phase: 'aim',
        mote: makeMote(),
        aim: { angle: 0, dragging: false },
        wind: 0,
        seed,
        totalWoken: 0,
        shot: { shots: 0, open: 0, woken: 0, revealed: 0, bounces: 0 },
        message: '',
        reduced,
        time: 0,
    };
}
export function clampAngle(angle) {
    return Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, angle));
}
export function setAngle(state, angle) {
    state.aim.angle = clampAngle(angle);
}
export function fire(state) {
    if (state.phase !== 'aim' || state.pollen <= 0)
        return false;
    const a = state.aim.angle;
    const mote = makeMote();
    mote.active = true;
    mote.vx = Math.sin(a) * LAUNCH_SPEED;
    mote.vy = Math.cos(a) * LAUNCH_SPEED;
    state.mote = mote;
    state.pollen -= 1;
    state.shot = { shots: state.shot.shots + 1, open: 0, woken: 0, revealed: 0, bounces: 0 };
    state.phase = 'fly';
    return true;
}
export function advance(state) {
    state.boughIndex += 1;
    state.bough = generateBough(state.seed, state.boughIndex);
    state.mote = makeMote();
    state.aim.angle = 0;
    state.pollen = START_POLLEN;
    state.meter = 0;
    state.phase = 'aim';
    state.message = `Bough ${state.boughIndex + 1} — wake the golden blossoms.`;
}
export function windAt(time, seed) {
    const phase = seed * 0.0007;
    return WIND_MAX * (0.62 * Math.sin(time * 0.11 + phase) + 0.38 * Math.sin(time * 0.043 + 1.7));
}
function applyHit(state, blossom) {
    blossom.hits += 1;
    blossom.lit = 1;
    if (blossom.kind === 'golden' && blossom.hits >= 1)
        blossom.open = true;
    if (blossom.kind === 'petal' && !blossom.open) {
        blossom.open = true;
        state.meter += GAIN.petal;
        state.shot.open += 1;
    }
    else if (blossom.kind === 'golden' && blossom.hits >= 2 && !blossom.awake) {
        blossom.awake = true;
        state.meter += GAIN.golden;
        state.shot.woken += 1;
        state.totalWoken += 1;
    }
    else if (blossom.kind === 'white' && !blossom.revealed && blossom.hits >= 2) {
        blossom.revealed = true;
        state.meter += GAIN.white;
        state.pollen += 1;
        state.shot.revealed += 1;
    }
}
function drainMeter(state) {
    const full = Math.floor(state.meter / METER_FULL);
    if (full > 0) {
        state.pollen += full;
        state.meter -= full * METER_FULL;
        state.message = 'The bough rewards you with more pollen.';
    }
}
function rebloom(state) {
    for (const b of state.bough.blossoms) {
        b.hits = 0;
        b.open = false;
        b.awake = false;
        b.revealed = false;
        b.lit = 0;
    }
    state.pollen = START_POLLEN;
    state.meter = 0;
    state.message = 'Out of pollen — the bough re-blooms. Try a new angle.';
}
function resolveShot(state) {
    state.mote.active = false;
    state.mote.trail = [];
    if (state.shot.bounces >= GUST_BOUNCES) {
        state.pollen += 1;
        state.message = 'A long shot — the breeze carries you another pollen.';
    }
    drainMeter(state);
    if (goldenAwake(state.bough) >= goldenTotal(state.bough)) {
        state.phase = 'cleared';
        state.message = `Bough ${state.boughIndex + 1} is in full bloom.`;
        return;
    }
    if (state.pollen <= 0) {
        rebloom(state);
    }
    state.phase = 'aim';
}
function fly(state, dt) {
    const mote = state.mote;
    let remaining = dt;
    const hits = [];
    while (remaining > 0) {
        const step = Math.min(SUBSTEP, remaining);
        for (const hit of stepMote(mote, state.bough, state.wind, step)) {
            if (hit.blossom)
                hits.push(hit.blossom);
            if (hit.blossom || hit.segment) {
                mote.bounces += 1;
                state.shot.bounces += 1;
            }
        }
        remaining -= step;
    }
    mote.age += dt;
    pushTrail(mote);
    if (speed(mote) >= HIT_SPEED)
        for (const b of hits)
            applyHit(state, b);
    if (resting(mote) || mote.age > MAX_AGE)
        resolveShot(state);
}
function restLights(state, dt) {
    for (const b of state.bough.blossoms) {
        if (b.lit > 0)
            b.lit = Math.max(0, b.lit - dt * (state.reduced ? 1.6 : 0.9));
    }
}
export function update(state, dt) {
    state.time += dt;
    state.wind = windAt(state.time, state.seed);
    if (state.phase === 'fly')
        fly(state, dt);
    if (state.phase === 'aim' && goldenAwake(state.bough) >= goldenTotal(state.bough)) {
        state.phase = 'cleared';
        state.message = `Bough ${state.boughIndex + 1} is in full bloom.`;
    }
    restLights(state, dt);
}
export function restart(state) {
    rebloom(state);
    state.mote = makeMote();
    state.aim.angle = 0;
    state.phase = 'aim';
}
