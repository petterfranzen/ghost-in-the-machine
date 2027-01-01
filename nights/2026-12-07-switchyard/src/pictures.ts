// Pictures for the page: the yard's own drawings, small, outside the board. The
// tickets and habits each get a little scene, played by the same wagons and machines.

import { fieldOf } from './field.ts';
import { drawHeat, drawMark, drawStop } from './fx.ts';
import { C, paintTrack } from './paint.ts';
import { paintYard } from './render.ts';
import { drawAim, drawCap, drawLink, drawMachine, drawStripe, drawWagon } from './sprites.ts';
import { BLEED, isWide } from './view.ts';
import type { Aim, MachineKey, Mark, SpecKey, WagonKey, YardKey } from './types.ts';

type Ctx = CanvasRenderingContext2D;

/** The colour each machine wears on the board, for the edge of its card. */
export const EDGE: Record<MachineKey, string> = { shoe: '#F2B632', crane: '#4C8FC9', brake: '#DE7A35', caps: '#D2452F' };

/** The logical canvas: the yard plus a bleed all round, turned on its side when wide. */
export const logical = (wide: boolean): { w: number; h: number } => ({ w: (wide ? 660 : 420) + 2 * BLEED, h: (wide ? 420 : 660) + 2 * BLEED });

function sheet(cls: string, w: number, h: number): [HTMLCanvasElement, Ctx] {
  const pic = document.createElement('canvas');
  pic.width = Math.round(w);
  pic.height = Math.round(h);
  pic.className = cls;
  pic.setAttribute('aria-hidden', 'true');
  return [pic, pic.getContext('2d') as Ctx];
}

/** Twice the pixels at least, so the phone's smaller size and a sharp screen both look crisp. */
const sharp = (): number => Math.max(2, Math.min(3, window.devicePixelRatio || 1));

/** A small canvas holding one drawing, `units` rule units across at `css` pixels. */
export function picture(css: number, units: number, paint: (c: Ctx) => void): HTMLCanvasElement {
  const px = Math.round(css * sharp());
  const [pic, c] = sheet('pic', px, px);
  c.scale(px / units, px / units);
  paint(c);
  return pic;
}

export const machinePicture = (key: MachineKey, css: number, spec: SpecKey | null = null, level = 1): HTMLCanvasElement =>
  picture(css, 62, (c) => drawMachine(c, { key, spec, level }, { x: 24, y: 33 }));

export const wagonPicture = (key: WagonKey, css: number, golden = false): HTMLCanvasElement =>
  picture(css, key === 'loco' ? 80 : 60, (c) => drawWagon(c, key, key === 'loco' ? { x: 38, y: 38 } : { x: 28, y: 28 }, 0, golden));

export const aimPicture = (aim: Aim): HTMLCanvasElement => picture(14, 12, (c) => drawAim(c, aim, 6, 6));

/** A yard's own ground, rails and sheds, painted small, lying as the board lies. */
export function yardMap(yard: YardKey, wide = isWide(), k = 0.55): HTMLCanvasElement {
  const { w, h } = logical(wide);
  const [pic, c] = sheet('map', w * k, h * k);
  c.scale(k, k);
  paintYard(c, fieldOf(yard), wide, w, h);
  return pic;
}

// ---- scenes

/** What a scene shows. Measured on a strip 240 by 120, with the rails along the foot. */
interface Scene {
  /** Machines above the rails: kind, place, and what it has become. */
  m?: [MachineKey, number, (SpecKey | null)?, number?][];
  /** Wagons on the rails; a lead minus lifts one off them. */
  w?: [WagonKey, number, ('gold' | 'hot' | 'dim')?][];
  /** Bangs, sparks and other blows: what, where along, how high, how big. */
  hit?: [Mark['kind'], number, number, number?][];
  /** Arrows, from and to. */
  go?: [number, number, number, number][];
  /** A few words or a number, printed on the ground. */
  say?: [string, number, number, number?][];
  caps?: number[];
  coins?: [number, number][];
  /** A lamp on a post: green or red. */
  lamp?: [number, 'red' | 'green'];
  shed?: boolean;
  stop?: number[];
}

