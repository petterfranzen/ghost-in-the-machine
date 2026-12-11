// Windward — wire the flight, the world and the HUD together.
//
// The loop is a fixed 1/60 s physics step (a glider that behaves the same on
// every device) with the render driven by the real frame time.

import { World } from './scene.ts';
import { Flight } from './flight.ts';
import { Steering } from './input.ts';
import { Hud } from './hud.ts';

const STEP = 1 / 60;

const byId = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing #${id}`);
  return el as T;
};

const canvas = byId<HTMLCanvasElement>('view');
const intro = byId('intro');
const finish = byId('finish');
const finishLine = byId('finish-line');
const introGo = byId<HTMLButtonElement>('intro-go');
const finishGo = byId<HTMLButtonElement>('finish-go');
const help = byId<HTMLButtonElement>('help');
const toast = byId('toast');

const hud = new Hud();
const steer = new Steering(canvas);

let index = 0;
let flight!: Flight;
let paused = false;
let started = false;
let toastUntil = 0;

function openFinish(): void {
  paused = true;
  finishLine.textContent = `Flight ${index + 1} is yours. The beacon burns on the far shore.`;
  finish.hidden = false;
  document.body.classList.add('is-intro');
}

function makeFlight(i: number): Flight {
  return new Flight(i, {
    onLand: () => {
      toast.textContent = 'Down on the hillside — gliding again';
      toast.hidden = false;
      toastUntil = performance.now() + 2400;
    },
    onFinish: openFinish,
  });
}

function newFlight(i: number): void {
  index = i;
  flight = makeFlight(i);
  world.setCourse(flight.course);
  hud.update(flight, index);
}

function closeCard(): void {
  intro.hidden = true;
  finish.hidden = true;
  document.body.classList.remove('is-intro');
  paused = false;
  if (!started) {
    started = true;
    introGo.textContent = 'Back to it';
  }
  flight.begin();
}

introGo.addEventListener('click', closeCard);
finishGo.addEventListener('click', () => {
  closeCard();
  newFlight(index + 1);
});
help.addEventListener('click', () => {
  paused = flight.state !== 'attract';
  intro.hidden = false;
  document.body.classList.add('is-intro');
});

index = 0;
flight = makeFlight(0);
const world = new World(canvas, flight.course);

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
world.setReduced(motionQuery.matches);
motionQuery.addEventListener('change', (e) => world.setReduced(e.matches));

function onResize(): void {
  world.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', onResize);
onResize();

let last = performance.now();
let acc = 0;

// The first frame waits on purpose: the intro is over a glider already
// circling, so the world is alive before the player touches anything.
function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  // A hidden tab (or a background window) keeps its flight, but stops drawing:
  // a canvas nobody can see should not cost a core.
  if (document.hidden) {
    requestAnimationFrame(frame);
    return;
  }
  if (!paused) {
    acc += dt;
    let guard = 0;
    while (acc >= STEP && guard < 6) {
      flight.update(STEP, steer.sample());
      acc -= STEP;
      guard += 1;
    }
    if (guard >= 6) acc = 0;
  }
  world.update(dt, flight);
  world.updateCourse(dt, flight, flight.time);
  hud.update(flight, index);
  if (!toast.hidden && now > toastUntil) toast.hidden = true;
  world.render();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
