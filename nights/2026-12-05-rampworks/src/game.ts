import Matter from 'matter-js';
import * as Ph from './physics.js';
import type { LevelDef, Phase, Plank, Stone, Vec } from './types.js';

export interface HudState {
  hill: number;
  pass: number;
  levelLabel: string;
  inkUsed: number;
  /** Ink the stroke being drafted would cost (already trimmed to what is left). */
  draftCost: number;
  /** The draft runs past the ink left, so it is trimmed (or too short to lay). */
  draftOver: boolean;
  budget: number;
  hint: string;
  phase: Phase;
  canEdit: boolean;
  message: string;
}

const WIN_R = 26;
const REST_FOR = 2.2;
const MIN_SPEED = 0.25;
const INK_FLOOR = 0.9;
const MIN_RAMP = 24;
/** Physics runs at a fixed 60 Hz whatever the display rate, so every phone plays the same hill. */
const STEP_MS = 1000 / 60;
const MAX_STEPS = 6;
/** How far the pebble drops into the drawn hollow once home (the bowl is 14 px deep). */
const HOLLOW_SINK = 7;

/** What a stroke from a to b would lay: trimmed to the ink left, and whether it ran over. */
export interface Fit {
  plank: Plank;
  cost: number;
  over: boolean;
  placeable: boolean;
}

function distToSegment(p: Vec, a: Vec, b: Vec): number {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const wx = p.x - a.x;
  const wy = p.y - a.y;
  const len2 = vx * vx + vy * vy || 1;
  const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / len2));
  return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy));
}

/** One hill's worth of physics, drawing and rules, plus the endless tightening passes. */
export class Game {
  readonly engine = Ph.createEngine();
  readonly world: Matter.World;
  index = 0;
  pass = 1;
  phase: Phase = 'plan';
  inkUsed = 0;
  private readonly levels: LevelDef[];
  private readonly onHud: (state: HudState) => void;
  private level: LevelDef;
  private ball!: Matter.Body;
  private ramps: { plank: Plank; body: Matter.Body }[] = [];
  private restTimer = 0;
  private wonTimer = 0;
  private message = '';
  private acc = 0;
  private draftCost = 0;
  private draftOver = false;

  constructor(levels: LevelDef[], onHud: (state: HudState) => void) {
    this.levels = levels;
    this.onHud = onHud;
    this.world = this.engine.world;
    this.level = levels[0];
    this.load(0);
  }

  get scale(): number {
    return Math.max(INK_FLOOR, 1 - 0.05 * (this.pass - 1));
  }

  get budget(): number {
    return Math.round(this.level.budget * this.scale);
  }

  get goal(): Vec {
    return this.level.goal;
  }

  get stones(): readonly Stone[] {
    return this.level.stones ?? [];
  }

  get groundPts(): readonly Vec[] {
    return this.level.ground;
  }

  get ballPos(): Vec {
    return { x: this.ball.position.x, y: this.ball.position.y };
  }

  get drawnPlanks(): readonly Plank[] {
    return this.ramps.map((r) => r.plank);
  }

  get inkLeft(): number {
    return Math.max(0, this.budget - this.inkUsed);
  }

  /** Trim a stroke to the ink left, so a long drag still lays a ramp instead of nothing. */
  fit(a: Vec, b: Vec): Fit {
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const left = this.inkLeft;
    if (len <= left) return { plank: { a, b }, cost: len, over: false, placeable: len >= MIN_RAMP };
    const k = left / (len || 1);
    const end = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    return { plank: { a, b: end }, cost: left, over: true, placeable: left >= MIN_RAMP };
  }

  /** Show a draft's cost live on the ink bar while the thumb is still down. */
  preview(fit: Fit | null): void {
    const cost = fit?.cost ?? 0;
    const over = fit?.over ?? false;
    if (cost === this.draftCost && over === this.draftOver) return;
    this.draftCost = cost;
    this.draftOver = over;
    this.publish();
  }

  get isLast(): boolean {
    return this.index >= this.levels.length - 1;
  }

  get finished(): boolean {
    return this.phase === 'won' && this.wonTimer <= 0;
  }

  load(index: number): void {
    this.index = index;
    this.level = this.levels[index];
    Matter.World.clear(this.world, false);
    this.ramps = [];
    this.inkUsed = 0;
    this.phase = 'plan';
    this.restTimer = 0;
    this.wonTimer = 0;
    this.message = '';
    this.acc = 0;
    this.draftCost = 0;
    this.draftOver = false;
    Ph.add(this.world, Ph.groundBodies(this.level.ground));
    for (const stone of this.stones) Ph.add(this.world, Ph.stoneBody(stone));
    this.ball = Ph.ballBody(this.level.start);
    Ph.setStatic(this.ball, true);
    Ph.add(this.world, this.ball);
    this.publish();
  }

  harder(): void {
    this.pass += 1;
    this.load(0);
  }

