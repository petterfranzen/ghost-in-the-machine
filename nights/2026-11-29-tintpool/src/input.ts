export interface PondHandlers {
  stir(x: number, y: number): void;
  wake(x: number, y: number): void;
}

// Pond gestures: a press leaves a ripple at once, a drag trails more, and a
// quick release without dragging counts as a stir. touch-action:none on the
// canvas keeps the browser from scrolling or zooming on these.
export function bindPond(canvas: HTMLCanvasElement, handlers: PondHandlers): void {
  let down = false;
  let moved = 0;
  let lastX = 0;
  let lastY = 0;

  const at = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  canvas.addEventListener("pointerdown", (event) => {
    down = true;
    moved = 0;
    const point = at(event);
    lastX = point.x;
    lastY = point.y;
    canvas.setPointerCapture(event.pointerId);
    handlers.wake(point.x, point.y);
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!down) return;
    const point = at(event);
    moved += Math.hypot(point.x - lastX, point.y - lastY);
    lastX = point.x;
    lastY = point.y;
    if (moved > 8) handlers.wake(point.x, point.y);
  });

  canvas.addEventListener("pointerup", (event) => {
    if (!down) return;
    down = false;
    if (moved < 8) {
      const point = at(event);
      handlers.stir(point.x, point.y);
    }
  });

  canvas.addEventListener("pointercancel", () => { down = false; });
}
