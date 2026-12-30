import type { SettingKey } from "@/lib/settings";

export type FieldDef = { name: string; label: string; hint?: string } & (
  | { type: "text" | "textarea" | "number" | "money" | "check" | "image" | "colour" | "date" }
  | { type: "select"; options: { value: string; label: string }[] }
  | { type: "list"; item: string; fields: FieldDef[]; blank: Record<string, unknown>; fixed?: boolean }
);

const text = (name: string, label: string, hint?: string): FieldDef => ({ name, label, hint, type: "text" });
const long = (name: string, label: string, hint?: string): FieldDef => ({ name, label, hint, type: "textarea" });
const check = (name: string, label: string): FieldDef => ({ name, label, type: "check" });
const image = (name: string, label: string, hint?: string): FieldDef => ({ name, label, hint, type: "image" });
const colour = (name: string, label: string): FieldDef => ({ name, label, type: "colour" });
const href = (label = "Link") => text("href", label, "A page such as /shop, or an address starting with https://");
const links = (name: string, label: string): FieldDef => ({ name, label, type: "list", item: "link", fields: [text("label", "Text"), href()], blank: { label: "", href: "" } });

const seoFields: FieldDef[] = [text("seoTitle", "Title for search engines", "Leave empty to use the name."), long("seoDescription", "Description for search engines", "Up to 170 characters.")];

/** What the admin can edit in each settings group. The shape is checked again in src/lib/settings.ts. */
export const SETTINGS: Record<SettingKey, { title: string; intro?: string; fields: FieldDef[] }> = {
  store: {
    title: "Store",
    fields: [
      text("name", "Store name"),
      image("logoId", "Logo", "Leave empty to use the name with the built-in mark."),
      { name: "mode", label: "Mode", type: "select", options: [{ value: "demo", label: "Demo: sample products are shown" }, { value: "live", label: "Live: sample products are hidden" }], hint: "Switch to live when your real products are ready." },
      text("currency", "Currency code", "For example USD, EUR or GBP. Changing it does not convert prices that are already saved."),
      text("email", "Contact email"),
      text("phone", "Contact phone"),
      long("address", "Address"),
    ],
  },
  theme: { title: "Colours", intro: "Check that text stays easy to read after a change.", fields: [colour("background", "Background"), colour("surface", "Panels"), colour("primary", "Buttons"), colour("accent", "Highlights"), colour("glow", "Soft glow"), colour("text", "Text"), colour("muted", "Quiet text")] },
  home: {
    title: "Homepage",
    fields: [
      text("heading", "Main heading, first line"),
      text("headingSecondLine", "Main heading, second line", "Shown in the accent colour."),
      long("body", "Main text"),
      { name: "scenes", label: "3D scenes", type: "list", item: "scene", fixed: true, blank: {}, hint: "The graphics card always opens the page. Use Up and Down to change the order of the others.", fields: [check("visible", "Show this scene"), text("heading", "Heading"), long("body", "Text"), href("Button link"), image("imageId", "Still picture", "Shown on slow phones and with reduced motion. Leave empty for the built-in one.")] },
      text("reasonsHeading", "Heading for the reasons"),
      { name: "reasons", label: "Reasons to buy here", type: "list", item: "reason", fields: [text("title", "Title"), long("body", "Text")], blank: { title: "", body: "" } },
      text("newsletterHeading", "Newsletter heading"),
      long("newsletterBody", "Newsletter text"),
    ],
  },
  promotions: { title: "Promotions", intro: "Only promise offers that customers really get. Set up the code or price first.", fields: [{ name: "items", label: "Promotions", type: "list", item: "promotion", blank: { visible: true, title: "", body: "", linkLabel: "", href: "", imageId: "" }, fields: [check("visible", "Show on the homepage"), text("title", "Title"), long("body", "Text"), text("linkLabel", "Button text"), href("Button link"), image("imageId", "Picture")] }] },
  navigation: { title: "Menus and footer", fields: [links("header", "Top menu"), links("footer", "Help links in the footer"), links("social", "Social links"), long("footerText", "Footer text")] },
  pages: { title: "Information pages", intro: "Delivery, returns, privacy and terms. Have your legal texts checked for your country.", fields: [{ name: "items", label: "Pages", type: "list", item: "page", blank: { slug: "", title: "", body: "" }, fields: [text("title", "Title"), text("slug", "Address", "The page opens at /info/ followed by this."), long("body", "Text", "You can use Markdown: ## heading, **bold**, - list.")] }] },
  shipping: {
    title: "Delivery",
    fields: [
      { name: "countries", label: "Countries you deliver to", type: "list", item: "country", blank: { code: "" }, fields: [text("code", "Country code", "Two letters, such as US, GB or PK.")] },
      { name: "methods", label: "Delivery options", type: "list", item: "option", blank: { id: "", name: "", estimate: "", price: 0, freeFrom: 0 }, fields: [text("name", "Name"), text("id", "Short code", "Small letters and dashes, such as express."), text("estimate", "Delivery time shown to customers"), { name: "price", label: "Price", type: "money" }, { name: "freeFrom", label: "Free from this order value", type: "money", hint: "0 means never free." }] },
    ],
  },
  tax: { title: "Tax", intro: "Ask your accountant which rate applies.", fields: [text("label", "Name", "For example VAT or Sales tax."), { name: "ratePercent", label: "Rate in percent", type: "number" }, check("included", "Prices already include tax"), check("onShipping", "Charge tax on delivery")] },
  payments: { title: "Payments", fields: [check("cod", "Cash on delivery"), check("bank", "Bank transfer"), long("bankDetails", "Bank details shown after the order"), check("online", "Online card payment")] },
  seo: { title: "Search engines", fields: [text("title", "Homepage title"), long("description", "Description"), image("imageId", "Picture for shared links"), check("indexing", "Let search engines list this site")] },
};

