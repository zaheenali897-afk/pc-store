import type { FilmScript, Shot } from "@/components/scenes/film";

const UP = [0, 0, 1] as const;

/** One unbroken camera move. The mouse lies flat with its cable towards y, and z is up. */
const shots: Shot[] = [
  // Only the outline shows at first, from the side.
  { at: 0, eye: [7.4, -0.9, 1.0], look: [0, 0.15, 0.95], up: UP, fov: 28, fit: 0.8, blur: 0.05, light: 0.75 },
  { at: 0.09, eye: [7.0, -1.4, 1.3], look: [0, 0.15, 0.8], up: UP, fov: 28, fit: 0.8, blur: 0.05, light: 0.85 },
  { at: 0.17, eye: [5.6, -2.6, 2.1], look: [0, 0.15, 0.3], up: UP, fov: 28, fit: 0.9, blur: 0.1, light: 1 },
  { at: 0.35, eye: [5.0, -2.4, 2.7], look: [0, 0.15, 0.3], up: UP, fov: 28, fit: 0.9, blur: 0.1, light: 1.1 },
  // Close on the wheel.
  { at: 0.435, eye: [0.85, 1.78, 1.32], look: [0.03, 0.76, 0.48], up: UP, fov: 32, fit: 0.12, blur: 0.7, light: 1 },
  { at: 0.53, eye: [1.15, 1.2, 1.25], look: [0.03, 0.75, 0.48], up: UP, fov: 32, fit: 0.12, blur: 0.7, light: 1 },
  // The shell lifts off.
  { at: 0.63, eye: [6.0, -4.4, 3.3], look: [0.15, 0.2, 0.62], up: UP, fov: 28, fit: 0.9, blur: 0.1, light: 1.3 },
  { at: 0.72, eye: [5.2, -5.2, 3.2], look: [0.15, 0.2, 0.62], up: UP, fov: 28, fit: 0.9, blur: 0.1, light: 1.3 },
  // In to the sensor.
  { at: 0.79, eye: [1.05, -0.95, 1.05], look: [0.09, 0.05, 0.24], up: UP, fov: 32, fit: 0.12, blur: 0.6, light: 1.2 },
  { at: 0.875, eye: [0.3, -1.3, 1.02], look: [0.09, 0.05, 0.24], up: UP, fov: 32, fit: 0.12, blur: 0.6, light: 1.2 },
  { at: 1, eye: [4.0, -5.4, 3.9], look: [0, -0.35, 0], up: UP, fov: 28, fit: 0.9, blur: 0.05, light: 1.1 },
];

const ALL = ["base", "pcb", "sensor", "switches", "frame", "wheel", "cable", "shell", "button_left", "button_right"];
const LID = ["shell", "button_left", "button_right"];

export const mouseFilm: FilmScript = {
  props: [{ file: "mouse" }],
  scale: 2.2,
  shots,
  follow: true,
  labels: [0.63, 0.725],
  apart: { open: [0.53, 0.635], close: [0.885, 0.955] },
  layers: {
    shell: [0, 0, 0.52], button_left: [0, 0, 0.52], button_right: [0, 0, 0.52], frame: [0, 0, 0.32],
    wheel: [0, 0, 0.14], sensor: [0, 0, 0.05], base: [0, 0, -0.14],
  },
  moves: [
    // One full turn, back to where it began.
    { parts: ALL, open: [0.12, 0.37], turn: [0, 0, Math.PI * 2] },
    // The wheel rolls once, towards the hand.
    { parts: ["wheel"], open: [0.43, 0.54], turn: [-Math.PI * 2, 0, 0], pivot: [0, 0.335, 0.15] },
    // The shell tips back a little as it rises.
    { parts: LID, open: [0.55, 0.64], close: [0.88, 0.945], turn: [0.16, 0, 0], pivot: [0, -0.5, 0.6] },
    // Everything above the board moves out of the way of the close view.
    { parts: [...LID, "frame", "wheel"], open: [0.72, 0.79], close: [0.875, 0.94], shift: [0, 0, 0.3] },
  ],
  spin: [],
  sweeps: [
    { from: [1.3, 0.1, 1.5], to: [-0.5, 1.7, 1.3], during: [0.4, 0.56], power: 2.2 },
    { from: [-1.1, 0.7, 1.0], to: [1.2, -0.5, 1.1], during: [0.74, 0.9], power: 1.3 },
  ],
  glow: { materials: { light_guide: "#ffffff" }, at: [0, 0, 2.2], color: "#2f7dff", power: 0.6, open: [0.1, 0.2] },
};
