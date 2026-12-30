/** General articles about hardware. They stay useful after the store goes live. */
export const posts = [
  {
    slug: "what-is-inside-a-graphics-card", topic: "Graphics cards", cover: "gpu-apart", title: "What is inside a graphics card?",
    excerpt: "Most of what you see is cooling. Here is what each layer does and which parts matter when you choose one.",
    body: `A modern graphics card is a small computer with a very large cooler. Take the cooler away and what remains is a thin circuit board with one big chip in the middle.

## The graphics chip

The chip draws every frame. It is also the part that makes the most heat, so everything around it exists to keep it cool.

## Memory

A ring of memory chips sits close to the graphics chip. It holds textures and other data that the chip needs quickly. Higher resolutions and detailed textures need more of it.

## Power stages

The components near the edge turn the 12 volts from your power supply into the much lower voltage that the chip uses. They get hot too, and a good cooler touches them as well.

## Heatsink and fans

Heat moves from the chip into a metal plate, through heat pipes and into a stack of thin fins. The fans push air through those fins. A bigger fin stack can stay just as cool with slower, quieter fans.

## What to check before you buy

- **Length and thickness.** Compare the card with the space your case allows. The case maker lists the longest card that fits.
- **Power.** Check the power supply the maker recommends and the type of power connector.
- **Your screen.** A card for 4K is wasted on a 1080p screen, and the other way round.`,
  },
  {
    slug: "how-mechanical-switches-work", topic: "Keyboards", cover: "keyboard-apart", title: "How mechanical switches work",
    excerpt: "Linear, tactile and clicky describe one small part: the stem. This is what happens under a key when you press it.",
    body: `Each key on a mechanical keyboard has its own switch. Press the key and a plastic stem slides down against a spring. Part of the way down, two metal contacts touch and the keyboard registers the press.

## Three kinds of feel

- **Linear** switches move smoothly from top to bottom.
- **Tactile** switches have a small bump, so you feel the moment the key registers.
- **Clicky** switches add a sound to that bump. Other people in the room will hear it.

None of them is faster by nature. Choose the one that feels right to you.

## Two numbers worth reading

**Actuation force** is how hard you press before the key registers. **Actuation distance** is how far the key moves before that point. A shorter distance reacts sooner but also makes accidental presses more likely.

## Can you change them later?

On a *hot-swap* keyboard you pull a switch out and push a new one in. On other keyboards the switches are soldered. If you like to experiment, look for hot-swap in the specifications.`,
  },
  {
    slug: "check-that-pc-parts-fit-together", topic: "Building a PC", cover: "motherboard-apart", title: "How to check that PC parts fit together",
    excerpt: "Six checks that prevent most mistakes when you choose parts for a gaming PC.",
    body: `Most build problems come from a few details that are easy to check before you pay.

## 1. Processor and socket

The processor and the motherboard must have the same socket. The chipset matters too, because a board may need a newer BIOS before it accepts a newer processor. The board maker publishes a list of supported processors.

## 2. Memory type

DDR4 and DDR5 modules have the notch in a different place and do not fit each other's slots. Check which type your motherboard takes.

## 3. Graphics card length

Compare the length of the card with the limit of your case. A radiator at the front takes some of that space.

## 4. Cooler height

A tall air cooler can touch the side panel. The case lists the tallest cooler it accepts.

## 5. Motherboard size

Cases list the board sizes they fit, such as ATX, Micro-ATX or Mini-ITX.

## 6. Power supply

Use the graphics card maker's recommendation as a starting point, and check that the power supply has the connectors your card needs.

If a figure is missing, ask before you order. A guess is what turns a build into a return.`,
  },
];