  draw(a: Vec, b: Vec): boolean {
    if (this.phase !== 'plan') return false;
    const fit = this.fit(a, b);
    if (!fit.placeable) return false;
    const plank = fit.plank;
    this.ramps.push({ plank, body: Ph.plankBody(plank) });
    Ph.add(this.world, this.ramps[this.ramps.length - 1].body);
    this.inkUsed = Math.min(this.budget, this.inkUsed + fit.cost);
    this.draftCost = 0;
    this.draftOver = false;
    this.publish();
    return true;
  }

  undo(): void {
    if (this.phase !== 'plan') return;
    const last = this.ramps.pop();
    if (!last) return;
    Ph.remove(this.world, last.body);
    this.inkUsed -= Math.hypot(last.plank.b.x - last.plank.a.x, last.plank.b.y - last.plank.a.y);
    this.publish();
  }

  clear(): void {
    if (this.phase !== 'plan') return;
    for (const r of this.ramps) Ph.remove(this.world, r.body);
    this.ramps = [];
    this.inkUsed = 0;
    this.publish();
  }

  eraseAt(p: Vec): boolean {
    if (this.phase !== 'plan') return false;
    for (let i = this.ramps.length - 1; i >= 0; i -= 1) {
      if (distToSegment(p, this.ramps[i].plank.a, this.ramps[i].plank.b) < 16) {
        Ph.remove(this.world, this.ramps[i].body);
        this.inkUsed -= Math.hypot(
          this.ramps[i].plank.b.x - this.ramps[i].plank.a.x,
          this.ramps[i].plank.b.y - this.ramps[i].plank.a.y,
        );
        this.ramps.splice(i, 1);
        this.publish();
        return true;
      }
    }
    return false;
  }

  release(): void {
    if (this.phase !== 'plan') return;
    this.phase = 'run';
    this.restTimer = 0;
    this.acc = 0;
    this.message = '';
    Ph.setStatic(this.ball, false);
    this.publish();
  }

  reset(): void {
    this.phase = 'plan';
    this.restTimer = 0;
    this.wonTimer = 0;
    Ph.place(this.ball, this.level.start.x, this.level.start.y);
    Matter.Body.setVelocity(this.ball, { x: 0, y: 0 });
    Matter.Body.setAngularVelocity(this.ball, 0);
    Ph.setStatic(this.ball, true);
    this.message = '';
    this.publish();
  }

  update(dtMs: number): void {
    if (this.phase === 'won') this.wonTimer -= dtMs;
    if (this.phase === 'plan') return;
    this.acc = Math.min(this.acc + dtMs, STEP_MS * MAX_STEPS);
    while (this.acc >= STEP_MS) {
      this.acc -= STEP_MS;
      if (this.phase === 'won') {
        this.settle();
        continue;
      }
      Ph.step(this.engine, STEP_MS);
      if (this.judge()) break;
    }
  }

  /** Home: the hollow catches the pebble, easing it down into the bowl (HOLLOW_SINK below the surface). */
  private settle(): void {
    const p = this.ball.position;
    const rest = { x: this.goal.x, y: this.goal.y + 3 + HOLLOW_SINK };
    Ph.place(this.ball, p.x + (rest.x - p.x) * 0.1, p.y + (rest.y - p.y) * 0.1);
  }

  /** Win, slip or settle; true when the pebble went back to the start. */
  private judge(): boolean {
    const p = this.ball.position;
    if (Math.hypot(p.x - this.goal.x, p.y - this.goal.y) < WIN_R) {
      this.phase = 'won';
      this.wonTimer = 1300;
      Ph.setStatic(this.ball, true);
      this.message = `Home! ${Math.round(this.inkUsed)} of ${this.budget} ink used.`;
      this.publish();
      return false;
    }
    if (p.y > 660 || p.x < -90 || p.x > 990) {
      this.retry('The pebble slipped away. Try again.');
      return true;
    }
    const speed = Math.hypot(this.ball.velocity.x, this.ball.velocity.y);
    this.restTimer = speed < MIN_SPEED ? this.restTimer + STEP_MS : 0;
    if (this.restTimer <= REST_FOR * 1000) return false;
    this.retry('The pebble settled. Draw a little more.');
    return true;
  }

  private retry(message: string): void {
    this.reset();
    this.message = message;
    this.publish();
  }

  private publish(): void {
    this.onHud({
      hill: this.level.id,
      pass: this.pass,
      levelLabel: this.pass > 1 ? `Hill ${this.level.id} · pass ${this.pass}` : `Hill ${this.level.id}`,
      inkUsed: this.inkUsed,
      draftCost: this.draftCost,
      draftOver: this.draftOver,
      budget: this.budget,
      hint: this.level.hint,
      phase: this.phase,
      canEdit: this.phase === 'plan',
      message: this.draftMessage() || this.message,
    });
  }

  private draftMessage(): string {
    if (!this.draftOver) return '';
    return this.inkLeft >= MIN_RAMP ? 'Out of ink: this ramp is trimmed to fit.' : 'Out of ink. Tap a ramp to rub it out.';
  }
}
