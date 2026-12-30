/**
 * Adds sample products and starter articles to an empty catalogue: npm run db:demo
 * It creates no customers, orders, reviews or sales. Running it again changes nothing.
 */
import "dotenv/config";
import { readFile } from "node:fs/promises";
import { PrismaPg } from "@prisma/adapter-pg";
import sharp from "sharp";
import { PrismaClient } from "../src/generated/prisma/client.ts";
import { posts } from "./demo/posts.ts";
import { products } from "./demo/products.ts";

// The Vercel build passes this flag, so samples only ever reach test previews.
if (process.argv.includes("--preview-only") && process.env.VERCEL_ENV !== "preview") process.exit();

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL }) });
const media = new Map<string, string>();

async function picture(file: string, alt: string) {
  const known = media.get(file);
  if (known) return known;
  const data = new Uint8Array(await readFile(new URL(`./demo/${file}.webp`, import.meta.url)));
  const { width, height } = await sharp(data).metadata();
  const { id } = await db.media.create({ data: { name: file, alt, folder: "Samples", width, height, bytes: data.length, file: { create: { data } } } });
  media.set(file, id);
  return id;
}

if ((await db.product.count()) === 0) {
  const brand = await db.brand.upsert({
    where: { slug: "sample-hardware" },
    update: {},
    create: { slug: "sample-hardware", name: "Sample hardware", description: "This is not a real brand. It holds the sample products until you add your own." },
  });

  for (const { model, category: slug, sku, price, compareAtPrice, stock, lights, specs, ...product } of products) {
    const category = await db.category.findUniqueOrThrow({ where: { slug } });
    const { id: productId } = await db.product.create({
      data: { ...product, specs: specs.map(([name, value]) => ({ name, value })), active: true, isDemo: true, categoryId: category.id, brandId: brand.id },
    });
    const options = lights ? [["Blue light", "", "BLU"], ["Cyan light", "-cyan", "CYN"]] : [["Standard", "", "STD"]];
    let position = 0;
    for (const [index, [name, suffix, code]] of options.entries()) {
      const variant = await db.variant.create({ data: { productId, name, sku: `${sku}-${code}`, price: price + index * 1000, compareAtPrice, stock: Math.ceil(stock / (index + 1)), position: index } });
      const files = suffix ? [`${model}${suffix}`, `${model}${suffix}-close`] : [`${model}-whole`, `${model}-close`];
      for (const file of files) {
        const alt = `${product.name}${lights ? ` with ${name.toLowerCase()}` : ""}${file.endsWith("close") ? ", from another angle" : ""}`;
        await db.productImage.create({ data: { productId, variantId: variant.id, mediaId: await picture(file, alt), position: position++ } });
      }
    }
    const apart = await picture(`${model}-apart`, `${product.name} taken apart, showing its layers`);
    await db.productImage.create({ data: { productId, mediaId: apart, position: position++ } });
    await db.category.updateMany({ where: { id: category.id, imageId: null }, data: { imageId: await picture(`${model}-close`, "") } });
  }
  console.log(`Added ${products.length} sample products.`);
}

if ((await db.post.count()) === 0) {
  for (const { cover, ...post } of posts) {
    await db.post.create({ data: { ...post, coverId: await picture(cover, post.title), published: true, publishedAt: new Date() } });
  }
  console.log(`Added ${posts.length} articles.`);
}

await db.$disconnect();