export const productFields = (categories: { id: string; name: string }[], brands: { id: string; name: string }[]): FieldDef[] => {
  const options = (rows: { id: string; name: string }[], first: string) => [{ value: "", label: first }, ...rows.map((row) => ({ value: row.id, label: row.name }))];
  return [
    text("name", "Name"),
    text("slug", "Address", "Leave empty to make it from the name."),
    { name: "categoryId", label: "Category", type: "select", options: options(categories, "Choose a category") },
    { name: "brandId", label: "Brand", type: "select", options: options(brands, "Choose a brand") },
    check("active", "Show in the shop"),
    check("featured", "Feature on the homepage"),
    text("summary", "Short summary"),
    long("description", "Description"),
    {
      name: "variants", label: "Options, prices and stock", type: "list", item: "option", blank: { name: "Standard", sku: "", price: null, compareAtPrice: null, stock: 0 },
      fields: [text("name", "Option name", "For example Black, or 32 GB."), text("sku", "SKU"), { name: "price", label: "Price", type: "money" }, { name: "compareAtPrice", label: "Old price", type: "money", hint: "Only a price you really charged before. Leave empty for no discount." }, { name: "stock", label: "In stock", type: "number" }],
    },
    { name: "images", label: "Pictures", type: "list", item: "picture", blank: { mediaId: "", sku: "" }, fields: [image("mediaId", "Picture"), text("sku", "Only for the option with this SKU", "Leave empty to show it for every option.")] },
    { name: "specs", label: "Specifications", type: "list", item: "specification", blank: { name: "", value: "" }, fields: [text("name", "Name"), text("value", "Value")] },
    text("specSource", "Source of the specifications", "The manufacturer’s page, starting with https://"),
    ...seoFields,
  ];
};

export const categoryFields: FieldDef[] = [text("name", "Name"), text("slug", "Address", "Leave empty to make it from the name."), long("description", "Description"), image("imageId", "Picture"), { name: "position", label: "Position", type: "number", hint: "Lower numbers come first." }];
export const brandFields: FieldDef[] = [text("name", "Name"), text("slug", "Address", "Leave empty to make it from the name."), long("description", "About the brand")];
export const couponFields: FieldDef[] = [
  text("code", "Code"),
  { name: "kind", label: "Type", type: "select", options: [{ value: "PERCENT", label: "Percentage" }, { value: "AMOUNT", label: "Fixed amount" }] },
  { name: "percent", label: "Percentage off", type: "number" },
  { name: "amount", label: "Amount off", type: "money" },
  { name: "minSubtotal", label: "Smallest order value", type: "money" },
  { name: "startsAt", label: "Starts on (UTC)", type: "date" },
  { name: "endsAt", label: "Ends at the start of (UTC)", type: "date" },
  { name: "maxUses", label: "How many times it can be used in total", type: "number" },
  check("active", "Switched on"),
];
export const postFields: FieldDef[] = [text("title", "Title"), text("slug", "Address", "Leave empty to make it from the title."), text("topic", "Topic"), long("excerpt", "Summary"), image("coverId", "Picture"), long("body", "Article", "You can use Markdown: ## heading, **bold**, - list, [text](https://link)."), check("published", "Published"), ...seoFields];
