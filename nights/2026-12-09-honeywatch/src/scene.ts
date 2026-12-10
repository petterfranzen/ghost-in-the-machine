// The Phaser side: one scene, one Graphics pen, a fixed step, and honesty
// about pauses.

import Phaser from 'phaser';
import { Hud, HINT_KEY, type Host } from './hud.ts';
import { scatterTufts } from './meadow.ts';
import { drawWorld, type Tuft } from './render.ts';
import { makeRng, seedFrom } from './rng.ts';
import { take } from './upgrades.ts';
import { step } from './update.ts';
import { createWorld, fitToSize } from './world.ts';
import type { World } from './types.ts';

const STEP = 1 / 60;
const TUFTS = 150;

export class MeadowScene extends Phaser.Scene {
  private world!: World;
  private pen!: Phaser.GameObjects.Graphics;
  private hud!: Hud;
  private tufts: Tuft[] = [];
  private acc = 0;
  private calm = false;
  private salts = 0;

  constructor() {
    super('meadow');
  }

  create(): void {
    this.calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.pen = this.add.graphics();
    const host: Host = {
      togglePause: () => this.togglePause(),
      pick: (id) => this.pick(id),
      restart: () => this.build(),
      hintSeen: () => window.localStorage.getItem(HINT_KEY) === 'yes',
      hintSeenMark: () => window.localStorage.setItem(HINT_KEY, 'yes'),
    };
    this.hud = new Hud(host);
    this.build();
    this.bindInput();
    this.scale.on('resize', (size: { width: number; height: number }) => {
      if (size.width < 1 || size.height < 1) return;
      fitToSize(this.world, size.width, size.height);
      this.tufts = this.makeTufts(size.width, size.height);
    });
  }

  private fieldSize(): { w: number; h: number } {
    return { w: this.scale.width || window.innerWidth, h: this.scale.height || window.innerHeight };
  }

  private makeTufts(w: number, h: number): Tuft[] {
    return scatterTufts(makeRng(seedFrom(`tufts-${this.salts}`)), w, h, TUFTS);
  }

  private build(): void {
    this.salts += 1;
    const { w, h } = this.fieldSize();
    this.world = createWorld(seedFrom(`summer-${Date.now()}-${this.salts}`), w, h);
    this.tufts = this.makeTufts(w, h);
    this.acc = 0;
    this.hud?.reset();
  }

  private bindInput(): void {
    const place = (pointer: Phaser.Input.Pointer): void => {
      this.world.move.x = pointer.x;
      this.world.move.y = pointer.y;
    };
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.world.move.active = true;
      place(pointer);
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.isDown) place(pointer);
    });
    const release = (): void => {
      this.world.move.active = false;
    };
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);
    this.input.on('gameout', release);
  }

  private togglePause(): void {
    if (this.world.over || this.world.offer.length > 0) return;
    this.world.paused = !this.world.paused;
    this.acc = 0;
  }

  private pick(id: string): void {
    take(this.world, id);
    this.world.offer = [];
    this.world.paused = false;
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.1, delta / 1000);
    if (this.world.paused) {
      this.acc = 0;
    } else {
      this.acc += dt;
      for (let i = 0; i < 6 && this.acc >= STEP; i += 1) {
        step(this.world, STEP, this.world.rng);
        this.acc -= STEP;
      }
    }
    drawWorld(this.pen, this.world, this.tufts, this.calm);
    this.hud?.render(this.world);
  }
}
