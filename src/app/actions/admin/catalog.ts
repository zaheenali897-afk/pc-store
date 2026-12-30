"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { audit } from "@/lib/audit";
import { specsSchema } from "@/lib/catalog";
import { db } from "@/lib/db";
import { firstError, type FormState } from "@/lib/form";
import { requireAdmin } from "@/lib/session";

const slug = z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use small letters, numbers and dashes").max(100);
const text = (max: number) => z.string().trim().max(max);
const required = (max: number) => text(max).min(1, "Fill this in");
const picture = z.union([z.uuid(), z.literal("").transform(() => null)]).nullable();
const optionalUrl = z.union([z.url({ protocol: /^https$/ }), z.literal("")]);
const amount = z.number("Enter an amount such as 49.90").int().min(0).max(2_000_000_000);

function readForm<T extends z.ZodType>(schema: T, data: FormData) {
  const id = z.union([z.uuid(), z.literal("")]).parse(data.get("id"));
  const value = z.looseObject({}).parse(JSON.parse(z.string().max(500_000).parse(data.get("value"))));
  if (value.slug === "") value.slug = String(value.name ?? value.title).normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replaceAll(" ", "-").slice(0, 100);
  return { id, input: schema.safeParse(value) };
}

/** Turns the database's own refusals into something a person can fix. */
function problem(error: unknown): FormState {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return { error: "Another record already uses this address, code or SKU." };
    if (error.code === "P2003") return { error: "This is still in use, so it cannot be deleted." };
  }
  if (String(error).includes("variant_amounts")) return { error: "Stock cannot go below zero, and the old price must be higher than the price." };
  throw error;
}

const productSchema = z.object({
  name: required(140),
  slug,
  categoryId: z.uuid("Choose a category"),
  brandId: z.uuid("Choose a brand"),
  summary: text(300),
  description: text(10_000),
  specs: specsSchema,
  specSource: optionalUrl,
  active: z.boolean(),
  featured: z.boolean(),
  seoTitle: text(70),
  seoDescription: text(170),
  variants: z.array(z.object({ id: z.uuid().optional(), name: required(80), sku: required(60), price: amount, compareAtPrice: amount.nullable(), stock: z.number("Enter the stock").int().min(0).max(1_000_000), stockWas: z.number().int().optional() })).min(1, "Add at least one option with a price").max(40),
  images: z.array(z.object({ mediaId: z.uuid("Choose a picture"), sku: text(60) })).max(30),
}).refine(({ images, variants }) => images.every(({ sku }) => sku === "" || variants.some((variant) => variant.sku === sku)), "A picture names a SKU that no option has");

export async function saveProduct(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const { id, input } = readForm(productSchema, data);
  if (!input.success) return { error: firstError(input.error) };
  const { variants, images, ...fields } = input.data;
  let saved: string;
  try {
    saved = await db.$transaction(async (tx) => {
      const product = id ? await tx.product.update({ where: { id }, data: fields }) : await tx.product.create({ data: fields });
      await tx.variant.deleteMany({ where: { productId: product.id, id: { notIn: variants.flatMap((variant) => variant.id ?? []) } } });
      const bySku = new Map<string, string>();
      for (const [position, { id: variantId, stock, stockWas = 0, ...variant }] of variants.entries()) {
        // Only the difference is applied, so a sale made while this page was open is not undone.
        const change = stock - stockWas;
        const row = variantId
          ? await tx.variant.update({ where: { id: variantId, productId: product.id }, data: { ...variant, position, stock: { increment: change } } })
          : await tx.variant.create({ data: { ...variant, position, stock, productId: product.id } });
        if (change !== 0) await tx.stockChange.create({ data: { variantId: row.id, change, reason: "Changed in the admin", actorId: admin.id } });
        bySku.set(variant.sku, row.id);
      }
      await tx.productImage.deleteMany({ where: { productId: product.id } });
      await tx.productImage.createMany({ data: images.map(({ mediaId, sku }, position) => ({ productId: product.id, mediaId, position, variantId: bySku.get(sku) ?? null })) });
      return product.id;
    });
  } catch (error) {
    return problem(error);
  }
  await audit(admin, id ? "Edited a product" : "Added a product", fields.name);
  updateTag("catalog");
  // A fresh page also brings the new stock numbers.
  redirect(`/admin/products/${saved}?saved=${Date.now()}`);
}