const RAIL = 86;
const UP = 34;

const S: Record<string, Scene> = {
  skip: { m: [['shoe', 40]], w: [['box', 118], ['box', 184]], go: [[62, 44, 108, 66], [124, 62, 176, 62]], hit: [['spark', 118, 80]] },
  hotbox: { m: [['shoe', 44]], w: [['plate', 142, 'hot']], go: [[66, 46, 118, 70]] },
  racks: { m: [['shoe', 46], ['shoe', 106], ['shoe', 166]], w: [['skate', 70], ['skate', 190]], go: [[130, 50, 176, 72]] },
  shortline: { m: [['shoe', 58]], w: [['skate', 128], ['skate', 180]], go: [[82, 32, 124, 56], [82, 44, 116, 66], [76, 54, 106, 74]] },
  fourth: { m: [['shoe', 40]], w: [['box', 128]], stop: [128], say: [['4th', 184, 44, 30]] },
  bulk: { m: [['shoe', 34], ['shoe', 88], ['shoe', 142], ['shoe', 196]], w: [['skate', 60], ['skate', 116]] },
  swing: { m: [['crane', 120, null, 2]], w: [['skate', 76], ['box', 124], ['skate', 174]], hit: [['thud', 124, 84], ['spark', 76, 82], ['spark', 174, 82]] },
  deadweight: { m: [['crane', 44, 'ball', 3]], w: [['box', 156]], hit: [['thud', 156, 84], ['spark', 156, 80]] },
  dragback: { m: [['crane', 178]], w: [['box', 100], ['box', 160, 'dim']], go: [[158, 60, 96, 60]] },
  finish: { m: [['crane', 46]], w: [['box', 150, 'dim']], hit: [['wreck', 150, 84]], coins: [[200, 40], [212, 34]] },
  longjib: { m: [['crane', 36]], w: [['box', 200]], go: [[62, 36, 192, 62]] },
  secondhook: { m: [['crane', 118, 'grab', 3]], w: [['box', 54], ['box', 186]], go: [[96, 44, 62, 66], [144, 44, 178, 66]] },
  grinding: { m: [['brake', 118]], w: [['box', 118]], hit: [['spark', 92, 100], ['spark', 142, 100], ['spark', 118, 72]] },
  squeal: { m: [['brake', 90], ['shoe', 200]], w: [['box', 92]], hit: [['spark', 98, 82]], say: [['+30%', 145, 40, 24]] },
  stacked: { m: [['brake', 88], ['brake', 150]], w: [['box', 118]] },
  bell: { m: [['brake', 66]], w: [['box', 128]], stop: [128], lamp: [196, 'red'] },
  longbeams: { m: [['brake', 120]], w: [['skate', 52], ['skate', 188]], go: [[96, 44, 50, 60], [144, 44, 190, 60]] },
  drysand: { m: [['brake', 70, 'sand', 3]], w: [['oil', 146, 'hot']] },
  chain: { w: [['box', 72], ['box', 126], ['box', 180, 'dim']], hit: [['bang', 72, 84, 34], ['bang', 126, 84, 34]], go: [[84, 40, 118, 40], [138, 40, 172, 40]] },
  echo: { m: [['caps', 36]], hit: [['bang', 116, 84, 34], ['bang', 188, 84, 24]], go: [[130, 40, 176, 40]], w: [['box', 116]] },
  shaped: { m: [['caps', 44]], w: [['plate', 150]], hit: [['bang', 150, 84, 22], ['spark', 150, 84]] },
  loose: { m: [['caps', 32]], w: [['skate', 104], ['box', 144], ['skate', 186]], hit: [['bang', 144, 82, 56]] },
  shove: { m: [['caps', 206]], w: [['box', 72], ['box', 122]], hit: [['bang', 164, 86, 28]], go: [[126, 52, 62, 52]] },
  flashpoint: { w: [['oil', 74, 'hot'], ['box', 166, 'hot']], hit: [['bang', 122, 84, 34]], go: [[60, 30, 74, 62]] },
  packed: { m: [['caps', 48], ['brake', 146]], w: [['box', 146]], hit: [['bang', 146, 86, 32]] },
  jam: { w: [['box', 66], ['skate', 112], ['box', 158]], hit: [['spark', 90, 86], ['spark', 134, 86]], say: [['+35%', 112, 36, 30]] },
  opening: { m: [['crane', 40]], w: [['box', 142]], hit: [['thud', 142, 84]], say: [['+90%', 172, 36, 30]] },
  closing: { m: [['shoe', 40]], w: [['box', 140, 'dim']], hit: [['wreck', 140, 84]] },
  rust: { m: [['shoe', 40]], w: [['plate', 134]], hit: [['spark', 134, 80]], say: [['\u22122', 194, 44, 34]] },
  smallcrew: { m: [['crane', 70, 'ball', 4], ['caps', 160, 'charge', 4]], w: [['plate', 118]] },
  bigcrew: { m: [['shoe', 30], ['caps', 78], ['crane', 124], ['brake', 172], ['shoe', 216]], w: [['skate', 100], ['skate', 150]] },
  elbow: { m: [['shoe', 66], ['crane', 120], ['caps', 174]], go: [[84, 14, 104, 14], [156, 14, 136, 14]], w: [['box', 120]] },
  mixed: { m: [['shoe', 34], ['crane', 90], ['brake', 148], ['caps', 206]], w: [['box', 120]] },
  trade: { m: [['caps', 34], ['caps', 90], ['caps', 146], ['caps', 202]], w: [['box', 80], ['box', 160]] },
  apprentice: { m: [['shoe', 60, null, 2], ['crane', 166, null, 2]], w: [['skate', 116]] },
  signalbox: { m: [['crane', 118]], lamp: [204, 'green'], w: [['box', 40]], go: [[94, 36, 46, 60]] },
  dealer: { m: [['shoe', 50]], go: [[78, 34, 128, 34]], coins: [[156, 40], [174, 32], [192, 40], [174, 48]] },
  overtime: { w: [['box', 44], ['skate', 88], ['box', 158], ['skate', 202]], coins: [[104, 34], [122, 34], [140, 34]] },
  strongbox: { coins: [[78, 50], [98, 50], [118, 50], [138, 50], [88, 34], [108, 34], [128, 34], [98, 18], [118, 18]], w: [['skate', 190, 'gold']] },
  advance: { coins: [[52, 30], [70, 30], [88, 30], [61, 44], [79, 44]], shed: true, w: [['box', 90]] },
  fitters: { shed: true, w: [['shop', 100]], say: [['+8', 60, 36, 34]] },
  buffers: { shed: true, w: [['box', 118]], stop: [118] },
  specials: { w: [['skate', 60, 'gold'], ['skate', 120, 'gold'], ['skate', 180, 'gold']], coins: [[104, 34], [122, 28], [140, 34]] },
  quick: { m: [['shoe', 52, null, 2]], w: [['box', 160]], go: [[76, 30, 146, 58], [74, 44, 130, 68]] },
  iron: { m: [['shoe', 44]], w: [['plate', 138]], hit: [['spark', 138, 78], ['spark', 130, 92]] },
  tipper: { m: [['shoe', 44, 'derail', 3]], w: [['plate', 148]], hit: [['derail', 148, 84]] },
  armful: { m: [['shoe', 118, 'twin', 4]], w: [['skate', 48], ['skate', 118], ['skate', 188]], go: [[96, 46, 56, 66], [140, 46, 180, 66]] },
  winch: { m: [['crane', 56, null, 2]], w: [['box', 160]], hit: [['thud', 160, 84]], go: [[96, 20, 150, 20]] },
  steady: { m: [['crane', 44]], w: [['box', 188]], go: [[70, 38, 178, 64]] },
  follow: { m: [['crane', 118, 'ball', 3]], w: [['box', 60, 'dim'], ['box', 180]], hit: [['wreck', 60, 84]], go: [[74, 60, 164, 60]] },
  breakers: { m: [['crane', 46]], hit: [['wreck', 132, 84]], coins: [[174, 40], [192, 34], [210, 42], [190, 52]] },
  squeeze: { m: [['brake', 118, null, 2]], w: [['box', 118]] },
  warm: { m: [['brake', 118]], w: [['box', 118, 'hot']], hit: [['spark', 118, 74]] },
  dragging: { m: [['brake', 56]], w: [['box', 160]], go: [[104, 52, 134, 52]], hit: [['spark', 142, 100]] },
  vice: { m: [['brake', 118, 'clasp', 4]], w: [['loco', 118]] },
  wide: { m: [['caps', 36]], w: [['skate', 118], ['skate', 160]], hit: [['bang', 139, 84, 46]] },
  short: { m: [['caps', 56, null, 2]], caps: [118, 148, 178], go: [[84, 40, 170, 62]] },
  even: { w: [['box', 72], ['box', 120], ['box', 168]], hit: [['bang', 120, 84, 62], ['spark', 72, 80], ['spark', 168, 80]] },
  smoke: { w: [['box', 90], ['skate', 150]], hit: [['build', 90, 80], ['build', 124, 86], ['build', 150, 78]], m: [['caps', 34]] },
};

