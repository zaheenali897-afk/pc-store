import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";

export const PAGE_SIZE = 24;
export const SORTS = { newest: "Newest", "price-low": "Price, low to high", "price-high": "Price, high to low", name: "Name" } as const;

export const specsSchema = z.array(z.object({ name: z.string().trim().min(1).max(80), value: z.string().trim().min(1).max(300) })).max(60);

export async function getCategories() {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");
  return db.category.findMany({ orderBy: { position: "asc" }, select: { slug: true, name: true, description: true, imageId: true } });
}

/** Demo products are hidden everywhere once the store is live. */
async function visible() {
  const { store } = await getSettings();
  return store.mode === "demo" ? { active: true } : { active: true, isDemo: false };
}

const ordered = { orderBy: { position: "asc" } } as const;
const cardSelect = {
  id: true,
  slug: true,
  name: true,
  summary: true,
  isDemo: true,
  specs: true,
  brand: { select: { name: true } },
  variants: { ...ordered, select: { id: true, price: true, compareAtPrice: true, stock: true } },
  images: { ...ordered, take: 1, select: { media: { select: { id: true, alt: true, width: true, height: true } } } },
} as const;

/** Customer reviews only. Reviews added by staff never count towards the score. */
async function scores(productIds: string[]) {
  const rows = await db.review.groupBy({
    by: ["productId"],
    where: { productId: { in: productIds }, status: "APPROVED", addedById: null },
    _avg: { rating: true },
    _count: true,
  });
  return new Map(rows.map((row) => [row.productId, { average: row._avg.rating ?? 0, count: row._count }]));
}

async function toCards(products: Prisma.ProductGetPayload<{ select: typeof cardSelect }>[]) {
  const ratings = await scores(products.map((product) => product.id));
  return products.map(({ variants, images, brand, specs, ...product }) => {
    const cheapest = variants.reduce((low, variant) => (variant.price < low.price ? variant : low));
    return {
      ...product,
      brand: brand.name,
      specs: specsSchema.safeParse(specs).data?.slice(0, 3) ?? [],
      // Only a product with a single version can go straight into the cart.
      variantId: variants.length === 1 ? variants[0].id : null,
      price: cheapest.price,
      compareAtPrice: cheapest.compareAtPrice,
      from: variants.some((variant) => variant.price !== cheapest.price),
      inStock: variants.some((variant) => variant.stock > 0),
      image: images[0]?.media ?? null,
      rating: ratings.get(product.id) ?? null,
    };
  });
}
export type ProductCardData = Awaited<ReturnType<typeof toCards>>[number];

export async function getCards(ids: string[]) {
  const products = await db.product.findMany({ where: { id: { in: ids }, ...(await visible()), variants: { some: {} } }, select: cardSelect });
  return toCards(products.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)));
}

const many = z.preprocess((value) => (value === undefined ? [] : [value].flat()), z.array(z.string().max(80)).max(30)).catch([]);
const whole = z.coerce.number().int().min(0).max(20_000_000).optional().catch(undefined);
export const listingSchema = z.object({
  q: z.string().trim().max(100).catch(""),
  brand: many,
  min: whole,
  max: whole,
  stock: z.literal("1").optional().catch(undefined),
  sort: z.enum(Object.keys(SORTS) as [keyof typeof SORTS]).catch("newest"),
  page: z.coerce.number().int().min(1).max(500).catch(1),
});
export type Listing = z.infer<typeof listingSchema>;