const categorySchema = z.object({ name: required(80), slug, description: text(300), position: z.number().int().min(0).max(999), imageId: picture });
const brandSchema = z.object({ name: required(80), slug, description: text(2000) });
const couponSchema = z.object({
  code: required(40).toUpperCase().regex(/^[A-Z0-9-]+$/, "Use letters, numbers and dashes"),
  kind: z.enum(["PERCENT", "AMOUNT"]),
  percent: z.number().int().min(1).max(100).nullable(),
  amount: amount.nullable(),
  minSubtotal: amount.nullable().transform((value) => value ?? 0),
  startsAt: z.coerce.date().nullable().or(z.null()),
  endsAt: z.coerce.date().nullable().or(z.null()),
  maxUses: z.number().int().min(1).nullable(),
  active: z.boolean(),
});
const postSchema = z.object({ title: required(140), slug, topic: text(60), excerpt: text(300), body: text(60_000), coverId: picture, published: z.boolean(), seoTitle: text(70), seoDescription: text(170) });

export async function saveCategory(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const { id, input } = readForm(categorySchema, data);
  if (!input.success) return { error: firstError(input.error) };
  try {
    await (id ? db.category.update({ where: { id }, data: input.data }) : db.category.create({ data: input.data }));
  } catch (error) {
    return problem(error);
  }
  await audit(admin, "Saved a category", input.data.name);
  updateTag("catalog");
  redirect("/admin/categories");
}

export async function saveBrand(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const { id, input } = readForm(brandSchema, data);
  if (!input.success) return { error: firstError(input.error) };
  try {
    await (id ? db.brand.update({ where: { id }, data: input.data }) : db.brand.create({ data: input.data }));
  } catch (error) {
    return problem(error);
  }
  await audit(admin, "Saved a brand", input.data.name);
  updateTag("catalog");
  redirect("/admin/brands");
}

export async function saveCoupon(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const { id, input } = readForm(couponSchema, data);
  if (!input.success) return { error: firstError(input.error) };
  const { percent, amount: fixed, ...coupon } = input.data;
  const value = coupon.kind === "PERCENT" ? percent : fixed;
  if (!value) return { error: coupon.kind === "PERCENT" ? "Enter the percentage." : "Enter the amount." };
  try {
    await (id ? db.coupon.update({ where: { id }, data: { ...coupon, value } }) : db.coupon.create({ data: { ...coupon, value } }));
  } catch (error) {
    return problem(error);
  }
  await audit(admin, "Saved a discount code", coupon.code);
  redirect("/admin/coupons");
}

export async function savePost(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const { id, input } = readForm(postSchema, data);
  if (!input.success) return { error: firstError(input.error) };
  const old = id ? await db.post.findUnique({ where: { id } }) : null;
  const post = { ...input.data, publishedAt: input.data.published ? (old?.publishedAt ?? new Date()) : (old?.publishedAt ?? null) };
  try {
    await (id ? db.post.update({ where: { id }, data: post }) : db.post.create({ data: post }));
  } catch (error) {
    return problem(error);
  }
  await audit(admin, "Saved an article", post.title);
  updateTag("blog");
  redirect("/admin/blog");
}

const removable = {
  products: { label: "Deleted a product", tag: "catalog", remove: (id: string) => db.product.delete({ where: { id } }).then((row) => row.name) },
  categories: { label: "Deleted a category", tag: "catalog", remove: (id: string) => db.category.delete({ where: { id } }).then((row) => row.name) },
  brands: { label: "Deleted a brand", tag: "catalog", remove: (id: string) => db.brand.delete({ where: { id } }).then((row) => row.name) },
  coupons: { label: "Deleted a discount code", tag: "catalog", remove: (id: string) => db.coupon.delete({ where: { id } }).then((row) => row.code) },
  blog: { label: "Deleted an article", tag: "blog", remove: (id: string) => db.post.delete({ where: { id } }).then((row) => row.title) },
};

export async function removeRecord(_: FormState, data: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const { id, kind } = z.object({ id: z.uuid(), kind: z.enum(Object.keys(removable) as [keyof typeof removable]) }).parse(Object.fromEntries(data));
  try {
    await audit(admin, removable[kind].label, await removable[kind].remove(id));
  } catch (error) {
    return problem(error);
  }
  updateTag(removable[kind].tag);
  redirect(`/admin/${kind}`);
}
