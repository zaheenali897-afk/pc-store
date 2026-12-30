import { adminPage, AdminTable, readList, titled } from "@/components/admin/page";
import { formatDate } from "@/components/order-view";
import { db } from "@/lib/db";

export const metadata = titled("Newsletter");

export default adminPage("Newsletter", async ({ searchParams }) => {
  const { page, skip, take } = await readList(searchParams);
  const [subscribers, total] = await Promise.all([db.subscriber.findMany({ skip, take, orderBy: { createdAt: "desc" } }), db.subscriber.count()]);
  return (
    <>
      <p className="mb-6 max-w-prose text-muted">Download the list to use it in your newsletter tool. Every email you send must let people leave the list.</p>
      <a href="/admin/subscribers/export" className="button-quiet mb-8">Download as CSV</a>
      <AdminTable columns={["Email", "Joined"]} empty="Nobody has signed up yet." {...{ total, page }} rows={subscribers.map((person) => ({ id: person.email, cells: [person.email, formatDate(person.createdAt)] }))} />
    </>
  );
});
