// Honeywatch: three hives, one summer, and a keeper the swarm would rather
// follow. Drag anywhere to walk.

import Phaser from 'phaser';
import { MeadowScene } from './scene.ts';

const field = document.getElementById('field');
if (!field) throw new Error('the meadow is missing');

// iOS: a press on the meadow must not select text or open the long-press menu.
field.addEventListener('touchstart', (event) => { event.preventDefault(); }, { passive: false });

new Phaser.Game({
  type: Phaser.AUTO,
  parent: field,
  banner: false,
  backgroundColor: '#c8dc9d',
  // Sound is off by design: no AudioContext is ever created.
  audio: { noAudio: true },
  scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.NO_CENTER },
  scene: [MeadowScene],
});
