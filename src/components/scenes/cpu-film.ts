import type { FilmScript, Shot } from "@/components/scenes/film";

const CHIP = ["substrate", "contacts", "capacitors", "layer_power", "layer_signal", "layer_logic", "io_die", "cache_die", "die", "solder", "heat_spreader"];
/** How far below the processor its socket waits, in model units and on screen. */
const DROP = 1.8;
const SCALE = 4;
const SEAT = -DROP * SCALE;
const UP = [0, 0, 1] as const;

/** One unbroken camera move. x runs to the right, y away from the viewer and z up, out of the lid. */
const shots: Shot[] = [
  // The processor falls into the light.
  { at: 0, eye: [0.5, -5.4, 2.6], look: [0, 0, 0.45], up: UP, fov: 28, fit: 1, blur: 0.3, light: 0.3 },
  { at: 0.05, eye: [0.35, -5.2, 2.7], look: [0, 0, 0.35], up: UP, fov: 28, fit: 1, blur: 0.3, light: 0.55 },
  { at: 0.12, eye: [-0.6, -3.5, 2.7], look: [0, 0, 0.02], up: UP, fov: 28, fit: 1, blur: 0.4, light: 1.1 },
  // Close along the printed lid.
  { at: 0.19, eye: [-0.8, -1.0, 0.86], look: [-0.36, 0.08, 0.12], up: UP, fov: 32, fit: 0.35, blur: 1, light: 0.75 },
  { at: 0.28, eye: [0.62, -1.08, 0.78], look: [0.2, -0.04, 0.12], up: UP, fov: 32, fit: 0.35, blur: 1, light: 0.75 },
  // The lid lifts and the layers follow.
  { at: 0.38, eye: [1.8, -5.3, 3.6], look: [0.25, 0, 0.62], up: UP, fov: 28, fit: 1, blur: 0.12, light: 1.1 },
  { at: 0.48, eye: [1.0, -5.6, 3.3], look: [0.25, 0, 0.62], up: UP, fov: 28, fit: 1, blur: 0.12, light: 1.1 },
  // In under the lid, over the glowing silicon.
  { at: 0.545, eye: [0.35, -1.75, 1.15], look: [0.12, 0.02, 0.5], up: UP, fov: 32, fit: 0.2, blur: 0.8, light: 0.45 },
  { at: 0.605, eye: [-0.4, -1.2, 1.12], look: [0.1, 0.05, 0.5], up: UP, fov: 32, fit: 0.2, blur: 0.8, light: 0.45 },
  // Closed again, it turns its gold side to the camera, then goes right over.
  { at: 0.68, eye: [-0.9, -4.0, 0.7], look: [0.25, 0, 0], up: UP, fov: 28, fit: 1, blur: 0.3, light: 1.9 },
  { at: 0.735, eye: [0.9, -3.8, 0.4], look: [0.25, 0, 0], up: UP, fov: 28, fit: 1, blur: 0.3, light: 1.6 },
  // Down with it into the socket.
  { at: 0.77, eye: [0.95, -4.3, 0.9], look: [0.1, 0, -0.75], up: UP, fov: 29, fit: 0.9, blur: 0.3, light: 1.1 },
  { at: 0.8, eye: [1.0, -4.7, -0.6], look: [0, 0, -3.1], up: UP, fov: 30, fit: 0.8, blur: 0.3, light: 0.9 },
  { at: 0.865, eye: [1.3, -3.6, SEAT + 2.5], look: [0, 0.1, SEAT], up: UP, fov: 30, fit: 0.6, blur: 0.4, light: 0.9 },
  { at: 0.93, eye: [0.4, -4.4, SEAT + 3.8], look: [0, -0.5, SEAT], up: UP, fov: 30, fit: 0.8, blur: 0.3, light: 0.95 },
  { at: 1, eye: [-0.4, -5.4, SEAT + 5.2], look: [0, -0.85, SEAT], up: UP, fov: 30, fit: 0.8, blur: 0.3, light: 0.95 },
];

export const cpuFilm: FilmScript = {
  props: [{ file: "cpu" }, { file: "socket", at: [0, 0, -DROP], from: 0.7 }],
  scale: SCALE,
  shots,
  follow: true,
  labels: [0.37, 0.49],
  apart: { open: [0.3, 0.39], close: [0.61, 0.665] },
  layers: {
    heat_spreader: [0, 0, 0.36], solder: [0, 0, 0.24],
    die: [0, 0, 0.145], cache_die: [0, 0, 0.105], io_die: [0, 0, 0.105],
    layer_logic: [0, 0, 0.06], layer_signal: [0, 0, 0.034], layer_power: [0, 0, 0.01],
    contacts: [0, 0, -0.06], capacitors: [0, 0, -0.06], substrate: [0, 0, -0.03],
  },
  moves: [
    { parts: CHIP, open: [-1, -0.5], close: [-0.02, 0.125], shift: [0, 0, 0.6], turn: [1.5, 0.7, 0.5] },
    { parts: CHIP, open: [0.63, 0.69], turn: [-Math.PI / 2, 0, 0] },
    { parts: CHIP, open: [0.725, 0.8], turn: [-Math.PI * 1.5, 0, 0] },
    { parts: CHIP, open: [0.74, 0.865], shift: [0, 0, -DROP] },
    // The frame falls shut on its hinge and the lever holds it down.
    { parts: ["frame"], open: [-1, -0.5], close: [0.865, 0.905], turn: [-1.95, 0, 0], pivot: [0, 0.3, 0.004] },
    { parts: ["lever"], open: [-1, -0.5], close: [0.9, 0.935], turn: [-1.5, 0, 0], pivot: [0, 0.25, -0.03] },
  ],
  spin: [],
  glow: { materials: { block0: "#ff7a2a", block1: "#ffb066", block2: "#b8481a", cache_cells: "#ff8c3a", gilt: "#6b2f10" }, at: [0.5, 0.3, 1.2], color: "#ff9a4d", power: 1.1, open: [0.31, 0.38], close: [0.6, 0.65] },
};
