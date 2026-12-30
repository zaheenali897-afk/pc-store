import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";

export async function getCategories() {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");

  return db.category.findMany({
    orderBy: { position: "asc" },
    select: { slug: true, name: true },
  });
}
