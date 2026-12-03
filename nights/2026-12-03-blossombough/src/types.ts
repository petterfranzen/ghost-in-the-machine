export type BlossomKind = 'petal' | 'golden' | 'white';

export interface Vec {
  x: number;
  y: number;
}

export interface Blossom {
  id: number;
  kind: BlossomKind;
  x: number;
  y: number;
  r: number;
  hits: number;
  open: boolean;
  awake: boolean;
  revealed: boolean;
  lit: number;
  phase: number;
}

export interface Leaf {
  id: number;
  x: number;
  y: number;
  r: number;
  rot: number;
}

export interface Segment {
  id: number;
  ax: number;
  ay: number;
  bx: number;
  by: number;
  thick: number;
}

export interface Bough {
  index: number;
  brown: number;
  blossoms: Blossom[];
  leaves: Leaf[];
  segments: Segment[];
}

export interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  active: boolean;
  age: number;
  rest: number;
  bounces: number;
  trail: Vec[];
}

export interface Aim {
  angle: number;
  dragging: boolean;
}

export interface ShotResult {
  shots: number;
  open: number;
  woken: number;
  revealed: number;
  bounces: number;
}

export interface RuleGains {
  petal: number;
  golden: number;
  white: number;
}

export interface GameState {
  bough: Bough;
  boughIndex: number;
  pollen: number;
  meter: number;
  phase: 'aim' | 'fly' | 'settle' | 'cleared';
  mote: Mote;
  aim: Aim;
  wind: number;
  seed: number;
  totalWoken: number;
  shot: ShotResult;
  message: string;
  reduced: boolean;
  time: number;
}
