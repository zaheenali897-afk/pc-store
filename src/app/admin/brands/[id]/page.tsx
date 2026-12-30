import { notFound } from "next/navigation";
import { saveBrand } from "@/app/actions/admin/catalog";
import { Editor } from "@/components/admin/editor";
import { adminPage, readId, RemoveButton, titled } from "@/components/admin/page";
import { brandFields } from "@/lib/admin/fields";
import { db } from "@/lib/db";

export const metadata = titled("Brand");

export default adminPage("Brand", async ({ params }) => {
  const id = await readId(params);
  const brand = id ? ((await db.brand.findUnique({ where: { id }, omit: { id: true } })) ?? notFound()) : { name: "", slug: "", description: "" };
  return <><Editor id={id} fields={brandFields} value={brand} currency="" action={saveBrand} submit="Save brand" />{id && <RemoveButton kind="brands" id={id} what="brand" />}</>;
});
