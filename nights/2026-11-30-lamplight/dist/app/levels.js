// A garden is a grid of rows: '.' is a path, '#' a plain stone, '0'-'4' a
// stone carved with that number. Each level carries a known-good lantern
// arrangement; tools/validate.mjs proves every stored solution obeys the rules
// and that a solver can still find one.
export const LEVELS = [
    {
        name: "First light",
        hint: "Tap a path to hang a lantern. A lantern lights its whole row and column.",
        grid: ["....", "....", "....", "...."],
        solution: ["0,0", "1,1", "2,2", "3,3"],
    },
    {
        name: "Facing",
        hint: "A lantern cannot face another one down an open path.",
        grid: [
            "...",
            "...",
            "...",
        ],
        solution: ["0,0", "1,1", "2,2"],
    },
    {
        name: "Stones",
        hint: "Stones block the light, so a lantern reaches only as far as it can see.",
        grid: [
            ".#.",
            "...",
            ".#.",
        ],
        solution: ["0,0", "0,2", "1,1"],
    },
    {
        name: "Carved",
        hint: "A stone carved with a number wants exactly that many lanterns beside it.",
        grid: [
            "....",
            ".2..",
            "....",
            "....",
        ],
        solution: ["0,0", "1,2", "2,1", "3,3"],
    },
    {
        name: "Hedgerows",
        hint: "Walls split the garden in two - both halves need their own light.",
        grid: [
            ".....",
            ".#.#.",
            ".....",
            ".#.#.",
            ".....",
        ],
        solution: ["0,0", "1,2", "1,4", "2,1", "4,1"],
    },
    {
        name: "The dark corner",
        hint: "Some carved stones want a pair, and some want only one.",
        grid: [
            ".....",
            ".2.1.",
            ".....",
            ".1.2.",
            ".....",
        ],
        solution: ["0,0", "1,2", "3,4", "2,1", "4,3"],
    },
    {
        name: "Lanterns at the gate",
        hint: "A wide courtyard - start with the corners, the middle looks after itself.",
        grid: [
            "......",
            ".#..##",
            "......",
            "##..#.",
            "......",
            "......",
        ],
        solution: ["0,0", "1,2", "2,1", "3,3", "3,5", "4,0", "5,1"],
    },
    {
        name: "A carved ring",
        hint: "Four carved stones, and each wants its own count of lanterns.",
        grid: [
            "..1..",
            ".....",
            ".2#2.",
            ".....",
            "..1..",
        ],
        solution: ["0,1", "1,3", "2,4", "2,0", "3,1", "4,3"],
    },
];
