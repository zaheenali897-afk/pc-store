import { notFound } from "next/navigation";
import { saveCategory } from "@/app/actions/admin/catalog";
import { Editor } from "@/components/admin/editor";
import { adminPage, readId, RemoveButton, titled } from "@/components/admin/page";
import { categoryFields } from "@/lib/admin/fields";
import { db } from "@/lib/db";

export const metadata = titled("Category");

export default adminPage("Category", async ({ params }) => {
  const id = await readId(params);
  const category = id ? ((await db.category.findUnique({ where: { id }, omit: { id: true } })) ?? notFound()) : { name: "", slug: "", description: "", imageId: null, position: 10 };
  return <><Editor id={id} fields={categoryFields} value={category} currency="" action={saveCategory} submit="Save category" />{id && <RemoveButton kind="categories" id={id} what="category" />}</>;
});
