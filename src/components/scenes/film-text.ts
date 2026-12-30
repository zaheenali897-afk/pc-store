import type { ModelName } from "@/lib/settings";

/** A line over a film. `cue` says when it is on screen, from 0 to 1 over the whole scroll. */
type Beat = { cue: string; heading: string; body: string };

type FilmText = {
  opening: string;
  /** The first beat goes with the labelled layers. An empty heading takes the scene's own text from the settings. */
  apart: Beat;
  labels: { parts: string; label: string }[];
  before?: Beat[];
  after: Beat[];
  closing: { cue: string; heading: string; button: string };
};

export const FILM_TEXT: Record<ModelName, FilmText> = {
  gpu: {
    opening: "0 0.06",
    apart: { cue: "0.21 0.345", heading: "", body: "" },
    labels: [
      { parts: "shroud", label: "Shroud" },
      { parts: "fan1 fan2 fan3", label: "Fans" },
      { parts: "heatsink", label: "Heatsink" },
      { parts: "chip pcb", label: "Chip and board" },
      { parts: "backplate", label: "Backplate" },
    ],
    after: [
      { cue: "0.44 0.525", heading: "Three fans", body: "Curved blades pull cool air in and push it down through the card." },
      { cue: "0.565 0.665", heading: "Under the fan", body: "Copper pipes run through a tall stack of thin metal fins." },
      { cue: "0.725 0.82", heading: "Between the fins", body: "Heat spreads into the metal, and moving air carries it away." },
    ],
    closing: { cue: "0.925 1", heading: "Back in one piece", button: "See graphics cards" },
  },
  cpu: {
    opening: "0 0.055",
    before: [{ cue: "0.18 0.29", heading: "The metal lid", body: "It protects the silicon and passes its heat up to the cooler." }],
    apart: { cue: "0.38 0.49", heading: "Under the lid", body: "Bare silicon does the work. The layers below carry its power and data." },
    labels: [
      { parts: "heat_spreader", label: "Lid" },
      { parts: "solder", label: "Solder" },
      { parts: "die cache_die io_die", label: "Silicon chips" },
      { parts: "layer_logic layer_signal layer_power", label: "Wiring layers" },
      { parts: "substrate", label: "Base" },
    ],
    after: [
      { cue: "0.54 0.61", heading: "The chip itself", body: "It lights up here so you can see its blocks. A real one stays dark." },
      { cue: "0.68 0.74", heading: "Gold contacts", body: "Every flat pad on the underside meets its own pin in the socket." },
      { cue: "0.845 0.915", heading: "Into the socket", body: "The processor rests on the pins, and a steel frame holds it down." },
    ],
    closing: { cue: "0.94 1", heading: "Locked in place", button: "See processors" },
  },
  motherboard: {
    opening: "0 0.1",
    before: [
      { cue: "0.2 0.3", heading: "Low over the board", body: "Graphics cards and other expansion cards plug into the long slots." },
      { cue: "0.345 0.45", heading: "Socket and memory", body: "Memory sits beside the processor, so signals have a short way to go." },
    ],
    apart: { cue: "0.585 0.69", heading: "Layer by layer", body: "Metal covers carry heat away from the parts that work hardest." },
    labels: [
      { parts: "io_cover", label: "Rear port cover" },
      { parts: "vrm_heatsinks", label: "Power heatsinks" },
      { parts: "chipset_heatsink", label: "Lower heatsinks" },
      { parts: "pcie_slots", label: "Card slots" },
      { parts: "pcb", label: "Circuit board" },
    ],
    after: [{ cue: "0.745 0.82", heading: "Power delivery", body: "These small blocks help turn the power supply's voltage into the much lower one a processor needs." }],
    closing: { cue: "0.935 1", heading: "Everything in place", button: "See motherboards" },
  },
  ram: {
    opening: "0 0.085",
    before: [{ cue: "0.18 0.29", heading: "Heat spreader", body: "The metal shell spreads heat from the chips beneath it." }],
    apart: { cue: "0.385 0.49", heading: "Under the shell", body: "A soft pad fills the gap between the chips and the metal, so heat can cross." },
    labels: [
      { parts: "a:spreader_front", label: "Front shell" },
      { parts: "a:pad_front", label: "Thermal pad" },
      { parts: "a:chips_front", label: "Memory chips" },
      { parts: "a:pcb a:contacts", label: "Circuit board" },
      { parts: "a:spreader_back", label: "Back shell" },
    ],
    after: [
      { cue: "0.53 0.61", heading: "Memory chips", body: "They hold what the computer is working on, and forget it when the power goes off." },
      { cue: "0.79 0.88", heading: "Into the slots", body: "Power comes through the slot, so the lights only work once a stick is in." },
    ],
    closing: { cue: "0.945 1", heading: "Both sticks in", button: "See RAM" },
  },
  keyboard: {
    opening: "0 0.1",
    before: [{ cue: "0.195 0.305", heading: "Lit key by key", body: "A small lamp sits under every key, so each one can show its own colour." }],
    apart: { cue: "0.4 0.505", heading: "Under the keys", body: "A metal plate holds every switch in line, and foam below it softens the sound." },
    labels: [
      { parts: "keycaps_left", label: "Keycaps" },
      { parts: "stems", label: "Stems" },
      { parts: "switches", label: "Switches" },
      { parts: "plate", label: "Metal plate" },
      { parts: "pcb", label: "Circuit board" },
      { parts: "foam", label: "Foam" },
      { parts: "case", label: "Case" },
    ],
    after: [{ cue: "0.69 0.795", heading: "One switch", body: "The keycap pushes the red stem down. The spring pushes it back up." }],
    closing: { cue: "0.94 1", heading: "Every key back", button: "See keyboards" },
  },
  mouse: {
    opening: "0 0.1",
    before: [{ cue: "0.43 0.535", heading: "Scroll wheel", body: "It turns in small steps, and each one moves the page." }],
    apart: { cue: "0.63 0.725", heading: "Under the shell", body: "A clear guide carries light from the board to the gaps in the shell." },
    labels: [
      { parts: "shell button_left button_right", label: "Shell" },
      { parts: "frame", label: "Light guide" },
      { parts: "sensor", label: "Sensor" },
      { parts: "pcb", label: "Circuit board" },
      { parts: "base", label: "Base" },
    ],
    after: [{ cue: "0.785 0.88", heading: "The sensor", body: "It takes picture after picture of the desk, and compares them to see how far you moved." }],
    closing: { cue: "0.95 1", heading: "Ready to move", button: "See mice" },
  },
};
