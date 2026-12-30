import type { ModelName } from "@/lib/settings";

/** Real part names shown on each model. `mesh` is the name inside the GLB file; `side` is where its label sits. */
export const PARTS: Record<ModelName, { mesh: string; label: string; side: -1 | 1 }[]> = {
  gpu: [
    { mesh: "shroud", label: "Shroud", side: -1 },
    { mesh: "fan2", label: "Axial fans", side: 1 },
    { mesh: "heatsink", label: "Fins and heat pipes", side: -1 },
    { mesh: "chip", label: "Graphics chip", side: 1 },
    { mesh: "pcie", label: "PCIe connector", side: -1 },
    { mesh: "backplate", label: "Backplate", side: 1 },
  ],
  keyboard: [
    { mesh: "keycaps_right", label: "Keycaps", side: 1 },
    { mesh: "stems", label: "Switch stems", side: -1 },
    { mesh: "springs", label: "Springs", side: 1 },
    { mesh: "switches", label: "Switch housings", side: -1 },
    { mesh: "plate", label: "Metal plate", side: 1 },
    { mesh: "pcb", label: "Circuit board and lights", side: -1 },
    { mesh: "case", label: "Case", side: 1 },
  ],
  mouse: [
    { mesh: "shell", label: "Shell", side: 1 },
    { mesh: "button_left", label: "Left button", side: 1 },
    { mesh: "button_right", label: "Right button", side: -1 },
    { mesh: "wheel", label: "Scroll wheel", side: -1 },
    { mesh: "frame", label: "Light guide", side: 1 },
    { mesh: "sensor", label: "Optical sensor", side: -1 },
  ],
  ram: [
    { mesh: "diffuser", label: "Light diffuser", side: 1 },
    { mesh: "leds", label: "Light strip", side: -1 },
    { mesh: "spreader_front", label: "Mirrored heat spreader", side: -1 },
    { mesh: "chips_front", label: "Memory chips", side: 1 },
    { mesh: "contacts", label: "Gold contacts", side: 1 },
  ],
  cpu: [
    { mesh: "heat_spreader", label: "Heat spreader", side: 1 },
    { mesh: "solder", label: "Solder", side: -1 },
    { mesh: "die", label: "Processor die", side: 1 },
    { mesh: "io_die", label: "Input and output die", side: -1 },
    { mesh: "layer_signal", label: "Wiring layers", side: -1 },
    { mesh: "substrate", label: "Substrate", side: 1 },
    { mesh: "contacts", label: "Contact pads", side: -1 },
  ],
  motherboard: [
    { mesh: "vrm_heatsinks", label: "Power stage heatsinks", side: -1 },
    { mesh: "io_cover", label: "Lit rear cover", side: -1 },
    { mesh: "socket", label: "Processor socket", side: 1 },
    { mesh: "ram_slots", label: "Memory slots", side: 1 },
    { mesh: "pcie_slots", label: "Expansion slots", side: -1 },
    { mesh: "chipset_heatsink", label: "M.2 and chipset covers", side: 1 },
  ],
};
