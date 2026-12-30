/**
 * Sample products. The photos are the owner's, only cropped. The graphics card still shows the 3D model until its photo is chosen.
 * Names, prices and stock are placeholders, and the samples disappear from the shop when the store is switched to live.
 */
type Demo = { pictures: string[]; category: string; slug: string; name: string; sku: string; summary: string; description: string; price: number; stock: number; lights?: true; featured: boolean; specs: [string, string][] };

export const products: Demo[] = [
  {
    pictures: ["gpu-whole", "gpu-close", "gpu-apart"], category: "graphics-cards", slug: "sample-triple-fan-graphics-card", name: "Triple-fan graphics card", sku: "DEMO-GPU", price: 64900, stock: 6, featured: true,
    summary: "A full-length card with three axial fans, a finned heatsink on copper heat pipes and a metal backplate.",
    description: "The cooler covers the whole card. Slanted metal panels sit on a black frame around the fans. They push air through the fin stack, and heat pipes carry the heat from the graphics chip out to the ends.\n\nThis sample is based on the 3D model from the homepage, so you can scroll there to see every layer.",
    specs: [["Cooling", "Three axial fans, fin stack and heat pipes"], ["Connector", "PCI Express x16 edge connector"], ["Backplate", "Metal"], ["Shroud", "Slanted metal panels on a black frame"]],
  },
  {
    pictures: ["keyboard", "keyboard-angle"], category: "gaming-keyboards", slug: "sample-compact-mechanical-keyboard", name: "Compact mechanical keyboard", sku: "DEMO-KEY", price: 14900, stock: 14, featured: true,
    summary: "Six rows with arrow keys and a function row, with coloured light under the keys.",
    description: "It keeps the function row and arrow keys but drops the number pad, so the mouse sits closer to your hand.\n\nEach key has its own mechanical switch: a stem, a spring and a housing, held in a metal plate above the circuit board.",
    specs: [["Layout", "Compact, with function row and arrow keys"], ["Switches", "Mechanical, one for each key"], ["Lighting", "One light under each key"]],
  },
  {
    pictures: ["mouse"], category: "gaming-mice", slug: "sample-lightweight-mouse", name: "Lightweight mouse", sku: "DEMO-MOU", price: 7900, stock: 22, lights: true, featured: true,
    summary: "A wired mouse with a faceted black shell and light running from the wheel to the palm.",
    description: "A clear guide under the shell carries light to the centre strip, the sides and the back.\n\nThe two main buttons are separate from the rest of the shell, so each click has a short, even travel.",
    specs: [["Shape", "Symmetrical shell"], ["Connection", "Wired"], ["Sensor", "Optical"]],
  },
  {
    pictures: ["ram"], category: "gaming-ram", slug: "sample-memory-module", name: "Memory with heat spreaders", sku: "DEMO-RAM", price: 11900, stock: 18, featured: true,
    summary: "Mirrored heat spreaders with a light bar along the top edge.",
    description: "Two mirrored plates clamp onto the memory chips of each module and spread their heat. The light runs along the top edge and down the ends.",
    specs: [["Heat spreader", "Mirror finish, both sides"], ["Contacts", "Gold plated"], ["Lighting", "Top edge and both ends"]],
  },
  {
    pictures: ["cpu"], category: "gaming-processors", slug: "sample-desktop-processor", name: "Desktop processor", sku: "DEMO-CPU", price: 38900, stock: 9, featured: true,
    summary: "A metal heat spreader with eight feet over soldered silicon dies, with flat contact pads underneath.",
    description: "Solder joins the dies to the heat spreader, which moves heat better than paste. The contacts are flat pads, so the pins are in the motherboard socket.",
    specs: [["Contacts", "Flat pads"], ["Heat spreader", "Nickel-coloured metal"], ["Under the lid", "Soldered"]],
  },
  {
    pictures: ["motherboard"], category: "gaming-motherboards", slug: "sample-full-size-motherboard", name: "Full-size motherboard", sku: "DEMO-MBD", price: 28900, stock: 7, featured: true,
    summary: "Four memory slots, three expansion slots and heatsinks over the power stages and chipset.",
    description: "The top expansion slot has a metal sleeve to hold a heavy graphics card. A lit cover protects the rear connectors, and SSDs sit under metal covers.",
    specs: [["Memory slots", "Four"], ["Expansion slots", "Three, one of them reinforced"], ["Rear connectors", "Under a lit cover"]],
  },
];
