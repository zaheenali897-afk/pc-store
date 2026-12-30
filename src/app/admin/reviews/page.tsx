import Link from "next/link";
import { addReview, moderateReview } from "@/app/actions/admin/store";
import { adminPage, AdminSearch, readList, titled } from "@/components/admin/page";
import { ActionForm, Field, SubmitButton } from "@/components/form";
import { formatDate } from "@/components/order-view";
import { Stars } from "@/components/stars";
import { db } from "@/lib/db";

export const metadata = titled("Reviews");

const STATUS = { PENDING: "Waiting", APPROVED: "Published", REJECTED: "Rejected" } as Record<string, string>;

export default adminPage("Reviews", async ({ searchParams }) => {
  const { q, status } = await readList(searchParams);
  const contains = { contains: q, mode: "insensitive" as const };
  const [reviews, products] = await Promise.all([
    db.review.findMany({ where: { ...(status in STATUS && { status }), OR: [{ title: contains }, { body: contains }, { product: { name: contains } }] }, orderBy: [{ status: "desc" }, { createdAt: "desc" }], take: 100, include: { product: { select: { name: true, slug: true } } } }),
    db.product.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return (
    <div className="max-w-3xl">
      <AdminSearch q={q} label="Search reviews" status={status} options={Object.entries(STATUS).map(([value, label]) => ({ value, label }))} />
      {reviews.length === 0 && <p className="text-muted">No reviews here.</p>}
      <ul>
        {reviews.map((review) => (
          <li key={review.id} className="border-b border-line py-6">
            <div className="flex flex-wrap items-center gap-3"><Stars average={review.rating} /><span className="text-sm text-muted">{STATUS[review.status]}{review.addedById && ", added by staff"}</span></div>
            <h2 className="mt-2 text-lg">{review.title}</h2>
            <p className="mt-2 whitespace-pre-line">{review.body}</p>
            <p className="mt-2 text-sm text-muted">{review.authorName} on <Link href={`/products/${review.product.slug}`} className="text-link">{review.product.name}</Link>, {formatDate(review.createdAt)}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {[["APPROVED", "Publish"], ["REJECTED", "Reject"], ["DELETE", "Delete"]].filter(([value]) => value !== review.status).map(([value, label]) => (
                <ActionForm key={value} action={moderateReview} confirm={value === "DELETE" ? "Delete this review for good?" : undefined}>
                  <input type="hidden" name="id" value={review.id} />
                  <input type="hidden" name="status" value={value} />
                  <SubmitButton className="button-quiet">{label}</SubmitButton>
                </ActionForm>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <section className="mt-14">
        <h2 className="text-2xl">Add a review by hand</h2>
        <p className="mb-6 mt-2 text-muted">For real feedback you received another way, such as by email. Visitors see that the store added it, and it does not count in the score.</p>
        <ActionForm action={addReview} className="space-y-5">
          <Field as="select" label="Product" name="productId">{products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</Field>
          <Field label="Customer’s name" name="authorName" required maxLength={80} />
          <Field label="Rating from 1 to 5" name="rating" type="number" min={1} max={5} required />
          <Field label="Title" name="title" required maxLength={100} />
          <Field as="textarea" label="Review" name="body" required maxLength={3000} />
          <SubmitButton>Add review</SubmitButton>
        </ActionForm>
      </section>
    </div>
  );
});
