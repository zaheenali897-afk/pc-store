import Link from "next/link";
import { notFound } from "next/navigation";
import { updateCustomer } from "@/app/actions/admin/store";
import { adminPage, AdminTable, titled } from "@/components/admin/page";
import { ActionForm, SubmitButton } from "@/components/form";
import { AddressLines, formatDate } from "@/components/order-view";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { STATUS_LABEL, type OrderStatus } from "@/lib/order-rules";
import { requireAdmin } from "@/lib/session";

export const metadata = titled("Customer");

function AccessButton({ id, change, label, question }: { id: string; change: string; label: string; question: string }) {
  return (
    <ActionForm action={updateCustomer} confirm={question}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="change" value={change} />
      <SubmitButton className="button-quiet">{label}</SubmitButton>
    </ActionForm>
  );
}

export default adminPage("Customer", async ({ params }) => {
  const [{ id }, admin] = await Promise.all([params, requireAdmin()]);
  const user = await db.user.findUnique({ where: { id }, include: { addresses: true, orders: { orderBy: { number: "desc" }, take: 100 } } });
  if (!user) notFound();
  return (
    <div className="space-y-12">
      <div>
        <h2 className="text-2xl">{user.name}</h2>
        <p className="mt-2">{user.email}{user.emailVerified ? ", confirmed" : ", not confirmed"}</p>
        <p className="text-muted">Joined {formatDate(user.createdAt)}. {user.disabled ? "This account is closed." : user.role === "admin" ? `Admin, two-step login ${user.twoFactorEnabled ? "on" : "off"}.` : "Customer."}</p>
        {user.id === admin.id ? <p className="mt-4 text-muted">This is you. Another admin can change your access.</p> : (
          <div className="mt-5 flex flex-wrap gap-3">
            {user.disabled ? <AccessButton id={id} change="open" label="Open account again" question="Let this person log in again?" /> : <AccessButton id={id} change="close" label="Close account" question="Close this account? The person is logged out and cannot log in." />}
            {user.role === "admin" ? <AccessButton id={id} change="remove-admin" label="Remove admin access" question="Remove admin access?" /> : <AccessButton id={id} change="make-admin" label="Make admin" question="Give this person full access to the admin?" />}
          </div>
        )}
      </div>
      <section>
        <h2 className="mb-4 text-2xl">Orders</h2>
        <AdminTable columns={["Order", "Status", "Total", "Placed"]} empty="No orders." rows={user.orders.map((order) => ({ id: order.id, cells: [<Link key="n" href={`/admin/orders/${order.id}`} className="text-link">{order.number}</Link>, STATUS_LABEL[order.status as OrderStatus], formatMoney(order.total, order.currency), formatDate(order.createdAt)] }))} />
      </section>
      {user.addresses.length > 0 && <section><h2 className="mb-4 text-2xl">Addresses</h2><div className="flex flex-wrap gap-8">{user.addresses.map((address) => <AddressLines key={address.id} address={address} />)}</div></section>}
    </div>
  );
});
