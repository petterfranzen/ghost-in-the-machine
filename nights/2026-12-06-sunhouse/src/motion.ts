// The butterfly's drift lives in JS, not CSS, so a CSS media rule cannot stop
// it. These helpers keep the decision in one testable place: the scene reads
// prefers-reduced-motion once and the drift step is a pure function.
export const DRIFT_STEP = 0.004;

// One drift step across the glass. Under reduced motion it holds its place, so
// the butterfly stops rather than carrying on because the loop is JS.
export const driftStep = (drift: number, reduced: boolean): number =>
  reduced ? drift : (drift + DRIFT_STEP) % 1;