/** How old each kind of blow looks best standing still. */
const AGE: Partial<Record<Mark['kind'], number>> = { spark: 0.08, derail: 0.08, thud: 0.12, bang: 0.12, wreck: 0.14, build: 0.12 };
const BY: Partial<Record<Mark['kind'], Mark['look']>> = { spark: 'shoe', derail: 'derail', thud: 'crane', bang: 'caps' };
/** One blow, caught a moment after it fell. */
const still = (kind: Mark['kind'], x: number, y: number, r = 0): Mark => ({
  kind, x, y, r, wagon: kind === 'wreck' ? 'box' : null, golden: false, age: AGE[kind] ?? 0.1,
  by: 0, look: BY[kind] ?? null, from: null, hits: [{ id: 0, power: 0.6, glance: false, cracked: false }],
});

function arrow(c: Ctx, [x0, y0, x1, y1]: [number, number, number, number]): void {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const mid = { x: x1 - Math.cos(a) * 9, y: y1 - Math.sin(a) * 9 };
  c.strokeStyle = c.fillStyle = C.navy;
  c.lineWidth = 4;
  c.lineCap = 'butt';
  c.beginPath();
  c.moveTo(x0, y0);
  c.lineTo(mid.x, mid.y);
  c.stroke();
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(mid.x + Math.sin(a) * 8, mid.y - Math.cos(a) * 8);
  c.lineTo(mid.x - Math.sin(a) * 8, mid.y + Math.cos(a) * 8);
  c.fill();
}

