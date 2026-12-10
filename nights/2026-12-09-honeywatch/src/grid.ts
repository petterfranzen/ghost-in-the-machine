// A uniform grid for "what is near this point?". A hundred and twenty pests
// against a dozen bees is a few hundred queries a frame; this keeps it cheap.

export class SpatialGrid {
  private readonly cells = new Map<number, number[]>();
  private readonly cell: number;

  constructor(cell: number) {
    this.cell = cell;
  }

  private key(cx: number, cy: number): number {
    return (cx + 4096) * 8192 + (cy + 4096);
  }

  private crange(x: number): number {
    return Math.floor(x / this.cell);
  }

  clear(): void {
    this.cells.clear();
  }

  insert(index: number, x: number, y: number): void {
    const k = this.key(this.crange(x), this.crange(y));
    const bucket = this.cells.get(k);
    if (bucket) bucket.push(index);
    else this.cells.set(k, [index]);
  }

  /** Every index in the cells touching the disc (x, y, radius), deduplicated. */
  near(x: number, y: number, radius: number): number[] {
    const lo = { x: this.crange(x - radius), y: this.crange(y - radius) };
    const hi = { x: this.crange(x + radius), y: this.crange(y + radius) };
    const out: number[] = [];
    for (let cy = lo.y; cy <= hi.y; cy += 1) {
      for (let cx = lo.x; cx <= hi.x; cx += 1) {
        const bucket = this.cells.get(this.key(cx, cy));
        if (bucket) out.push(...bucket);
      }
    }
    return out;
  }
}
