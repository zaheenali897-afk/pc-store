import { notFound } from "next/navigation";
import { savePost } from "@/app/actions/admin/catalog";
import { Editor } from "@/components/admin/editor";
import { adminPage, readId, RemoveButton, titled } from "@/components/admin/page";
import { postFields } from "@/lib/admin/fields";
import { db } from "@/lib/db";

export const metadata = titled("Article");

export default adminPage("Article", async ({ params }) => {
  const id = await readId(params);
  const post = id
    ? ((await db.post.findUnique({ where: { id }, omit: { id: true, createdAt: true, updatedAt: true, publishedAt: true } })) ?? notFound())
    : { title: "", slug: "", topic: "", excerpt: "", body: "", coverId: null, published: false, seoTitle: "", seoDescription: "" };
  return <><Editor id={id} fields={postFields} value={post} currency="" action={savePost} submit="Save article" />{id && <RemoveButton kind="blog" id={id} what="article" />}</>;
});