function coin(c: Ctx, x: number, y: number): void {
  for (const [dx, fill] of [[2.5, C.shadow], [0, C.brass]] as const) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x + dx, y + dx, 8, 0, 7);
    c.fill();
  }
  c.strokeStyle = '#A56A00';
  c.lineWidth = 1.6;
  c.beginPath();
  c.arc(x, y, 4.6, 0, 7);
  c.stroke();
}

function paintScene(c: Ctx, s: Scene): void {
  c.fillStyle = C.ground;
  c.fillRect(0, 0, 240, 120);
  c.fillStyle = C.groundLit;
  c.beginPath();
  c.ellipse(60, 30, 90, 18, -0.2, 0, 7);
  c.ellipse(210, 14, 70, 14, -0.2, 0, 7);
  c.fill();
  paintTrack(c, [{ points: [{ x: -60, y: RAIL }, { x: 420, y: RAIL }], from: 0, to: 8 }], false);
  if (s.shed) {
    c.fillStyle = C.shadow;
    c.fillRect(178, 52, 80, 78);
    c.fillStyle = C.red;
    c.fillRect(170, 44, 80, 80);
    c.fillStyle = C.redDim;
    for (let y = 44; y < 124; y += 10) c.fillRect(170, y, 80, 3);
  }
  for (const x of s.caps ?? []) drawCap(c, { x, y: RAIL }, 0);
  for (const [w, x, how] of s.w ?? []) {
    c.globalAlpha = how === 'dim' ? 0.5 : 1;
    drawWagon(c, w, { x, y: RAIL }, 0, how === 'gold');
    c.globalAlpha = 1;
    if (how === 'hot') drawHeat(c, { x, y: RAIL }, 24, 0, 0.3);
  }
  for (const [m, x, spec, level] of s.m ?? []) drawMachine(c, { key: m, spec: spec ?? null, level: level ?? 1 }, { x, y: UP }, 0.9);
  for (const [kind, x, y, r] of s.hit ?? []) {
    drawMark(c, { x, y }, still(kind, x, y, r), false);
  }
  for (const x of s.stop ?? []) drawStop(c, { x, y: RAIL - 40 }, 1);
  if (s.lamp) {
    const [x, col] = s.lamp;
    c.fillStyle = C.navy;
    c.fillRect(x - 2.5, 20, 5, 46);
    c.fillRect(x - 11, 8, 22, 24);
    c.fillStyle = col === 'red' ? '#FF5A3C' : '#6FCF7C';
    c.beginPath();
    c.arc(x, 20, 7.5, 0, 7);
    c.fill();
  }
  for (const [x, y] of s.coins ?? []) coin(c, x, y);
  for (const a of s.go ?? []) arrow(c, a);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = C.navy;
  for (const [text, x, y, size] of s.say ?? []) {
    c.font = `700 ${size ?? 28}px "Barlow Condensed", "Arial Narrow", sans-serif`;
    c.fillText(text, x, y);
  }
}

