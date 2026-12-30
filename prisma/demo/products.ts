/**
 * Sample products. They describe the store's own 3D models, not hardware you can buy,
 * and they disappear from the shop when the store is switched to live.
 */
type Demo = { model: string; category: string; slug: string; name: string; sku: string; summary: string; description: string; price: number; compareAtPrice?: number; stock: number; colours: boolean; featured: boolean; specs: [string, string][] };

export const products: Demo[] = [
  {
    model: "gpu", category: "graphics-cards", slug: "sample-triple-fan-graphics-card", name: "Triple-fan graphics card", sku: "DEMO-GPU", price: 64900, compareAtPrice: 69900, stock: 6, colours: true, featured: true,
    summary: "A full-length card with three axial fans, a finned heatsink on copper heat pipes and a metal backplate.",
    description: "The cooler covers the whole card. Three fans push air through the fin stack, and heat pipes carry the heat from the graphics chip out to the ends.\n\nThis sample is based on the 3D model from the homepage, so you can scroll there to see every layer.",
    specs: [["Cooling", "Three axial fans, fin stack and heat pipes"], ["Connector", "PCI Express x16 edge connector"], ["Backplate", "Metal"], ["Lighting", "Light bar on the top edge and four corner accents"]],
  },
  {
    model: "keyboard", category: "gaming-keyboards", slug: "sample-compact-mechanical-keyboard", name: "Compact mechanical keyboard", sku: "DEMO-KEY", price: 14900, stock: 14, colours: true, featured: true,
    summary: "Six rows with a volume dial, arrow keys and a function row, in a solid case.",
    description: "It keeps the function row and arrow keys but drops the number pad, so the mouse sits closer to your hand.\n\nEach key has its own mechanical switch: a stem, a spring and a housing, held in a metal plate above the circuit board.",
    specs: [["Layout", "Compact, with function row and arrow keys"], ["Keys", "83, plus a dial"], ["Switches", "Mechanical, one for each key"], ["Lighting", "One light under each key"]],
  },
  {
    model: "mouse", category: "gaming-mice", slug: "sample-lightweight-mouse", name: "Lightweight mouse", sku: "DEMO-MOU", price: 7900, stock: 22, colours: true, featured: true,
    summary: "A smooth shell over a honeycomb frame, with split main buttons and two side buttons.",
    description: "The outer shell is closed, and the frame inside is cut into a honeycomb to save weight without losing stiffness.\n\nThe two main buttons are separate from the shell, so each click has a short, even travel.",
    specs: [["Shape", "Symmetrical shell"], ["Buttons", "Two main, two side and a wheel"], ["Frame", "Honeycomb"], ["Sensor", "Optical"]],
  },
  {
    model: "ram", category: "gaming-ram", slug: "sample-memory-module", name: "Memory module with heat spreader", sku: "DEMO-RAM", price: 11900, stock: 18, colours: true, featured: true,
    summary: "One module with an aluminium heat spreader on each side and a light diffuser along the top.",
    description: "Two aluminium plates clamp onto the memory chips and spread their heat. The diffuser on top evens out the light from the row of lights beneath it.",
    specs: [["Modules", "One"], ["Heat spreader", "Aluminium, both sides"], ["Contacts", "Gold plated"], ["Lighting", "Diffused strip on the top edge"]],
  },
  {
    model: "cpu", category: "gaming-processors", slug: "sample-desktop-processor", name: "Desktop processor", sku: "DEMO-CPU", price: 38900, stock: 9, colours: false, featured: true,
    summary: "A brushed metal heat spreader over a soldered silicon die, with flat contact pads underneath.",
    description: "Solder joins the die to the heat spreader, which moves heat better than paste. The contacts are flat pads, so the pins are in the motherboard socket.",
    specs: [["Contacts", "Flat pads"], ["Heat spreader", "Brushed metal"], ["Under the lid", "Soldered"]],
  },
  {
    model: "motherboard", category: "gaming-motherboards", slug: "sample-full-size-motherboard", name: "Full-size motherboard", sku: "DEMO-MBD", price: 28900, stock: 7, colours: false, featured: true,
    summary: "Four memory slots, three expansion slots and heatsinks over the power stages and chipset.",
    description: "Two of the expansion slots have a metal sleeve to hold a heavy graphics card. A metal cover protects the rear connectors, and an SSD sits under its own heatsink.",
    specs: [["Memory slots", "Four"], ["Expansion slots", "Three, two of them reinforced"], ["M.2 slots", "One, with a heatsink"], ["Rear connectors", "Built-in cover"]],
  },
];
