/** Everything the HUD shows for one moment of play. */
export interface HudState {
  readonly level: string;
  readonly name: string;
  readonly rule: string;
  readonly hint: string;
  readonly moves: number;
  readonly solved: boolean;
  readonly last: boolean;
}

export interface UiActions {
  undo(): void;
  restart(): void;
  next(): void;
}

function need<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (el === null) throw new Error(`missing #${id}`);
  return el as T;
}

/** The thin layer between game state and the DOM. No logic beyond formatting. */
export class Ui {
  private readonly level = need("level");
  private readonly goal = need("goal");
  private readonly hint = need("hint");
  private readonly moves = need("moves");
  private readonly banner = need("banner");
  private readonly bannerText = need("banner-text");
  private readonly nextButton = need<HTMLButtonElement>("next");
  private readonly undoButton = need<HTMLButtonElement>("undo");
  private readonly restartButton = need<HTMLButtonElement>("restart");
  private readonly note = need("note");

  constructor(actions: UiActions) {
    this.undoButton.addEventListener("click", () => actions.undo());
    this.restartButton.addEventListener("click", () => actions.restart());
    this.nextButton.addEventListener("click", () => actions.next());
  }

  render(state: HudState): void {
    this.level.textContent = state.level;
    this.goal.textContent = state.name;
    this.hint.textContent = state.solved ? state.rule : state.hint;
    this.moves.textContent = `${state.moves} ${state.moves === 1 ? "slide" : "slides"}`;
    this.banner.hidden = !state.solved;
    this.nextButton.hidden = state.last;
    this.bannerText.textContent = state.last
      ? "The harbour is open — every quay cleared."
      : "The way is open. Sail on.";
    this.note.textContent = state.solved ? "Quay cleared" : "";
  }

  stall(): void {
    this.note.textContent = "That boat is wedged — try another.";
  }
}
