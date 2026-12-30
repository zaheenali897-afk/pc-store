import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { currencyDigits } from "@/lib/money";

const text = (max: number, fallback = "") => z.string().trim().max(max).default(fallback);
const id = z.union([z.uuid(), z.literal("")]).default("");
const link = z.string().trim().max(300).regex(/^(\/(?!\/)|https:\/\/|mailto:)|^$/, "Use a page such as /shop, or an address starting with https://").default("");
const colour = (fallback: string) => z.string().regex(/^#[0-9a-f]{6}$/i, "Use a colour such as #2563EB").default(fallback);
const amount = z.number().int().min(0).max(2_000_000_000).default(0);
const links = (fallback: { label: string; href: string }[]) => z.array(z.object({ label: text(40), href: link })).max(12).default(fallback);

export const MODELS = ["gpu", "keyboard", "mouse", "ram", "cpu", "motherboard"] as const;
export type ModelName = (typeof MODELS)[number];

const scene = (model: ModelName, heading: string, body: string, href: string) => ({ model, visible: true, heading, body, href, imageId: "" });

export const settingSchemas = {
  store: z.object({
    name: text(60, "Corelith"),
    logoId: id,
    mode: z.enum(["demo", "live"]).default("demo"),
    currency: z.string().regex(/^[A-Z]{3}$/).refine((code) => {
      try { return currencyDigits(code) >= 0; } catch { return false; }
    }, "Use a currency code such as USD").default("USD"),
    email: z.union([z.email(), z.literal("")]).default(""),
    phone: text(40),
    address: text(300),
  }),
  theme: z.object({
    background: colour("#000000"),
    surface: colour("#101D35"),
    primary: colour("#2563EB"),
    accent: colour("#4C8DFF"),
    glow: colour("#8B5CF6"),
    text: colour("#F4F7FF"),
    muted: colour("#8995AA"),
  }),
  home: z.object({
    heading: text(60, "See it whole."),
    headingSecondLine: text(60, "Then see inside."),
    body: text(300, "Graphics cards, processors, motherboards, memory, keyboards and mice. Turn one around, look inside, then add it to your cart."),
    scenes: z.array(z.object({ model: z.enum(MODELS), visible: z.boolean().default(true), heading: text(80), body: text(400), href: link, imageId: id })).max(6).default([
      scene("gpu", "Inside a graphics card", "One small chip does the work. Every other layer is there to power it, cool it or protect it.", "/shop/graphics-cards"),
      scene("keyboard", "The mechanical keyboard", "Every key has its own switch, spring and light, held square by a metal plate.", "/shop/gaming-keyboards"),
      scene("mouse", "The gaming mouse", "Light runs under the shell from the wheel to your palm. A small sensor beneath it reads the desk.", "/shop/gaming-mice"),
      scene("ram", "The memory", "Memory chips sit between two mirrored heat spreaders. The light bar above them glows through the top edge.", "/shop/gaming-ram"),
      scene("cpu", "The processor", "Lift the metal lid and the real processor is a few slivers of silicon, each thinner than a coin.", "/shop/gaming-processors"),
      scene("motherboard", "The motherboard", "Everything plugs in here. Power stages sit beside the socket, under their own heatsinks.", "/shop/gaming-motherboards"),
    ]),
    reasonsHeading: text(80, "How we sell hardware"),
    reasons: z.array(z.object({ title: text(60), body: text(240) })).max(6).default([
      { title: "Stock you can trust", body: "The number on the page is the number on our shelf. An item is held for you the moment you order." },
      { title: "Specifications with a source", body: "We take figures from the manufacturer and link to the page they came from." },
      { title: "Reviews from buyers", body: "Only customers who received an item can review it. Anything our staff add is labelled." },
    ]),
    newsletterHeading: text(80, "New parts, once a month"),
    newsletterBody: text(200, "One short email when something worth knowing arrives. Leave any time."),
  }),
  promotions: z.object({
    items: z.array(z.object({ visible: z.boolean().default(true), title: text(80), body: text(240), linkLabel: text(40), href: link, imageId: id })).max(6).default([]),
  }),
  navigation: z.object({
    header: links([{ label: "Shop", href: "/shop" }, { label: "Blog", href: "/blog" }]),
    footer: links([
      { label: "Track an order", href: "/track" },
      { label: "Delivery", href: "/info/delivery" },
      { label: "Returns", href: "/info/returns" },
      { label: "Privacy", href: "/info/privacy" },
      { label: "Terms", href: "/info/terms" },
      { label: "Contact", href: "/info/contact" },
    ]),
    social: links([]),
    footerText: text(300, "Gaming hardware, explained part by part."),
  }),
  pages: z.object({
    items: z.array(z.object({ slug: z.string().regex(/^[a-z0-9-]{1,60}$/, "Use small letters, numbers and dashes"), title: text(80), body: text(20_000) })).max(20).default(
      ["Delivery", "Returns", "Privacy", "Terms", "Contact"].map((title) => ({ slug: title.toLowerCase(), title, body: "" })),
    ),
  }),
  shipping: z.object({
    countries: z.array(z.object({ code: z.string().regex(/^[A-Z]{2}$/, "Use a two-letter country code such as US") })).min(1).max(250).default([{ code: "US" }]),
    methods: z.array(z.object({ id: z.string().regex(/^[a-z0-9-]{1,40}$/, "Use small letters, numbers and dashes"), name: text(60), estimate: text(80), price: amount, freeFrom: amount })).min(1).max(8).default([
      { id: "standard", name: "Standard delivery", estimate: "", price: 0, freeFrom: 0 },
    ]),
  }),
  tax: z.object({
    label: text(20, "Tax"),
    ratePercent: z.number().min(0).max(100).default(0),
    included: z.boolean().default(false),
    onShipping: z.boolean().default(false),
  }),
  payments: z.object({
    cod: z.boolean().default(true),
    bank: z.boolean().default(false),
    bankDetails: text(1000),
    online: z.boolean().default(false),
  }),
  seo: z.object({
    title: text(70, "Gaming PC components"),
    description: text(170, "Graphics cards, processors, motherboards, memory, keyboards and mice for gaming PCs."),
    imageId: id,
    indexing: z.boolean().default(false),
  }),
};

export type SettingKey = keyof typeof settingSchemas;
export type Settings = { [K in SettingKey]: z.infer<(typeof settingSchemas)[K]> };

export async function getSettings(): Promise<Settings> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");

  const rows = new Map((await db.setting.findMany()).map((row) => [row.key, row.value]));
  return Object.fromEntries(
    Object.entries(settingSchemas).map(([key, schema]) => {
      const saved = schema.safeParse(rows.get(key) ?? {});
      return [key, saved.success ? saved.data : schema.parse({})];
    }),
  ) as Settings;
}
