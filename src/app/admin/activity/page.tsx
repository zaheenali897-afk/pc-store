import { adminPage, AdminTable, readList, titled } from "@/components/admin/page";
import { formatDate } from "@/components/order-view";
import { db } from "@/lib/db";

export const metadata = titled("Activity");

export default adminPage("Activity", async ({ searchParams }) => {
  const { page, skip, take } = await readList(searchParams);
  const [entries, total] = await Promise.all([db.auditLog.findMany({ skip, take, orderBy: { createdAt: "desc" } }), db.auditLog.count()]);
  return <AdminTable columns={["When", "Who", "What", "Details"]} empty="Nothing has changed yet." {...{ total, page }} rows={entries.map((entry) => ({ id: entry.id, cells: [formatDate(entry.createdAt, true), entry.actorName, entry.action, entry.target] }))} />;
});