/** Everything that has a scene, for the tests. */
export const SCENES: string[] = Object.keys(S);

export function scenePicture(key: string, css = 240): HTMLCanvasElement {
  const k = (css / 240) * sharp();
  const [pic, c] = sheet('scene', 240 * k, 120 * k);
  c.scale(k, k);
  paintScene(c, S[key] ?? {});
  return pic;
}

// ---- the levers of the frame

/** What a lever does, on a plate 150 by 75: the same drawings, closer. */
interface Plate {
  /** Machines: kind, place, and the mark it stands at. */
  m?: [MachineKey, number, number, number?, (SpecKey | null)?][];
  w?: Scene['w'];
  hit?: Scene['hit'];
  go?: Scene['go'];
  coins?: Scene['coins'];
  say?: Scene['say'];
  /** Couplings, from one machine to the next. */
  link?: [number, number, number, number][];
  /** Squares left empty. */
  empty?: [number, number][];
  /** Lines behind something that moves fast: where they end. */
  fast?: [number, number][];
  stripe?: [number, number];
  shed?: boolean;
  /** Anything only one lever has. */
  own?: (c: Ctx) => void;
  /** No rails, for a plate that is all machines. */
  bare?: boolean;
  /** Seen from further off, so that more fits. */
  far?: number;
}

const LOW = 58;
const TOP = 23;

const line = (c: Ctx, colour: string, width: number, ...points: [number, number][]): void => {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
};

const disc = (c: Ctx, x: number, y: number, r: number, fill: string): void => {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};

function lampPost(c: Ctx, x: number, colour: string): void {
  c.fillStyle = C.navy;
  c.fillRect(x - 2.5, 24, 5, 24);
  c.fillRect(x - 11, 4, 22, 24);
  disc(c, x, 16, 8, colour);
}

function clock(c: Ctx, x: number, y: number, r: number): void {
  disc(c, x + 2, y + 2, r, C.shadow);
  disc(c, x, y, r, C.navy);
  disc(c, x, y, r - 4, C.cream);
  c.fillStyle = C.brass;
  c.beginPath();
  c.moveTo(x, y);
  c.arc(x, y, r - 4, -Math.PI / 2, Math.PI * 0.75);
  c.fill();
  line(c, C.navy, 3, [x, y - r + 8], [x, y], [x - 6, y + 6]);
}

