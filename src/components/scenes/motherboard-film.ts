import type { FilmScript, Shot } from "@/components/scenes/film";

const UP = [0, 0, 1] as const;

/** One unbroken camera move. The board lies flat: x runs to the right, y towards its upper edge and z up. */
const shots: Shot[] = [
  // In the dark, below the headline, until the lamp passes.
  { at: 0, eye: [0, -6.6, 4.0], look: [0, 0.1, 0.85], up: UP, fov: 28, fit: 1, blur: 0.2, light: 0.02 },
  { at: 0.07, eye: [0.2, -6.4, 4.0], look: [0, 0.1, 0.8], up: UP, fov: 28, fit: 1, blur: 0.2, light: 0.05 },
  { at: 0.14, eye: [0.8, -5.2, 2.9], look: [0.05, -0.1, 0.1], up: UP, fov: 28, fit: 0.9, blur: 0.3, light: 1.2 },
  // Down to roof height, over the lower covers and slots.
  { at: 0.2, eye: [0.75, -2.35, 0.78], look: [0.05, -0.5, 0.1], up: UP, fov: 36, fit: 0.1, blur: 0.7, light: 1.2 },
  { at: 0.29, eye: [0.2, -1.2, 0.5], look: [0.0, 0.4, 0.08], up: UP, fov: 42, fit: 0, blur: 0.5, light: 1.2 },
  // Along the street between the socket and the memory slots.
  { at: 0.36, eye: [0.4, -0.3, 0.36], look: [0.24, 0.9, 0.08], up: UP, fov: 46, fit: 0, blur: 0.4, light: 1.2 },
  { at: 0.43, eye: [0.42, 0.3, 0.34], look: [-0.25, 1.1, 0.1], up: UP, fov: 46, fit: 0, blur: 0.4, light: 1.2 },
  // Up and back while the layers lift off.
  { at: 0.5, eye: [1.5, -2.6, 2.4], look: [0, 0.1, 0.4], up: UP, fov: 34, fit: 0.6, blur: 0.25, light: 1.4 },
  { at: 0.58, eye: [2.3, -7.7, 5.1], look: [0.1, 0.1, 0.62], up: UP, fov: 28, fit: 1, blur: 0.1, light: 2.5 },
  { at: 0.69, eye: [1.4, -8.0, 4.9], look: [0.1, 0.1, 0.62], up: UP, fov: 28, fit: 1, blur: 0.1, light: 2.5 },
  // Over the lifted covers and in beside the power stages.
  { at: 0.73, eye: [0.75, -1.9, 2.4], look: [-0.25, 0.8, 0.45], up: UP, fov: 32, fit: 0.2, blur: 0.4, light: 1.4 },
  { at: 0.765, eye: [0.34, 0.36, 0.86], look: [-0.42, 1.08, 0.36], up: UP, fov: 40, fit: 0, blur: 0.7, light: 1.2 },
  { at: 0.82, eye: [0.12, 0.42, 0.82], look: [-0.5, 1.0, 0.36], up: UP, fov: 40, fit: 0, blur: 0.7, light: 1.2 },
  // Everything drops back.
  { at: 0.86, eye: [-0.7, -1.7, 2.6], look: [-0.1, 0.4, 0.2], up: UP, fov: 32, fit: 0.5, blur: 0.4, light: 1.4 },
  { at: 0.91, eye: [-1.3, -4.6, 3.8], look: [0, -0.3, 0.1], up: UP, fov: 28, fit: 1, blur: 0.25, light: 1.4 },
  { at: 1, eye: [-0.9, -5.7, 4.6], look: [0, -0.72, 0], up: UP, fov: 28, fit: 1, blur: 0.25, light: 1.4 },
];

export const motherboardFilm: FilmScript = {
  props: [{ file: "motherboard" }],
  scale: 1,
  shots,
  follow: true,
  sweeps: [
    { from: [-2.6, -0.6, 0.7], to: [2.4, 0.4, 0.8], during: [0.005, 0.14], power: 9 },
    { from: [-1.7, 0, 0.85], to: [0.2, 1.8, 0.75], during: [0.15, 0.5], power: 2.5 },
    { from: [-1.6, 0.4, 0.75], to: [0.3, 1.5, 0.75], during: [0.7, 0.86], power: 1.5 },
  ],
  labels: [0.58, 0.69],
  apart: { open: [0.45, 0.6], close: [0.81, 0.92] },
  stagger: 0.006,
  layers: {
    io_cover: [-0.2, 0, 1.3], vrm_heatsinks: [0, 0, 1.05], chipset_heatsink: [0, 0, 0.75],
    ram_slots: [0.2, 0, 0.55], io_ports: [-0.3, 0, 0.2], vrm: [0, 0, 0.3], pcie_slots: [0, 0, 0.28],
    socket: [0, 0, 0.22], chipset: [0, 0, 0.16], pcb: [0, 0, -0.3],
  },
  moves: [],
  spin: [],
};
