/**
 * Sample products. They describe the 3D models on the homepage, not stock you can buy,
 * and they disappear from the shop when the store is switched to live.
 */
type Demo = { model: string; category: string; slug: string; name: string; sku: string; summary: string; description: string; price: number; compareAtPrice?: number; stock: number; lights?: true; featured: boolean; specs: [string, string][] };

export const products: Demo[] = [
  {
    model: "gpu", category: "graphics-cards", slug: "sample-triple-fan-graphics-card", name: "Triple-fan graphics card", sku: "DEMO-GPU", price: 64900, compareAtPrice: 69900, stock: 6, featured: true,
    summary: "A full-length card with three axial fans, a finned heatsink on copper heat pipes and a metal backplate.",
    description: "The cooler covers the whole card. Slanted metal panels sit on a black frame around the fans. They push air through the fin stack, and heat pipes carry the heat from the graphics chip out to the ends.\n\nThis sample is based on the 3D model from the homepage, so you can scroll there to see every layer.",
    specs: [["Cooling", "Three axial fans, fin stack and heat pipes"], ["Connector", "PCI Express x16 edge connector"], ["Backplate", "Metal"], ["Shroud", "Slanted metal panels on a black frame"]],
  },
  {
    model: "keyboard", category: "gaming-keyboards", slug: "sample-compact-mechanical-keyboard", name: "Compact mechanical keyboard", sku: "DEMO-KEY", price: 14900, stock: 14, featured: true,
    summary: "Six rows with arrow keys and a function row, on a flat brushed metal plate.",
    description: "It keeps the function row and arrow keys but drops the number pad, so the mouse sits closer to your hand.\n\nEach key has its own mechanical switch: a stem, a spring and a housing, held in a metal plate above the circuit board.",
    specs: [["Layout", "Compact, with function row and arrow keys"], ["Top plate", "Brushed metal"], ["Switches", "Mechanical, one for each key"], ["Lighting", "One light under each key"]],
  },
  {
    model: "mouse", category: "gaming-mice", slug: "sample-lightweight-mouse", name: "Lightweight mouse", sku: "DEMO-MOU", price: 7900, stock: 22, lights: true, featured: true,
    summary: "A wired mouse with a faceted black shell and light running from the wheel to the palm.",
    description: "A clear guide under the shell carries light to the centre strip, the sides and the back.\n\nThe two main buttons are separate from the rest of the shell, so each click has a short, even travel.",
    specs: [["Shape", "Symmetrical shell"], ["Buttons", "Two main and a wheel"], ["Connection", "Wired"], ["Sensor", "Optical"]],
  },
  {
    model: "ram", category: "gaming-ram", slug: "sample-memory-module", name: "Memory module with heat spreader", sku: "DEMO-RAM", price: 11900, stock: 18, featured: true,
    summary: "One module between two mirrored heat spreaders, lit from cyan to magenta.",
    description: "Two mirrored plates clamp onto the memory chips and spread their heat. A light bar along the top and both ends evens out the light from the row of lights beneath it.",
    specs: [["Modules", "One"], ["Heat spreader", "Mirror finish, both sides"], ["Contacts", "Gold plated"], ["Lighting", "Top edge and both ends"]],
  },
  {
    model: "cpu", category: "gaming-processors", slug: "sample-desktop-processor", name: "Desktop processor", sku: "DEMO-CPU", price: 38900, stock: 9, featured: true,
    summary: "A metal heat spreader with eight feet over soldered silicon dies, with flat contact pads underneath.",
    description: "Solder joins the dies to the heat spreader, which moves heat better than paste. The contacts are flat pads, so the pins are in the motherboard socket.",
    specs: [["Contacts", "Flat pads"], ["Heat spreader", "Nickel-coloured metal"], ["Under the lid", "Soldered"]],
  },
  {
    model: "motherboard", category: "gaming-motherboards", slug: "sample-full-size-motherboard", name: "Full-size motherboard", sku: "DEMO-MBD", price: 28900, stock: 7, featured: true,
    summary: "Four memory slots, three expansion slots and heatsinks over the power stages and chipset.",
    description: "The top expansion slot has a metal sleeve to hold a heavy graphics card. A lit cover protects the rear connectors, and SSDs sit under metal covers.",
    specs: [["Memory slots", "Four"], ["Expansion slots", "Three, one of them reinforced"], ["M.2 slots", "Three, under metal covers"], ["Rear connectors", "Under a lit cover"]],
  },
];