function ticket(c: Ctx, x: number, y: number, turn: number, fill: string): void {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.fillStyle = C.shadow;
  c.fillRect(-14, -19, 32, 42);
  c.fillStyle = C.navy;
  c.fillRect(-17, -22, 34, 44);
  c.fillStyle = fill;
  c.fillRect(-14, -19, 28, 38);
  c.fillStyle = C.navy;
  c.fillRect(-9, 4, 18, 3);
  c.fillRect(-9, 10, 12, 3);
  c.restore();
}

const L: Record<string, Plate> = {
  float: { coins: [[26, 26], [42, 26], [58, 26], [34, 14], [50, 14], [92, 26], [108, 26], [100, 14]], w: [['box', 75]] },
  timbers: { shed: true, own: (c) => { for (const x of [98, 118, 138]) { line(c, C.navy, 10, [x, 75], [x - 16, 6]); line(c, C.orange, 6, [x, 75], [x - 16, 6]); } }, w: [['box', 40]] },
  second: { bare: true, own: (c) => {
    ticket(c, 34, 40, -0.2, C.sand);
    ticket(c, 116, 40, 0.2, C.cream);
    arrow(c, [58, 28, 92, 28]);
    arrow(c, [92, 50, 58, 50]);
  } },

  whistle: { w: [['loco', 62]], go: [[62, 24, 98, 24]], coins: [[114, 24], [132, 24]], own: (c) => { disc(c, 44, 32, 7, C.cream); disc(c, 32, 21, 10, C.cream); disc(c, 14, 14, 12, C.cream); } },
  steam: { m: [['crane', 96, TOP]], fast: [[66, 14], [60, 24], [66, 34]], w: [['box', 118]], own: (c) => { disc(c, 14, 50, 11, C.cream); disc(c, 28, 60, 12, C.cream); disc(c, 10, 66, 12, C.cream); } },
  swept: { shed: true, own: (c) => {
    line(c, C.navy, 7, [22, 4], [62, 48]);
    line(c, C.brass, 3, [22, 4], [62, 48]);
    c.fillStyle = C.navy;
    c.beginPath();
    c.moveTo(54, 50); c.lineTo(68, 38); c.lineTo(92, 58); c.lineTo(70, 74);
    c.fill();
    c.fillStyle = C.orange;
    c.beginPath();
    c.moveTo(60, 52); c.lineTo(68, 45); c.lineTo(86, 59); c.lineTo(71, 70);
    c.fill();
  } },
  latefare: { w: [['loco', 110]], own: (c) => clock(c, 34, 34, 28) },
  head: { w: [['skate', 18], ['box', 58], ['loco', 110]], go: [[14, 36, 34, 30], [52, 32, 80, 22], [94, 28, 138, 10]] },
  nonstop: { w: [['loco', 104]], go: [[108, 24, 142, 24]], fast: [[106, 12], [96, 24], [106, 36]], own: (c) => { lampPost(c, 26, '#6FCF7C'); } },

  tools: { m: [['shoe', 40, 30, 2]], own: (c) => {
    c.save();
    c.translate(104, 36);
    c.rotate(0.8);
    for (const [colour, more] of [[C.navy, 3], [C.cream, 0]] as const) {
      c.fillStyle = colour;
      c.fillRect(-5 - more, -22 - more, 10 + 2 * more, 46 + 2 * more);
      disc(c, 0, -24, 12 + more, colour);
      disc(c, 0, 26, 9 + more, colour);
    }
    c.fillStyle = C.navy;
    c.fillRect(-5, -40, 10, 16);
    disc(c, 0, 26, 4, C.navy);
    c.restore();
  } },
  corner: { m: [['crane', 75, TOP]], empty: [[22, TOP], [128, TOP]], w: [['skate', 98]] },
  oldiron: { m: [['caps', 42, TOP, 4]], go: [[122, 8, 122, 44]], coins: [[92, 12], [92, 28], [92, 44]] },
  masterwork: { m: [['crane', 32, TOP, 4, 'ball']], w: [['plate', 104]], hit: [['thud', 104, 56], ['spark', 104, 50], ['spark', 90, 62], ['spark', 118, 60]] },
  oldhands: { m: [['shoe', 42, TOP + 2, 3]], stripe: [42, TOP + 2], hit: [['wreck', 112, 56]], own: (c) => { for (let i = 0; i < 5; i++) line(c, C.navy, 4, [84 + i * 9, 8], [84 + i * 9, 26]); line(c, C.navy, 4, [78, 23], [126, 11]); } },
  five: { m: [['crane', 34, 34, 4, 'ball']], own: (c) => {
    disc(c, 105, 38, 31, C.red);
    disc(c, 105, 38, 24, C.cream);
    c.font = '700 42px "Barlow Condensed", "Arial Narrow", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = C.navy;
    c.fillText('5', 105, 40);
  }, bare: true },

  spares: { m: [['shoe', 30, 38]], bare: true, own: (c) => {
    line(c, C.navy, 5, [66, 38], [82, 38]);
    line(c, C.navy, 5, [74, 30], [74, 46]);
    for (const [x, y] of [[104, 22], [132, 50]] as const) {
      c.fillStyle = C.navy;
      for (let i = 0; i < 4; i++) { c.save(); c.translate(x, y); c.rotate((i * Math.PI) / 4); c.fillRect(-4, -19, 8, 38); c.restore(); }
      disc(c, x, y, 14, C.navy);
      disc(c, x, y, 11, C.brass);
      disc(c, x, y, 5, C.navy);
    }
  } },
  shoulder: { m: [['shoe', 28, TOP], ['crane', 75, TOP], ['shoe', 122, TOP]], link: [[28, TOP, 75, TOP], [75, TOP, 122, TOP]], w: [['skate', 100]] },
  daylabour: { m: [['shoe', 26, 42], ['shoe', 75, 42], ['shoe', 124, 42]], coins: [[26, 11], [75, 11], [124, 11]], bare: true },
  rough: { m: [['shoe', 28, TOP], ['caps', 74, TOP]], w: [['box', 120]], hit: [['spark', 112, 50], ['spark', 126, 64], ['spark', 104, 62]] },
  across: { far: 0.62, m: [['shoe', 75, -2], ['crane', 75, 76]], own: (c) => { paintTrack(c, [{ points: [{ x: -80, y: 37 }, { x: 300, y: 37 }], from: 0, to: 8 }], false); drawWagon(c, 'box', { x: 128, y: 37 }, 0, false); }, bare: true },
  allhands: { far: 0.7, m: [['shoe', 0, 12], ['crane', 50, 12], ['caps', 100, 12], ['shoe', 150, 12], ['brake', 0, 62], ['shoe', 50, 62], ['crane', 100, 62], ['brake', 150, 62]], bare: true },

  sandbags: { shed: true, w: [['box', 28]], own: (c) => { for (const [x, y] of [[74, 68], [74, 52], [74, 36], [92, 60], [92, 44]] as const) { c.fillStyle = C.navy; c.beginPath(); c.ellipse(x, y, 14, 9, 0, 0, 7); c.fill(); c.fillStyle = C.sand; c.beginPath(); c.ellipse(x, y, 11, 6.5, 0, 0, 7); c.fill(); } } },
  sprags: { m: [['brake', 75, TOP]], go: [[50, 20, 10, 44], [100, 20, 140, 44]], w: [['skate', 75]] },
  nightshift: { shed: true, own: (c) => {
    c.fillStyle = 'rgba(12,20,40,0.62)';
    c.fillRect(0, 0, 150, 75);
    disc(c, 30, 22, 14, C.cream);
    disc(c, 37, 17, 13, '#4b4a4c');
    line(c, '#6FCF7C', 9, [72, 14], [72, 46]);
    line(c, '#6FCF7C', 9, [56, 30], [88, 30]);
  } },
  redlight: { w: [['box', 46], ['box', 92]], own: (c) => lampPost(c, 126, '#FF5A3C'), hit: [] },
  slow: { w: [['box', 104]], own: (c) => {
    c.save();
    c.translate(38, 32);
    c.rotate(Math.PI / 4);
    c.fillStyle = C.navy;
    c.fillRect(-22, -22, 44, 44);
    c.fillStyle = C.brass;
    c.fillRect(-18, -18, 36, 36);
    c.restore();
    c.font = '700 15px "Barlow Condensed", "Arial Narrow", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = C.navy;
    c.fillText('SLOW', 38, 33);
  } },

  coupled: { m: [['shoe', 44, 34], ['crane', 106, 34]], link: [[44, 34, 106, 34]], bare: true },
  sanded: { m: [['shoe', 34, TOP], ['brake', 92, TOP]], link: [[34, TOP, 92, TOP]], w: [['box', 92]], hit: [['spark', 74, 54], ['spark', 70, 64]] },
  hold: { m: [['crane', 34, TOP], ['brake', 92, TOP]], link: [[34, TOP, 92, TOP]], w: [['box', 92]], own: (c) => { c.fillStyle = C.red; c.fillRect(116, 48, 7, 22); c.fillRect(61, 48, 7, 22); } },
  weight: { m: [['crane', 34, TOP], ['caps', 92, TOP]], link: [[34, TOP, 92, TOP]], hit: [['bang', 116, 58, 24], ['thud', 116, 56]], w: [['plate', 116]] },
  capped: { m: [['shoe', 34, TOP], ['caps', 92, TOP]], link: [[34, TOP, 92, TOP]], hit: [['bang', 42, 60, 22]], w: [['skate', 42]] },
  fullset: { far: 0.68, m: [['shoe', 49, 10], ['crane', 101, 10], ['brake', 49, 62], ['caps', 101, 62]], link: [[49, 10, 101, 10], [49, 62, 101, 62], [49, 10, 49, 62], [101, 10, 101, 62]], bare: true },
};

