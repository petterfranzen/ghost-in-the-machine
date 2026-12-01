// Shared shapes for Moonmoth. Coordinates are level-space: x in [0,1] across the
// sky, y in [0,1] altitude, with the moon near y = 1.
export interface Vec {
  x: number;
  y: number;
}

export interface Thermal {
  x: number;
  halfWidth: number;
  y0: number;
  y1: number;
}

export interface LeafSpec {
  x: number;
  y: number;
  drift: number;
  size: number;
}

export interface Leaf extends LeafSpec {
  phase: number;
  scatter: number;
}

export interface Bat {
  y: number;
  amplitude: number;
  speed: number;
}

export interface Branch {
  y: number;
  gapStart: number;
  gapEnd: number;
}

export interface Sky {
  name: string;
  hint: string;
  thermals: Thermal[];
  leaves: LeafSpec[];
  breeze: number;
  bat: Bat | null;
  branches: Branch[];
}

export interface MothState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  wing: number;
  still: number;
  flutterCd: number;
  settled: boolean;
  faces: number;
}

export interface Drag {
  x: number;
  y: number;
  active: boolean;
}

// One frame's worth of player intent, resolved from pointer and keyboard input.
export interface Intent {
  drag: Drag | null;
  flutter: boolean;
  dart: Vec | null;
  hold: boolean;
}
