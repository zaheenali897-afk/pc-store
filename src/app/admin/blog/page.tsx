import Link from "next/link";
import { adminPage, AdminSearch, AdminTable, readList, titled } from "@/components/admin/page";
import { formatDate } from "@/components/order-view";
import { db } from "@/lib/db";

export const metadata = titled("Blog");

export default adminPage("Blog", async ({ searchParams }) => {
  const { q, page, skip, take } = await readList(searchParams);
  const where = { title: { contains: q, mode: "insensitive" as const } };
  const [posts, total] = await Promise.all([db.post.findMany({ where, skip, take, orderBy: { createdAt: "desc" }, omit: { body: true } }), db.post.count({ where })]);
  return (
    <>
      <AdminSearch q={q} label="Search by title" />
      <AdminTable columns={["Article", "Topic", "Status"]} empty="No articles." {...{ total, page }} query={{ q }} rows={posts.map((post) => ({ id: post.id, cells: [<Link key="n" href={`/admin/blog/${post.id}`} className="text-link">{post.title}</Link>, post.topic, post.published && post.publishedAt ? `Published ${formatDate(post.publishedAt)}` : "Draft"] }))} />
    </>
  );
}, { label: "Write article", href: "/admin/blog/new" });
