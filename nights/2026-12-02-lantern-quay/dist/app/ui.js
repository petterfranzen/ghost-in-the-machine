function need(id) {
    const el = document.getElementById(id);
    if (el === null)
        throw new Error(`missing #${id}`);
    return el;
}
/** The thin layer between game state and the DOM. No logic beyond formatting. */
export class Ui {
    level = need("level");
    goal = need("goal");
    hint = need("hint");
    moves = need("moves");
    banner = need("banner");
    bannerText = need("banner-text");
    nextButton = need("next");
    undoButton = need("undo");
    restartButton = need("restart");
    note = need("note");
    constructor(actions) {
        this.undoButton.addEventListener("click", () => actions.undo());
        this.restartButton.addEventListener("click", () => actions.restart());
        this.nextButton.addEventListener("click", () => actions.next());
    }
    render(state) {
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
    stall() {
        this.note.textContent = "That boat is wedged — try another.";
    }
}
