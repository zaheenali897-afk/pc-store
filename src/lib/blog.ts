import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";

const postCard = { slug: true, title: true, excerpt: true, topic: true, publishedAt: true, cover: { select: { id: true, alt: true, width: true, height: true } } } as const;

export async function listPosts(q = "", topic = "") {
  const contains = (value: string) => ({ contains: value, mode: "insensitive" as const });
  return db.post.findMany({
    where: { published: true, ...(topic && { topic }), ...(q && { OR: [{ title: contains(q) }, { excerpt: contains(q) }, { body: contains(q) }] }) },
    orderBy: { publishedAt: "desc" },
    take: 60,
    select: postCard,
  });
}

export async function listTopics() {
  "use cache";
  cacheLife("hours");
  cacheTag("blog");
  const rows = await db.post.findMany({ where: { published: true, topic: { not: "" } }, distinct: ["topic"], orderBy: { topic: "asc" }, select: { topic: true } });
  return rows.map((row) => row.topic);
}

export async function getPost(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("blog");
  const post = await db.post.findFirst({ where: { slug, published: true }, include: { cover: { select: { id: true, alt: true, width: true, height: true } } } });
  if (!post) return null;
  const related = await db.post.findMany({ where: { published: true, id: { not: post.id } }, orderBy: [{ publishedAt: "desc" }], select: { ...postCard }, take: 12 });
  return { ...post, related: related.sort((a, b) => Number(b.topic === post.topic) - Number(a.topic === post.topic)).slice(0, 3) };
}
