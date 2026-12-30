import type { ModelName } from "@/lib/settings";

/** Whole-model pose. Pitch leans the top towards the viewer; x and y shift it. aside: 0 is centre stage, 1 is in its own column. */
type Pose = { pitch: number; yaw: number; roll: number; zoom: number; x: number; y: number; aside: number };
/** open: 0 is assembled, 1 is fully apart. tip turns a part on its own hinge. */
export type PartState = { open: number; tip: number };

type Sequence = {
  scale: number;
  /** Turns the model from how it was built to how it should stand. */
  stand: number;
  start: Pose;
  /** Rows suit a model that opens sideways, columns one that opens upwards. */
  labels: "rows" | "columns";
  play: (timeline: gsap.core.Timeline, pose: Pose, part: (...names: string[]) => PartState[]) => void;
};

const smooth = "power2.inOut";
const base: Pose = { pitch: 0, yaw: 0, roll: 0, zoom: 1, x: 0, y: 0, aside: 1 };

/** Every product has its own choreography. Times run from 0 to 1 over the scroll distance. */
export const SEQUENCES: Record<ModelName, Sequence> = {
  // The opening film: the card grows to fill the screen, opens, and the view travels past its layers.
  // It then steps into its column with the parts named, and closes.
  gpu: {
    scale: 1.26,
    labels: "rows",
    stand: Math.PI / 2,
    start: { ...base, pitch: 0.1, yaw: -0.34, zoom: 1.04, y: -0.62, aside: 0 },
    play(timeline, pose, part) {
      timeline
        .to(pose, { yaw: 0.3, pitch: 0.06, zoom: 1.72, y: 0, duration: 0.17, ease: smooth }, 0.02)
        .to(pose, { yaw: -0.86, pitch: 0.2, zoom: 1.36, x: 0.1, duration: 0.17, ease: smooth }, 0.19)
        .to(part("fan1", "fan2", "fan3", "shroud", "bracket", "heatsink", "thermal", "chip", "pcb", "pcie", "backplate"), { open: 1, duration: 0.16, stagger: 0.009, ease: smooth }, 0.2)
        .to(pose, { yaw: -1.12, pitch: 0.36, zoom: 2.05, x: 1.1, duration: 0.12, ease: smooth }, 0.36)
        .to(pose, { yaw: -0.98, pitch: 0.24, zoom: 0.68, x: 0.35, aside: 1, duration: 0.13, ease: smooth }, 0.48)
        .to(pose, { yaw: -0.74, pitch: 0.2, duration: 0.14, ease: "sine.inOut" }, 0.61)
        .to(part("backplate", "pcie", "pcb", "chip", "thermal", "heatsink", "bracket", "shroud", "fan1", "fan2", "fan3"), { open: 0, duration: 0.14, stagger: 0.006, ease: smooth }, 0.74)
        .to(pose, { yaw: 0.42, pitch: 0.1, zoom: 0.92, x: 0, duration: 0.22, ease: smooth }, 0.75);
    },
  },
  // Keys lift in a wave from left to right, then a low pass between the layers.
  keyboard: {
    scale: 1,
    labels: "columns",
    stand: 0,
    start: { ...base, pitch: 0.86, yaw: 0.34, zoom: 0.98 },
    play(timeline, pose, part) {
      timeline
        .to(part("keycaps_left", "keycaps_middle", "keycaps_right"), { open: 1, duration: 0.16, stagger: 0.05, ease: "power2.out" }, 0.04)
        .to(part("stems", "springs", "switches", "stabilizers", "plate", "leds", "pcb", "foam", "case"), { open: 1, duration: 0.18, stagger: 0.015, ease: smooth }, 0.18)
        .to(pose, { pitch: 0.42, yaw: -0.36, zoom: 0.86, y: -0.42, duration: 0.36, ease: smooth }, 0.08)
        .to(pose, { pitch: 0.2, yaw: 0.16, zoom: 1.32, x: 0.55, y: -0.85, duration: 0.18, ease: smooth }, 0.52)
        .to(pose, { pitch: 1.02, yaw: 0, zoom: 1, x: 0, y: 0, duration: 0.24, ease: smooth }, 0.76)
        .to(part("case", "foam", "pcb", "leds", "plate", "stabilizers", "switches", "springs", "stems"), { open: 0, duration: 0.14, stagger: 0.006, ease: smooth }, 0.72)
        .to(part("keycaps_left", "keycaps_middle", "keycaps_right"), { open: 0, duration: 0.12, stagger: 0.03, ease: "power3.in" }, 0.79);
    },
  },
  // The shell opens like a bonnet and one full turn carries the view over the sensor.
  mouse: {
    scale: 2.35,
    labels: "columns",
    stand: 0,
    start: { ...base, pitch: 0.42, yaw: 2.55, y: -0.3 },
    play(timeline, pose, part) {
      timeline
        .to(pose, { yaw: 2.55 + Math.PI * 2, duration: 1, ease: "sine.inOut" }, 0)
        .to(part("shell"), { open: 1, tip: 0.42, duration: 0.24, ease: smooth }, 0.1)
        .to(part("button_left", "button_right"), { open: 1, tip: -0.34, duration: 0.2, stagger: 0.03, ease: smooth }, 0.16)
        .to(part("wheel", "frame", "cable", "switches", "sensor", "pcb", "base"), { open: 1, duration: 0.18, stagger: 0.02, ease: smooth }, 0.2)
        .to(pose, { zoom: 0.66, y: -0.72, duration: 0.24, ease: smooth }, 0.12)
        .to(pose, { zoom: 0.86, pitch: 0.95, y: -0.62, duration: 0.18, ease: smooth }, 0.5)
        .to(pose, { zoom: 1, pitch: 0.42, y: -0.3, duration: 0.2, ease: smooth }, 0.76)
        .to(part("base", "pcb", "sensor", "switches", "cable", "frame", "wheel", "button_right", "button_left", "shell"), { open: 0, tip: 0, duration: 0.16, stagger: 0.008, ease: smooth }, 0.74);
    },
  },
  // The aluminium sides fold down like petals around the board while the light lifts away.
  ram: {
    scale: 2.75,
    labels: "columns",
    stand: Math.PI / 2,
    start: { ...base, pitch: 0.1, yaw: 0.62, y: -0.2 },
    play(timeline, pose, part) {
      timeline
        .to(pose, { yaw: -0.5, pitch: 0.34, zoom: 0.68, y: -0.5, duration: 0.42, ease: smooth }, 0.04)
        .to(part("spreader_front"), { open: 0.35, tip: 1.02, duration: 0.24, ease: smooth }, 0.12)
        .to(part("spreader_back"), { open: 0.35, tip: -1.02, duration: 0.24, ease: smooth }, 0.16)
        .to(part("pad_front"), { open: 0.45, tip: 0.6, duration: 0.2, ease: smooth }, 0.18)
        .to(part("pad_back"), { open: 0.45, tip: -0.6, duration: 0.2, ease: smooth }, 0.2)
        .to(part("diffuser", "leds"), { open: 1, duration: 0.18, stagger: 0.03, ease: "power2.out" }, 0.22)
        .to(part("chips_front", "chips_back"), { open: 0.7, duration: 0.16, ease: smooth }, 0.3)
        .to(pose, { yaw: 0.28, pitch: 0.16, zoom: 1.24, x: 0.5, y: -0.5, duration: 0.2, ease: smooth }, 0.5)
        .to(pose, { yaw: Math.PI * 2 - 0.42, pitch: 0.1, zoom: 1, x: 0, y: -0.2, duration: 0.3, ease: smooth }, 0.7)
        .to(part("chips_front", "chips_back", "pad_front", "pad_back", "spreader_front", "spreader_back", "leds", "diffuser"), { open: 0, tip: 0, duration: 0.18, stagger: 0.008, ease: smooth }, 0.7);
    },
  },
  // Straight down on the lid first. It lifts and tips back, and the view sinks to the silicon.
  cpu: {
    scale: 5.7,
    labels: "columns",
    stand: 0,
    start: { ...base, pitch: 1.18, yaw: 0.22 },
    play(timeline, pose, part) {
      timeline
        .to(pose, { pitch: 0.5, yaw: 0.78, zoom: 0.7, y: -1.05, duration: 0.36, ease: smooth }, 0.04)
        .to(part("heat_spreader"), { open: 1, duration: 0.26, ease: "power2.out" }, 0.1)
        .to(part("solder", "die", "cache_die", "io_die", "layer_logic", "layer_signal", "layer_power", "contacts", "capacitors"), { open: 1, duration: 0.2, stagger: 0.025, ease: smooth }, 0.16)
        .to(part("heat_spreader"), { open: 1.12, tip: -0.7, duration: 0.18, ease: smooth }, 0.46)
        .to(pose, { pitch: 0.62, yaw: 1.5, zoom: 1.5, y: -1.85, duration: 0.2, ease: smooth }, 0.5)
        .to(pose, { pitch: 1.14, yaw: -0.16, zoom: 1, y: 0, duration: 0.26, ease: smooth }, 0.74)
        .to(part("capacitors", "contacts", "layer_power", "layer_signal", "layer_logic", "io_die", "cache_die", "die", "solder", "heat_spreader"), { open: 0, tip: 0, duration: 0.16, stagger: 0.01, ease: smooth }, 0.72);
    },
  },
  // Parts rise in the order power reaches them, under a slow pass across the board.
  motherboard: {
    scale: 0.98,
    labels: "columns",
    stand: 0,
    start: { ...base, pitch: 1.24, yaw: -0.32, roll: 0.06, zoom: 0.92 },
    play(timeline, pose, part) {
      timeline
        .to(pose, { pitch: 0.62, yaw: 0.5, roll: 0, zoom: 0.86, y: -0.42, duration: 0.42, ease: smooth }, 0.04)
        .to(part("io_cover", "io_ports", "vrm_heatsinks", "vrm", "socket", "ram_slots", "pcie_slots", "chipset_heatsink", "chipset", "pcb"), { open: 1, duration: 0.14, stagger: 0.034, ease: "power2.out" }, 0.08)
        .to(pose, { yaw: 0.16, pitch: 0.7, zoom: 1.6, x: 0.35, y: 0.42, duration: 0.18, ease: smooth }, 0.54)
        .to(pose, { yaw: -0.24, pitch: 1.12, zoom: 0.92, x: 0, y: 0, duration: 0.24, ease: smooth }, 0.76)
        .to(part("pcb", "chipset", "chipset_heatsink", "pcie_slots", "ram_slots", "socket", "vrm", "vrm_heatsinks", "io_ports", "io_cover"), { open: 0, duration: 0.12, stagger: 0.011, ease: smooth }, 0.74);
    },
  },
};
