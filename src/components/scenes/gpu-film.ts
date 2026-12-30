import type { FilmScript, Move, Shot } from "@/components/scenes/film";

/** The middle of the gap between two of the heatsink's fins, right under the left fan. */
const GAP = -0.898;
/** Seen from the card's lower edge, with the layers stacked upwards. */
const EDGE = [0, 0, 1] as const;

/**
 * One unbroken camera move. x runs along the card, y across it and z out of the fans.
 * `light` dims the studio for close-ups of bare metal.
 * `fit` 1 steps back on narrow screens to keep the whole card in view, 0 keeps a close-up close.
 */
const shots: Shot[] = [
  // The card floats, tilted, below the headline.
  { at: 0, eye: [-2.75, 1.85, 5.8], look: [0, 0.94, 0], up: [0.13, 1, 0], fov: 28, fit: 1, blur: 0.25, light: 1.15 },
  { at: 0.05, eye: [-2.1, 1.6, 5.7], look: [0, 0.8, 0], up: [0.12, 1, 0], fov: 28, fit: 1, blur: 0.25, light: 1.25 },
  // It turns towards the viewer, then onto its edge, and comes apart.
  { at: 0.12, eye: [1.0, -0.4, 5.6], look: [0, 0, 0.05], up: [0.02, 1, 0.1], fov: 28, fit: 1, blur: 0.25, light: 1.2 },
  { at: 0.22, eye: [2.6, -7.0, 3.9], look: [0.22, 0, 0.5], up: EDGE, fov: 28, fit: 1, blur: 0.12, light: 1.2 },
  { at: 0.34, eye: [1.3, -7.5, 3.4], look: [0.22, 0, 0.5], up: EDGE, fov: 28, fit: 1, blur: 0.12, light: 1.7 },
  // The layers join while the camera drops in on the fans.
  { at: 0.43, eye: [1.35, -0.95, 1.15], look: [0.72, -0.03, 0.33], up: [0, 1, 0.5], fov: 30, fit: 0, blur: 1, light: 0.4 },
  { at: 0.52, eye: [-0.1, -0.85, 1.0], look: [-0.42, -0.02, 0.33], up: [0, 1, 0.5], fov: 30, fit: 0, blur: 1, light: 0.4 },
  // One fan lifts away.
  { at: 0.58, eye: [-1.5, -1.5, 1.75], look: [-0.86, 0.02, 0.42], up: [0, 1, 0.6], fov: 32, fit: 0.25, blur: 0.5, light: 0.6 },
  { at: 0.64, eye: [-1.12, -1.25, 1.35], look: [GAP, 0.02, 0.24], up: [0, 1, 0.7], fov: 34, fit: 0.15, blur: 0.5, light: 0.55 },
  // Down to the lower edge, in between two fins, along the heat pipes and out where the fan was.
  { at: 0.695, eye: [GAP, -1.0, 0.27], look: [GAP, 0, 0.185], up: EDGE, fov: 46, fit: 0, blur: 0.35, light: 0.42 },
  { at: 0.73, eye: [GAP, -0.52, 0.19], look: [GAP, 0.45, 0.172], up: EDGE, fov: 62, fit: 0, blur: 0.1, light: 0.3 },
  { at: 0.8, eye: [GAP, -0.02, 0.178], look: [GAP, 0.8, 0.19], up: EDGE, fov: 66, fit: 0, blur: 0.1, light: 0.24 },
  { at: 0.835, eye: [GAP, 0.1, 0.32], look: [GAP, 0.6, 0.16], up: EDGE, fov: 60, fit: 0, blur: 0.15, light: 0.3 },
  // Back out to the whole card.
  { at: 0.88, eye: [-0.8, -0.75, 1.9], look: [-0.6, 0.1, 0.25], up: [0, 1, 0.6], fov: 38, fit: 0.4, blur: 0.4, light: 0.6 },
  { at: 0.95, eye: [1.9, 0.75, 5.5], look: [0, -0.52, 0], up: [-0.05, 1, 0], fov: 28, fit: 1, blur: 0.25, light: 1.1 },
  { at: 1, eye: [2.2, 0.85, 5.3], look: [0, -0.52, 0], up: [-0.06, 1, 0], fov: 28, fit: 1, blur: 0.25, light: 1.1 },
];

/** Around the fan's own middle, which is where it sits on the card. */
const FAN: Move = { parts: ["fan1"], shift: [-0.28, 0.42, 0.62], turn: [-0.5, 0, 0], pivot: [GAP, 0, 0.283], open: [0.54, 0.615], close: [0.86, 0.915] };

export const gpuFilm: FilmScript = {
  props: [{ file: "gpu" }],
  scale: 1,
  shots,
  labels: [0.19, 0.345],
  apart: { open: [0.13, 0.22], close: [0.345, 0.42] },
  layers: {
    shroud: [0, 0, 1.35],
    fan1: [0, 0, 0.8], fan2: [0, 0, 0.8], fan3: [0, 0, 0.8],
    heatsink: [0, 0, 0.38], thermal: [0, 0, 0.06],
    chip: [0, 0, -0.14], pcb: [0, 0, -0.3], pcie: [0, 0, -0.3], bracket: [-0.4, 0, 0.1],
    backplate: [0, 0, -0.72],
  },
  moves: [FAN],
  spin: ["fan1", "fan2", "fan3"],
};

