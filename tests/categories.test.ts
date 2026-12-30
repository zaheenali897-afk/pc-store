import { afterAll, expect, test, vi } from "vitest";
import { getCategories } from "@/lib/categories";
import { db } from "@/lib/db";

vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));

afterAll(() => db.$disconnect());

test("categories come from the database in the saved order", async () => {
  const slugs = (await getCategories()).map((category) => category.slug);

  expect(slugs).toEqual([
    "processors",
    "motherboards",
    "memory",
    "graphics-cards",
    "storage",
    "power-supplies",
    "cases",
    "cooling",
  ]);
});

test("two categories cannot share a web address", async () => {
  await expect(
    db.category.create({ data: { slug: "memory", name: "Copy", position: 99 } }),
  ).rejects.toMatchObject({ code: "P2002" });
});