/** Every lever that has a picture, for the tests. */
export const PLATES: string[] = Object.keys(L);

function paintPlate(c: Ctx, p: Plate): void {
  c.fillStyle = C.ground;
  c.fillRect(0, 0, 150, 75);
  c.fillStyle = C.groundLit;
  c.beginPath();
  c.ellipse(40, 16, 70, 13, -0.2, 0, 7);
  c.fill();
  if (p.far) {
    c.translate(75, 37.5);
    c.scale(p.far, p.far);
    c.translate(-75, -37.5);
  }
  if (!p.bare) paintTrack(c, [{ points: [{ x: -60, y: LOW }, { x: 330, y: LOW }], from: 0, to: 8 }], false);
  if (p.shed) {
    c.fillStyle = C.shadow;
    c.fillRect(110, 14, 60, 80);
    c.fillStyle = C.red;
    c.fillRect(104, 6, 60, 80);
    c.fillStyle = C.redDim;
    for (let y = 6; y < 80; y += 10) c.fillRect(104, y, 60, 3);
  }
  for (const [x, y] of p.empty ?? []) {
    c.setLineDash([7, 5]);
    c.lineWidth = 3;
    c.strokeStyle = C.navy;
    c.strokeRect(x - 17, y - 17, 34, 34);
    c.setLineDash([]);
  }
  for (const [x, y] of p.fast ?? []) line(c, C.navy, 4, [x - 24, y], [x, y]);
  for (const [w, x, how] of p.w ?? []) drawWagon(c, w, { x, y: LOW }, 0, how === 'gold');
  for (const [key, x, y, level, spec] of p.m ?? []) drawMachine(c, { key, spec: spec ?? null, level: level ?? 1 }, { x, y }, 0.9);
  if (p.stripe) drawStripe(c, { x: p.stripe[0], y: p.stripe[1] });
  for (const [x0, y0, x1, y1] of p.link ?? []) drawLink(c, { x: x0, y: y0 }, { x: x1, y: y1 }, true);
  for (const [kind, x, y, r] of p.hit ?? []) drawMark(c, { x, y }, still(kind, x, y, r), false);
  for (const [x, y] of p.coins ?? []) coin(c, x, y);
  for (const a of p.go ?? []) arrow(c, a);
  p.own?.(c);
}

export function platePicture(key: string, css = 168): HTMLCanvasElement {
  const k = (css / 150) * sharp();
  const [pic, c] = sheet('plate', 150 * k, 75 * k);
  c.scale(k, k);
  paintPlate(c, L[key] ?? {});
  return pic;
}
