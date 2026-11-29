export interface RGB { r: number; g: number; b: number; }

export interface Jar {
  id: string;
  name: string;
  colour: RGB;
}

export interface Level {
  name: string;
  hint: string;
  jars: string[];
  target: RGB;
}

export interface Pour {
  jar: string;
  measures: number;
}

export interface Ripple {
  x: number;
  y: number;
  age: number;
  life: number;
  size: number;
}

export interface Firefly {
  x: number;
  y: number;
  phase: number;
  bob: number;
}
