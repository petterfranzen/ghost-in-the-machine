import { blend } from "./colour.js";
export const JARS = {
    amber: { id: "amber", name: "Amber", colour: { r: 1.0, g: 0.62, b: 0.2 } },
    rose: { id: "rose", name: "Rose", colour: { r: 1.0, g: 0.3, b: 0.62 } },
    teal: { id: "teal", name: "Teal", colour: { r: 0.18, g: 0.82, b: 0.78 } },
    moss: { id: "moss", name: "Moss", colour: { r: 0.3, g: 0.85, b: 0.35 } },
    moon: { id: "moon", name: "Moon", colour: { r: 0.9, g: 0.95, b: 1.0 } },
};
// A pond's lantern colour is a fixed pour of its own jars, so every pond is
// solvable by counting measures; tools/validate.mjs proves that for each level.
function light(...jarIds) {
    return blend(jarIds.map((id) => ({ colour: JARS[id].colour, measures: 1 })));
}
export const LEVELS = [
    {
        name: "First light",
        hint: "Tap a jar to pour its light into the pond.",
        jars: ["amber", "rose"],
        target: light("amber"),
    },
    {
        name: "Two lights",
        hint: "Lights mix in the water. Pour both.",
        jars: ["amber", "rose"],
        target: light("amber", "rose"),
    },
    {
        name: "Cool water",
        hint: "A third jar waits at the rim.",
        jars: ["amber", "rose", "teal"],
        target: light("teal", "rose"),
    },
    {
        name: "All three",
        hint: "Some ponds ask for every light.",
        jars: ["amber", "rose", "teal"],
        target: light("amber", "rose", "teal"),
    },
    {
        name: "Deeper",
        hint: "Hold a jar to pour a deeper measure.",
        jars: ["amber", "rose", "teal", "moss"],
        target: light("moss", "teal", "moss"),
    },
    {
        name: "Moonlight",
        hint: "The palest jar holds moonlight.",
        jars: ["amber", "rose", "teal", "moss", "moon"],
        target: light("moon", "moon", "rose"),
    },
    {
        name: "Long night",
        hint: "Four lights, one at a time. Undo is a friend.",
        jars: ["amber", "rose", "teal", "moss"],
        target: light("moss", "teal", "rose", "amber"),
    },
];
