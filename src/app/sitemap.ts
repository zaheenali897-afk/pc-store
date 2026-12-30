import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { getCategories } from "@/lib/catalog";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog", "blog", "settings");
  const [categories, products, posts, { pages }] = await Promise.all([
    getCategories(),
    db.product.findMany({ where: { active: true, isDemo: false, variants: { some: {} } }, select: { slug: true, updatedAt: true } }),
    db.post.findMany({ where: { published: true }, select: { slug: true, updatedAt: true } }),
    getSettings(),
  ]);
  return [
    ...["", "/shop", "/blog", ...categories.map(({ slug }) => `/shop/${slug}`), ...pages.items.filter((page) => page.body).map(({ slug }) => `/info/${slug}`)].map((path) => ({ url: siteUrl() + path })),
    ...products.map(({ slug, updatedAt }) => ({ url: `${siteUrl()}/products/${slug}`, lastModified: updatedAt })),
    ...posts.map(({ slug, updatedAt }) => ({ url: `${siteUrl()}/blog/${slug}`, lastModified: updatedAt })),
  ];
}