/** min and max are typed by the visitor in whole currency units, so `unit` turns them into stored amounts. */
export async function listProducts(filters: Listing, category: string | undefined, unit: number) {
  const { store } = await getSettings();
  const base = Prisma.sql`p."active" AND (NOT p."isDemo" OR ${store.mode === "demo"}) ${category ? Prisma.sql`AND c."slug" = ${category}` : Prisma.empty}
    ${Prisma.join(filters.q.split(/\s+/).filter(Boolean).slice(0, 8).map((word) => Prisma.sql`AND concat_ws(' ', p."name", b."name", c."name", p."summary", (SELECT string_agg(s."sku", ' ') FROM "variant" s WHERE s."productId" = p."id")) ILIKE ${`%${word.replace(/[\\%_]/g, "\\$&")}%`}`).concat(Prisma.empty), " ")}`;
  const tables = Prisma.sql`FROM "product" p JOIN "variant" v ON v."productId" = p."id" JOIN "brand" b ON b."id" = p."brandId" JOIN "category" c ON c."id" = p."categoryId"`;
  const order = {
    newest: Prisma.sql`p."createdAt" DESC`,
    "price-low": Prisma.sql`min(v."price") ASC`,
    "price-high": Prisma.sql`min(v."price") DESC`,
    name: Prisma.sql`p."name" ASC`,
  }[filters.sort];

  const [rows, brands] = await Promise.all([
    db.$queryRaw<{ id: string; total: number }[]>`
      SELECT p."id", (count(*) OVER ())::int AS total ${tables}
      WHERE ${base} ${filters.brand.length ? Prisma.sql`AND b."slug" IN (${Prisma.join(filters.brand)})` : Prisma.empty}
      GROUP BY p."id"
      HAVING min(v."price") >= ${(filters.min ?? 0) * unit}::bigint
        ${filters.max === undefined ? Prisma.empty : Prisma.sql`AND min(v."price") <= ${filters.max * unit}::bigint`}
        ${filters.stock ? Prisma.sql`AND sum(v."stock") > 0` : Prisma.empty}
      ORDER BY ${order}, p."id" LIMIT ${PAGE_SIZE} OFFSET ${(filters.page - 1) * PAGE_SIZE}`,
    db.$queryRaw<{ slug: string; name: string }[]>`SELECT DISTINCT b."slug", b."name" ${tables} WHERE ${base} ORDER BY b."name"`,
  ]);
  return { products: await getCards(rows.map((row) => row.id)), total: rows[0]?.total ?? 0, brands };
}

export async function getFeatured() {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog", "settings");
  const products = await db.product.findMany({ where: { ...(await visible()), featured: true, variants: { some: {} } }, orderBy: { createdAt: "desc" }, take: 6, select: cardSelect });
  return toCards(products);
}

export async function getProduct(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog", "settings");
  const product = await db.product.findFirst({
    where: { slug, ...(await visible()), variants: { some: {} } },
    include: {
      brand: true,
      category: true,
      variants: ordered,
      images: { ...ordered, include: { media: { select: { id: true, alt: true, width: true, height: true } } } },
      reviews: { where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 50, select: { id: true, authorName: true, rating: true, title: true, body: true, createdAt: true, addedById: true } },
    },
  });
  if (!product) return null;
  const specs = specsSchema.safeParse(product.specs);
  return {
    ...product,
    specs: specs.success ? specs.data : [],
    reviews: product.reviews.map(({ addedById, ...review }) => ({ ...review, byStaff: addedById !== null })),
    rating: (await scores([product.id])).get(product.id) ?? null,
  };
}
export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProduct>>>;

/** The same category first, then the rest of the shop. */
export async function getRelated(productId: string, categoryId: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog", "settings");
  const where = { ...(await visible()), id: { not: productId }, variants: { some: {} } };
  const same = await db.product.findMany({ where: { ...where, categoryId }, orderBy: { createdAt: "desc" }, take: 4, select: cardSelect });
  const other = same.length === 4 ? [] : await db.product.findMany({ where: { ...where, categoryId: { not: categoryId } }, orderBy: { createdAt: "desc" }, take: 4 - same.length, select: cardSelect });
  return toCards([...same, ...other]);
}

export async function getRecentReviews() {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog", "settings");
  return db.review.findMany({
    where: { status: "APPROVED", addedById: null, product: await visible() },
    orderBy: { createdAt: "desc" },
    take: 3,
    select: { id: true, authorName: true, rating: true, title: true, body: true, product: { select: { name: true, slug: true } } },
  });
}
