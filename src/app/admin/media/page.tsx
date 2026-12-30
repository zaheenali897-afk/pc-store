import Image from "next/image";
import Link from "next/link";
import { deleteMedia, replaceMedia, updateMedia } from "@/app/actions/admin/media";
import { MediaUpload } from "@/components/admin/media-upload";
import { adminPage, AdminSearch, PER_PAGE, readList, titled } from "@/components/admin/page";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/site";

export const metadata = titled("Media library");

export default adminPage("Media library", async ({ searchParams }) => {
  const { q, page, skip, take } = await readList(searchParams);
  const contains = { contains: q, mode: "insensitive" as const };
  const where = { OR: [{ name: contains }, { folder: contains }, { alt: contains }] };
  const [media, total, folders] = await Promise.all([db.media.findMany({ where, skip, take, orderBy: { createdAt: "desc" } }), db.media.count({ where }), db.media.groupBy({ by: ["folder"], where: { folder: { not: "" } }, orderBy: { folder: "asc" } })]);
  return (
    <>
      <MediaUpload />
      <AdminSearch q={q} label="Search by name, folder or description" />
      {folders.length > 0 && <nav aria-label="Folders" className="mb-6 flex flex-wrap gap-2">{folders.map(({ folder }) => <Link key={folder} href={`/admin/media?q=${encodeURIComponent(folder)}`} className="button-quiet px-4">{folder}</Link>)}</nav>}
      {media.length === 0 && <p className="text-muted">No pictures here.</p>}
      <ul className="grid items-start gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {media.map((item) => (
          <li key={item.id} className="bg-surface p-4">
            <Image src={mediaUrl(item.id)} alt={item.alt} width={400} height={300} className="aspect-4/3 w-full object-contain" />
            <p className="mt-3 truncate font-medium">{item.name}</p>
            <p className="text-sm text-muted">{item.width} × {item.height}, {Math.round(item.bytes / 1024)} KB{item.folder && `, ${item.folder}`}</p>
            <details className="mt-2">
              <summary className="py-2.5">Edit</summary>
              <div className="space-y-6 pt-2">
                <ActionForm action={updateMedia} className="space-y-4">
                  <input type="hidden" name="id" value={item.id} />
                  <Field label="Name" name="name" required maxLength={120} defaultValue={item.name} />
                  <Field label="Description for people who cannot see it" name="alt" maxLength={200} defaultValue={item.alt} />
                  <Field label="Folder" name="folder" maxLength={60} defaultValue={item.folder} />
                  <SubmitButton className="button-quiet">Save details</SubmitButton>
                </ActionForm>
                <ActionForm action={replaceMedia} className="space-y-4">
                  <input type="hidden" name="id" value={item.id} />
                  <Field label="New file" name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required hint="It replaces the picture everywhere it is used." />
                  <SubmitButton className="button-quiet">Replace picture</SubmitButton>
                </ActionForm>
                <ActionForm action={deleteMedia} confirm="Delete this picture for good?">
                  <input type="hidden" name="id" value={item.id} />
                  <SubmitButton className="button-quiet">Delete picture</SubmitButton>
                </ActionForm>
              </div>
            </details>
          </li>
        ))}
      </ul>
      {total > PER_PAGE && (
        <nav aria-label="Pages" className="mt-8 flex items-center gap-4">
          {page > 1 && <Link href={`?${new URLSearchParams({ q, page: String(page - 1) })}`} className="button-quiet">Previous</Link>}
          <p>Page {page} of {Math.ceil(total / PER_PAGE)}</p>
          {page * PER_PAGE < total && <Link href={`?${new URLSearchParams({ q, page: String(page + 1) })}`} className="button-quiet">Next</Link>}
        </nav>
      )}
    </>
  );
});
