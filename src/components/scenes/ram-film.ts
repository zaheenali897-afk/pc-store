import type { FilmScript, Move, Shot } from "@/components/scenes/film";

const PARTS = ["pcb", "contacts", "chips_front", "chips_back", "pad_front", "pad_back", "spreader_front", "spreader_back", "leds", "diffuser"];
/** How far below the sticks the board waits, in model units, and how high they hover before the push. */
const DROP = 2.7;
const HOVER = 0.13;
const SCALE = 1.6;
const SEAT = -DROP * SCALE;
const UP = [0, 0, 1] as const;
const QUARTER = Math.PI / 2;

const FIRST = PARTS.map((part) => `a:${part}`);
const SECOND = PARTS.map((part) => `b:${part}`);

/** Stands a stick up, brings it in, then turns it in line with its slot and pushes it home. */
const travel = (parts: string[], resting: Pick<Move, "shift" | "turn">, entering: Pick<Move, "shift" | "turn">, push: Move["open"]): Move[] => [
  { parts, open: [-1, -0.5], turn: [QUARTER, 0, 0] },
  { parts, open: [-1, -0.5], close: [0.655, 0.735], ...resting },
  { parts, open: [-1, -0.5], close: [-0.02, 0.125], ...entering },
  { parts, open: [0.66, 0.745], turn: [0, 0, QUARTER] },
  { parts, open: [0.725, 0.83], shift: [0, 0, HOVER - DROP] },
  { parts, open: push, shift: [0, 0, -HOVER] },
];

/** One unbroken camera move. x runs to the right, y away from the viewer and z up. */
const shots: Shot[] = [
  // Two unlit sticks turn into the light.
  { at: 0, eye: [0, -6.6, 1.5], look: [0, 0, 0.95], up: UP, fov: 28, fit: 1, blur: 0.3, light: 0.8 },
  { at: 0.05, eye: [-0.2, -6.2, 1.5], look: [0, 0, 0.85], up: UP, fov: 28, fit: 1, blur: 0.3, light: 1 },
  { at: 0.12, eye: [-1.2, -4.6, 1.3], look: [0.05, 0, 0.42], up: UP, fov: 28, fit: 1, blur: 0.4, light: 1.1 },
  // Close along the mirrored shell.
  { at: 0.19, eye: [-1.5, -1.75, 0.72], look: [-0.62, -0.35, 0.38], up: UP, fov: 32, fit: 0.25, blur: 0.9, light: 0.9 },
  { at: 0.285, eye: [0.8, -1.85, 0.66], look: [0.45, -0.35, 0.4], up: UP, fov: 32, fit: 0.25, blur: 0.9, light: 0.9 },
  // The stick lies back and opens.
  { at: 0.385, eye: [1.5, -5.9, 3.5], look: [0.2, 0, 0.62], up: UP, fov: 28, fit: 1, blur: 0.12, light: 1.1 },
  { at: 0.485, eye: [0.7, -6.1, 3.3], look: [0.2, 0, 0.62], up: UP, fov: 28, fit: 1, blur: 0.12, light: 1.1 },
  // In under the shell, along the chips.
  { at: 0.54, eye: [0.75, -2.0, 1.6], look: [0.3, -0.25, 0.76], up: UP, fov: 32, fit: 0.2, blur: 0.8, light: 1 },
  { at: 0.605, eye: [-0.75, -1.85, 1.6], look: [-0.3, -0.25, 0.76], up: UP, fov: 32, fit: 0.2, blur: 0.8, light: 1 },
  // Together again, side by side.
  { at: 0.68, eye: [0.6, -5.0, 1.3], look: [0, 0, 0.4], up: UP, fov: 28, fit: 1, blur: 0.3, light: 1.1 },
  { at: 0.74, eye: [3.0, -4.2, 1.2], look: [0, 0, 0.2], up: UP, fov: 29, fit: 0.9, blur: 0.3, light: 1.1 },
  // Down onto the board.
  { at: 0.785, eye: [3.4, -3.4, -0.6], look: [0, 0, -2.6], up: UP, fov: 30, fit: 0.8, blur: 0.3, light: 1 },
  { at: 0.835, eye: [2.9, -2.9, SEAT + 1.7], look: [0, -0.1, SEAT + 0.35], up: UP, fov: 30, fit: 0.6, blur: 0.4, light: 1 },
  { at: 0.9, eye: [3.2, -2.5, SEAT + 1.5], look: [0, -0.1, SEAT + 0.3], up: UP, fov: 30, fit: 0.6, blur: 0.4, light: 0.8 },
  { at: 1, eye: [4.4, -3.4, SEAT + 2.8], look: [0, -0.1, SEAT - 0.35], up: UP, fov: 30, fit: 0.8, blur: 0.3, light: 0.7 },
];

export const ramFilm: FilmScript = {
  // The board's second and fourth memory slots sit under the two sticks.
  props: [
    { file: "ram", copy: "a", at: [0.098, 0, 0] },
    { file: "ram", copy: "b", at: [-0.098, 0, 0] },
    { file: "motherboard", copy: "board", at: [-0.716, -0.74, -DROP - 0.066], from: 0.7 },
  ],
  scale: SCALE,
  shots,
  follow: true,
  mirrors: ["mirror", "mirror_back", "light_bar"],
  labels: [0.375, 0.495],
  apart: { open: [0.3, 0.39], close: [0.61, 0.665] },
  layers: {
    "a:spreader_front": [0, 0, 0.6], "a:pad_front": [0, 0, 0.42], "a:chips_front": [0, 0, 0.13],
    "a:diffuser": [0, 0.3, 0], "a:leds": [0, 0.16, 0],
    "a:chips_back": [0, 0, -0.09], "a:pad_back": [0, 0, -0.16], "a:spreader_back": [0, 0, -0.26],
  },
  moves: [
    ...travel(FIRST, { shift: [-0.12, -0.2, 0], turn: [0, 0, 0.12] }, { shift: [-0.75, 0.2, 0.1], turn: [0.25, 0.2, 1.05] }, [0.845, 0.862]),
    ...travel(SECOND, { shift: [0.3, 0.42, 0.2], turn: [0, 0, -0.18] }, { shift: [0.62, 0, -0.1], turn: [-0.2, 0.25, -1.15] }, [0.872, 0.889]),
    // The first one lies back to open, and the second waits out of shot.
    { parts: FIRST, open: [0.29, 0.38], close: [0.61, 0.675], turn: [-QUARTER, 0, 0], pivot: [0, 0, 0.24] },
    { parts: SECOND, open: [0.27, 0.36], close: [0.625, 0.7], shift: [2.6, 1.6, 0.3] },
  ],
  spin: [],
  glow: { materials: { light_bar: "#ffffff", mirror: "#ffffff", mirror_back: "#ffffff" }, at: [0.5, 0, SEAT + 1.1], color: "#7a5cff", power: 1.6, open: [0.885, 0.925], flow: 0.16 },
};
