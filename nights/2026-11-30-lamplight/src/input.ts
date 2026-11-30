export interface BoardInput {
  point(x: number, y: number, gesture: number): void;
  key(name: string): void;
}

const KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Enter", " "]);

export function bindBoard(canvas: HTMLCanvasElement, input: BoardInput): void {
  let gesture = 0;
  let dragging = false;
  const at = (event: PointerEvent): void => {
    const rect = canvas.getBoundingClientRect();
    input.point(event.clientX - rect.left, event.clientY - rect.top, gesture);
  };
  canvas.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    gesture += 1;
    dragging = true;
    at(event);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    event.preventDefault();
    at(event);
  });
  const stop = (): void => { dragging = false; };
  canvas.addEventListener("pointerup", stop);
  canvas.addEventListener("pointercancel", stop);
  canvas.addEventListener("pointerleave", stop);
  canvas.addEventListener("keydown", (event) => {
    if (!KEYS.has(event.key)) return;
    event.preventDefault();
    input.key(event.key);
  });
  for (const type of ["contextmenu", "selectstart", "dragstart"]) {
    canvas.addEventListener(type, (event) => event.preventDefault());
  }
  for (const type of ["touchstart", "touchmove"]) {
    canvas.addEventListener(type, (event) => event.preventDefault(), { passive: false });
  }
}
