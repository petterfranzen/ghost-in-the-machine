// Quays run easiest to hardest. Each introduces one new rule; the lantern-boat
// (a run of `L`) leaves through the harbour mouth on the right edge of its own
// row. `.` water, `#` jetty, an uppercase letter a boat, a lowercase letter a
// moored barge that never moves.
export const LEVELS = [
    {
        name: "Slipping Tide",
        grid: [
            "......",
            "......",
            "......",
            "LL.B..",
            "......",
            "......",
        ],
        exit: 3,
        rule: "Slide a boat along its row or column until something stops it.",
        hint: "Slide the little skiff clear, then glide the lantern-boat to the mouth.",
    },
    {
        name: "Crossing Sails",
        grid: [
            "......",
            ".CC...",
            "..V...",
            "LLV...",
            "..#...",
            "......",
        ],
        exit: 3,
        rule: "Some hulls lie across the quay and only move up and down.",
        hint: "The longboat is boxed in from above; slide the sailboat aside so it can rise.",
    },
    {
        name: "Stone Jetty",
        grid: [
            "......",
            "..W...",
            "..V...",
            "..V...",
            "LLV...",
            "..#...",
        ],
        exit: 4,
        rule: "A stone jetty is a wall, and no boat slides through a wall.",
        hint: "The longboat cannot sink into the jetty below, so bring it up instead.",
    },
    {
        name: "The Long Broadside",
        grid: [
            ".......",
            "...XX..",
            "...V...",
            "...V...",
            "LL.V...",
            ".......",
            ".......",
        ],
        exit: 4,
        rule: "Longer hulls need longer gaps before they fit.",
        hint: "Slide the sailboat clear of the lane, then raise the longboat out of the mouth.",
    },
    {
        name: "The Moored Barge",
        grid: [
            "......",
            "..b...",
            "..V...",
            "LLV...",
            "......",
            "......",
        ],
        exit: 3,
        rule: "A moored barge never moves, so plan the rest of the quay around it.",
        hint: "The barge blocks the way up, so let the longboat settle down instead.",
    },
    {
        name: "Open Water",
        grid: [
            ".ZZ....",
            "..V....",
            "..V....",
            "..V..W.",
            "LLV..W.",
            ".......",
            ".......",
        ],
        exit: 4,
        rule: "Everything at once: raise whatever blocks the mouth, and mind the rest.",
        hint: "Free the longboat's climb, then open both lanes across the mouth and sail.",
    },
];
