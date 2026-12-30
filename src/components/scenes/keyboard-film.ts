import type { FilmScript, Move, Shot } from "@/components/scenes/film";

const UP = [0, 0, 1] as const;

/** One unbroken camera move. The keyboard lies flat: x runs to the right, y towards its upper edge and z up. */
const shots: Shot[] = [
  // Dark at first; the keys bring the light.
  { at: 0, eye: [0, -6.4, 3.7], look: [0, 0.1, 0.85], up: UP, fov: 28, fit: 1, blur: 0.05, light: 0.2 },
  { at: 0.07, eye: [0.2, -6.0, 3.6], look: [0, 0.1, 0.7], up: UP, fov: 28, fit: 1, blur: 0.05, light: 0.3 },
  { at: 0.145, eye: [0.5, -5.6, 3.5], look: [0, 0, 0.05], up: UP, fov: 28, fit: 1, blur: 0.05, light: 0.6 },
  // Low along the rows.
  { at: 0.205, eye: [-1.75, -1.5, 0.72], look: [-1.0, 0.05, 0.1], up: UP, fov: 34, fit: 0.1, blur: 0.45, light: 0.7 },
  { at: 0.3, eye: [0.75, -1.5, 0.7], look: [0.85, 0.05, 0.1], up: UP, fov: 34, fit: 0.1, blur: 0.45, light: 0.7 },
  // The layers come apart.
  { at: 0.395, eye: [1.8, -8.4, 3.9], look: [0.15, 0, 0.12], up: UP, fov: 28, fit: 1, blur: 0.05, light: 1.2 },
  { at: 0.505, eye: [0.7, -8.6, 3.7], look: [0.15, 0, 0.12], up: UP, fov: 28, fit: 1, blur: 0.05, light: 1.2 },
  // Together again, and in to a single key.
  { at: 0.6, eye: [0.1, -2.9, 1.9], look: [-0.45, -0.05, 0.2], up: UP, fov: 30, fit: 0.4, blur: 0.4, light: 0.9 },
  { at: 0.69, eye: [-0.2, -1.45, 1.0], look: [-0.45, -0.115, 0.395], up: UP, fov: 37, fit: 0.15, blur: 0.7, light: 1 },
  { at: 0.8, eye: [-0.88, -1.45, 0.97], look: [-0.45, -0.115, 0.395], up: UP, fov: 37, fit: 0.15, blur: 0.7, light: 1 },
  { at: 0.87, eye: [-0.8, -1.9, 1.15], look: [-0.52, -0.1, 0.2], up: UP, fov: 32, fit: 0.3, blur: 0.6, light: 0.9 },
  { at: 0.93, eye: [-0.8, -4.4, 2.9], look: [-0.1, -0.2, 0.05], up: UP, fov: 28, fit: 0.9, blur: 0.05, light: 0.9 },
  { at: 1, eye: [-0.5, -6.2, 4.3], look: [-0.04, -0.62, 0], up: UP, fov: 28, fit: 1, blur: 0.05, light: 0.9 },
];

const lift = (part: string, height: number, open: Move["open"], close: Move["open"]): Move => ({ parts: [part], open, close, shift: [0, 0, height] });

export const keyboardFilm: FilmScript = {
  props: [{ file: "keyboard" }],
  scale: 1,
  shots,
  follow: true,
  backlight: { materials: ["key_glow", "keycap"], keys: 87, during: [0.015, 0.15], power: 2, only: { key: 55, open: [0.62, 0.69], close: [0.8, 0.87] } },
  labels: [0.395, 0.505],
  apart: { open: [0.31, 0.4], close: [0.51, 0.6] },
  layers: {
    keycaps_left: [0, 0, 1.2], keycaps_middle: [0, 0, 1.2], keycaps_right: [0, 0, 1.2], key_cap: [0, 0, 1.2],
    stems: [0, 0, 0.88], key_stem: [0, 0, 0.88], springs: [0, 0, 0.68], key_spring: [0, 0, 0.68],
    switches: [0, 0, 0.4], stabilizers: [0, 0, 0.4], key_base: [0, 0, 0.4], key_top: [0, 0, 0.4],
    plate: [0, 0, 0.08], leds: [0, 0, -0.24], pcb: [0, 0, -0.24], foam: [0, 0, -0.5], case: [0, 0, -0.76],
  },
  moves: [
    // One key opens, from the cap down to its spring, and closes the other way round.
    lift("key_cap", 0.52, [0.61, 0.675], [0.815, 0.865]),
    lift("key_top", 0.385, [0.625, 0.685], [0.805, 0.85]),
    lift("key_stem", 0.29, [0.635, 0.695], [0.795, 0.84]),
    lift("key_spring", 0.18, [0.645, 0.7], [0.785, 0.83]),
    // Then it is pressed once.
    { parts: ["key_cap", "key_stem"], open: [0.875, 0.89], close: [0.892, 0.91], shift: [0, 0, -0.032] },
  ],
  spin: [],
};
