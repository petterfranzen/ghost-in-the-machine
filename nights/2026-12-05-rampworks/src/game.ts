import Matter from 'matter-js';
import * as Ph from './physics.js';
import type { LevelDef, Phase, Plank, Stone, Vec } from './types.js';

export interface HudState {
  hill: number;
  pass: number;
  levelLabel: string;
  inkUsed: number;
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
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < 24 || this.inkUsed + len > this.budget) return false;
    const plank: Plank = { a, b };
    this.ramps.push({ plank, body: Ph.plankBody(plank) });
    Ph.add(this.world, this.ramps[this.ramps.length - 1].body);
    this.inkUsed += len;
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
    if (this.phase === 'won') {
      this.wonTimer -= dtMs;
      Ph.step(this.engine, Math.min(dtMs, 32));
      return;
    }
    if (this.phase !== 'run') return;
    Ph.step(this.engine, Math.min(dtMs, 32));
    this.judge();
  }

  private judge(): void {
    const p = this.ball.position;
    if (Math.hypot(p.x - this.goal.x, p.y - this.goal.y) < WIN_R) {
      this.phase = 'won';
      this.wonTimer = 1300;
      this.message = `Home! ${Math.round(this.inkUsed)} of ${this.budget} ink used.`;
      this.publish();
      return;
    }
    if (p.y > 660 || p.x < -90 || p.x > 990) {
      this.retry('The pebble slipped away. Try again.');
      return;
    }
    const speed = Math.hypot(this.ball.velocity.x, this.ball.velocity.y);
    this.restTimer = speed < MIN_SPEED ? this.restTimer + this.engine.timing.lastDelta : 0;
    if (this.restTimer > REST_FOR * 1000) this.retry('The pebble settled. Draw a little more.');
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
      budget: this.budget,
      hint: this.level.hint,
      phase: this.phase,
      canEdit: this.phase === 'plan',
      message: this.message,
    });
  }
}
