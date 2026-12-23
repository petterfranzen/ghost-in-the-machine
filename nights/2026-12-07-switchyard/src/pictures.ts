// Pictures for the page: the yard's own drawings, small, outside the board. The
// tickets and habits each get a little scene, played by the same wagons and machines.

import { fieldOf } from './field.ts';
import { drawHeat, drawMark, drawStop } from './fx.ts';
import { C, paintTrack } from './paint.ts';
import { paintYard } from './render.ts';
import { drawAim, drawCap, drawMachine, drawWagon } from './sprites.ts';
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
  squeal: { m: [['brake', 90], ['shoe', 170]], w: [['box', 92]], hit: [['spark', 98, 82]], say: [['+30%', 196, 96, 24]] },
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

function paintScene(c: Ctx, key: string): void {
  const s = S[key] ?? {};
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
    const mark: Mark = { kind, x, y, r: r ?? 0, wagon: kind === 'wreck' ? 'box' : null, golden: false, age: AGE[kind] ?? 0.1 };
    drawMark(c, { x, y }, mark, false);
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
  paintScene(c, key);
  return pic;
}
